package io.kplayer.android.smarthome

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Color
import android.util.Base64
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.qrcode.QRCodeWriter
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.net.URI
import java.net.URLEncoder
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.UUID
import java.util.concurrent.TimeUnit
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

data class TuyaQrSession(
    val userCode: String,
    val uid: String,
    val accessToken: String,
    val refreshToken: String,
    val expireTimeMs: Long,
    val endpoint: String,
    val terminalId: String,
)

data class TuyaQrStartResult(
    val ok: Boolean,
    val token: String = "",
    val qrUri: String = "",
    val userCode: String = "",
    val message: String = "",
)

data class TuyaQrPollResult(
    val loggedIn: Boolean,
    val pending: Boolean = false,
    val session: TuyaQrSession? = null,
    val message: String = "",
)

/**
 * Native Android TV Smart Life / Tuya QR Code Login & Device Sharing Cloud Client.
 *
 * Implements the official Tuya Device Sharing QR authorization flow (`apigw.iotbing.com`)
 * with AES-128-GCM encrypted payloads and HMAC-SHA256 request signing.
 * Generates QR code bitmaps 100% locally via ZXing without sending tokens to third-party servers.
 */
object TuyaQrAuthManager {
    private const val PREFS_NAME = "kplayer_tuya_qr_session_prefs"
    private const val AUTH_HOST = "https://apigw.iotbing.com"
    private const val CLIENT_ID = "HA_3y9q4ak7g4ephrvke"
    private const val SCHEMA = "haauthorize"
    private const val NONCE_CHARS = "ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678"

    private val ALLOWED_HOSTS = setOf(
        "apigw.iotbing.com",
        "apigw.tuyaus.com",
        "apigw.tuyaeu.com",
        "apigw.tuyacn.com",
        "apigw.tuyain.com",
        "apigw-weaz.tuyaeu.com",
        "apigw-ueaz.tuyaus.com",
    )

    private val userCodeRegex = Regex("^[a-zA-Z0-9]{4,32}$")
    private val qrTokenRegex = Regex("^[a-zA-Z0-9_-]{8,128}$")
    private val dpCodeRegex = Regex("^[a-zA-Z0-9_]{1,48}$")
    private val secureRandom = SecureRandom()
    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private val httpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(12, TimeUnit.SECONDS)
        .writeTimeout(12, TimeUnit.SECONDS)
        .build()

    private fun validateEndpoint(raw: String): String? {
        return runCatching {
            val uri = URI(raw.trim())
            val scheme = uri.scheme?.lowercase() ?: return null
            val host = uri.host?.lowercase() ?: return null
            if (scheme != "https" || host !in ALLOWED_HOSTS) return null
            "https://$host"
        }.getOrNull()
    }

    fun loadSession(context: Context): TuyaQrSession? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val access = prefs.getString("access_token", "").orEmpty()
        val refresh = prefs.getString("refresh_token", "").orEmpty()
        val endpoint = validateEndpoint(prefs.getString("endpoint", "").orEmpty())
        if (access.isBlank() || refresh.isBlank() || endpoint == null) return null
        return TuyaQrSession(
            userCode = prefs.getString("user_code", "").orEmpty(),
            uid = prefs.getString("uid", "").orEmpty(),
            accessToken = access,
            refreshToken = refresh,
            expireTimeMs = prefs.getLong("expire_time_ms", 0L),
            endpoint = endpoint,
            terminalId = prefs.getString("terminal_id", "").orEmpty(),
        )
    }

    private fun saveSession(context: Context, session: TuyaQrSession) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("user_code", session.userCode)
            .putString("uid", session.uid)
            .putString("access_token", session.accessToken)
            .putString("refresh_token", session.refreshToken)
            .putLong("expire_time_ms", session.expireTimeMs)
            .putString("endpoint", session.endpoint)
            .putString("terminal_id", session.terminalId)
            .apply()
    }

    suspend fun logout(context: Context) = withContext(Dispatchers.IO) {
        val existing = loadSession(context)
        if (existing != null && existing.terminalId.isNotBlank()) {
            runCatching {
                signedRequest(
                    context = context,
                    method = "POST",
                    apiPath = "/v1.0/m/token/terminal/expire",
                    body = JSONObject().apply {
                        put("accessToken", existing.accessToken)
                        put("terminalId", existing.terminalId)
                    },
                    skipRefresh = true,
                )
            }
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .clear()
            .apply()
    }

    fun generateQrBitmap(content: String, sizePx: Int = 420): Bitmap? {
        if (content.isBlank()) return null
        return runCatching {
            val hints = mapOf(
                EncodeHintType.MARGIN to 2,
                EncodeHintType.CHARACTER_SET to "UTF-8",
            )
            val matrix = QRCodeWriter().encode(content, BarcodeFormat.QR_CODE, sizePx, sizePx, hints)
            val bmp = Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888)
            val pixels = IntArray(sizePx * sizePx)
            for (y in 0 until sizePx) {
                val offset = y * sizePx
                for (x in 0 until sizePx) {
                    pixels[offset + x] = if (matrix.get(x, y)) Color.BLACK else Color.WHITE
                }
            }
            bmp.setPixels(pixels, 0, sizePx, 0, 0, sizePx, sizePx)
            bmp
        }.getOrNull()
    }

    suspend fun startQrLogin(rawUserCode: String): TuyaQrStartResult = withContext(Dispatchers.IO) {
        val userCode = rawUserCode.trim()
        if (!userCodeRegex.matches(userCode)) {
            return@withContext TuyaQrStartResult(
                ok = false,
                message = "Digite o Código do Usuário do app Smart Life (em Eu → Configurações → Conta e Segurança).",
            )
        }
        val url = "$AUTH_HOST/v1.0/m/life/home-assistant/qrcode/tokens" +
            "?clientid=${URLEncoder.encode(CLIENT_ID, "UTF-8")}" +
            "&usercode=${URLEncoder.encode(userCode, "UTF-8")}" +
            "&schema=${URLEncoder.encode(SCHEMA, "UTF-8")}"

        return@withContext runCatching {
            val req = Request.Builder()
                .url(url)
                .post("".toRequestBody(jsonMediaType))
                .build()
            httpClient.newCall(req).execute().use { resp ->
                val body = resp.body?.string().orEmpty()
                val json = JSONObject(body)
                val token = json.optJSONObject("result")?.optString("qrcode", "").orEmpty().trim()
                if (!json.optBoolean("success", false) || token.isBlank()) {
                    return@use TuyaQrStartResult(
                        ok = false,
                        message = json.optString("msg", "Não foi possível gerar o QR Code na Tuya."),
                    )
                }
                TuyaQrStartResult(
                    ok = true,
                    token = token,
                    qrUri = "tuyaSmart--qrLogin?token=$token",
                    userCode = userCode,
                    message = "Escaneie o QR Code no app Smart Life (Eu → ícone de scanner) e confirme.",
                )
            }
        }.getOrElse { err ->
            TuyaQrStartResult(ok = false, message = "Erro ao conectar à Tuya: ${err.message ?: "sem rede"}")
        }
    }

    suspend fun pollQrLogin(
        context: Context,
        rawToken: String,
        rawUserCode: String,
    ): TuyaQrPollResult = withContext(Dispatchers.IO) {
        val token = rawToken.trim()
        val userCode = rawUserCode.trim()
        if (!qrTokenRegex.matches(token) || !userCodeRegex.matches(userCode)) {
            return@withContext TuyaQrPollResult(loggedIn = false, message = "QR Code inválido.")
        }
        val url = "$AUTH_HOST/v1.0/m/life/home-assistant/qrcode/tokens/${URLEncoder.encode(token, "UTF-8")}" +
            "?clientid=${URLEncoder.encode(CLIENT_ID, "UTF-8")}" +
            "&usercode=${URLEncoder.encode(userCode, "UTF-8")}"

        return@withContext runCatching {
            val req = Request.Builder().url(url).get().build()
            httpClient.newCall(req).execute().use { resp ->
                val json = JSONObject(resp.body?.string().orEmpty())
                val result = json.optJSONObject("result")
                val accessToken = result?.optString("access_token", "").orEmpty()
                val refreshToken = result?.optString("refresh_token", "").orEmpty()
                if (!json.optBoolean("success", false) || accessToken.isBlank() || refreshToken.isBlank()) {
                    val msg = json.optString("msg", "").lowercase()
                    val code = json.optString("code", "")
                    val expired = msg.contains("expire") || msg.contains("invalid") || code == "200003"
                    return@use TuyaQrPollResult(
                        loggedIn = false,
                        pending = !expired,
                        message = if (expired) "QR Code expirado. Gere um novo código." else "",
                    )
                }
                val endpoint = validateEndpoint(result?.optString("endpoint", AUTH_HOST).orEmpty())
                    ?: return@use TuyaQrPollResult(
                        loggedIn = false,
                        message = "Servidor regional retornado pela Tuya não autorizado.",
                    )
                val baseT = json.optLong("t", System.currentTimeMillis())
                val rawExp = result?.optLong("expire_time", 7200L) ?: 7200L
                val expireTimeMs = if (rawExp > 100_000_000_000L) rawExp else baseT + rawExp * 1000L

                val session = TuyaQrSession(
                    userCode = userCode,
                    uid = result?.optString("uid", "").orEmpty(),
                    accessToken = accessToken,
                    refreshToken = refreshToken,
                    expireTimeMs = expireTimeMs,
                    endpoint = endpoint,
                    terminalId = result?.optString("terminal_id", "").orEmpty(),
                )
                saveSession(context, session)
                TuyaQrPollResult(
                    loggedIn = true,
                    session = session,
                    message = "Conta Smart Life conectada via QR Code!",
                )
            }
        }.getOrElse {
            TuyaQrPollResult(loggedIn = false, pending = true)
        }
    }

    suspend fun fetchCloudDevices(context: Context): Pair<List<TuyaSmartDevice>, String?> = withContext(Dispatchers.IO) {
        val homesResp = signedRequest(context, "GET", "/v1.0/m/life/users/homes")
            ?: return@withContext emptyList<TuyaSmartDevice>() to "Sessão Smart Life expirada. Conecte novamente pelo QR Code."
        if (!homesResp.optBoolean("success", false)) {
            return@withContext emptyList<TuyaSmartDevice>() to homesResp.optString("msg", "Falha ao listar casas Smart Life.")
        }
        val homes = homesResp.optJSONArray("result") ?: JSONArray()
        val devices = LinkedHashMap<String, TuyaSmartDevice>()

        for (i in 0 until homes.length()) {
            val h = homes.optJSONObject(i) ?: continue
            val homeId = h.optString("ownerId", "").trim()
            if (homeId.isBlank()) continue
            val devResp = signedRequest(
                context = context,
                method = "GET",
                apiPath = "/v1.0/m/life/ha/home/devices",
                params = JSONObject().put("homeId", homeId),
            ) ?: continue
            if (!devResp.optBoolean("success", false)) continue
            val arr = devResp.optJSONArray("result") ?: continue
            for (j in 0 until arr.length()) {
                val item = arr.optJSONObject(j) ?: continue
                val id = TuyaSmartManager.sanitizeDeviceId(item.optString("id", ""))
                if (id.isBlank()) continue
                val statusArr = item.optJSONArray("status") ?: JSONArray()
                val (isOn, powerDp, brightPct, tempPct) = parseCloudStatus(statusArr)
                val rawIp = item.optString("ip", "").trim()
                val name = item.optString("custom_name", "").ifBlank {
                    item.optString("name", "Dispositivo Smart")
                }.take(48)
                devices[id] = TuyaSmartDevice(
                    id = id,
                    name = name,
                    ip = if (TuyaSmartManager.isSafeLanIp(rawIp)) rawIp else "",
                    version = "3.3",
                    productKey = item.optString("product_id", ""),
                    category = item.optString("category", "qt").ifBlank { "qt" },
                    isOn = isOn,
                    powerDp = powerDp,
                    brightnessPct = brightPct,
                    colorTempPct = tempPct,
                    timerMinutes = 0,
                    localKey = item.optString("local_key", ""),
                    online = item.optBoolean("online", true),
                    fromCloud = true,
                    lastSeenMs = System.currentTimeMillis(),
                )
            }
        }
        devices.values.toList() to null
    }

    suspend fun sendCloudCommands(
        context: Context,
        deviceId: String,
        commands: List<Pair<String, Any>>,
    ): TuyaCommandResult = withContext(Dispatchers.IO) {
        val cleanId = TuyaSmartManager.sanitizeDeviceId(deviceId)
        if (cleanId.isBlank()) {
            return@withContext TuyaCommandResult(false, "ID de dispositivo inválido.")
        }
        if (commands.isEmpty()) {
            return@withContext TuyaCommandResult(false, "Nenhum comando para enviar.")
        }
        val cmdArray = JSONArray()
        for ((code, value) in commands) {
            if (!dpCodeRegex.matches(code)) {
                return@withContext TuyaCommandResult(false, "Código de comando inválido: $code")
            }
            cmdArray.put(
                JSONObject().apply {
                    put("code", code)
                    put("value", value)
                },
            )
        }
        val resp = signedRequest(
            context = context,
            method = "POST",
            apiPath = "/v1.1/m/thing/${URLEncoder.encode(cleanId, "UTF-8")}/commands",
            body = JSONObject().put("commands", cmdArray),
        ) ?: return@withContext TuyaCommandResult(false, "Sem resposta da nuvem Smart Life.")

        return@withContext if (resp.optBoolean("success", false)) {
            TuyaCommandResult(true, "Comando aplicado pela nuvem Smart Life.")
        } else {
            TuyaCommandResult(false, resp.optString("msg", "O dispositivo rejeitou o comando."))
        }
    }

    private data class ParsedStatus(
        val isOn: Boolean,
        val powerDp: String,
        val brightPct: Int,
        val tempPct: Int,
    )

    private fun parseCloudStatus(statusArr: JSONArray): ParsedStatus {
        val map = LinkedHashMap<String, Any>()
        for (i in 0 until statusArr.length()) {
            val s = statusArr.optJSONObject(i) ?: continue
            val code = s.optString("code", "")
            if (code.isNotBlank() && !s.isNull("value")) {
                map[code] = s.get("value")
            }
        }
        val priorityPower = listOf("switch_led", "switch_1", "switch", "Power", "power", "switch_on")
        var powerDp = "switch_1"
        var isOn = false
        var foundPower = false
        for (k in priorityPower) {
            val v = map[k]
            if (v is Boolean) {
                powerDp = k
                isOn = v
                foundPower = true
                break
            }
        }
        if (!foundPower) {
            for ((k, v) in map) {
                if (k.startsWith("switch") && v is Boolean) {
                    powerDp = k
                    isOn = v
                    break
                }
            }
        }
        val brightVal = (map["bright_value_v2"] as? Number)?.toDouble()
            ?: (map["bright_value"] as? Number)?.toDouble()
        val brightPct = if (brightVal != null) {
            val max = if (map.containsKey("bright_value") && !map.containsKey("bright_value_v2")) 255.0 else 1000.0
            ((brightVal / max) * 100.0).toInt().coerceIn(1, 100)
        } else 80

        val tempVal = (map["temp_value_v2"] as? Number)?.toDouble()
            ?: (map["temp_value"] as? Number)?.toDouble()
        val tempPct = if (tempVal != null) {
            val max = if (map.containsKey("temp_value") && !map.containsKey("temp_value_v2")) 255.0 else 1000.0
            ((tempVal / max) * 100.0).toInt().coerceIn(0, 100)
        } else 50

        return ParsedStatus(isOn, powerDp, brightPct, tempPct)
    }

    private fun signedRequest(
        context: Context,
        method: String,
        apiPath: String,
        params: JSONObject? = null,
        body: JSONObject? = null,
        skipRefresh: Boolean = false,
    ): JSONObject? {
        var session = loadSession(context) ?: return null

        if (!skipRefresh && session.expireTimeMs - 60_000L <= System.currentTimeMillis()) {
            val refreshResp = signedRequest(
                context = context,
                method = "GET",
                apiPath = "/v1.0/m/token/${URLEncoder.encode(session.refreshToken, "UTF-8")}",
                skipRefresh = true,
            )
            val resObj = refreshResp?.optJSONObject("result")
            val nextAccess = resObj?.optString("accessToken", "").orEmpty()
            val nextRefresh = resObj?.optString("refreshToken", "").orEmpty()
            if (refreshResp?.optBoolean("success", false) == true && nextAccess.isNotBlank() && nextRefresh.isNotBlank()) {
                val baseT = refreshResp.optLong("t", System.currentTimeMillis())
                val rawExp = resObj?.optLong("expireTime", 7200L) ?: 7200L
                val nextExp = if (rawExp > 100_000_000_000L) rawExp else baseT + rawExp * 1000L
                session = session.copy(
                    uid = resObj?.optString("uid", session.uid).orEmpty().ifBlank { session.uid },
                    accessToken = nextAccess,
                    refreshToken = nextRefresh,
                    expireTimeMs = nextExp,
                )
                saveSession(context, session)
            }
        }

        val rid = UUID.randomUUID().toString()
        val sid = ""
        val hashKey = md5Hex(rid + session.refreshToken)
        val secret = hmacSha256Hex(rid, hashKey).take(16)

        var queryEncdata = ""
        var querySuffix = ""
        if (params != null && params.length() > 0) {
            queryEncdata = aesGcmEncrypt(params.toString(), secret)
            querySuffix = "?encdata=${URLEncoder.encode(queryEncdata, "UTF-8")}"
        }

        var bodyEncdata = ""
        var requestBodyStr: String? = null
        if (body != null && body.length() > 0) {
            bodyEncdata = aesGcmEncrypt(body.toString(), secret)
            requestBodyStr = JSONObject().put("encdata", bodyEncdata).toString()
        }

        val headers = linkedMapOf(
            "X-appKey" to CLIENT_ID,
            "X-requestId" to rid,
            "X-sid" to sid,
            "X-time" to System.currentTimeMillis().toString(),
        )
        if (session.accessToken.isNotBlank()) {
            headers["X-token"] = session.accessToken
        }
        val sign = signHeaders(hashKey, queryEncdata, bodyEncdata, headers)

        val reqBuilder = Request.Builder()
            .url("${session.endpoint}$apiPath$querySuffix")
            .header("X-appKey", CLIENT_ID)
            .header("X-requestId", rid)
            .header("X-sid", sid)
            .header("X-time", headers["X-time"]!!)
            .header("X-sign", sign)
        if (session.accessToken.isNotBlank()) {
            reqBuilder.header("X-token", session.accessToken)
        }

        when (method.uppercase()) {
            "POST" -> reqBuilder.post((requestBodyStr ?: "{}").toRequestBody(jsonMediaType))
            "PUT" -> reqBuilder.put((requestBodyStr ?: "{}").toRequestBody(jsonMediaType))
            "DELETE" -> reqBuilder.delete()
            else -> reqBuilder.get()
        }

        return runCatching {
            httpClient.newCall(reqBuilder.build()).execute().use { resp ->
                if (!resp.isSuccessful) return@use null
                val json = JSONObject(resp.body?.string().orEmpty())
                if (!json.optBoolean("success", false)) return@use json
                val encResult = json.optString("result", "")
                if (encResult.isNotBlank()) {
                    val plain = aesGcmDecrypt(encResult, secret)
                    val trimmed = plain.trim()
                    when {
                        trimmed.startsWith("[") -> json.put("result", JSONArray(trimmed))
                        trimmed.startsWith("{") -> json.put("result", JSONObject(trimmed))
                        else -> json.put("result", plain)
                    }
                }
                json
            }
        }.getOrNull()
    }

    private fun randomNonce(length: Int = 12): String {
        val sb = StringBuilder(length)
        repeat(length) {
            sb.append(NONCE_CHARS[secureRandom.nextInt(NONCE_CHARS.length)])
        }
        return sb.toString()
    }

    private fun md5Hex(input: String): String {
        val digest = MessageDigest.getInstance("MD5").digest(input.toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun hmacSha256Hex(key: String, data: String): String {
        val mac = Mac.getInstance("HmacSHA256")
        mac.init(SecretKeySpec(key.toByteArray(Charsets.UTF_8), "HmacSHA256"))
        return mac.doFinal(data.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
    }

    private fun aesGcmEncrypt(rawJson: String, secret: String): String {
        val nonceBytes = randomNonce(12).toByteArray(Charsets.UTF_8)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(
            Cipher.ENCRYPT_MODE,
            SecretKeySpec(secret.toByteArray(Charsets.UTF_8), "AES"),
            GCMParameterSpec(128, nonceBytes),
        )
        val encryptedWithTag = cipher.doFinal(rawJson.toByteArray(Charsets.UTF_8))
        val b64Nonce = Base64.encodeToString(nonceBytes, Base64.NO_WRAP)
        val b64Ct = Base64.encodeToString(encryptedWithTag, Base64.NO_WRAP)
        return b64Nonce + b64Ct
    }

    private fun aesGcmDecrypt(cipherDataB64: String, secret: String): String {
        val raw = Base64.decode(cipherDataB64, Base64.DEFAULT)
        val nonce = raw.copyOfRange(0, 12)
        val ctWithTag = raw.copyOfRange(12, raw.size)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(
            Cipher.DECRYPT_MODE,
            SecretKeySpec(secret.toByteArray(Charsets.UTF_8), "AES"),
            GCMParameterSpec(128, nonce),
        )
        return String(cipher.doFinal(ctWithTag), Charsets.UTF_8)
    }

    private fun signHeaders(
        hashKey: String,
        queryEncdata: String,
        bodyEncdata: String,
        headers: Map<String, String>,
    ): String {
        val order = listOf("X-appKey", "X-requestId", "X-sid", "X-time", "X-token")
        val headerPart = order.mapNotNull { k ->
            val v = headers[k].orEmpty()
            if (v.isNotEmpty()) "$k=$v" else null
        }.joinToString("||")
        return hmacSha256Hex(hashKey, headerPart + queryEncdata + bodyEncdata)
    }
}
