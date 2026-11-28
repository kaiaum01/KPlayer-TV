package io.kplayer.android.updater

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import io.kplayer.android.BuildConfig
import io.kplayer.android.data.AppUpdateInfo
import io.kplayer.android.data.ReleaseHistoryItem
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

sealed class ApkDownloadResult {
    data class Ready(val apkFile: File) : ApkDownloadResult()
    data class Error(val message: String) : ApkDownloadResult()
}

/**
 * Native Android TV Box Auto-Updater.
 *
 * Checks `updates/latest.json` (raw GitHub updater channel) with automatic fallback
 * to the official GitHub Releases API (`releases/latest`), downloads the release APK
 * over HTTPS with progress updates, validates SHA-256 when provided, and launches
 * Android's system package installer via FileProvider.
 */
object AutoUpdater {

    private val repoSlugRegex = Regex("^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")
    private val semverRegex = Regex("^\\d+\\.\\d+\\.\\d+$")
    private val sha256Regex = Regex("^[a-fA-F0-9]{64}$")

    private val client: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    fun sanitizeRepoSlug(raw: String): String {
        val cleaned = raw.trim()
            .removePrefix("https://github.com/")
            .removePrefix("http://github.com/")
            .removeSuffix(".git")
            .trimEnd('/')
        return if (repoSlugRegex.matches(cleaned)) cleaned else ""
    }

    fun isAllowedDownloadUrl(url: String): Boolean {
        val trimmed = url.trim()
        if (!trimmed.startsWith("https://")) return false
        val host = runCatching { Uri.parse(trimmed).host.orEmpty().lowercase() }.getOrDefault("")
        return host == "github.com" ||
            host.endsWith(".githubusercontent.com") ||
            host == "githubusercontent.com"
    }

    fun compareSemver(a: String, b: String): Int {
        val pa = a.removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val pb = b.removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        for (i in 0 until 3) {
            val va = pa.getOrElse(i) { 0 }
            val vb = pb.getOrElse(i) { 0 }
            if (va != vb) return va.compareTo(vb)
        }
        return 0
    }

    suspend fun checkForUpdate(
        repository: String,
        branch: String = BuildConfig.UPDATE_BRANCH.ifBlank { "main" },
        currentVersion: String = BuildConfig.VERSION_NAME.substringBefore("-"),
    ): AppUpdateInfo = withContext(Dispatchers.IO) {
        val slug = sanitizeRepoSlug(repository.ifBlank { BuildConfig.DEFAULT_UPDATE_REPO })
        if (slug.isBlank()) {
            return@withContext AppUpdateInfo(
                currentVersion = currentVersion,
                latestVersion = currentVersion,
                updateAvailable = false,
                repository = "",
                source = "unconfigured",
                errorMessage = "Informe seu repositório GitHub (usuario/repositorio) para ativar o Auto-Update.",
            )
        }

        val safeBranch = branch.trim().ifBlank { "main" }
        val manifestResult = fetchFromUpdaterManifest(slug, safeBranch, currentVersion)
        val history = fetchReleaseHistory(slug, safeBranch)
        if (manifestResult != null) {
            return@withContext manifestResult.copy(history = history)
        }

        val releaseFallback = fetchFromGitHubReleaseApi(slug, currentVersion)
        if (releaseFallback != null) {
            return@withContext releaseFallback.copy(history = history)
        }

        AppUpdateInfo(
            currentVersion = currentVersion,
            latestVersion = currentVersion,
            updateAvailable = false,
            repository = slug,
            source = "error",
            history = history,
            errorMessage = "Não foi possível consultar updates/latest.json nem GitHub Releases em $slug.",
        )
    }

    private fun fetchFromUpdaterManifest(
        slug: String,
        branch: String,
        currentVersion: String,
    ): AppUpdateInfo? {
        val url = "https://raw.githubusercontent.com/$slug/$branch/updates/latest.json?t=${System.currentTimeMillis()}"
        return runCatching {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "KPlayer-TV-Android/$currentVersion")
                .header("Cache-Control", "no-cache")
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val body = resp.body?.string().orEmpty()
                if (body.isBlank() || body.length > 256 * 1024) return@runCatching null
                val json = JSONObject(body)
                val latest = json.optString("version", "").trim().removePrefix("v")
                if (!semverRegex.matches(latest)) return@runCatching null

                val notes = mutableListOf<String>()
                val notesArr = json.optJSONArray("notes")
                if (notesArr != null) {
                    for (i in 0 until notesArr.length().coerceAtMost(8)) {
                        val line = notesArr.optString(i, "").trim()
                        if (line.isNotBlank()) notes.add(line)
                    }
                }

                val androidObj = json.optJSONObject("android")
                val filename = androidObj?.optString("filename", "").orEmpty()
                    .ifBlank { "KPlayer-TV-v$latest-AndroidTV.apk" }
                val manifestUrl = androidObj?.optString("url", "").orEmpty().trim()
                val releaseUrl = androidObj?.optString("releaseUrl", "").orEmpty().trim()
                val fallbackReleaseUrl = "https://github.com/$slug/releases/download/v$latest/$filename"
                val chosenUrl = listOf(manifestUrl, releaseUrl, fallbackReleaseUrl)
                    .firstOrNull { isAllowedDownloadUrl(it) }
                    .orEmpty()

                val rawSha = androidObj?.optString("sha256", "").orEmpty().trim().lowercase()
                val sha = if (sha256Regex.matches(rawSha)) rawSha else ""
                val sizeBytes = androidObj?.optLong("sizeBytes", 0L) ?: 0L
                val releasedAt = json.optString("releasedAt", "").trim()

                AppUpdateInfo(
                    currentVersion = currentVersion,
                    latestVersion = latest,
                    updateAvailable = compareSemver(latest, currentVersion) > 0,
                    apkUrl = chosenUrl,
                    sha256 = sha,
                    sizeBytes = sizeBytes,
                    releasedAt = releasedAt,
                    repository = slug,
                    releasePageUrl = "https://github.com/$slug/releases/tag/v$latest",
                    source = "updater-manifest",
                    notes = notes,
                )
            }
        }.getOrNull()
    }

    private fun fetchFromGitHubReleaseApi(
        slug: String,
        currentVersion: String,
    ): AppUpdateInfo? {
        val url = "https://api.github.com/repos/$slug/releases/latest"
        return runCatching {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "KPlayer-TV-Android/$currentVersion")
                .header("Accept", "application/vnd.github+json")
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching null
                val body = resp.body?.string().orEmpty()
                if (body.isBlank() || body.length > 256 * 1024) return@runCatching null
                val json = JSONObject(body)
                val latest = json.optString("tag_name", "").trim().removePrefix("v").removePrefix("V")
                if (!semverRegex.matches(latest)) return@runCatching null

                var apkUrl = ""
                var sizeBytes = 0L
                val assets = json.optJSONArray("assets")
                if (assets != null) {
                    for (i in 0 until assets.length()) {
                        val a = assets.optJSONObject(i) ?: continue
                        val name = a.optString("name", "")
                        if (name.endsWith(".apk", ignoreCase = true)) {
                            val dl = a.optString("browser_download_url", "")
                            if (isAllowedDownloadUrl(dl)) {
                                apkUrl = dl
                                sizeBytes = a.optLong("size", 0L)
                                break
                            }
                        }
                    }
                }

                val notes = json.optString("body", "")
                    .lines()
                    .map { it.trim() }
                    .filter { it.startsWith("- ") || it.startsWith("* ") }
                    .map { it.drop(2).replace("**", "").trim().take(180) }
                    .take(6)

                AppUpdateInfo(
                    currentVersion = currentVersion,
                    latestVersion = latest,
                    updateAvailable = compareSemver(latest, currentVersion) > 0,
                    apkUrl = apkUrl,
                    sizeBytes = sizeBytes,
                    releasedAt = json.optString("published_at", ""),
                    repository = slug,
                    releasePageUrl = json.optString("html_url", "https://github.com/$slug/releases/tag/v$latest"),
                    source = "github-releases",
                    notes = notes.ifEmpty { listOf("Nova versão KPlayer TV v$latest publicada no GitHub Releases.") },
                )
            }
        }.getOrNull()
    }

    private fun fetchReleaseHistory(slug: String, branch: String): List<ReleaseHistoryItem> {
        val url = "https://raw.githubusercontent.com/$slug/$branch/updates/history.json?t=${System.currentTimeMillis()}"
        return runCatching {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "KPlayer-TV-Android/${BuildConfig.VERSION_NAME}")
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return@runCatching emptyList()
                val body = resp.body?.string().orEmpty()
                if (body.isBlank() || body.length > 256 * 1024) return@runCatching emptyList()
                val json = JSONObject(body)
                val arr = json.optJSONArray("releases") ?: return@runCatching emptyList()
                val list = mutableListOf<ReleaseHistoryItem>()
                for (i in 0 until arr.length().coerceAtMost(8)) {
                    val item = arr.optJSONObject(i) ?: continue
                    val ver = item.optString("version", "").trim()
                    if (ver.isBlank()) continue
                    val notesArr = item.optJSONArray("notes")
                    val notes = mutableListOf<String>()
                    if (notesArr != null) {
                        for (j in 0 until notesArr.length().coerceAtMost(5)) {
                            val line = notesArr.optString(j, "").trim()
                            if (line.isNotBlank()) notes.add(line)
                        }
                    }
                    list.add(
                        ReleaseHistoryItem(
                            version = ver,
                            releasedAt = item.optString("releasedAt", ""),
                            notes = notes,
                        ),
                    )
                }
                list
            }
        }.getOrDefault(emptyList())
    }

    suspend fun downloadAndVerifyApk(
        context: Context,
        updateInfo: AppUpdateInfo,
        onProgress: (Float) -> Unit,
    ): ApkDownloadResult = withContext(Dispatchers.IO) {
        val url = updateInfo.apkUrl.trim()
        if (!isAllowedDownloadUrl(url)) {
            return@withContext ApkDownloadResult.Error(
                "URL do APK indisponível ou não autorizada. Publique a release no GitHub primeiro.",
            )
        }

        val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
        val safeVer = updateInfo.latestVersion.replace(Regex("[^0-9.]"), "")
        val outFile = File(updatesDir, "KPlayer-TV-v$safeVer-AndroidTV.apk")
        val tmpFile = File(updatesDir, "KPlayer-TV-v$safeVer-AndroidTV.apk.part")

        try {
            val req = Request.Builder()
                .url(url)
                .header("User-Agent", "KPlayer-TV-Android/${updateInfo.currentVersion}")
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) {
                    return@withContext ApkDownloadResult.Error("Falha ao baixar APK (HTTP ${resp.code}).")
                }
                val body = resp.body ?: return@withContext ApkDownloadResult.Error("Resposta vazia ao baixar APK.")
                val total = body.contentLength().takeIf { it > 0 } ?: updateInfo.sizeBytes
                val digest = MessageDigest.getInstance("SHA-256")
                var downloaded = 0L
                var lastPct = -1

                body.byteStream().use { input ->
                    FileOutputStream(tmpFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        while (true) {
                            val read = input.read(buffer)
                            if (read <= 0) break
                            output.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            downloaded += read
                            if (total > 0L) {
                                val progress = (downloaded.toFloat() / total.toFloat()).coerceIn(0f, 1f)
                                val pct = (progress * 100f).toInt()
                                if (pct != lastPct) {
                                    lastPct = pct
                                    onProgress(progress)
                                }
                            }
                        }
                    }
                }

                if (updateInfo.sha256.isNotBlank()) {
                    val actualHash = digest.digest().joinToString("") { "%02x".format(it) }
                    if (!actualHash.equals(updateInfo.sha256, ignoreCase = true)) {
                        tmpFile.delete()
                        return@withContext ApkDownloadResult.Error("Checksum SHA-256 inválido. Download descartado por segurança.")
                    }
                }

                if (outFile.exists()) outFile.delete()
                tmpFile.renameTo(outFile)
                onProgress(1f)
                ApkDownloadResult.Ready(outFile)
            }
        } catch (err: Exception) {
            tmpFile.delete()
            ApkDownloadResult.Error("Erro no download: ${err.localizedMessage ?: "verifique a conexão"}")
        }
    }

    @Suppress("DEPRECATION")
    private fun extractSigningDigests(info: PackageInfo?): Set<String> {
        if (info == null) return emptySet()
        val signatures = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val signingInfo = info.signingInfo ?: return emptySet()
            if (signingInfo.hasMultipleSigners()) {
                signingInfo.apkContentsSigners
            } else {
                signingInfo.signingCertificateHistory
            }
        } else {
            info.signatures
        } ?: return emptySet()

        val md = MessageDigest.getInstance("SHA-256")
        return signatures.mapNotNull { sig ->
            runCatching {
                md.digest(sig.toByteArray()).joinToString("") { "%02x".format(it) }
            }.getOrNull()
        }.toSet()
    }

    /**
     * Checks whether the downloaded APK is signed with a certificate compatible
     * with the currently installed KPlayer TV package. Returns true if compatible
     * or if verification cannot be determined safely.
     */
    @Suppress("DEPRECATION")
    fun hasCompatibleSignature(context: Context, apkFile: File): Boolean {
        return runCatching {
            val pm = context.packageManager
            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageManager.GET_SIGNING_CERTIFICATES
            } else {
                PackageManager.GET_SIGNATURES
            }
            val installedInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageInfo(context.packageName, PackageManager.PackageInfoFlags.of(flags.toLong()))
            } else {
                pm.getPackageInfo(context.packageName, flags)
            }
            val archiveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.getPackageArchiveInfo(apkFile.absolutePath, PackageManager.PackageInfoFlags.of(flags.toLong()))
            } else {
                pm.getPackageArchiveInfo(apkFile.absolutePath, flags)
            }
            val installedCerts = extractSigningDigests(installedInfo)
            val apkCerts = extractSigningDigests(archiveInfo)
            if (installedCerts.isEmpty() || apkCerts.isEmpty()) {
                true
            } else {
                installedCerts.any { it in apkCerts }
            }
        }.getOrDefault(true)
    }

    /**
     * Triggers Android's native APK installer for the downloaded update file.
     * Returns true if the installer intent was launched, or false if the user was
     * redirected to grant "Install unknown apps" permission first.
     */
    fun launchApkInstaller(context: Context, apkFile: File): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !context.packageManager.canRequestPackageInstalls()
        ) {
            val permIntent = Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:${context.packageName}"),
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            runCatching { context.startActivity(permIntent) }
            return false
        }

        val apkUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            apkFile,
        )
        val installIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(installIntent)
        return true
    }
}
