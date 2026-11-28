package io.kplayer.android

import android.Manifest
import android.content.Intent
import android.os.Build
import android.os.Bundle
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
import io.kplayer.android.data.FootballMatch
import io.kplayer.android.data.InstalledAppsRepository
import io.kplayer.android.data.InstalledTvApp
import io.kplayer.android.data.IptvCategory
import io.kplayer.android.data.IptvChannel
import io.kplayer.android.data.IptvSource
import io.kplayer.android.data.MediaScanner
import io.kplayer.android.data.NetworkRepository
import io.kplayer.android.data.RadioStation
import io.kplayer.android.data.VideoItem
import io.kplayer.android.launcher.DefaultLauncherManager
import io.kplayer.android.launcher.LauncherStatus
import io.kplayer.android.player.KPlayerEngine
import io.kplayer.android.theme.KPLAYER_THEMES
import io.kplayer.android.theme.KPlayerAndroidTheme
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
import io.kplayer.android.ui.TvLauncherHomeScreen
import io.kplayer.android.ui.TvTopLauncherBar
import io.kplayer.android.ui.VideoAndIptvPlayerOverlay
import io.kplayer.android.ui.VinylEmblem
import io.kplayer.android.updater.ApkDownloadResult
import io.kplayer.android.updater.AutoUpdater
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    private lateinit var engine: KPlayerEngine
    private var onPermissionRefresh: (() -> Unit)? = null
    private var onHomeKeyPressed: (() -> Unit)? = null

    private var launcherStatusState by mutableStateOf(LauncherStatus())
    private var forceImmersiveState by mutableStateOf(false)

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

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        engine = KPlayerEngine(applicationContext)

        val prefs = getSharedPreferences("kplayer_android_prefs", MODE_PRIVATE)
        forceImmersiveState = prefs.getBoolean("force_immersive_launcher", false)
        refreshLauncherStatus(intent)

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

            var themeIndex by remember {
                mutableIntStateOf(prefs.getInt("theme_index", 0).coerceIn(0, KPLAYER_THEMES.lastIndex))
            }
            var wallpaperIndex by remember {
                mutableIntStateOf(prefs.getInt("wallpaper_index", 0).coerceIn(0, TV_WALLPAPERS.lastIndex))
            }
            var currentTab by remember { mutableStateOf(AndroidTab.HOME) }
            var showNowPlaying by remember { mutableStateOf(false) }
            var showSettings by remember { mutableStateOf(false) }
            var noticeTarget by remember { mutableStateOf<AndroidTab?>(null) }
            var noticeAccepted by remember { mutableStateOf(prefs.getBoolean("transparency_accepted", false)) }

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
            var iptvLoading by remember { mutableStateOf(false) }
            val userIptvPlaylists = remember { mutableStateMapOf<String, List<IptvChannel>>() }

            var footballMatches by remember { mutableStateOf<List<FootballMatch>>(emptyList()) }
            var footballLoading by remember { mutableStateOf(false) }

            // Auto-Update State (GitHub Releases & updates/latest.json)
            var updateRepo by remember {
                mutableStateOf(
                    prefs.getString("update_repo", BuildConfig.DEFAULT_UPDATE_REPO).orEmpty(),
                )
            }
            var updateInfo by remember { mutableStateOf<AppUpdateInfo?>(null) }
            var updateChecking by remember { mutableStateOf(false) }
            var updateDownloading by remember { mutableStateOf(false) }
            var updateDownloadProgress by remember { mutableFloatStateOf(0f) }
            var updateStatusMessage by remember { mutableStateOf("") }

            fun checkUpdatesNow(repoOverride: String = updateRepo) {
                scope.launch {
                    updateChecking = true
                    updateStatusMessage = ""
                    val result = AutoUpdater.checkForUpdate(repository = repoOverride)
                    updateInfo = result
                    updateChecking = false
                    if (result.updateAvailable) {
                        updateStatusMessage = "Nova versão v${result.latestVersion} pronta para instalar!"
                    } else if (result.errorMessage.isBlank() && result.repository.isNotBlank()) {
                        updateStatusMessage = "Você já está na versão mais recente (v${result.currentVersion})."
                    }
                }
            }

            fun startApkDownloadAndInstall() {
                val info = updateInfo ?: return
                if (updateDownloading) return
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
                            val launched = AutoUpdater.launchApkInstaller(this@MainActivity, result.apkFile)
                            updateStatusMessage = if (launched) {
                                "Instalador do Android aberto. Confirme para concluir a atualização."
                            } else {
                                "Autorize 'Instalar apps desconhecidos' para o KPlayer TV e toque novamente."
                            }
                        }

                        is ApkDownloadResult.Error -> {
                            updateStatusMessage = result.message
                        }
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

            // Return smoothly to Launcher Home when Home button on the TV remote is pressed
            onHomeKeyPressed = {
                engine.clearVideoOverlay()
                showSettings = false
                showNowPlaying = false
                noticeTarget = null
                currentTab = AndroidTab.HOME
            }

            // Lock Back button to Launcher Home when acting as Default Launcher
            BackHandler(enabled = launcherStatus.isLauncherModeActive) {
                when {
                    playback.activeVideo != null || playback.activeIptv != null -> engine.clearVideoOverlay()
                    showSettings -> showSettings = false
                    showNowPlaying -> showNowPlaying = false
                    noticeTarget != null -> noticeTarget = null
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
                    iptvCategories = NetworkRepository.fetchIptvCategories(src, userIptvPlaylists, refresh)
                    iptvLoading = false
                }
            }

            fun loadFootball() {
                scope.launch {
                    footballLoading = true
                    footballMatches = NetworkRepository.fetchFootballMatches()
                    footballLoading = false
                }
            }

            onPermissionRefresh = { rescanLocalMedia() }

            LaunchedEffect(Unit) {
                rescanLocalMedia()
                loadFootball()
                loadRadio(radioCategory)
                if (updateRepo.isNotBlank()) {
                    checkUpdatesNow(updateRepo)
                }
            }

            LaunchedEffect(Unit) {
                while (true) {
                    engine.syncProgress()
                    delay(450L)
                }
            }

            fun navigateTab(tab: AndroidTab) {
                if ((tab == AndroidTab.IPTV || tab == AndroidTab.RADIO) && !noticeAccepted) {
                    noticeTarget = tab
                    return
                }
                currentTab = tab
                if (tab == AndroidTab.RADIO && radioStations.isEmpty()) loadRadio(radioCategory)
                if (tab == AndroidTab.IPTV && iptvCategories.isEmpty()) loadIptvCats(iptvSource)
                if (tab == AndroidTab.FOOTBALL && footballMatches.isEmpty()) loadFootball()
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
                    TvAmbientWallpaperBackdrop(palette = palette, wallpaper = wallpaper)

                    when {
                        playback.activeVideo != null -> {
                            VideoAndIptvPlayerOverlay(
                                palette = palette,
                                title = playback.activeVideo?.title ?: "Vídeo",
                                exoPlayer = engine.exoPlayer,
                                onClose = { engine.clearVideoOverlay() },
                            )
                        }

                        playback.activeIptv != null -> {
                            VideoAndIptvPlayerOverlay(
                                palette = palette,
                                title = playback.activeIptv?.name ?: "IPTV",
                                exoPlayer = engine.exoPlayer,
                                onClose = { engine.clearVideoOverlay() },
                            )
                        }

                        showSettings -> {
                            SettingsAndTermsSheet(
                                palette = palette,
                                themeIndex = themeIndex,
                                wallpaperIndex = wallpaperIndex,
                                isWide = isWide,
                                launcherStatus = launcherStatus,
                                updateInfo = updateInfo,
                                updateRepo = updateRepo,
                                updateChecking = updateChecking,
                                updateDownloading = updateDownloading,
                                updateDownloadProgress = updateDownloadProgress,
                                updateStatusMessage = updateStatusMessage,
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
                                // Clean Single-Row 3-Zone Top TV OS Launcher Bar (matches Web Viewer)
                                TvTopLauncherBar(
                                    palette = palette,
                                    currentTab = currentTab,
                                    updateAvailable = updateInfo?.updateAvailable == true,
                                    latestVersion = updateInfo?.latestVersion ?: BuildConfig.VERSION_NAME,
                                    onSelectTab = ::navigateTab,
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
                                            quickRadios = radioStations,
                                            quickChannels = iptvItems,
                                            installedApps = installedApps,
                                            launcherStatus = launcherStatus,
                                            updateInfo = updateInfo,
                                            isWide = isWide,
                                            onOpenTab = ::navigateTab,
                                            onOpenVideos = {
                                                videos.firstOrNull()?.let { engine.playVideo(it) }
                                            },
                                            onOpenSettings = { showSettings = true },
                                            onOpenNowPlaying = { showNowPlaying = true },
                                            onTogglePlayPause = { engine.togglePlayPause() },
                                            onPlayChannel = { ch -> engine.playIptv(ch) },
                                            onPlayRadio = { st -> engine.playRadio(st) },
                                            onLaunchApp = { pkg ->
                                                InstalledAppsRepository.launchPackage(this@MainActivity, pkg)
                                            },
                                            onRequestDefaultLauncher = { requestSetAsDefaultHomeLauncher() },
                                            onCycleWallpaper = {
                                                wallpaperIndex = (wallpaperIndex + 1) % TV_WALLPAPERS.size
                                                prefs.edit().putInt("wallpaper_index", wallpaperIndex).apply()
                                            },
                                        )

                                        AndroidTab.MUSIC -> MusicLibraryPortraitScreen(
                                            palette = palette,
                                            tracks = audioTracks,
                                            favorites = favorites,
                                            playback = playback,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            onPlayTrack = { t, q -> engine.playTrack(t, q) },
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
                                            onPlayChannel = { ch -> engine.playIptv(ch) },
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
                                            onPlayStation = { st -> engine.playRadio(st) },
                                            onRefresh = { loadRadio(radioCategory) },
                                        )

                                        AndroidTab.FOOTBALL -> FootballPortraitScreen(
                                            palette = palette,
                                            matches = footballMatches,
                                            loading = footballLoading,
                                            gridColumns = gridColumns,
                                            bottomInsetDp = 96,
                                            onRefresh = ::loadFootball,
                                        )

                                        AndroidTab.APPS -> TvAppsGridScreen(
                                            palette = palette,
                                            installedApps = installedApps,
                                            launcherStatus = launcherStatus,
                                            gridColumns = gridColumns,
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
                            }
                        }
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        refreshLauncherStatus(intent)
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
        engine.release()
        super.onDestroy()
    }
}
