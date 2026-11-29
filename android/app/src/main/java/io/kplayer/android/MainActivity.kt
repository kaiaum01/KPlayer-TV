package io.kplayer.android

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Intent
import android.net.ConnectivityManager
import android.os.Build
import android.os.Bundle
import android.speech.RecognizerIntent
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.kplayer.android.data.AndroidTab
import io.kplayer.android.data.AppUpdateInfo
import io.kplayer.android.data.AudioTrack
import io.kplayer.android.data.FlixLauncherPrefs
import io.kplayer.android.data.FlixLauncherSettingsState
import io.kplayer.android.data.FootballMatch
import io.kplayer.android.data.InstalledAppsRepository
import io.kplayer.android.data.InstalledTvApp
import io.kplayer.android.data.IptvCategory
import io.kplayer.android.data.IptvChannel
import io.kplayer.android.data.IptvSource
import io.kplayer.android.data.MatchDetail
import io.kplayer.android.data.MediaScanner
import io.kplayer.android.data.NetworkRepository
import io.kplayer.android.data.NewsHeadline
import io.kplayer.android.data.RadioStation
import io.kplayer.android.data.RecentMediaItem
import io.kplayer.android.data.VideoItem
import io.kplayer.android.data.WeatherSummary
import io.kplayer.android.launcher.BootCompletedReceiver
import io.kplayer.android.launcher.DefaultLauncherManager
import io.kplayer.android.launcher.LauncherStatus
import io.kplayer.android.player.KPlayerEngine
import io.kplayer.android.smarthome.TuyaQrAuthManager
import io.kplayer.android.smarthome.TuyaQrSession
import io.kplayer.android.smarthome.TuyaSmartDevice
import io.kplayer.android.smarthome.TuyaSmartManager
import io.kplayer.android.system.SystemHardwareStatus
import io.kplayer.android.system.SystemStatusMonitor
import io.kplayer.android.theme.KPLAYER_THEMES
import io.kplayer.android.theme.KPlayerAndroidTheme
import io.kplayer.android.ui.FlixAmbientSceneryOverlay
import io.kplayer.android.ui.FootballPortraitScreen
import io.kplayer.android.ui.FullNowPlayingSheet
import io.kplayer.android.ui.IptvPortraitScreen
import io.kplayer.android.ui.MusicLibraryPortraitScreen
import io.kplayer.android.ui.RadioPortraitScreen
import io.kplayer.android.ui.SettingsAndTermsSheet
import io.kplayer.android.ui.TV_WALLPAPERS
import io.kplayer.android.ui.TransparencyNoticeScreen
import io.kplayer.android.ui.TvAmbientWallpaperBackdrop
import io.kplayer.android.ui.TvAppsGridScreen
import io.kplayer.android.ui.TvBottomNewsTicker
import io.kplayer.android.ui.TvGlobalSearchOverlay
import io.kplayer.android.ui.TvLauncherHomeScreen
import io.kplayer.android.ui.TvSmartHomeScreen
import io.kplayer.android.ui.TvTopLauncherBar
import io.kplayer.android.ui.VideoAndIptvPlayerOverlay
import io.kplayer.android.ui.VinylEmblem
import io.kplayer.android.updater.ApkDownloadResult
import io.kplayer.android.updater.AutoUpdater
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.Locale

class MainActivity : ComponentActivity() {
    private lateinit var engine: KPlayerEngine
    private var onPermissionRefresh: (() -> Unit)? = null
    private var onHomeKeyPressed: (() -> Unit)? = null
    private var onMenuKeyPressed: (() -> Unit)? = null
    private var onSearchKeyPressed: (() -> Unit)? = null
    private var onVoiceSearchQueryReceived: ((String) -> Unit)? = null

    private var launcherStatusState by mutableStateOf(LauncherStatus())
    private var forceImmersiveState by mutableStateOf(false)
    private var hardwareStatusState by mutableStateOf(SystemHardwareStatus())

    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    private var usbReceiver: BroadcastReceiver? = null

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) {
        onPermissionRefresh?.invoke()
    }

    private val defaultHomeRoleLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) {
        refreshLauncherStatus(intent)
    }

    private val voiceSearchLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult(),
    ) { res ->
        val spoken = res.data
            ?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
            ?.firstOrNull()
            ?.trim()
            .orEmpty()
        if (spoken.isNotBlank()) {
            onVoiceSearchQueryReceived?.invoke(spoken)
        }
    }

    private fun refreshHardwareStatus() {
        val next = SystemStatusMonitor.snapshot(this)
        val usbJustMounted = next.usbConnected && !hardwareStatusState.usbConnected
        hardwareStatusState = next
        if (usbJustMounted) {
            onPermissionRefresh?.invoke()
        }
    }

    private fun refreshLauncherStatus(currentIntent: Intent?) {
        val status = DefaultLauncherManager.detectStatus(
            context = this,
            intent = currentIntent,
            forceImmersiveLauncher = forceImmersiveState,
        )
        launcherStatusState = status
        DefaultLauncherManager.applySystemBarsForLauncherMode(window, status.isLauncherModeActive)
    }

    private fun requestSetAsDefaultHomeLauncher() {
        val reqIntent = DefaultLauncherManager.createRequestDefaultHomeIntent(this)
        runCatching {
            defaultHomeRoleLauncher.launch(reqIntent)
        }.onFailure {
            InstalledAppsRepository.openDefaultHomeSettings(this)
        }
    }

    private fun launchVoiceSearch() {
        val speechIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale("pt", "BR").toLanguageTag())
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Fale o nome do canal, filme, rádio ou app...")
        }
        runCatching { voiceSearchLauncher.launch(speechIntent) }
    }

    private fun hashPin(pin: String): String {
        val digest = MessageDigest.getInstance("SHA-256").digest("kplayer_tv_pin:$pin".toByteArray())
        return digest.joinToString("") { "%02x".format(it) }
    }

    private fun parseRecentHistory(raw: String): List<RecentMediaItem> {
        if (raw.isBlank()) return emptyList()
        return runCatching {
            val arr = JSONArray(raw)
            val list = mutableListOf<RecentMediaItem>()
            for (i in 0 until arr.length().coerceAtMost(10)) {
                val o = arr.optJSONObject(i) ?: continue
                val id = o.optString("id", "")
                val title = o.optString("title", "")
                if (id.isBlank() || title.isBlank()) continue
                list.add(
                    RecentMediaItem(
                        id = id,
                        kind = o.optString("kind", "iptv"),
                        title = title,
                        subtitle = o.optString("subtitle", ""),
                        url = o.optString("url", ""),
                        logo = o.optString("logo", ""),
                        timestampMs = o.optLong("timestampMs", 0L),
                    ),
                )
            }
            list
        }.getOrDefault(emptyList())
    }

    private fun serializeRecentHistory(items: List<RecentMediaItem>): String {
        val arr = JSONArray()
        items.take(10).forEach { item ->
            arr.put(
                JSONObject().apply {
                    put("id", item.id)
                    put("kind", item.kind)
                    put("title", item.title)
                    put("subtitle", item.subtitle)
                    put("url", item.url)
                    put("logo", item.logo)
                    put("timestampMs", item.timestampMs)
                },
            )
        }
        return arr.toString()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        val playback = engine.state.value
        when (keyCode) {
            KeyEvent.KEYCODE_MENU -> {
                onMenuKeyPressed?.invoke()
                return true
            }

            KeyEvent.KEYCODE_SEARCH -> {
                onSearchKeyPressed?.invoke()
                return true
            }

            KeyEvent.KEYCODE_CHANNEL_UP, KeyEvent.KEYCODE_PAGE_UP -> {
                if (playback.activeIptv != null) {
                    engine.stepIptvChannel(1)
                    return true
                }
            }

            KeyEvent.KEYCODE_CHANNEL_DOWN, KeyEvent.KEYCODE_PAGE_DOWN -> {
                if (playback.activeIptv != null) {
                    engine.stepIptvChannel(-1)
                    return true
                }
            }
        }
        return super.onKeyDown(keyCode, event)
    }

    private var canDrawOverlaysState by mutableStateOf(true)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        engine = KPlayerEngine(applicationContext)

        val prefs = runCatching {
            getSharedPreferences("kplayer_android_prefs", MODE_PRIVATE)
        }.getOrElse {
            createDeviceProtectedStorageContext().getSharedPreferences("kplayer_android_prefs", MODE_PRIVATE)
        }
        forceImmersiveState = prefs.getBoolean("force_immersive_launcher", false)
        canDrawOverlaysState = BootCompletedReceiver.canStartFromBootBackground(this)
        refreshLauncherStatus(intent)
        refreshHardwareStatus()

        networkCallback = SystemStatusMonitor.registerNetworkCallback(this) {
            runOnUiThread { refreshHardwareStatus() }
        }
        usbReceiver = SystemStatusMonitor.registerUsbReceiver(this) {
            runOnUiThread { refreshHardwareStatus() }
        }

        val permissions = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            arrayOf(Manifest.permission.READ_MEDIA_AUDIO, Manifest.permission.READ_MEDIA_VIDEO)
        } else {
            arrayOf(Manifest.permission.READ_EXTERNAL_STORAGE)
        }
        permissionLauncher.launch(permissions)

        setContent {
            val scope = rememberCoroutineScope()
            val playback by engine.state.collectAsState()
            val launcherStatus = launcherStatusState
            val hardwareStatus = hardwareStatusState

            var themeIndex by remember {
                mutableIntStateOf(prefs.getInt("theme_index", 0).coerceIn(0, KPLAYER_THEMES.lastIndex))
            }
            var wallpaperIndex by remember {
                mutableIntStateOf(prefs.getInt("wallpaper_index", 0).coerceIn(0, TV_WALLPAPERS.lastIndex))
            }
            var currentTab by remember { mutableStateOf(AndroidTab.HOME) }
            var iptvFullscreen by remember { mutableStateOf(false) }
            var showNowPlaying by remember { mutableStateOf(false) }
            var showSettings by remember { mutableStateOf(false) }
            var showGlobalSearch by remember { mutableStateOf(false) }
            var showAmbientScenery by remember { mutableStateOf(false) }
            var flixSettings by remember { mutableStateOf(FlixLauncherPrefs.load(this@MainActivity)) }
            var backupStatusMessage by remember { mutableStateOf("") }
            var searchInitialQuery by remember { mutableStateOf("") }
            var noticeTarget by remember { mutableStateOf<AndroidTab?>(null) }
            var noticeAccepted by remember { mutableStateOf(prefs.getBoolean("transparency_accepted", false)) }

            // Persisted Pinned Apps, Recent History & Parental PIN
            var pinnedAppPackages by remember {
                val raw = prefs.getString("pinned_apps", "").orEmpty()
                mutableStateOf(raw.split(",").map { it.trim() }.filter { it.isNotBlank() }.toSet())
            }
            var recentHistory by remember {
                mutableStateOf(parseRecentHistory(prefs.getString("recent_history_json", "").orEmpty()))
            }
            var parentalPinHash by remember {
                mutableStateOf(prefs.getString("parental_pin_hash", "").orEmpty())
            }
            var privateListUnlocked by remember { mutableStateOf(false) }

            var weatherSummary by remember { mutableStateOf<WeatherSummary?>(null) }
            var newsHeadlines by remember { mutableStateOf<List<NewsHeadline>>(emptyList()) }
            var favoriteTeam by remember {
                mutableStateOf(prefs.getString("favorite_team", "Flamengo").orEmpty().ifBlank { "Flamengo" })
            }
            var autoStartOnBoot by remember {
                mutableStateOf(BootCompletedReceiver.isAutoStartEnabled(this@MainActivity))
            }
            var audioTracks by remember { mutableStateOf<List<AudioTrack>>(emptyList()) }
            var videos by remember { mutableStateOf<List<VideoItem>>(emptyList()) }
            var installedApps by remember { mutableStateOf<List<InstalledTvApp>>(emptyList()) }
            var favorites by remember { mutableStateOf<Set<String>>(emptySet()) }

            var radioCategory by remember { mutableStateOf("Brasil") }
            var radioStations by remember { mutableStateOf<List<RadioStation>>(emptyList()) }
            var radioLoading by remember { mutableStateOf(false) }

            var iptvSource by remember { mutableStateOf(IptvSource.CANAIS) }
            var iptvCategories by remember { mutableStateOf<List<IptvCategory>>(emptyList()) }
            var iptvSelectedCat by remember { mutableStateOf<IptvCategory?>(null) }
            var iptvItems by remember { mutableStateOf<List<IptvChannel>>(emptyList()) }
            var quickIptvChannels by remember { mutableStateOf<List<IptvChannel>>(emptyList()) }
            var iptvLoading by remember { mutableStateOf(false) }
            val userIptvPlaylists = remember { mutableStateMapOf<String, List<IptvChannel>>() }

            var footballMatches by remember { mutableStateOf<List<FootballMatch>>(emptyList()) }
            var footballLoading by remember { mutableStateOf(false) }
            var selectedFootballMatch by remember { mutableStateOf<FootballMatch?>(null) }
            var footballMatchDetail by remember { mutableStateOf<MatchDetail?>(null) }
            var footballDetailLoading by remember { mutableStateOf(false) }

            // Casa Inteligente (Tuya Smart / Smart Life QR Cloud + LAN Discovery & Control)
            var smartQrSession by remember { mutableStateOf<TuyaQrSession?>(TuyaQrAuthManager.loadSession(this@MainActivity)) }
            var smartDevices by remember { mutableStateOf(TuyaSmartManager.loadSavedDevices(this@MainActivity)) }
            var smartScanning by remember { mutableStateOf(false) }
            var smartBusyDeviceId by remember { mutableStateOf<String?>(null) }
            var smartStatusMessage by remember { mutableStateOf("") }
            var homeSmartPins by remember {
                mutableStateOf(
                    prefs.getString("home_smart_pins", "").orEmpty()
                        .split(",")
                        .filter { it.isNotBlank() }
                        .toSet(),
                )
            }
            var homeSmartCustomized by remember {
                mutableStateOf(prefs.getBoolean("home_smart_customized", false))
            }

            // Auto-Update State (GitHub Releases & updates/latest.json)
            var updateRepo by remember {
                mutableStateOf(
                    prefs.getString("update_repo", BuildConfig.DEFAULT_UPDATE_REPO)
                        .orEmpty()
                        .ifBlank { BuildConfig.DEFAULT_UPDATE_REPO.ifBlank { "kaiaum01/KPlayer-TV" } },
                )
            }
            var autoUpdateEnabled by remember {
                mutableStateOf(prefs.getBoolean("auto_update_enabled", true))
            }
            var lastAutoUpdateVersion by remember { mutableStateOf("") }
            var updateInfo by remember { mutableStateOf<AppUpdateInfo?>(null) }
            var updateChecking by remember { mutableStateOf(false) }
            var updateDownloading by remember { mutableStateOf(false) }
            var updateDownloadProgress by remember { mutableFloatStateOf(0f) }
            var updateStatusMessage by remember { mutableStateOf("") }

            fun recordRecent(item: RecentMediaItem) {
                val updated = listOf(item) + recentHistory.filterNot { it.kind == item.kind && it.id == item.id }.take(9)
                recentHistory = updated
                prefs.edit().putString("recent_history_json", serializeRecentHistory(updated)).apply()
            }

            fun playIptvAndRecord(
                ch: IptvChannel,
                pool: List<IptvChannel> = iptvItems.ifEmpty { quickIptvChannels },
                openFullscreen: Boolean = true,
            ) {
                iptvFullscreen = openFullscreen
                scope.launch {
                    val resolved = NetworkRepository.resolvePlayableChannelUrl(ch)
                    engine.playIptv(resolved, pool)
                    recordRecent(
                        RecentMediaItem(
                            id = resolved.id,
                            kind = "iptv",
                            title = resolved.name,
                            subtitle = resolved.epgNow?.title ?: resolved.group.ifBlank { "TV ao Vivo" },
                            url = resolved.url,
                            logo = resolved.logo,
                        ),
                    )
                }
            }

            fun playRadioAndRecord(st: RadioStation) {
                engine.playRadio(st)
                recordRecent(
                    RecentMediaItem(
                        id = st.id,
                        kind = "radio",
                        title = st.name,
                        subtitle = "Rádio · ${st.country}",
                        url = st.url,
                        logo = st.favicon,
                    ),
                )
            }

            fun playTrackAndRecord(track: AudioTrack, queue: List<AudioTrack>) {
                engine.playTrack(track, queue)
                recordRecent(
                    RecentMediaItem(
                        id = track.id,
                        kind = "music",
                        title = track.title,
                        subtitle = "${track.artist} · ${track.format}",
                    ),
                )
            }

            fun playVideoAndRecord(video: VideoItem) {
                engine.playVideo(video)
                recordRecent(
                    RecentMediaItem(
                        id = video.id,
                        kind = "video",
                        title = video.title,
                        subtitle = "Vídeo · ${video.folderName}",
                    ),
                )
            }

            fun resumeRecentItem(item: RecentMediaItem) {
                when (item.kind) {
                    "iptv" -> {
                        val existing = (iptvItems + quickIptvChannels).firstOrNull { it.id == item.id }
                        val ch = existing ?: IptvChannel(
                            id = item.id,
                            name = item.title,
                            url = item.url,
                            group = item.subtitle,
                            logo = item.logo,
                        )
                        if (ch.url.isNotBlank()) playIptvAndRecord(ch)
                    }

                    "radio" -> {
                        val existing = radioStations.firstOrNull { it.id == item.id }
                        val st = existing ?: RadioStation(
                            id = item.id,
                            name = item.title,
                            url = item.url,
                            country = item.subtitle.removePrefix("Rádio · "),
                            favicon = item.logo,
                        )
                        if (st.url.isNotBlank()) playRadioAndRecord(st)
                    }

                    "music" -> {
                        audioTracks.firstOrNull { it.id == item.id }?.let { playTrackAndRecord(it, audioTracks) }
                    }

                    "video" -> {
                        videos.firstOrNull { it.id == item.id }?.let { playVideoAndRecord(it) }
                    }
                }
            }

            fun togglePinApp(packageName: String) {
                val updated = if (pinnedAppPackages.contains(packageName)) {
                    pinnedAppPackages - packageName
                } else {
                    pinnedAppPackages + packageName
                }
                pinnedAppPackages = updated
                prefs.edit().putString("pinned_apps", updated.joinToString(",")).apply()
            }

            fun toggleHomeSmartPin(deviceId: String) {
                val baseline = if (homeSmartCustomized) {
                    homeSmartPins
                } else {
                    smartDevices.take(4).map { it.id }.toSet()
                }
                val updated = if (baseline.contains(deviceId)) baseline - deviceId else baseline + deviceId
                homeSmartPins = updated
                homeSmartCustomized = true
                prefs.edit()
                    .putString("home_smart_pins", updated.joinToString(","))
                    .putBoolean("home_smart_customized", true)
                    .apply()
            }

            fun startApkDownloadAndInstall(infoOverride: AppUpdateInfo? = null) {
                val info = infoOverride ?: updateInfo ?: return
                if (updateDownloading || info.apkUrl.isBlank()) return
                scope.launch {
                    updateDownloading = true
                    updateDownloadProgress = 0f
                    updateStatusMessage = "Baixando KPlayer TV v${info.latestVersion}..."
                    val result = AutoUpdater.downloadAndVerifyApk(
                        context = this@MainActivity,
                        updateInfo = info,
                        onProgress = { p -> updateDownloadProgress = p },
                    )
                    updateDownloading = false
                    when (result) {
                        is ApkDownloadResult.Ready -> {
                            val compatible = AutoUpdater.hasCompatibleSignature(this@MainActivity, result.apkFile)
                            if (!compatible) {
                                updateStatusMessage = "Conflito de assinatura com a versão antiga. Desinstale o KPlayer TV anterior uma única vez e instale o APK v${info.latestVersion}; a partir desta versão a assinatura é fixa e as próximas atualizações ocorrerão sem conflito."
                            } else {
                                val launched = AutoUpdater.launchApkInstaller(this@MainActivity, result.apkFile)
                                updateStatusMessage = if (launched) {
                                    "Instalador do Android aberto. Confirme para concluir a atualização."
                                } else {
                                    "Autorize 'Instalar apps desconhecidos' para o KPlayer TV e toque novamente."
                                }
                            }
                        }

                        is ApkDownloadResult.Error -> {
                            updateStatusMessage = result.message
                        }
                    }
                }
            }

            fun checkUpdatesNow(
                repoOverride: String = updateRepo,
                autoInstallIfAvailable: Boolean = false,
            ) {
                scope.launch {
                    updateChecking = true
                    updateStatusMessage = ""
                    val result = AutoUpdater.checkForUpdate(repository = repoOverride)
                    updateInfo = result
                    updateChecking = false
                    if (result.updateAvailable) {
                        updateStatusMessage = "Nova versão v${result.latestVersion} pronta para instalar!"
                        if (
                            autoInstallIfAvailable &&
                            autoUpdateEnabled &&
                            result.apkUrl.isNotBlank() &&
                            lastAutoUpdateVersion != result.latestVersion &&
                            playback.activeVideo == null &&
                            playback.activeIptv == null
                        ) {
                            lastAutoUpdateVersion = result.latestVersion
                            startApkDownloadAndInstall(result)
                        }
                    } else if (result.errorMessage.isBlank() && result.repository.isNotBlank()) {
                        updateStatusMessage = "Você já está na versão mais recente (v${result.currentVersion})."
                    }
                }
            }

            // Re-apply system bar visibility whenever launcher mode changes
            LaunchedEffect(launcherStatus.isLauncherModeActive) {
                DefaultLauncherManager.applySystemBarsForLauncherMode(
                    window = window,
                    launcherModeActive = launcherStatus.isLauncherModeActive,
                )
            }

            // Hardware TV Remote key callbacks
            onHomeKeyPressed = {
                engine.clearVideoOverlay()
                showAmbientScenery = false
                showSettings = false
                showNowPlaying = false
                showGlobalSearch = false
                noticeTarget = null
                currentTab = AndroidTab.HOME
            }
            onMenuKeyPressed = {
                showAmbientScenery = false
                showGlobalSearch = false
                showSettings = !showSettings
            }
            onSearchKeyPressed = {
                showAmbientScenery = false
                showSettings = false
                showGlobalSearch = true
            }
            onVoiceSearchQueryReceived = { spoken ->
                showAmbientScenery = false
                searchInitialQuery = spoken
                showGlobalSearch = true
            }

            // Lock Back button to Launcher Home when acting as Default Launcher
            BackHandler(
                enabled = launcherStatus.isLauncherModeActive ||
                    showAmbientScenery ||
                    showGlobalSearch ||
                    showSettings ||
                    showNowPlaying ||
                    selectedFootballMatch != null,
            ) {
                when {
                    showAmbientScenery -> showAmbientScenery = false
                    playback.activeVideo != null -> engine.clearVideoOverlay()
                    playback.activeIptv != null && iptvFullscreen -> {
                        if (currentTab == AndroidTab.IPTV) {
                            iptvFullscreen = false
                        } else {
                            engine.clearVideoOverlay()
                        }
                    }
                    playback.activeIptv != null -> engine.clearVideoOverlay()
                    showGlobalSearch -> showGlobalSearch = false
                    showSettings -> showSettings = false
                    showNowPlaying -> showNowPlaying = false
                    noticeTarget != null -> noticeTarget = null
                    selectedFootballMatch != null -> {
                        selectedFootballMatch = null
                        footballMatchDetail = null
                    }
                    currentTab != AndroidTab.HOME -> currentTab = AndroidTab.HOME
                    else -> { /* Stay anchored on Default TV Home Launcher */ }
                }
            }

            fun rescanLocalMedia() {
                scope.launch {
                    val scannedAudio = withContext(Dispatchers.IO) { MediaScanner.scanAudio(applicationContext) }
                    val scannedVideos = withContext(Dispatchers.IO) { MediaScanner.scanVideos(applicationContext) }
                    val scannedApps = withContext(Dispatchers.IO) { InstalledAppsRepository.loadInstalledApps(applicationContext) }
                    audioTracks = scannedAudio
                    videos = scannedVideos
                    installedApps = scannedApps
                }
            }

            fun loadRadio(cat: String) {
                radioCategory = cat
                scope.launch {
                    radioLoading = true
                    radioStations = NetworkRepository.fetchRadioStations(cat)
                    radioLoading = false
                }
            }

            fun loadIptvCats(src: IptvSource, refresh: Boolean = false) {
                iptvSource = src
                iptvSelectedCat = null
                iptvItems = emptyList()
                scope.launch {
                    iptvLoading = true
                    val cats = NetworkRepository.fetchIptvCategories(src, userIptvPlaylists, refresh)
                    iptvCategories = cats
                    if (cats.isNotEmpty()) {
                        val firstCat = cats.first()
                        iptvSelectedCat = firstCat
                        val loaded = NetworkRepository.fetchIptvItems(src, firstCat.id, userIptvPlaylists)
                        iptvItems = loaded
                        if (src == IptvSource.CANAIS && loaded.isNotEmpty()) {
                            quickIptvChannels = loaded.take(30)
                        }
                    }
                    iptvLoading = false
                }
            }

            fun loadFootball(silent: Boolean = false) {
                scope.launch {
                    if (!silent) footballLoading = true
                    footballMatches = NetworkRepository.fetchFootballMatches()
                    if (!silent) footballLoading = false
                }
            }

            fun openFootballMatch(match: FootballMatch) {
                currentTab = AndroidTab.FOOTBALL
                selectedFootballMatch = match
                footballMatchDetail = null
                scope.launch {
                    footballDetailLoading = true
                    footballMatchDetail = NetworkRepository.fetchFootballMatchDetail(match)
                    footballDetailLoading = false
                }
            }

            fun openLiveSportsIptv() {
                if (!noticeAccepted) {
                    noticeTarget = AndroidTab.IPTV
                    return
                }
                currentTab = AndroidTab.IPTV
                iptvSource = IptvSource.CANAIS
                scope.launch {
                    iptvLoading = true
                    val cats = NetworkRepository.fetchIptvCategories(IptvSource.CANAIS, userIptvPlaylists, false)
                    iptvCategories = cats
                    val sportsCat = cats.firstOrNull {
                        it.name.contains("Esport", ignoreCase = true) ||
                            it.id.contains("Esport", ignoreCase = true)
                    } ?: cats.firstOrNull()
                    iptvSelectedCat = sportsCat
                    if (sportsCat != null) {
                        iptvItems = NetworkRepository.fetchIptvItems(IptvSource.CANAIS, sportsCat.id, userIptvPlaylists)
                    }
                    iptvLoading = false
                }
            }

            onPermissionRefresh = { rescanLocalMedia() }

            LaunchedEffect(Unit) {
                rescanLocalMedia()
                loadFootball()
                loadRadio(radioCategory)
                launch {
                    weatherSummary = NetworkRepository.fetchLocalWeatherSummary()
                }
                launch {
                    newsHeadlines = NetworkRepository.fetchNewsHeadlines()
                }
                launch {
                    val previewChannels = NetworkRepository.fetchIptvItems(IptvSource.CANAIS, "all", userIptvPlaylists)
                    if (previewChannels.isNotEmpty()) {
                        quickIptvChannels = previewChannels.take(30)
                    }
                    // Warm EPG asynchronously in background so channel loading is instant
                    if (NetworkRepository.warmEpgIndex()) {
                        if (quickIptvChannels.isNotEmpty()) {
                            quickIptvChannels = NetworkRepository.attachCachedEpg(quickIptvChannels)
                        }
                        if (iptvItems.isNotEmpty()) {
                            iptvItems = NetworkRepository.attachCachedEpg(iptvItems)
                        }
                    }
                }
                if (updateRepo.isNotBlank()) {
                    checkUpdatesNow(updateRepo, autoInstallIfAvailable = autoUpdateEnabled)
                }
            }

            // Periodic background auto-update check every 30 minutes
            LaunchedEffect(updateRepo, autoUpdateEnabled) {
                if (updateRepo.isBlank() || !autoUpdateEnabled) return@LaunchedEffect
                while (true) {
                    delay(30L * 60L * 1000L)
                    checkUpdatesNow(updateRepo, autoInstallIfAvailable = true)
                }
            }

            // Live 45s auto-refresh while on Placar da Bola screen
            LaunchedEffect(currentTab, selectedFootballMatch?.id) {
                if (currentTab != AndroidTab.FOOTBALL) return@LaunchedEffect
                while (true) {
                    delay(45_000L)
                    loadFootball(silent = true)
                    selectedFootballMatch?.let { activeMatch ->
                        val updated = NetworkRepository.fetchFootballMatchDetail(activeMatch)
                        if (updated != null) footballMatchDetail = updated
                    }
                }
            }

            LaunchedEffect(Unit) {
                while (true) {
                    engine.syncProgress()
                    delay(450L)
                }
            }

            fun translateDpForCloud(dpKey: String, value: Any): Pair<String, Any> {
                return when (dpKey) {
                    "22" -> "bright_value_v2" to value
                    "23" -> "temp_value_v2" to value
                    "21" -> "work_mode" to value
                    "24" -> {
                        // Convert 12-char HSV hex string to JSON object string for cloud colour_data_v2
                        val hex = value.toString()
                        if (hex.length == 12) {
                            val h = hex.substring(0, 4).toIntOrNull(16) ?: 0
                            val s = hex.substring(4, 8).toIntOrNull(16) ?: 1000
                            val v = hex.substring(8, 12).toIntOrNull(16) ?: 900
                            "colour_data_v2" to "{\"h\":$h,\"s\":$s,\"v\":$v}"
                        } else {
                            "colour_data_v2" to value
                        }
                    }
                    "9" -> "countdown_1" to value
                    else -> dpKey to value
                }
            }

            fun scanSmartDevices() {
                if (smartScanning) return
                scope.launch {
                    smartScanning = true
                    var workingList = smartDevices
                    var cloudCount = 0
                    var cloudErr: String? = null
                    if (smartQrSession != null) {
                        smartStatusMessage = "Sincronizando dispositivos Smart Life na nuvem..."
                        val (cloudDevs, err) = TuyaQrAuthManager.fetchCloudDevices(this@MainActivity)
                        cloudErr = err
                        if (cloudDevs.isNotEmpty()) {
                            cloudCount = cloudDevs.size
                            workingList = TuyaSmartManager.mergeCloudDevices(this@MainActivity, cloudDevs, workingList)
                            smartDevices = workingList
                        }
                    }
                    smartStatusMessage = "Varrendo rede Wi-Fi (UDP 6666/6667)..."
                    val (updated, lanCount) = TuyaSmartManager.discoverLanDevices(this@MainActivity, workingList)
                    smartDevices = updated
                    smartScanning = false
                    smartStatusMessage = when {
                        cloudCount > 0 -> "$cloudCount dispositivo(s) Smart Life sincronizado(s) (${lanCount} no Wi-Fi local)."
                        lanCount > 0 -> "$lanCount dispositivo(s) Tuya identificado(s) na rede Wi-Fi."
                        !cloudErr.isNullOrBlank() -> cloudErr
                        updated.isNotEmpty() -> "${updated.size} dispositivo(s) prontos."
                        else -> "Conecte pelo QR Code do Smart Life ou escaneie sua rede Wi-Fi."
                    }
                }
            }

            fun navigateTab(tab: AndroidTab) {
                if ((tab == AndroidTab.IPTV || tab == AndroidTab.RADIO) && !noticeAccepted) {
                    noticeTarget = tab
                    return
                }
                if (tab != AndroidTab.FOOTBALL) {
                    selectedFootballMatch = null
                }
                currentTab = tab
                if (tab == AndroidTab.RADIO && radioStations.isEmpty()) loadRadio(radioCategory)
                if (tab == AndroidTab.IPTV && iptvCategories.isEmpty()) loadIptvCats(iptvSource)
                if (tab == AndroidTab.FOOTBALL && footballMatches.isEmpty()) loadFootball()
                if (tab == AndroidTab.SMARTHOME && smartDevices.isEmpty()) scanSmartDevices()
            }

            val palette = KPLAYER_THEMES[themeIndex]
            val wallpaper = TV_WALLPAPERS[wallpaperIndex]

            KPlayerAndroidTheme(palette = palette) {
                val rootModifier = if (launcherStatus.isLauncherModeActive) {
                    Modifier
                        .fillMaxSize()
                        .background(palette.bg)
                } else {
                    Modifier
                        .fillMaxSize()
                        .background(palette.bg)
                        .safeDrawingPadding()
                }

                BoxWithConstraints(modifier = rootModifier) {
                    val isWide = maxWidth >= 560.dp
                    val gridColumns = when {
                        maxWidth >= 960.dp -> 4
                        maxWidth >= 680.dp -> 3
                        maxWidth >= 480.dp -> 2
                        else -> 1
                    }

                    // Ambient 4K Wallpaper Backdrop behind the TV OS Launcher Shell
                    TvAmbientWallpaperBackdrop(
                        palette = palette,
                        wallpaper = wallpaper,
                        bgDimming = flixSettings.bgDimming,
                    )

                    when {
                        playback.activeVideo != null -> {
                            VideoAndIptvPlayerOverlay(
                                palette = palette,
                                title = playback.activeVideo?.title ?: "Vídeo",
                                exoPlayer = engine.exoPlayer,
                                videoFit = playback.videoFit,
                                errorMessage = playback.errorMessage,
                                onCycleFit = { engine.cycleVideoFit() },
                                onClose = { engine.clearVideoOverlay() },
                            )
                        }

                        playback.activeIptv != null && (iptvFullscreen || currentTab != AndroidTab.IPTV) -> {
                            VideoAndIptvPlayerOverlay(
                                palette = palette,
                                title = playback.activeIptv?.name ?: "IPTV",
                                exoPlayer = engine.exoPlayer,
                                activeChannel = playback.activeIptv,
                                channels = playback.iptvQueue.ifEmpty { quickIptvChannels },
                                videoFit = playback.videoFit,
                                errorMessage = playback.errorMessage,
                                onCycleFit = { engine.cycleVideoFit() },
                                onReconnect = { engine.reconnectActiveIptv() },
                                onStepChannel = { delta ->
                                    engine.stepIptvChannel(delta)?.let { ch ->
                                        recordRecent(
                                            RecentMediaItem(
                                                id = ch.id,
                                                kind = "iptv",
                                                title = ch.name,
                                                subtitle = ch.epgNow?.title ?: ch.group.ifBlank { "TV ao Vivo" },
                                                url = ch.url,
                                                logo = ch.logo,
                                            ),
                                        )
                                    }
                                },
                                onSelectChannel = { ch ->
                                    playIptvAndRecord(ch, playback.iptvQueue.ifEmpty { quickIptvChannels }, openFullscreen = true)
                                },
                                onClose = {
                                    if (currentTab == AndroidTab.IPTV) {
                                        iptvFullscreen = false
                                    } else {
                                        engine.clearVideoOverlay()
                                    }
                                },
                            )
                        }

                        showSettings -> {
                            SettingsAndTermsSheet(
                                palette = palette,
                                themeIndex = themeIndex,
                                wallpaperIndex = wallpaperIndex,
                                isWide = isWide,
                                launcherStatus = launcherStatus,
                                autoStartOnBoot = autoStartOnBoot,
                                canDrawOverlays = canDrawOverlaysState,
                                hasParentalPin = parentalPinHash.isNotBlank(),
                                updateInfo = updateInfo,
                                updateRepo = updateRepo,
                                updateChecking = updateChecking,
                                updateDownloading = updateDownloading,
                                updateDownloadProgress = updateDownloadProgress,
                                updateStatusMessage = updateStatusMessage,
                                autoUpdateEnabled = autoUpdateEnabled,
                                onToggleAutoUpdate = { enabled ->
                                    autoUpdateEnabled = enabled
                                    prefs.edit().putBoolean("auto_update_enabled", enabled).apply()
                                    if (enabled && updateRepo.isNotBlank()) {
                                        checkUpdatesNow(updateRepo, autoInstallIfAvailable = true)
                                    }
                                },
                                onSelectTheme = { idx ->
                                    themeIndex = idx
                                    prefs.edit().putInt("theme_index", idx).apply()
                                },
                                onSelectWallpaper = { idx ->
                                    wallpaperIndex = idx.coerceIn(0, TV_WALLPAPERS.lastIndex)
                                    prefs.edit().putInt("wallpaper_index", wallpaperIndex).apply()
                                },
                                onRequestDefaultLauncher = { requestSetAsDefaultHomeLauncher() },
                                onToggleForceImmersive = { enabled ->
                                    forceImmersiveState = enabled
                                    prefs.edit().putBoolean("force_immersive_launcher", enabled).apply()
                                    refreshLauncherStatus(intent)
                                },
                                onToggleAutoStartOnBoot = { enabled ->
                                    autoStartOnBoot = enabled
                                    BootCompletedReceiver.setAutoStartEnabled(this@MainActivity, enabled)
                                },
                                onRequestOverlayPermission = {
                                    BootCompletedReceiver.openOverlayPermissionSettings(this@MainActivity)
                                },
                                onSetParentalPin = { pin ->
                                    val hashed = hashPin(pin)
                                    parentalPinHash = hashed
                                    privateListUnlocked = false
                                    prefs.edit().putString("parental_pin_hash", hashed).apply()
                                },
                                onClearParentalPin = {
                                    parentalPinHash = ""
                                    privateListUnlocked = true
                                    prefs.edit().remove("parental_pin_hash").apply()
                                },
                                onSaveUpdateRepo = { raw ->
                                    val clean = AutoUpdater.sanitizeRepoSlug(raw)
                                    if (clean.isNotBlank()) {
                                        updateRepo = clean
                                        prefs.edit().putString("update_repo", clean).apply()
                                        checkUpdatesNow(clean)
                                    } else {
                                        updateStatusMessage = "Formato inválido. Use usuario/repositorio."
                                    }
                                },
                                onCheckUpdates = { checkUpdatesNow() },
                                onDownloadAndInstallUpdate = { startApkDownloadAndInstall() },
                                flixSettings = flixSettings,
                                backupStatus = backupStatusMessage,
                                onUpdateFlixSettings = { updated ->
                                    flixSettings = updated
                                    FlixLauncherPrefs.save(this@MainActivity, updated)
                                },
                                onExportBackup = {
                                    backupStatusMessage = FlixLauncherPrefs.exportBackup(this@MainActivity, flixSettings)
                                },
                                onRestoreBackup = {
                                    val (restored, msg) = FlixLauncherPrefs.restoreLatestBackup(this@MainActivity)
                                    if (restored != null) {
                                        flixSettings = restored
                                    }
                                    backupStatusMessage = msg
                                },
                                onOpenScenery = {
                                    showSettings = false
                                    showAmbientScenery = true
                                },
                                onClose = { showSettings = false },
                            )
                        }

                        noticeTarget != null -> {
                            val pending = noticeTarget!!
                            TransparencyNoticeScreen(
                                palette = palette,
                                targetLabel = if (pending == AndroidTab.IPTV) "IPTV — Fontes Abertas" else "Rádio Online — Fontes Abertas",
                                onContinue = {
                                    noticeAccepted = true
                                    prefs.edit().putBoolean("transparency_accepted", true).apply()
                                    noticeTarget = null
                                    navigateTab(pending)
                                },
                                onOpenTerms = { showSettings = true },
                                onBack = { noticeTarget = null },
                            )
                        }

                        showNowPlaying -> {
                            val activeId = playback.activeTrack?.id ?: playback.activeRadio?.id.orEmpty()
                            FullNowPlayingSheet(
                                palette = palette,
                                playback = playback,
                                isFavorite = favorites.contains(activeId),
                                isWide = isWide,
                                availableHeightDp = maxHeight.value.toInt(),
                                onClose = { showNowPlaying = false },
                                onToggleFavorite = {
                                    if (activeId.isNotBlank()) {
                                        favorites = if (favorites.contains(activeId)) favorites - activeId else favorites + activeId
                                    }
                                },
                                onTogglePlay = { engine.togglePlayPause() },
                                onPrev = { engine.stepTrack(-1) },
                                onNext = { engine.stepTrack(1) },
                                onSeek = { engine.seekTo(it) },
                                onCycleRepeat = { engine.cycleRepeat() },
                                onToggleShuffle = { engine.toggleShuffle() },
                                onSelectEq = { engine.applyEqualizer(it) },
                                onSelectSleep = { engine.setSleepMinutes(it) },
                            )
                        }

                        else -> {
                            Column(modifier = Modifier.fillMaxSize()) {
                                // Clean Single-Row 3-Zone Top TV OS Launcher Bar (Search, Weather, Network, USB, Update, Clock, Settings)
                                TvTopLauncherBar(
                                    palette = palette,
                                    currentTab = currentTab,
                                    updateAvailable = updateInfo?.updateAvailable == true,
                                    latestVersion = updateInfo?.latestVersion ?: BuildConfig.VERSION_NAME,
                                    weather = weatherSummary,
                                    hardwareStatus = hardwareStatus,
                                    onSelectTab = ::navigateTab,
                                    onOpenSearch = {
                                        searchInitialQuery = ""
                                        showGlobalSearch = true
                                    },
                                    onOpenUsbMedia = {
                                        rescanLocalMedia()
                                        navigateTab(AndroidTab.MUSIC)
                                    },
                                    onOpenSettings = { showSettings = true },
                                )

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .fillMaxWidth(),
                                ) {
                                    when (currentTab) {
                                        AndroidTab.HOME -> TvLauncherHomeScreen(
                                            palette = palette,
                                            wallpaper = wallpaper,
                                            playback = playback,
                                            audioTracks = audioTracks,
                                            videos = videos,
                                            matches = footballMatches,
                                            newsHeadlines = newsHeadlines,
                                            favoriteTeam = favoriteTeam,
                                            quickRadios = radioStations,
                                            quickChannels = iptvItems.ifEmpty { quickIptvChannels },
                                            installedApps = installedApps,
                                            pinnedAppPackages = pinnedAppPackages,
                                            recentHistory = recentHistory,
                                            weather = weatherSummary,
                                            hardwareStatus = hardwareStatus,
                                            launcherStatus = launcherStatus,
                                            updateInfo = updateInfo,
                                            isWide = isWide,
                                            onOpenTab = ::navigateTab,
                                            onOpenMatch = ::openFootballMatch,
                                            onSelectFavoriteTeam = { club ->
                                                favoriteTeam = club
                                                prefs.edit().putString("favorite_team", club).apply()
                                            },
                                            onOpenVideos = {
                                                videos.firstOrNull()?.let { playVideoAndRecord(it) }
                                            },
                                            onOpenSearch = {
                                                searchInitialQuery = ""
                                                showGlobalSearch = true
                                            },
                                            onOpenSettings = { showSettings = true },
                                            onOpenNowPlaying = { showNowPlaying = true },
                                            onTogglePlayPause = { engine.togglePlayPause() },
                                            onPlayChannel = { ch -> playIptvAndRecord(ch) },
                                            onPlayRadio = { st -> playRadioAndRecord(st) },
                                            onResumeRecent = ::resumeRecentItem,
                                            onLaunchApp = { pkg ->
                                                InstalledAppsRepository.launchPackage(this@MainActivity, pkg)
                                            },
                                            onRequestDefaultLauncher = { requestSetAsDefaultHomeLauncher() },
                                            onCycleWallpaper = {
                                                wallpaperIndex = (wallpaperIndex + 1) % TV_WALLPAPERS.size
                                                prefs.edit().putInt("wallpaper_index", wallpaperIndex).apply()
                                            },
                                            flixSettings = flixSettings,
                                            onOpenScenery = { showAmbientScenery = true },
                                            smartDevices = smartDevices,
                                            homeSmartPins = homeSmartPins,
                                            homeSmartCustomized = homeSmartCustomized,
                                            smartBusyDeviceId = smartBusyDeviceId,
                                            updateDownloading = updateDownloading,
                                            updateDownloadProgress = updateDownloadProgress,
                                            onToggleSmartDevice = { dev, nextOn ->
                                                scope.launch {
                                                    smartBusyDeviceId = dev.id
                                                    val dpKey = dev.powerDp.ifBlank { if (dev.fromCloud) "switch_1" else "1" }
                                                    val res = if (smartQrSession != null && dev.fromCloud) {
                                                        TuyaQrAuthManager.sendCloudCommands(
                                                            this@MainActivity,
                                                            dev.id,
                                                            listOf(dpKey to nextOn),
                                                        )
                                                    } else {
                                                        TuyaSmartManager.sendLanControlV33(dev, mapOf(dpKey to nextOn))
                                                    }
                                                    smartStatusMessage = res.message
                                                    if (res.ok) {
                                                        val updated = smartDevices.map {
                                                            if (it.id == dev.id) it.copy(isOn = nextOn, online = true) else it
                                                        }
                                                        smartDevices = updated
                                                        TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                    }
                                                    smartBusyDeviceId = null
                                                }
                                            },
                                            onToggleHomeSmartPin = ::toggleHomeSmartPin,
                                            onBulkSmartOff = {
                                                scope.launch {
                                                    val targets = smartDevices.filter { it.online && it.isOn }
                                                    var okCount = 0
                                                    targets.forEach { dev ->
                                                        val dpKey = dev.powerDp.ifBlank { if (dev.fromCloud) "switch_1" else "1" }
                                                        val res = if (smartQrSession != null && dev.fromCloud) {
                                                            TuyaQrAuthManager.sendCloudCommands(
                                                                this@MainActivity,
                                                                dev.id,
                                                                listOf(dpKey to false),
                                                            )
                                                        } else {
                                                            TuyaSmartManager.sendLanControlV33(dev, mapOf(dpKey to false))
                                                        }
                                                        if (res.ok) okCount++
                                                    }
                                                    if (okCount > 0) {
                                                        val updated = smartDevices.map { d ->
                                                            if (targets.any { it.id == d.id }) d.copy(isOn = false) else d
                                                        }
                                                        smartDevices = updated
                                                        TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                    }
                                                }
                                            },
                                            onRefreshSmartDevices = ::scanSmartDevices,
                                            onInstallUpdateNow = { startApkDownloadAndInstall() },
                                        )

                                        AndroidTab.MUSIC -> MusicLibraryPortraitScreen(
                                            palette = palette,
                                            tracks = audioTracks,
                                            favorites = favorites,
                                            playback = playback,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            onPlayTrack = { t, q -> playTrackAndRecord(t, q) },
                                            onRescan = ::rescanLocalMedia,
                                            onOpenNowPlaying = { showNowPlaying = true },
                                        )

                                        AndroidTab.IPTV -> IptvPortraitScreen(
                                            palette = palette,
                                            source = iptvSource,
                                            categories = iptvCategories,
                                            items = iptvItems,
                                            selectedCategory = iptvSelectedCat,
                                            loading = iptvLoading,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            privateListLocked = parentalPinHash.isNotBlank() && !privateListUnlocked,
                                            exoPlayer = engine.exoPlayer,
                                            activeChannel = playback.activeIptv,
                                            playerErrorMessage = playback.errorMessage,
                                            onUnlockPrivateList = { attempt ->
                                                val ok = hashPin(attempt) == parentalPinHash
                                                if (ok) privateListUnlocked = true
                                                ok
                                            },
                                            onSelectSource = { loadIptvCats(it) },
                                            onSelectCategory = { cat ->
                                                iptvSelectedCat = cat
                                                scope.launch {
                                                    iptvLoading = true
                                                    iptvItems = NetworkRepository.fetchIptvItems(iptvSource, cat.id, userIptvPlaylists)
                                                    iptvLoading = false
                                                }
                                            },
                                            onBackToCategories = {
                                                iptvSelectedCat = null
                                                iptvItems = emptyList()
                                            },
                                            onPlayChannel = { ch ->
                                                playIptvAndRecord(ch, iptvItems, openFullscreen = false)
                                            },
                                            onExpandFullscreen = { ch ->
                                                val alreadyActive = playback.activeIptv?.id == ch.id ||
                                                    (playback.activeIptv?.name == ch.name && playback.activeIptv?.url == ch.url)
                                                if (alreadyActive) {
                                                    iptvFullscreen = true
                                                } else {
                                                    playIptvAndRecord(ch, iptvItems, openFullscreen = true)
                                                }
                                            },
                                            onReconnect = { engine.reconnectActiveIptv() },
                                            onAddUserUrl = { url ->
                                                scope.launch {
                                                    iptvLoading = true
                                                    val parsed = NetworkRepository.fetchUserPlaylistFromUrl(url)
                                                    if (parsed.isNotEmpty()) {
                                                        userIptvPlaylists["Minha Lista (${parsed.size})"] = parsed
                                                        loadIptvCats(IptvSource.USUARIO)
                                                    }
                                                    iptvLoading = false
                                                }
                                            },
                                            onRefresh = { loadIptvCats(iptvSource, refresh = true) },
                                        )

                                        AndroidTab.RADIO -> RadioPortraitScreen(
                                            palette = palette,
                                            selectedCategory = radioCategory,
                                            stations = radioStations,
                                            activeStation = playback.activeRadio,
                                            loading = radioLoading,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            onSelectCategory = ::loadRadio,
                                            onPlayStation = { st -> playRadioAndRecord(st) },
                                            onRefresh = { loadRadio(radioCategory) },
                                        )

                                        AndroidTab.FOOTBALL -> FootballPortraitScreen(
                                            palette = palette,
                                            matches = footballMatches,
                                            loading = footballLoading,
                                            favoriteTeam = favoriteTeam,
                                            selectedMatch = selectedFootballMatch,
                                            matchDetail = footballMatchDetail,
                                            detailLoading = footballDetailLoading,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            onSelectFavoriteTeam = { club ->
                                                favoriteTeam = club
                                                prefs.edit().putString("favorite_team", club).apply()
                                            },
                                            onSelectMatch = ::openFootballMatch,
                                            onCloseMatchDetail = {
                                                selectedFootballMatch = null
                                                footballMatchDetail = null
                                            },
                                            onRefreshMatchDetail = {
                                                selectedFootballMatch?.let { openFootballMatch(it) }
                                            },
                                            onOpenLiveSports = ::openLiveSportsIptv,
                                            onRefresh = { loadFootball(silent = false) },
                                        )

                                        AndroidTab.SMARTHOME -> TvSmartHomeScreen(
                                            palette = palette,
                                            devices = smartDevices,
                                            qrSession = smartQrSession,
                                            scanning = smartScanning,
                                            busyDeviceId = smartBusyDeviceId,
                                            statusMessage = smartStatusMessage,
                                            isWide = isWide,
                                            homePinnedIds = if (homeSmartCustomized) {
                                                homeSmartPins
                                            } else {
                                                smartDevices.take(4).map { it.id }.toSet()
                                            },
                                            onToggleHomePin = ::toggleHomeSmartPin,
                                            onScanNetwork = ::scanSmartDevices,
                                            onQrLoginSuccess = { session ->
                                                smartQrSession = session
                                                smartStatusMessage = "Conta Smart Life conectada! Sincronizando dispositivos..."
                                                scanSmartDevices()
                                            },
                                            onQrLogout = {
                                                scope.launch {
                                                    TuyaQrAuthManager.logout(this@MainActivity)
                                                    smartQrSession = null
                                                    val lanOnly = smartDevices.filterNot { it.fromCloud }
                                                    smartDevices = lanOnly
                                                    TuyaSmartManager.saveDevices(this@MainActivity, lanOnly)
                                                    smartStatusMessage = "Conta Smart Life desconectada."
                                                }
                                            },
                                            onTogglePower = { dev, nextOn ->
                                                scope.launch {
                                                    smartBusyDeviceId = dev.id
                                                    val dpKey = dev.powerDp.ifBlank { if (dev.fromCloud) "switch_1" else "1" }
                                                    val res = if (smartQrSession != null && dev.fromCloud) {
                                                        TuyaQrAuthManager.sendCloudCommands(
                                                            this@MainActivity,
                                                            dev.id,
                                                            listOf(dpKey to nextOn),
                                                        )
                                                    } else {
                                                        TuyaSmartManager.sendLanControlV33(dev, mapOf(dpKey to nextOn))
                                                    }
                                                    smartStatusMessage = res.message
                                                    if (res.ok) {
                                                        val updated = smartDevices.map {
                                                            if (it.id == dev.id) it.copy(isOn = nextOn, online = true) else it
                                                        }
                                                        smartDevices = updated
                                                        TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                    }
                                                    smartBusyDeviceId = null
                                                }
                                            },
                                            onBulkPowerOff = { lightsOnly ->
                                                scope.launch {
                                                    val targets = if (lightsOnly) {
                                                        smartDevices.filter {
                                                            it.category in setOf("dj", "dd", "fwd", "xdd", "dc", "kg")
                                                        }
                                                    } else {
                                                        smartDevices
                                                    }
                                                    if (targets.isEmpty()) {
                                                        smartStatusMessage = "Nenhum dispositivo compatível para desligar."
                                                        return@launch
                                                    }
                                                    var okCount = 0
                                                    val offIds = mutableSetOf<String>()
                                                    for (dev in targets) {
                                                        smartBusyDeviceId = dev.id
                                                        val dpKey = dev.powerDp.ifBlank { if (dev.fromCloud) "switch_1" else "1" }
                                                        val res = if (smartQrSession != null && dev.fromCloud) {
                                                            TuyaQrAuthManager.sendCloudCommands(
                                                                this@MainActivity,
                                                                dev.id,
                                                                listOf(dpKey to false),
                                                            )
                                                        } else {
                                                            TuyaSmartManager.sendLanControlV33(dev, mapOf(dpKey to false))
                                                        }
                                                        if (res.ok) {
                                                            okCount++
                                                            offIds.add(dev.id)
                                                        }
                                                    }
                                                    if (offIds.isNotEmpty()) {
                                                        val updated = smartDevices.map {
                                                            if (offIds.contains(it.id)) it.copy(isOn = false) else it
                                                        }
                                                        smartDevices = updated
                                                        TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                    }
                                                    smartBusyDeviceId = null
                                                    smartStatusMessage = if (okCount > 0) {
                                                        "$okCount de ${targets.size} dispositivo(s) desligado(s)."
                                                    } else {
                                                        "Conecte via QR Code Smart Life ou configure a Local Key para desligar em lote."
                                                    }
                                                }
                                            },
                                            onSendDps = { dev, dps, summary ->
                                                scope.launch {
                                                    smartBusyDeviceId = dev.id
                                                    val res = if (smartQrSession != null && dev.fromCloud) {
                                                        val cloudCmds = dps.map { (k, v) -> translateDpForCloud(k, v) }
                                                        TuyaQrAuthManager.sendCloudCommands(this@MainActivity, dev.id, cloudCmds)
                                                    } else {
                                                        TuyaSmartManager.sendLanControlV33(dev, dps)
                                                    }
                                                    smartStatusMessage = if (res.ok) "${dev.name}: $summary" else res.message
                                                    smartBusyDeviceId = null
                                                }
                                            },
                                            onSaveDeviceConfig = { updatedDev ->
                                                val updated = smartDevices.map {
                                                    if (it.id == updatedDev.id) updatedDev else it
                                                }
                                                smartDevices = updated
                                                TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                smartStatusMessage = "Configuração de ${updatedDev.name} salva."
                                            },
                                            onAddManualDevice = { id, name, ip, localKey, category ->
                                                val newDev = TuyaSmartDevice(
                                                    id = id,
                                                    name = name,
                                                    ip = ip,
                                                    category = category,
                                                    powerDp = if (category == "dj") "20" else "1",
                                                    localKey = localKey,
                                                    online = true,
                                                )
                                                val updated = listOf(newDev) + smartDevices.filterNot { it.id == id }
                                                smartDevices = updated
                                                TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                smartStatusMessage = "$name adicionado ($ip)."
                                            },
                                            onDeleteDevice = { delId ->
                                                val updated = smartDevices.filterNot { it.id == delId }
                                                smartDevices = updated
                                                TuyaSmartManager.saveDevices(this@MainActivity, updated)
                                                smartStatusMessage = "Dispositivo removido da lista."
                                            },
                                        )

                                        AndroidTab.APPS -> TvAppsGridScreen(
                                            palette = palette,
                                            installedApps = installedApps,
                                            pinnedAppPackages = pinnedAppPackages,
                                            launcherStatus = launcherStatus,
                                            gridColumns = gridColumns,
                                            onTogglePinApp = ::togglePinApp,
                                            onLaunchApp = { pkg ->
                                                InstalledAppsRepository.launchPackage(this@MainActivity, pkg)
                                            },
                                            onRequestDefaultLauncher = { requestSetAsDefaultHomeLauncher() },
                                        )
                                    }

                                    // Compact Persistent Now Playing Strip when outside Home
                                    val miniTitle = playback.activeTrack?.title ?: playback.activeRadio?.name
                                    val miniSub = playback.activeTrack?.artist ?: playback.activeRadio?.country
                                    if (miniTitle != null && currentTab != AndroidTab.HOME) {
                                        Row(
                                            modifier = Modifier
                                                .align(Alignment.BottomCenter)
                                                .widthIn(max = 640.dp)
                                                .fillMaxWidth()
                                                .padding(horizontal = 16.dp, vertical = 12.dp)
                                                .clip(RoundedCornerShape(16.dp))
                                                .background(palette.elevated.copy(alpha = 0.96f))
                                                .clickable { showNowPlaying = true }
                                                .padding(horizontal = 14.dp, vertical = 10.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                        ) {
                                            VinylEmblem(
                                                palette = palette,
                                                sizeDp = 38,
                                                artUri = playback.activeTrack?.artUri,
                                            )
                                            Spacer(Modifier.width(10.dp))
                                            Column(modifier = Modifier.weight(1f)) {
                                                Text(miniTitle, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                                Text(miniSub.orEmpty(), color = palette.muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                            }
                                            IconButton(onClick = { engine.togglePlayPause() }, modifier = Modifier.size(44.dp)) {
                                                Icon(
                                                    if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                                    contentDescription = "Tocar/Pausar",
                                                    tint = palette.accent,
                                                )
                                            }
                                        }
                                    }
                                }

                                // Minimalist layout: bottom news ticker omitted
                            }
                        }
                    }

                    // Unified Global Search & Voice Overlay
                    if (showGlobalSearch) {
                        TvGlobalSearchOverlay(
                            palette = palette,
                            initialQuery = searchInitialQuery,
                            channels = (iptvItems + quickIptvChannels).distinctBy { it.id },
                            radios = radioStations,
                            tracks = audioTracks,
                            videos = videos,
                            apps = installedApps,
                            onStartVoiceSearch = { launchVoiceSearch() },
                            onPlayChannel = { ch -> playIptvAndRecord(ch) },
                            onPlayRadio = { st -> playRadioAndRecord(st) },
                            onPlayTrack = { t -> playTrackAndRecord(t, audioTracks) },
                            onPlayVideo = { v -> playVideoAndRecord(v) },
                            onLaunchApp = { pkg ->
                                InstalledAppsRepository.launchPackage(this@MainActivity, pkg)
                            },
                            onClose = { showGlobalSearch = false },
                        )
                    }

                    // Flix Launcher Full-Screen Ambient Scenery Overlay
                    if (showAmbientScenery) {
                        FlixAmbientSceneryOverlay(
                            settings = flixSettings,
                            wallpaper = wallpaper,
                            weather = weatherSummary,
                            onCycleWallpaper = {
                                wallpaperIndex = (wallpaperIndex + 1) % TV_WALLPAPERS.size
                                prefs.edit().putInt("wallpaper_index", wallpaperIndex).apply()
                            },
                            onDismiss = { showAmbientScenery = false },
                        )
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        canDrawOverlaysState = BootCompletedReceiver.canStartFromBootBackground(this)
        refreshLauncherStatus(intent)
        refreshHardwareStatus()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        refreshLauncherStatus(intent)
        if (DefaultLauncherManager.isHomeLaunchIntent(intent)) {
            onHomeKeyPressed?.invoke()
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            DefaultLauncherManager.applySystemBarsForLauncherMode(
                window = window,
                launcherModeActive = launcherStatusState.isLauncherModeActive,
            )
        }
    }

    override fun onDestroy() {
        SystemStatusMonitor.unregisterNetworkCallback(this, networkCallback)
        usbReceiver?.let { runCatching { unregisterReceiver(it) } }
        engine.release()
        super.onDestroy()
    }
}
