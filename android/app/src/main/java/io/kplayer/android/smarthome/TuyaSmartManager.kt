package io.kplayer.android.smarthome

import android.content.Context
import android.net.wifi.WifiManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress
import java.net.Socket
import java.net.SocketTimeoutException
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.concurrent.atomic.AtomicInteger
import java.util.zip.CRC32
import javax.crypto.Cipher
import javax.crypto.spec.SecretKeySpec

data class TuyaSmartDevice(
    val id: String,
    val name: String,
    val ip: String,
    val version: String = "3.3",
    val productKey: String = "",
    val category: String = "dj", // dj=lamp, cz=plug, kg=switch, kt=ac, qt=other
    val isOn: Boolean = false,
    val powerDp: String = "1",
    val brightnessPct: Int = 80,
    val colorTempPct: Int = 50,
    val timerMinutes: Int = 0,
    val localKey: String = "",
    val online: Boolean = true,
    val fromCloud: Boolean = false,
    val lastSeenMs: Long = System.currentTimeMillis(),
)

data class TuyaCommandResult(
    val ok: Boolean,
    val message: String,
)

/**
 * Native Android TV Tuya Smart / Smart Life LAN Discovery & Protocol v3.3 Control Manager.
 *
 * - Discovers real Tuya Wi-Fi smart devices on the local network via UDP broadcasts
 *   on port 6666 (v3.1 plaintext) and port 6667 (v3.3/3.4/3.5 AES-128-ECB).
 * - Sends real Tuya LAN TCP port 6668 encrypted DP commands (power, brightness, color temp,
 *   RGB color, AC temperature, countdown timer, custom DP).
 * - Strictly restricts direct socket traffic to private RFC1918 LAN IPv4 addresses.
 */
object TuyaSmartManager {
    private const val PREFS_NAME = "kplayer_tuya_smart_prefs"
    private const val KEY_DEVICES_JSON = "saved_devices_v1"

    // Standard Tuya LAN UDP broadcast decryption seed (public protocol constant)
    private const val TUYA_UDP_KEY_SEED = "yGAdlopoPVldABfn"
    private const val TUYA_PREFIX = 0x000055AA
    private const val TUYA_SUFFIX = 0x0000AA55
    private const val TUYA_CMD_CONTROL = 0x07

    private val seqCounter = AtomicInteger(1)
    private val ipv4Regex = Regex("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$")
    private val dpKeyRegex = Regex("^[a-zA-Z0-9_]{1,24}$")
    private val deviceIdRegex = Regex("^[a-zA-Z0-9_-]{4,48}$")

    private val udpAesKey: ByteArray by lazy {
        MessageDigest.getInstance("MD5").digest(TUYA_UDP_KEY_SEED.toByteArray(Charsets.US_ASCII))
    }

    /**
     * Validates that an IPv4 address belongs strictly to a private RFC1918 LAN range
     * (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) and is not loopback/link-local/broadcast.
     */
    fun isSafeLanIp(raw: String): Boolean {
        val trimmed = raw.trim()
        val match = ipv4Regex.matchEntire(trimmed) ?: return false
        val a = match.groupValues[1].toIntOrNull() ?: return false
        val b = match.groupValues[2].toIntOrNull() ?: return false
        val c = match.groupValues[3].toIntOrNull() ?: return false
        val d = match.groupValues[4].toIntOrNull() ?: return false
        if (a !in 0..255 || b !in 0..255 || c !in 0..255 || d !in 1..254) return false
        if (a == 10) return true
        if (a == 172 && b in 16..31) return true
        if (a == 192 && b == 168) return true
        return false
    }

    fun sanitizeDeviceId(raw: String): String {
        val trimmed = raw.trim()
        return if (deviceIdRegex.matches(trimmed)) trimmed else ""
    }

    fun loadSavedDevices(context: Context): List<TuyaSmartDevice> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_DEVICES_JSON, "").orEmpty()
        if (raw.isBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            val result = mutableListOf<TuyaSmartDevice>()
            for (i in 0 until arr.length().coerceAtMost(80)) {
                val o = arr.optJSONObject(i) ?: continue
                val id = sanitizeDeviceId(o.optString("id", ""))
                val ip = o.optString("ip", "").trim()
                val fromCloud = o.optBoolean("fromCloud", false)
                if (id.isBlank() || (!fromCloud && !isSafeLanIp(ip))) continue
                result.add(
                    TuyaSmartDevice(
                        id = id,
                        name = o.optString("name", "Dispositivo Smart").take(48),
                        ip = if (isSafeLanIp(ip)) ip else "",
                        version = o.optString("version", "3.3").take(8),
                        productKey = o.optString("productKey", "").take(48),
                        category = o.optString("category", "dj").take(8),
                        isOn = o.optBoolean("isOn", false),
                        powerDp = o.optString("powerDp", "1").take(24),
                        brightnessPct = o.optInt("brightnessPct", 80).coerceIn(1, 100),
                        colorTempPct = o.optInt("colorTempPct", 50).coerceIn(0, 100),
                        timerMinutes = o.optInt("timerMinutes", 0).coerceIn(0, 720),
                        localKey = o.optString("localKey", "").take(32),
                        online = o.optBoolean("online", true),
                        fromCloud = fromCloud,
                        lastSeenMs = o.optLong("lastSeenMs", System.currentTimeMillis()),
                    ),
                )
            }
            result
        }.getOrDefault(emptyList())
    }

    fun saveDevices(context: Context, devices: List<TuyaSmartDevice>) {
        val arr = JSONArray()
        devices.take(80).forEach { dev ->
            if (!dev.fromCloud && !isSafeLanIp(dev.ip)) return@forEach
            arr.put(
                JSONObject().apply {
                    put("id", dev.id)
                    put("name", dev.name.take(48))
                    put("ip", if (isSafeLanIp(dev.ip)) dev.ip else "")
                    put("version", dev.version)
                    put("productKey", dev.productKey)
                    put("category", dev.category)
                    put("isOn", dev.isOn)
                    put("powerDp", dev.powerDp)
                    put("brightnessPct", dev.brightnessPct)
                    put("colorTempPct", dev.colorTempPct)
                    put("timerMinutes", dev.timerMinutes)
                    put("localKey", dev.localKey)
                    put("online", dev.online)
                    put("fromCloud", dev.fromCloud)
                    put("lastSeenMs", dev.lastSeenMs)
                },
            )
        }
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_DEVICES_JSON, arr.toString())
            .apply()
    }

    fun mergeCloudDevices(
        context: Context,
        cloudDevices: List<TuyaSmartDevice>,
        existing: List<TuyaSmartDevice>,
    ): List<TuyaSmartDevice> {
        val existingById = existing.associateBy { it.id }
        val merged = LinkedHashMap<String, TuyaSmartDevice>()
        for (c in cloudDevices) {
            val prev = existingById[c.id]
            val lanIp = prev?.ip?.takeIf { isSafeLanIp(it) } ?: c.ip.takeIf { isSafeLanIp(it) }.orEmpty()
            merged[c.id] = c.copy(
                ip = lanIp,
                localKey = c.localKey.ifBlank { prev?.localKey.orEmpty() },
                fromCloud = true,
            )
        }
        for (prev in existing) {
            if (!merged.containsKey(prev.id) && isSafeLanIp(prev.ip)) {
                merged[prev.id] = prev
            }
        }
        val list = merged.values.toList()
        saveDevices(context, list)
        return list
    }

    /**
     * Listens for live Tuya UDP LAN announcements on ports 6666 and 6667 while holding
     * a temporary WifiManager.MulticastLock, merging discovered devices with saved config.
     */
    suspend fun discoverLanDevices(
        context: Context,
        existing: List<TuyaSmartDevice>,
        durationMs: Long = 2_800L,
    ): Pair<List<TuyaSmartDevice>, Int> = withContext(Dispatchers.IO) {
        val wifiManager = context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager
        val multicastLock = runCatching {
            wifiManager?.createMulticastLock("kplayer_tuya_udp")?.apply {
                setReferenceCounted(false)
                acquire()
            }
        }.getOrNull()

        val discoveredMap = LinkedHashMap<String, TuyaSmartDevice>()
        val existingById = existing.associateBy { it.id }

        try {
            val foundPackets = coroutineScope {
                val p6666 = async(Dispatchers.IO) { listenUdpPort(6666, encrypted = false, durationMs = durationMs) }
                val p6667 = async(Dispatchers.IO) { listenUdpPort(6667, encrypted = true, durationMs = durationMs) }
                p6666.await() + p6667.await()
            }

            val now = System.currentTimeMillis()
            for (pkt in foundPackets) {
                val id = sanitizeDeviceId(pkt.optString("gwId").ifBlank { pkt.optString("devId") })
                val ip = pkt.optString("ip", "").trim()
                if (id.isBlank() || !isSafeLanIp(ip)) continue
                val version = pkt.optString("version", "3.3").ifBlank { "3.3" }
                val productKey = pkt.optString("productKey", "")
                val prev = existingById[id]
                val defaultName = prev?.name?.ifBlank { null }
                    ?: "Dispositivo Tuya (${id.takeLast(4).uppercase()})"
                discoveredMap[id] = TuyaSmartDevice(
                    id = id,
                    name = defaultName,
                    ip = ip,
                    version = version,
                    productKey = productKey.ifBlank { prev?.productKey.orEmpty() },
                    category = prev?.category ?: inferCategoryFromVersion(version),
                    isOn = prev?.isOn ?: false,
                    powerDp = prev?.powerDp ?: "1",
                    brightnessPct = prev?.brightnessPct ?: 80,
                    colorTempPct = prev?.colorTempPct ?: 50,
                    timerMinutes = prev?.timerMinutes ?: 0,
                    localKey = prev?.localKey.orEmpty(),
                    online = true,
                    fromCloud = prev?.fromCloud ?: false,
                    lastSeenMs = now,
                )
            }
        } finally {
            runCatching {
                if (multicastLock?.isHeld == true) multicastLock.release()
            }
        }

        // Preserve previously saved devices (keep cloud online status, mark unseen LAN-only devices offline)
        val merged = LinkedHashMap<String, TuyaSmartDevice>()
        discoveredMap.values.forEach { merged[it.id] = it }
        existing.forEach { prev ->
            if (!merged.containsKey(prev.id)) {
                merged[prev.id] = if (prev.fromCloud) prev else prev.copy(online = false)
            }
        }
        val finalList = merged.values.toList()
        saveDevices(context, finalList)
        finalList to discoveredMap.size
    }

    private fun inferCategoryFromVersion(version: String): String {
        return if (version.startsWith("3.4") || version.startsWith("3.5")) "dj" else "cz"
    }

    private fun listenUdpPort(port: Int, encrypted: Boolean, durationMs: Long): List<JSONObject> {
        val results = mutableListOf<JSONObject>()
        var socket: DatagramSocket? = null
        try {
            socket = DatagramSocket(null).apply {
                reuseAddress = true
                broadcast = true
                soTimeout = 250
                bind(InetSocketAddress(port))
            }
            val deadline = System.currentTimeMillis() + durationMs
            val buf = ByteArray(2048)
            while (System.currentTimeMillis() < deadline) {
                val packet = DatagramPacket(buf, buf.size)
                try {
                    socket.receive(packet)
                    val rawBytes = packet.data.copyOfRange(packet.offset, packet.offset + packet.length)
                    val json = parseTuyaUdpFrame(rawBytes, encrypted)
                    if (json != null) {
                        if (json.optString("ip").isBlank()) {
                            json.put("ip", packet.address?.hostAddress.orEmpty())
                        }
                        results.add(json)
                    }
                } catch (_: SocketTimeoutException) {
                    // Normal polling timeout until deadline
                }
            }
        } catch (_: Exception) {
            // Port may be unavailable on restricted ROMs; continue gracefully
        } finally {
            runCatching { socket?.close() }
        }
        return results
    }

    private fun parseTuyaUdpFrame(frame: ByteArray, encrypted: Boolean): JSONObject? {
        if (frame.size < 28) return null
        val bb = ByteBuffer.wrap(frame).order(ByteOrder.BIG_ENDIAN)
        val prefix = bb.int
        if (prefix != TUYA_PREFIX) return null
        // 4 bytes prefix + 4 bytes seq + 4 bytes cmd + 4 bytes payloadLen + 4 bytes retCode = 20 bytes
        val payloadEnd = frame.size - 8 // exclude 4-byte CRC + 4-byte suffix
        if (payloadEnd <= 20) return null
        val payload = frame.copyOfRange(20, payloadEnd)

        val decodedText = if (encrypted) {
            runCatching {
                val cipher = Cipher.getInstance("AES/ECB/PKCS5Padding")
                cipher.init(Cipher.DECRYPT_MODE, SecretKeySpec(udpAesKey, "AES"))
                String(cipher.doFinal(payload), Charsets.UTF_8)
            }.getOrNull()
        } else {
            String(payload, Charsets.UTF_8)
        } ?: return null

        val jsonStart = decodedText.indexOf('{')
        val jsonEnd = decodedText.lastIndexOf('}')
        if (jsonStart < 0 || jsonEnd <= jsonStart) return null
        return runCatching { JSONObject(decodedText.substring(jsonStart, jsonEnd + 1)) }.getOrNull()
    }

    /**
     * Sends a real Tuya LAN Protocol v3.3 TCP control frame on port 6668 to a private LAN device.
     */
    suspend fun sendLanControlV33(
        device: TuyaSmartDevice,
        dps: Map<String, Any>,
    ): TuyaCommandResult = withContext(Dispatchers.IO) {
        if (!isSafeLanIp(device.ip)) {
            return@withContext TuyaCommandResult(false, "IP inválido. Apenas endereços de rede local (Wi-Fi) são permitidos.")
        }
        if (device.localKey.length != 16) {
            return@withContext TuyaCommandResult(
                false,
                "Configure a Local Key (16 caracteres) deste dispositivo no painel lateral para enviar comandos pela rede Wi-Fi.",
            )
        }
        if (dps.isEmpty()) {
            return@withContext TuyaCommandResult(false, "Nenhum parâmetro de comando informado.")
        }

        val dpsJson = JSONObject()
        for ((k, v) in dps) {
            if (!dpKeyRegex.matches(k)) {
                return@withContext TuyaCommandResult(false, "Código DP inválido: $k")
            }
            dpsJson.put(k, v)
        }

        val payloadJson = JSONObject().apply {
            put("gwId", device.id)
            put("devId", device.id)
            put("uid", device.id)
            put("t", (System.currentTimeMillis() / 1000L).toString())
            put("dps", dpsJson)
        }

        return@withContext runCatching {
            val cipher = Cipher.getInstance("AES/ECB/PKCS5Padding")
            cipher.init(Cipher.ENCRYPT_MODE, SecretKeySpec(device.localKey.toByteArray(Charsets.UTF_8), "AES"))
            val encryptedPayload = cipher.doFinal(payloadJson.toString().toByteArray(Charsets.UTF_8))

            val bodyStream = ByteArrayOutputStream()
            bodyStream.write("3.3".toByteArray(Charsets.US_ASCII))
            bodyStream.write(ByteArray(12)) // 12-byte v3.3 reserved header
            bodyStream.write(encryptedPayload)
            val bodyBytes = bodyStream.toByteArray()

            val header = ByteBuffer.allocate(16).order(ByteOrder.BIG_ENDIAN).apply {
                putInt(TUYA_PREFIX)
                putInt(seqCounter.getAndIncrement())
                putInt(TUYA_CMD_CONTROL)
                putInt(bodyBytes.size + 8)
            }.array()

            val crc = CRC32().apply {
                update(header)
                update(bodyBytes)
            }.value.toInt()

            val frame = ByteBuffer.allocate(header.size + bodyBytes.size + 8)
                .order(ByteOrder.BIG_ENDIAN)
                .put(header)
                .put(bodyBytes)
                .putInt(crc)
                .putInt(TUYA_SUFFIX)
                .array()

            Socket().use { socket ->
                socket.soTimeout = 2_800
                socket.connect(InetSocketAddress(device.ip, 6668), 2_800)
                val out = socket.getOutputStream()
                out.write(frame)
                out.flush()
                // Read best-effort acknowledgement frame
                runCatching {
                    val ack = ByteArray(512)
                    socket.getInputStream().read(ack)
                }
            }
            TuyaCommandResult(true, "Comando enviado para ${device.name} (${device.ip}).")
        }.getOrElse { err ->
            TuyaCommandResult(
                false,
                "Sem resposta de ${device.name} em ${device.ip}:6668 (${err.message ?: "verifique se está na mesma rede Wi-Fi"}).",
            )
        }
    }

    /**
     * Converts HSV hex string used by Tuya v2 lamps (`colour_data_v2` / DP 24):
     * h (0..360) 4 hex chars + s (0..1000) 4 hex chars + v (0..1000) 4 hex chars.
     */
    fun encodeTuyaHsvHex(hue: Int, sat: Int = 1000, value: Int = 900): String {
        val h = hue.coerceIn(0, 360)
        val s = sat.coerceIn(0, 1000)
        val v = value.coerceIn(10, 1000)
        return "%04x%04x%04x".format(h, s, v)
    }
}
