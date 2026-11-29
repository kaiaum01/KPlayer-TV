package io.kplayer.android.ui

import androidx.annotation.DrawableRes
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Cloud
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LibraryMusic
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.Mic
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SettingsEthernet
import androidx.compose.material.icons.rounded.SportsSoccer
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Usb
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.graphics.drawable.toBitmap
import io.kplayer.android.R
import io.kplayer.android.data.AndroidTab
import io.kplayer.android.data.AppUpdateInfo
import io.kplayer.android.data.AudioTrack
import io.kplayer.android.data.FlixLauncherSettingsState
import io.kplayer.android.data.FootballMatch
import io.kplayer.android.data.InstalledTvApp
import io.kplayer.android.data.IptvChannel
import io.kplayer.android.data.NewsHeadline
import io.kplayer.android.data.RadioStation
import io.kplayer.android.data.RecentMediaItem
import io.kplayer.android.data.VideoItem
import io.kplayer.android.data.WeatherSummary
import io.kplayer.android.launcher.LauncherStatus
import io.kplayer.android.player.PlaybackUiState
import io.kplayer.android.system.NetworkKind
import io.kplayer.android.system.SystemHardwareStatus
import io.kplayer.android.theme.KPlayerThemePalette
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

data class TvWallpaperPreset(
    val id: String,
    val label: String,
    @DrawableRes val resId: Int,
)

val TV_WALLPAPERS = listOf(
    TvWallpaperPreset("horizon", "Horizonte Alpino", R.drawable.wp_horizon),
    TvWallpaperPreset("cinema", "Sala Cinema", R.drawable.wp_cinema),
    TvWallpaperPreset("obsidian", "Obsidiana", R.drawable.wp_obsidian),
)

private val APP_BADGE_COLORS = listOf(
    Color(0xFFD92626),
    Color(0xFF0284C7),
    Color(0xFF1D4ED8),
    Color(0xFFEA580C),
    Color(0xFF15803D),
    Color(0xFF7C3AED),
    Color(0xFF0F766E),
)

private fun currentGreeting(): String {
    val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
    return when {
        hour < 12 -> "Bom dia"
        hour < 18 -> "Boa tarde"
        else -> "Boa noite"
    }
}

/**
 * Clean 3-Zone Top Android TV OS Launcher Bar matching the Web TV Launcher visual design.
 * Zone 1: Brand wordmark
 * Zone 2: Horizontal single-line tabs with D-Pad focus highlight
 * Zone 3: Global Search + Weather + Real Network/USB + Update + Clock + Settings
 */
@Composable
fun TvTopLauncherBar(
    palette: KPlayerThemePalette,
    currentTab: AndroidTab,
    updateAvailable: Boolean,
    latestVersion: String,
    weather: WeatherSummary? = null,
    hardwareStatus: SystemHardwareStatus = SystemHardwareStatus(),
    onSelectTab: (AndroidTab) -> Unit,
    onOpenSearch: () -> Unit = {},
    onOpenUsbMedia: () -> Unit = {},
    onOpenSettings: () -> Unit,
) {
    var clockText by remember {
        mutableStateOf(SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date()))
    }
    LaunchedEffect(Unit) {
        val fmt = SimpleDateFormat("HH:mm", Locale.getDefault())
        while (true) {
            clockText = fmt.format(Date())
            delay(15_000L)
        }
    }

    val navTabs = listOf(
        AndroidTab.HOME to "Para você",
        AndroidTab.IPTV to "Ao vivo",
        AndroidTab.RADIO to "Rádio",
        AndroidTab.MUSIC to "Biblioteca",
        AndroidTab.FOOTBALL to "Esportes",
        AndroidTab.SMARTHOME to "Casa Smart",
        AndroidTab.APPS to "Apps",
    )

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(64.dp)
            .background(palette.bg.copy(alpha = 0.88f))
            .padding(horizontal = 24.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        // Zone 1: Brand Wordmark
        Text(
            text = "KPlayer TV",
            color = palette.text,
            fontSize = 19.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            modifier = Modifier
                .clip(CircleShape)
                .clickable { onSelectTab(AndroidTab.HOME) }
                .padding(horizontal = 8.dp, vertical = 4.dp),
        )

        // Zone 2: Google TV Clean Single-Line Navigation Tabs with Pure-White Focus Pill
        LazyRow(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(18.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            items(navTabs) { (tab, label) ->
                val active = tab == currentTab
                var focused by remember { mutableStateOf(false) }
                val scale by animateFloatAsState(if (focused) 1.05f else 1f, label = "tabScale")
                Column(
                    modifier = Modifier
                        .graphicsLayer {
                            scaleX = scale
                            scaleY = scale
                        }
                        .clip(CircleShape)
                        .onFocusChanged { focused = it.isFocused }
                        .background(
                            when {
                                focused -> Color(0xFFF1F3F4)
                                else -> Color.Transparent
                            },
                        )
                        .clickable { onSelectTab(tab) }
                        .focusable()
                        .padding(horizontal = 14.dp, vertical = 6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = label,
                        color = when {
                            focused -> Color(0xFF0E1014)
                            active -> palette.text
                            else -> palette.muted
                        },
                        fontSize = 14.sp,
                        fontWeight = if (active || focused) FontWeight.Bold else FontWeight.Medium,
                        maxLines = 1,
                    )
                    if (active && !focused) {
                        Spacer(Modifier.height(3.dp))
                        Box(
                            modifier = Modifier
                                .width(22.dp)
                                .height(2.5.dp)
                                .clip(CircleShape)
                                .background(if (palette.isLight) palette.accent else Color(0xFFF1F3F4)),
                        )
                    }
                }
            }
        }

        // Zone 3: Live TV System Tray (Search, Weather, Network, USB, Update, Clock, Settings)
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            IconButton(
                onClick = onOpenSearch,
                modifier = Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(palette.panel.copy(alpha = 0.8f)),
            ) {
                Icon(
                    Icons.Rounded.Search,
                    contentDescription = "Busca Global",
                    tint = palette.text,
                    modifier = Modifier.size(19.dp),
                )
            }

            if (weather != null) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.padding(horizontal = 2.dp),
                ) {
                    Icon(
                        imageVector = if (weather.isDay) Icons.Rounded.WbSunny else Icons.Rounded.Cloud,
                        contentDescription = weather.condition,
                        tint = palette.accent,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = "${weather.tempC}°",
                        color = palette.text,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                    )
                }
            }

            // Real Ethernet / Wi-Fi / Offline hardware icon
            val netIcon = when (hardwareStatus.networkKind) {
                NetworkKind.ETHERNET -> Icons.Rounded.SettingsEthernet
                NetworkKind.WIFI, NetworkKind.MOBILE -> Icons.Rounded.Wifi
                NetworkKind.OFFLINE -> Icons.Rounded.WifiOff
            }
            Icon(
                imageVector = netIcon,
                contentDescription = hardwareStatus.networkKind.name,
                tint = if (hardwareStatus.networkKind == NetworkKind.OFFLINE) Color(0xFFEF4444) else palette.muted,
                modifier = Modifier.size(18.dp),
            )

            // Real USB Flash Drive indicator
            if (hardwareStatus.usbConnected) {
                IconButton(
                    onClick = onOpenUsbMedia,
                    modifier = Modifier
                        .size(36.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(palette.accent.copy(alpha = 0.16f)),
                ) {
                    Icon(
                        Icons.Rounded.Usb,
                        contentDescription = "Pen Drive USB conectado",
                        tint = palette.accent,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }

            if (updateAvailable) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(palette.accent.copy(alpha = 0.16f))
                        .border(1.dp, palette.accent.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                        .clickable(onClick = onOpenSettings)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                ) {
                    Icon(
                        Icons.Rounded.SystemUpdate,
                        contentDescription = "Atualização",
                        tint = palette.accent,
                        modifier = Modifier.size(15.dp),
                    )
                    Text(
                        text = "v$latestVersion",
                        color = palette.accent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                    )
                }
            }

            Text(
                text = clockText,
                color = palette.text,
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
            )

            IconButton(
                onClick = onOpenSettings,
                modifier = Modifier
                    .size(38.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(palette.panel.copy(alpha = 0.8f)),
            ) {
                Icon(
                    Icons.Rounded.Settings,
                    contentDescription = "Ajustes",
                    tint = palette.text,
                    modifier = Modifier.size(19.dp),
                )
            }
        }
    }
}

/**
 * Full-Bleed Ambient Wallpaper Backdrop matching the Web TV OS Shell.
 */
@Composable
fun TvAmbientWallpaperBackdrop(
    palette: KPlayerThemePalette,
    wallpaper: TvWallpaperPreset,
    bgDimming: String = "medium",
) {
    val imgAlpha = when (bgDimming) {
        "low" -> 0.34f
        "high" -> 0.10f
        else -> 0.22f
    }
    val topOverlay = when (bgDimming) {
        "low" -> 0.72f
        "high" -> 0.92f
        else -> 0.84f
    }
    Box(modifier = Modifier.fillMaxSize()) {
        Image(
            painter = painterResource(id = wallpaper.resId),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .alpha(imgAlpha),
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            palette.bg.copy(alpha = topOverlay),
                            palette.bg.copy(alpha = 0.96f),
                        ),
                    ),
                ),
        )
    }
}

private data class BuiltInTvModule(
    val title: String,
    val subtitle: String,
    val icon: ImageVector,
    val onClick: () -> Unit,
)

/**
 * 10-Foot TV Launcher Home Screen:
 * 1. Cinema Spotlight Hero (initial D-Pad focus + weather + launcher status)
 * 2. Optional USB Connected Banner & Auto-Update Banner
 * 3. Continuar Assistindo & Recentes (1-click resume)
 * 4. Central Embutida (10-foot focus-scaled D-Pad cards)
 * 5. Seus Apps do TV Box (real Android app icons + pinned favorites first)
 * 6. Zapping Rápido · IPTV & Rádios + Placar da Bola
 */
private val HERO_POPULAR_TEAMS = listOf(
    "Flamengo",
    "Palmeiras",
    "Corinthians",
    "São Paulo",
    "Vasco",
    "Botafogo",
    "Grêmio",
    "Internacional",
    "Atlético-MG",
    "Cruzeiro",
    "Fluminense",
    "Santos",
    "Bahia",
    "Real Madrid",
    "Barcelona",
)

private fun normalizeTeamQuery(raw: String): String {
    return java.text.Normalizer.normalize(raw, java.text.Normalizer.Form.NFD)
        .replace(Regex("[\\u0300-\\u036f]"), "")
        .lowercase(java.util.Locale.ROOT)
        .replace(Regex("[^a-z0-9]+"), "")
}

@Composable
fun TvLauncherHomeScreen(
    palette: KPlayerThemePalette,
    wallpaper: TvWallpaperPreset,
    playback: PlaybackUiState,
    audioTracks: List<AudioTrack>,
    videos: List<VideoItem>,
    matches: List<FootballMatch>,
    newsHeadlines: List<NewsHeadline> = emptyList(),
    favoriteTeam: String = "Flamengo",
    quickRadios: List<RadioStation>,
    quickChannels: List<IptvChannel>,
    installedApps: List<InstalledTvApp>,
    pinnedAppPackages: Set<String> = emptySet(),
    recentHistory: List<RecentMediaItem> = emptyList(),
    weather: WeatherSummary? = null,
    hardwareStatus: SystemHardwareStatus = SystemHardwareStatus(),
    launcherStatus: LauncherStatus,
    updateInfo: AppUpdateInfo?,
    isWide: Boolean,
    onOpenTab: (AndroidTab) -> Unit,
    onOpenMatch: (FootballMatch) -> Unit = { onOpenTab(AndroidTab.FOOTBALL) },
    onSelectFavoriteTeam: (String) -> Unit = {},
    onOpenVideos: () -> Unit,
    onOpenSearch: () -> Unit = {},
    onOpenSettings: () -> Unit,
    onOpenNowPlaying: () -> Unit,
    onTogglePlayPause: () -> Unit,
    onPlayChannel: (IptvChannel) -> Unit,
    onPlayRadio: (RadioStation) -> Unit,
    onResumeRecent: (RecentMediaItem) -> Unit = {},
    onLaunchApp: (String) -> Unit,
    onRequestDefaultLauncher: () -> Unit,
    onCycleWallpaper: () -> Unit,
    flixSettings: FlixLauncherSettingsState = FlixLauncherSettingsState(),
    onOpenScenery: () -> Unit = {},
) {
    val greeting = remember { currentGreeting() }
    val heroCtaFocusRequester = remember { FocusRequester() }
    var activeSlide by remember { mutableIntStateOf(0) }
    var newsIndex by remember { mutableIntStateOf(0) }
    var showTeamPicker by remember { mutableStateOf(false) }

    val heroSlides = listOf("Clima & Semana", "Notícias", "Meu Time", "TV ao Vivo")

    LaunchedEffect(Unit) {
        runCatching { heroCtaFocusRequester.requestFocus() }
    }

    // Auto-rotate top Hero carousel every 7 seconds (pauses while choosing favorite team)
    LaunchedEffect(showTeamPicker, newsHeadlines.size) {
        if (showTeamPicker) return@LaunchedEffect
        while (true) {
            delay(7_500L)
            activeSlide = (activeSlide + 1) % heroSlides.size
            if (activeSlide == 1 && newsHeadlines.isNotEmpty()) {
                newsIndex = (newsIndex + 1) % newsHeadlines.size
            }
        }
    }

    val favoriteMatch = remember(matches, favoriteTeam) {
        val needle = normalizeTeamQuery(favoriteTeam)
        if (needle.length >= 3) {
            matches.firstOrNull { m ->
                val h = normalizeTeamQuery(m.home)
                val a = normalizeTeamQuery(m.away)
                h.contains(needle) || needle.contains(h) || a.contains(needle) || needle.contains(a)
            }
        } else null
    }
    val highlightedMatch = favoriteMatch
        ?: matches.firstOrNull { it.state == "live" }
        ?: matches.firstOrNull()

    val orderedHomeApps = remember(installedApps, pinnedAppPackages) {
        if (pinnedAppPackages.isEmpty()) {
            installedApps.take(12)
        } else {
            val pinned = installedApps.filter { pinnedAppPackages.contains(it.packageName) }
            val others = installedApps.filterNot { pinnedAppPackages.contains(it.packageName) }
            (pinned + others).take(12)
        }
    }

    val modules = listOf(
        BuiltInTvModule("TV ao Vivo", "Canais + Guia EPG", Icons.Rounded.Tv) { onOpenTab(AndroidTab.IPTV) },
        BuiltInTvModule("Filmes & Séries", "Catálogo sob demanda", Icons.Rounded.Movie) { onOpenTab(AndroidTab.IPTV) },
        BuiltInTvModule("Rádio Online", "Brasil e mundo", Icons.Rounded.Radio) { onOpenTab(AndroidTab.RADIO) },
        BuiltInTvModule("Músicas Hi-Fi", "${audioTracks.size} faixas · .LRC e EQ", Icons.Rounded.LibraryMusic) { onOpenTab(AndroidTab.MUSIC) },
        BuiltInTvModule("Vídeos Locais", "${videos.size} vídeos · USB", Icons.Rounded.PlayArrow) { onOpenVideos() },
        BuiltInTvModule("Placar da Bola", "${matches.count { it.state == "live" }} ao vivo", Icons.Rounded.SportsSoccer) { onOpenTab(AndroidTab.FOOTBALL) },
        BuiltInTvModule("Casa Smart", "Tuya Wi-Fi · Ligar e configurar", Icons.Rounded.Lightbulb) { onOpenTab(AndroidTab.SMARTHOME) },
        BuiltInTvModule("Apps da TV", "${installedApps.size} instalados", Icons.Rounded.Apps) { onOpenTab(AndroidTab.APPS) },
        BuiltInTvModule(
            title = "Ajustes & Update",
            subtitle = if (updateInfo?.updateAvailable == true) "Nova v${updateInfo.latestVersion}!" else "Temas, PIN e Launcher",
            icon = Icons.Rounded.Settings,
        ) { onOpenSettings() },
    )

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = if (isWide) 32.dp else 18.dp,
            end = if (isWide) 32.dp else 18.dp,
            top = 20.dp,
            bottom = 42.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        // 0. FLIX LAUNCHER HEADER: Duo Clock + Sunrise/Sunset Sun Arc + Weather + Ambient Scenery
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(20.dp))
                    .background(palette.panel.copy(alpha = 0.72f))
                    .border(1.dp, Color.White.copy(alpha = 0.10f), RoundedCornerShape(20.dp))
                    .padding(horizontal = 20.dp, vertical = 14.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(20.dp),
                ) {
                    FlixDuoClockCompose(settings = flixSettings, large = false)
                    if (isWide && flixSettings.showSunArc) {
                        FlixSunArcCompose()
                    }
                }
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    if (weather != null) {
                        val tempStr = if (flixSettings.tempFahrenheit) {
                            "${(weather.tempC * 9 / 5) + 32}°F"
                        } else {
                            "${weather.tempC}°C"
                        }
                        Column(horizontalAlignment = Alignment.End) {
                            Text(
                                text = "$tempStr · ${weather.condition}",
                                color = palette.text,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "${weather.city} · Perfil ${flixSettings.activeProfile}",
                                color = palette.muted,
                                fontSize = 11.sp,
                            )
                        }
                    }
                    OutlinedButton(
                        onClick = onOpenScenery,
                        shape = CircleShape,
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.Rounded.AutoAwesome, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Paisagem", color = palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }

        // 1. CINEMA SPOTLIGHT HERO STAGE — 4-Slide Auto-Rotating Hub (Weather+Week · News · Favorite Team · Live TV)
        if (flixSettings.showBillboard) {
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(if (isWide) 338.dp else 318.dp)
                    .clip(RoundedCornerShape(26.dp))
                    .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(26.dp)),
            ) {
                Image(
                    painter = painterResource(id = wallpaper.resId),
                    contentDescription = "Fundo KPlayer TV Launcher",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(
                                    Color.Black.copy(alpha = 0.92f),
                                    Color.Black.copy(alpha = 0.68f),
                                    Color.Black.copy(alpha = 0.28f),
                                ),
                            ),
                        ),
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(
                                    Color.Black.copy(alpha = 0.30f),
                                    Color.Transparent,
                                    Color.Black.copy(alpha = 0.84f),
                                ),
                            ),
                        ),
                )

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(if (isWide) 26.dp else 18.dp),
                    verticalArrangement = Arrangement.SpaceBetween,
                ) {
                    // Top bar: Greeting + Rotating Slide Selector Tabs + Wallpaper switcher
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Text(
                                text = greeting,
                                color = palette.accent,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            val contextLine = buildString {
                                if (weather != null) {
                                    append("· ${weather.tempC}°C ${weather.city} ")
                                }
                                if (launcherStatus.isLauncherModeActive) {
                                    append("· Modo Lançador Padrão")
                                } else {
                                    append("· KPlayer TV v0.0.1")
                                }
                            }
                            Text(
                                text = contextLine,
                                color = Color(0xFFD4D4D8),
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            heroSlides.forEachIndexed { idx, label ->
                                val selected = idx == activeSlide
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(8.dp))
                                        .background(
                                            if (selected) palette.accent else Color.White.copy(alpha = 0.10f),
                                        )
                                        .clickable { activeSlide = idx }
                                        .padding(horizontal = 10.dp, vertical = 5.dp),
                                ) {
                                    Text(
                                        text = label,
                                        color = if (selected) {
                                            if (palette.isLight) Color.White else Color(0xFF080A0C)
                                        } else {
                                            Color(0xFFE4E4E7)
                                        },
                                        fontSize = 11.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                        maxLines = 1,
                                    )
                                }
                            }
                            if (isWide) {
                                Spacer(Modifier.width(4.dp))
                                IconButton(
                                    onClick = onCycleWallpaper,
                                    modifier = Modifier.size(30.dp),
                                ) {
                                    Icon(
                                        Icons.Rounded.AutoAwesome,
                                        contentDescription = "Trocar fundo (${wallpaper.label})",
                                        tint = palette.accent,
                                        modifier = Modifier.size(16.dp),
                                    )
                                }
                            }
                        }
                    }

                    // Rotating Spotlight Center-Bottom Content + Optional Now Playing Mini-Card
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom,
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Crossfade(targetState = activeSlide, label = "heroCarouselSlide") { slide ->
                                when (slide) {
                                    // SLIDE 0: CLIMA AGORA + PREVISÃO PARA A SEMANA
                                    0 -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        ) {
                                            Icon(
                                                imageVector = if (weather?.isDay == false) Icons.Rounded.Cloud else Icons.Rounded.WbSunny,
                                                contentDescription = null,
                                                tint = palette.accent,
                                                modifier = Modifier.size(28.dp),
                                            )
                                            Text(
                                                text = if (weather != null) {
                                                    "${weather.tempC}°C agora · ${weather.condition}"
                                                } else {
                                                    "Carregando clima local..."
                                                },
                                                color = Color.White,
                                                fontSize = if (isWide) 28.sp else 21.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        }
                                        Text(
                                            text = if (weather != null) {
                                                "${weather.city} · Previsão para os próximos dias"
                                            } else {
                                                "Previsão automática da sua região para a semana"
                                            },
                                            color = Color(0xFFD4D4D8),
                                            fontSize = 12.sp,
                                        )
                                        if (weather != null && weather.daily.isNotEmpty()) {
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                                items(weather.daily.take(6)) { day ->
                                                    Column(
                                                        modifier = Modifier
                                                            .width(86.dp)
                                                            .clip(RoundedCornerShape(12.dp))
                                                            .background(Color.White.copy(alpha = 0.10f))
                                                            .border(1.dp, Color.White.copy(alpha = 0.10f), RoundedCornerShape(12.dp))
                                                            .padding(horizontal = 8.dp, vertical = 7.dp),
                                                        verticalArrangement = Arrangement.spacedBy(2.dp),
                                                    ) {
                                                        Text(
                                                            text = day.dayLabel,
                                                            color = palette.accent,
                                                            fontSize = 11.sp,
                                                            fontWeight = FontWeight.Bold,
                                                            maxLines = 1,
                                                        )
                                                        Text(
                                                            text = "${day.tempMaxC}° / ${day.tempMinC}°",
                                                            color = Color.White,
                                                            fontSize = 13.sp,
                                                            fontWeight = FontWeight.ExtraBold,
                                                        )
                                                        Text(
                                                            text = if (day.precipProb > 0) "${day.precipProb}% chuva" else day.condition,
                                                            color = Color(0xFFD4D4D8),
                                                            fontSize = 10.sp,
                                                            maxLines = 1,
                                                            overflow = TextOverflow.Ellipsis,
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // SLIDE 1: NOTÍCIA EM DESTAQUE
                                    1 -> {
                                        val headline = newsHeadlines.getOrNull(newsIndex) ?: newsHeadlines.firstOrNull()
                                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                            ) {
                                                Icon(
                                                    Icons.Rounded.Newspaper,
                                                    contentDescription = null,
                                                    tint = palette.accent,
                                                    modifier = Modifier.size(18.dp),
                                                )
                                                Text(
                                                    text = if (headline != null) {
                                                        "Notícia em destaque · ${headline.source}"
                                                    } else {
                                                        "Manchetes em tempo real"
                                                    },
                                                    color = palette.accent,
                                                    fontSize = 12.sp,
                                                    fontWeight = FontWeight.Bold,
                                                )
                                            }
                                            Text(
                                                text = headline?.title ?: "Atualizando principais manchetes do Brasil e do mundo...",
                                                color = Color.White,
                                                fontSize = if (isWide) 24.sp else 18.sp,
                                                fontWeight = FontWeight.ExtraBold,
                                                lineHeight = if (isWide) 30.sp else 23.sp,
                                                maxLines = 2,
                                                overflow = TextOverflow.Ellipsis,
                                                modifier = Modifier.widthIn(max = 620.dp),
                                            )
                                            if (!headline?.summary.isNullOrBlank()) {
                                                Text(
                                                    text = headline!!.summary,
                                                    color = Color(0xFFD4D4D8),
                                                    fontSize = 12.sp,
                                                    lineHeight = 17.sp,
                                                    maxLines = 2,
                                                    overflow = TextOverflow.Ellipsis,
                                                    modifier = Modifier.widthIn(max = 600.dp),
                                                )
                                            }
                                        }
                                    }

                                    // SLIDE 2: PLACAR DO SEU TIME
                                    2 -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                                        ) {
                                            Icon(
                                                Icons.Rounded.Star,
                                                contentDescription = null,
                                                tint = palette.accent,
                                                modifier = Modifier.size(18.dp),
                                            )
                                            Text(
                                                text = if (favoriteMatch != null) {
                                                    "Seu time ($favoriteTeam) · ${favoriteMatch.league}"
                                                } else {
                                                    "Seu time: $favoriteTeam · Destaque da rodada"
                                                },
                                                color = palette.accent,
                                                fontSize = 12.sp,
                                                fontWeight = FontWeight.Bold,
                                            )
                                        }
                                        if (highlightedMatch != null) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(14.dp),
                                                modifier = Modifier
                                                    .clip(RoundedCornerShape(14.dp))
                                                    .background(Color.White.copy(alpha = 0.10f))
                                                    .clickable { onOpenMatch(highlightedMatch) }
                                                    .padding(horizontal = 16.dp, vertical = 12.dp),
                                            ) {
                                                Text(
                                                    text = highlightedMatch.home,
                                                    color = Color.White,
                                                    fontSize = if (isWide) 22.sp else 17.sp,
                                                    fontWeight = FontWeight.ExtraBold,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                                Text(
                                                    text = "${highlightedMatch.homeScore}  ×  ${highlightedMatch.awayScore}",
                                                    color = palette.accent,
                                                    fontSize = if (isWide) 26.sp else 20.sp,
                                                    fontWeight = FontWeight.Black,
                                                )
                                                Text(
                                                    text = highlightedMatch.away,
                                                    color = Color.White,
                                                    fontSize = if (isWide) 22.sp else 17.sp,
                                                    fontWeight = FontWeight.ExtraBold,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                            }
                                            Text(
                                                text = "${highlightedMatch.status} · Toque para abrir estatísticas completas, eventos e escalações",
                                                color = Color(0xFFD4D4D8),
                                                fontSize = 12.sp,
                                            )
                                        } else {
                                            Text(
                                                text = "Sem jogos listados agora para $favoriteTeam",
                                                color = Color.White,
                                                fontSize = 20.sp,
                                                fontWeight = FontWeight.Bold,
                                            )
                                            Text(
                                                text = "Abra o Placar da Bola para acompanhar campeonatos ao vivo e estatísticas.",
                                                color = Color(0xFFD4D4D8),
                                                fontSize = 12.sp,
                                            )
                                        }
                                        if (showTeamPicker) {
                                            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                                items(HERO_POPULAR_TEAMS) { club ->
                                                    val activeClub = club.equals(favoriteTeam, ignoreCase = true)
                                                    Box(
                                                        modifier = Modifier
                                                            .clip(RoundedCornerShape(8.dp))
                                                            .background(
                                                                if (activeClub) palette.accent else Color.White.copy(alpha = 0.14f),
                                                            )
                                                            .clickable {
                                                                onSelectFavoriteTeam(club)
                                                                showTeamPicker = false
                                                            }
                                                            .padding(horizontal = 10.dp, vertical = 5.dp),
                                                    ) {
                                                        Text(
                                                            text = club,
                                                            color = if (activeClub) Color(0xFF080A0C) else Color.White,
                                                            fontSize = 11.sp,
                                                            fontWeight = FontWeight.Bold,
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }

                                    // SLIDE 3: TV AO VIVO & LAUNCHER
                                    else -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Text(
                                            text = "Tudo na sua TV,",
                                            color = Color.White,
                                            fontSize = if (isWide) 30.sp else 23.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            lineHeight = if (isWide) 34.sp else 27.sp,
                                        )
                                        Text(
                                            text = "direto na tela inicial.",
                                            color = palette.accent,
                                            fontSize = if (isWide) 30.sp else 23.sp,
                                            fontWeight = FontWeight.ExtraBold,
                                            lineHeight = if (isWide) 34.sp else 27.sp,
                                        )
                                        Text(
                                            text = "Canais IPTV com guia EPG, filmes, séries, rádios, músicas Hi-Fi, busca por voz e seus apps Android reunidos.",
                                            color = Color(0xFFE4E4E7),
                                            fontSize = 13.sp,
                                            maxLines = 2,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.widthIn(max = 560.dp),
                                        )
                                    }
                                }
                            }

                            Spacer(Modifier.height(2.dp))
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Button(
                                    onClick = {
                                        when (activeSlide) {
                                            2 -> {
                                                if (highlightedMatch != null) onOpenMatch(highlightedMatch)
                                                else onOpenTab(AndroidTab.FOOTBALL)
                                            }
                                            else -> onOpenTab(AndroidTab.IPTV)
                                        }
                                    },
                                    modifier = Modifier.focusRequester(heroCtaFocusRequester),
                                    shape = CircleShape,
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = Color(0xFFF1F3F4),
                                        contentColor = Color(0xFF0E1014),
                                    ),
                                    contentPadding = PaddingValues(horizontal = 22.dp, vertical = 12.dp),
                                ) {
                                    Icon(
                                        if (activeSlide == 2) Icons.Rounded.SportsSoccer else Icons.Rounded.Tv,
                                        contentDescription = null,
                                        modifier = Modifier.size(18.dp),
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = if (activeSlide == 2) "Estatísticas & Placar" else "Assistir TV ao Vivo",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp,
                                    )
                                }

                                if (activeSlide == 2) {
                                    OutlinedButton(
                                        onClick = { showTeamPicker = !showTeamPicker },
                                        shape = RoundedCornerShape(12.dp),
                                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 11.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(
                                            containerColor = Color.White.copy(alpha = 0.14f),
                                            contentColor = Color.White,
                                        ),
                                    ) {
                                        Icon(Icons.Rounded.Star, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text(
                                            text = if (showTeamPicker) "Fechar times" else "Trocar time ($favoriteTeam)",
                                            fontWeight = FontWeight.SemiBold,
                                            fontSize = 12.sp,
                                        )
                                    }
                                } else if (activeSlide == 1 && newsHeadlines.size > 1) {
                                    OutlinedButton(
                                        onClick = { newsIndex = (newsIndex + 1) % newsHeadlines.size },
                                        shape = RoundedCornerShape(12.dp),
                                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 11.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(
                                            containerColor = Color.White.copy(alpha = 0.14f),
                                            contentColor = Color.White,
                                        ),
                                    ) {
                                        Text("Próxima notícia", fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                                    }
                                } else {
                                    OutlinedButton(
                                        onClick = onOpenSearch,
                                        shape = RoundedCornerShape(12.dp),
                                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 11.dp),
                                        colors = ButtonDefaults.outlinedButtonColors(
                                            containerColor = Color.White.copy(alpha = 0.14f),
                                            contentColor = Color.White,
                                        ),
                                    ) {
                                        Icon(Icons.Rounded.Mic, contentDescription = null, tint = palette.accent, modifier = Modifier.size(17.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Buscar / Voz", fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                    }
                                }

                                OutlinedButton(
                                    onClick = onRequestDefaultLauncher,
                                    shape = RoundedCornerShape(12.dp),
                                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 11.dp),
                                    colors = ButtonDefaults.outlinedButtonColors(
                                        containerColor = Color.White.copy(alpha = 0.10f),
                                        contentColor = Color.White,
                                    ),
                                ) {
                                    Icon(
                                        Icons.Rounded.Home,
                                        contentDescription = null,
                                        tint = if (launcherStatus.isDefaultHome) palette.accent else Color.White,
                                        modifier = Modifier.size(17.dp),
                                    )
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        text = if (launcherStatus.isDefaultHome) "Launcher Padrão" else "Definir Padrão",
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 12.sp,
                                    )
                                }
                            }
                        }

                        // Live Now Playing Mini-Card inside Hero
                        val nowTitle = playback.activeRadio?.name ?: playback.activeTrack?.title
                        val nowSub = playback.activeRadio?.let { "Rádio ao vivo · ${it.country}" }
                            ?: playback.activeTrack?.let { "${it.artist} · ${it.format}" }
                        if (isWide && nowTitle != null) {
                            Spacer(Modifier.width(20.dp))
                            Row(
                                modifier = Modifier
                                    .widthIn(min = 240.dp, max = 310.dp)
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(Color(0xC20C0E12))
                                    .border(1.dp, Color.White.copy(alpha = 0.15f), RoundedCornerShape(18.dp))
                                    .clickable(onClick = onOpenNowPlaying)
                                    .padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                VinylEmblem(
                                    palette = palette,
                                    sizeDp = 46,
                                    artUri = playback.activeTrack?.artUri,
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = if (playback.isPlaying) "Tocando agora" else "Pausado",
                                        color = palette.accent,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    Text(
                                        text = nowTitle,
                                        color = Color.White,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = nowSub.orEmpty(),
                                        color = Color(0xFFD4D4D8),
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                                IconButton(
                                    onClick = onTogglePlayPause,
                                    modifier = Modifier
                                        .size(40.dp)
                                        .clip(CircleShape)
                                        .background(palette.accent),
                                ) {
                                    Icon(
                                        if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                        contentDescription = "Tocar/Pausar",
                                        tint = if (palette.isLight) Color.White else Color(0xFF080A0C),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
        }

        // Optional USB Flash Drive Connected Strip
        if (hardwareStatus.usbConnected) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(palette.panel)
                        .border(1.dp, palette.accent.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
                        .padding(horizontal = 18.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Rounded.Usb, contentDescription = null, tint = palette.accent, modifier = Modifier.size(22.dp))
                        Column {
                            Text(
                                text = "Pen Drive USB detectado (${hardwareStatus.usbLabel.ifBlank { "Externo" }})",
                                color = palette.text,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                            Text(
                                text = "Acesse suas músicas e vídeos diretamente do armazenamento removível.",
                                color = palette.muted,
                                fontSize = 12.sp,
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { onOpenTab(AndroidTab.MUSIC) }, shape = RoundedCornerShape(10.dp)) {
                            Text("Músicas", color = palette.text, fontSize = 12.sp)
                        }
                        Button(
                            onClick = onOpenVideos,
                            shape = RoundedCornerShape(10.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        ) {
                            Text("Vídeos", color = if (palette.isLight) Color.White else Color(0xFF080A0C), fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        }
                    }
                }
            }
        }

        // Optional Auto-Update Available Strip right below Hero
        val pendingUpdate = updateInfo?.takeIf { it.updateAvailable }
        if (pendingUpdate != null) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(palette.accent.copy(alpha = 0.12f))
                        .border(1.dp, palette.accent.copy(alpha = 0.55f), RoundedCornerShape(16.dp))
                        .clickable(onClick = onOpenSettings)
                        .padding(horizontal = 18.dp, vertical = 14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(
                            Icons.Rounded.SystemUpdate,
                            contentDescription = null,
                            tint = palette.accent,
                            modifier = Modifier.size(24.dp),
                        )
                        Column {
                            Text(
                                text = "Nova atualização KPlayer TV v${pendingUpdate.latestVersion} disponível",
                                color = palette.text,
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                            Text(
                                text = pendingUpdate.notes.firstOrNull()
                                    ?: "Toque em OK para baixar e instalar automaticamente preservando suas listas.",
                                color = palette.muted,
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                    Button(
                        onClick = onOpenSettings,
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    ) {
                        Text(
                            text = "Atualizar agora",
                            color = if (palette.isLight) Color.White else Color(0xFF080A0C),
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                    }
                }
            }
        }

        // 2. CONTINUAR ASSISTINDO & RECENTES
        if (recentHistory.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Rounded.History, contentDescription = null, tint = palette.accent, modifier = Modifier.size(20.dp))
                            Text(
                                text = "Continuar Assistindo & Recentes",
                                color = palette.text,
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        Text(
                            text = "1 clique para retomar",
                            color = palette.muted,
                            fontSize = 12.sp,
                        )
                    }

                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(recentHistory.take(8), key = { "${it.kind}:${it.id}" }) { rec ->
                            var focused by remember { mutableStateOf(false) }
                            val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "recentScale")
                            val kindIcon = when (rec.kind) {
                                "iptv" -> Icons.Rounded.Tv
                                "radio" -> Icons.Rounded.Radio
                                "video" -> Icons.Rounded.Movie
                                else -> Icons.Rounded.LibraryMusic
                            }
                            Row(
                                modifier = Modifier
                                    .width(236.dp)
                                    .graphicsLayer {
                                        scaleX = scale
                                        scaleY = scale
                                    }
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(if (focused) palette.elevated else palette.panel)
                                    .onFocusChanged { focused = it.isFocused }
                                    .border(
                                        width = if (focused) 2.dp else 1.dp,
                                        color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                        shape = RoundedCornerShape(16.dp),
                                    )
                                    .clickable { onResumeRecent(rec) }
                                    .focusable()
                                    .padding(14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(40.dp)
                                        .clip(RoundedCornerShape(11.dp))
                                        .background(palette.accent.copy(alpha = 0.16f)),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(kindIcon, contentDescription = null, tint = palette.accent, modifier = Modifier.size(20.dp))
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = rec.title,
                                        color = palette.text,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 13.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = rec.subtitle.ifBlank { "Retomar agora" },
                                        color = palette.muted,
                                        fontSize = 11.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // 3. CENTRAL EMBUTIDA (10-Foot Focus Modules Grid)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    Text(
                        text = "Central Embutida",
                        color = palette.text,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Setas navegam · OK abre · Menu abre Ajustes",
                        color = palette.muted,
                        fontSize = 12.sp,
                    )
                }

                val cols = if (isWide) 4 else 2
                modules.chunked(cols).forEach { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        rowItems.forEach { mod ->
                            TvFocusModuleCard(
                                palette = palette,
                                title = mod.title,
                                subtitle = mod.subtitle,
                                icon = mod.icon,
                                onClick = mod.onClick,
                                modifier = Modifier.weight(1f),
                            )
                        }
                        repeat(cols - rowItems.size) {
                            Spacer(Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        // 4. SEUS APPS DO TV BOX (Real Android Icons + Pinned Favorites First)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (pinnedAppPackages.isNotEmpty()) "Apps Fixados & TV Box" else "Seus Apps do TV Box",
                        color = palette.text,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Gerenciar e fixar (${installedApps.size})",
                        color = palette.accent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { onOpenTab(AndroidTab.APPS) }
                            .padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }

                LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(orderedHomeApps, key = { it.packageName }) { app ->
                        TvAppLauncherTile(
                            palette = palette,
                            app = app,
                            isPinned = pinnedAppPackages.contains(app.packageName),
                            flixSettings = flixSettings,
                            onClick = { onLaunchApp(app.packageName) },
                        )
                    }
                    if (flixSettings.showAllAppsTile) {
                        item {
                            var focused by remember { mutableStateOf(false) }
                            val scale by animateFloatAsState(
                                if (focused && flixSettings.focusMotion != "none") 1.05f else 1f,
                                label = "allAppsScale",
                            )
                            Column(
                                modifier = Modifier
                                    .width(148.dp)
                                    .height(118.dp)
                                    .graphicsLayer {
                                        scaleX = scale
                                        scaleY = scale
                                    }
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(palette.elevated)
                                    .onFocusChanged { focused = it.isFocused }
                                    .border(
                                        width = if (focused) 2.dp else 1.dp,
                                        color = if (focused) palette.accent else palette.text.copy(alpha = 0.12f),
                                        shape = RoundedCornerShape(18.dp),
                                    )
                                    .clickable { onOpenTab(AndroidTab.APPS) }
                                    .focusable()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.Center,
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Icon(Icons.Rounded.Apps, contentDescription = null, tint = palette.accent, modifier = Modifier.size(26.dp))
                                Spacer(Modifier.height(8.dp))
                                Text(
                                    text = "Todos os Apps",
                                    color = palette.text,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    textAlign = TextAlign.Center,
                                )
                            }
                        }
                    }
                }

                // Optional Integrated All Apps Grid right on the Home screen (Flix Launcher mode)
                if (flixSettings.showAllAppsRow && installedApps.isNotEmpty()) {
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = "Grade Completa de Apps (${installedApps.size})",
                        color = palette.muted,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    val gridCols = if (isWide) 5 else 2
                    installedApps.take(20).chunked(gridCols).forEach { rowApps ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            rowApps.forEach { app ->
                                TvAppLauncherTile(
                                    palette = palette,
                                    app = app,
                                    isPinned = pinnedAppPackages.contains(app.packageName),
                                    flixSettings = flixSettings,
                                    onClick = { onLaunchApp(app.packageName) },
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            repeat(gridCols - rowApps.size) {
                                Spacer(Modifier.weight(1f))
                            }
                        }
                    }
                }
            }
        }

        // 4.5 TOP 10 EM ALTA (Flix Launcher Numbered Row)
        if (flixSettings.showTopTen && quickChannels.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Top 10 Em Alta Hoje",
                            color = palette.text,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "IPTV & Ao Vivo",
                            color = palette.accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        itemsIndexed(quickChannels.take(10), key = { idx, ch -> "top10_${idx}_${ch.id}" }) { idx, ch ->
                            var focused by remember { mutableStateOf(false) }
                            val scale by animateFloatAsState(
                                if (focused && flixSettings.focusMotion != "none") 1.05f else 1f,
                                label = "top10Scale",
                            )
                            Row(
                                modifier = Modifier
                                    .width(248.dp)
                                    .height(104.dp)
                                    .graphicsLayer {
                                        scaleX = scale
                                        scaleY = scale
                                    }
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(if (focused) palette.elevated else palette.panel)
                                    .onFocusChanged { focused = it.isFocused }
                                    .border(
                                        width = if (focused) 2.dp else 1.dp,
                                        color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                        shape = RoundedCornerShape(16.dp),
                                    )
                                    .clickable { onPlayChannel(ch) }
                                    .focusable()
                                    .padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                Text(
                                    text = "${idx + 1}",
                                    color = if (focused) palette.accent else palette.text.copy(alpha = 0.28f),
                                    fontSize = 44.sp,
                                    fontWeight = FontWeight.Black,
                                )
                                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(
                                        text = ch.name,
                                        color = palette.text,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = ch.epgNow?.title ?: ch.group.ifBlank { "Transmissão ao vivo" },
                                        color = palette.muted,
                                        fontSize = 11.sp,
                                        maxLines = 2,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // 5. ZAPPING RÁPIDO · IPTV & RÁDIOS AO VIVO
        if (quickChannels.isNotEmpty() || quickRadios.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = if (quickChannels.isNotEmpty()) "Zapping Rápido · IPTV" else "Rádios ao Vivo",
                            color = palette.text,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Abrir grade completa",
                            color = palette.accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .clickable { onOpenTab(if (quickChannels.isNotEmpty()) AndroidTab.IPTV else AndroidTab.RADIO) }
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }

                    if (quickChannels.isNotEmpty()) {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            items(quickChannels.take(10), key = { it.id }) { ch ->
                                var focused by remember { mutableStateOf(false) }
                                val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "chScale")
                                Row(
                                    modifier = Modifier
                                        .width(226.dp)
                                        .graphicsLayer {
                                            scaleX = scale
                                            scaleY = scale
                                        }
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(if (focused) palette.elevated else palette.panel)
                                        .onFocusChanged { focused = it.isFocused }
                                        .border(
                                            width = if (focused) 2.dp else 1.dp,
                                            color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                            shape = RoundedCornerShape(14.dp),
                                        )
                                        .clickable { onPlayChannel(ch) }
                                        .focusable()
                                        .padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(38.dp)
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(palette.elevated),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Icon(Icons.Rounded.Tv, contentDescription = null, tint = palette.accent, modifier = Modifier.size(20.dp))
                                    }
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(ch.name, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text(ch.epgNow?.title ?: ch.group.ifBlank { "Ao vivo" }, color = palette.muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                        }
                    } else {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            items(quickRadios.take(8), key = { it.id }) { st ->
                                var focused by remember { mutableStateOf(false) }
                                val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "radScale")
                                Row(
                                    modifier = Modifier
                                        .width(226.dp)
                                        .graphicsLayer {
                                            scaleX = scale
                                            scaleY = scale
                                        }
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(if (focused) palette.elevated else palette.panel)
                                        .onFocusChanged { focused = it.isFocused }
                                        .border(
                                            width = if (focused) 2.dp else 1.dp,
                                            color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                            shape = RoundedCornerShape(14.dp),
                                        )
                                        .clickable { onPlayRadio(st) }
                                        .focusable()
                                        .padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Icon(Icons.Rounded.Radio, contentDescription = null, tint = palette.accent, modifier = Modifier.size(22.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(st.name, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text("${st.country} · ${st.codec}", color = palette.muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // 6. PLACAR DA BOLA EMBEDDED SHELF
        if (matches.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Placar da Bola",
                            color = palette.text,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Ver todos os jogos",
                            color = palette.accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .clickable { onOpenTab(AndroidTab.FOOTBALL) }
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }

                    val featured = remember(matches) {
                        val live = matches.filter { it.state == "live" }
                        (if (live.isNotEmpty()) live else matches).take(4)
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(featured, key = { it.id }) { m ->
                            var focused by remember { mutableStateOf(false) }
                            val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "matchScale")
                            Column(
                                modifier = Modifier
                                    .width(250.dp)
                                    .graphicsLayer {
                                        scaleX = scale
                                        scaleY = scale
                                    }
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(if (focused) palette.elevated else palette.panel)
                                    .onFocusChanged { focused = it.isFocused }
                                    .border(
                                        width = if (focused) 2.dp else 1.dp,
                                        color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                        shape = RoundedCornerShape(16.dp),
                                    )
                                    .clickable { onOpenMatch(m) }
                                    .focusable()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(m.league, color = palette.muted, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                    Text(
                                        text = m.status,
                                        color = if (m.state == "live") palette.accent else palette.dim,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(m.home, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                                    Text(
                                        text = "${m.homeScore} × ${m.awayScore}",
                                        color = palette.accent,
                                        fontWeight = FontWeight.ExtraBold,
                                        fontSize = 14.sp,
                                        modifier = Modifier.padding(horizontal = 8.dp),
                                    )
                                    Text(m.away, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.End, modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TvFocusModuleCard(
    palette: KPlayerThemePalette,
    title: String,
    subtitle: String,
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "moduleScale")
    Column(
        modifier = modifier
            .height(114.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(18.dp))
            .background(if (focused) palette.elevated else palette.panel)
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                shape = RoundedCornerShape(18.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(16.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Box(
            modifier = Modifier
                .size(40.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(palette.accent.copy(alpha = 0.16f)),
            contentAlignment = Alignment.Center,
        ) {
            Icon(icon, contentDescription = null, tint = palette.accent, modifier = Modifier.size(22.dp))
        }
        Column {
            Text(
                text = title,
                color = palette.text,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = subtitle,
                color = palette.muted,
                fontSize = 11.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun TvAppLauncherTile(
    palette: KPlayerThemePalette,
    app: InstalledTvApp,
    isPinned: Boolean = false,
    flixSettings: FlixLauncherSettingsState = FlixLauncherSettingsState(),
    onTogglePin: (() -> Unit)? = null,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val targetScale = when {
        !focused || flixSettings.focusMotion == "none" -> 1f
        flixSettings.focusMotion == "spring" -> 1.07f
        else -> 1.04f
    }
    val scale by animateFloatAsState(targetScale, label = "appTileScale")
    val badgeColor = remember(app.packageName) {
        val idx = (app.packageName.hashCode() and 0x7FFFFFFF) % APP_BADGE_COLORS.size
        APP_BADGE_COLORS[idx]
    }
    val realIconBitmap = remember(app.packageName, app.icon) {
        runCatching {
            app.icon?.toBitmap(width = 96, height = 96)?.asImageBitmap()
        }.getOrNull()
    }
    val iconShape = when (flixSettings.iconShape) {
        "circle" -> CircleShape
        "squircle" -> RoundedCornerShape(16.dp)
        "banner" -> RoundedCornerShape(12.dp)
        else -> RoundedCornerShape(10.dp)
    }
    val iconDim = when (flixSettings.iconSize) {
        "small" -> 38.dp
        "large" -> 52.dp
        else -> 44.dp
    }
    val tileWidth = when {
        flixSettings.iconShape == "banner" -> 184.dp
        flixSettings.iconSize == "large" -> 168.dp
        flixSettings.iconSize == "small" -> 142.dp
        else -> 158.dp
    }
    val showLabel = when (flixSettings.appLabels) {
        "never" -> false
        "focus" -> focused
        else -> true
    }
    val glowBorderColor = if (focused) {
        if (flixSettings.colorGlow) badgeColor else palette.accent
    } else {
        palette.text.copy(alpha = 0.08f)
    }
    val bgColor = if (focused && flixSettings.colorGlow) {
        badgeColor.copy(alpha = 0.22f)
    } else if (focused) {
        palette.elevated
    } else {
        palette.panel
    }

    Column(
        modifier = modifier
            .width(tileWidth)
            .height(if (flixSettings.iconSize == "large") 126.dp else 118.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(18.dp))
            .background(bgColor)
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = glowBorderColor,
                shape = RoundedCornerShape(18.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(14.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            if (realIconBitmap != null) {
                Image(
                    bitmap = realIconBitmap,
                    contentDescription = app.label,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(iconDim)
                        .clip(iconShape),
                )
            } else {
                Box(
                    modifier = Modifier
                        .size(iconDim)
                        .clip(iconShape)
                        .background(badgeColor),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        text = app.label.take(2).uppercase(),
                        color = Color.White,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 15.sp,
                    )
                }
            }

            if (onTogglePin != null) {
                IconButton(
                    onClick = onTogglePin,
                    modifier = Modifier
                        .size(30.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (isPinned) palette.accent.copy(alpha = 0.18f) else palette.elevated),
                ) {
                    Icon(
                        Icons.Rounded.PushPin,
                        contentDescription = if (isPinned) "Remover dos fixados" else "Fixar na tela inicial",
                        tint = if (isPinned) palette.accent else palette.muted,
                        modifier = Modifier.size(16.dp),
                    )
                }
            } else if (isPinned) {
                Icon(
                    Icons.Rounded.PushPin,
                    contentDescription = "Fixado",
                    tint = palette.accent.copy(alpha = 0.75f),
                    modifier = Modifier.size(14.dp),
                )
            }
        }
        if (showLabel) {
            Column {
                Text(
                    text = app.label,
                    color = palette.text,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = if (app.isLeanback) "Android TV" else "App Android",
                    color = palette.muted,
                    fontSize = 11.sp,
                    maxLines = 1,
                )
            }
        }
    }
}

/**
 * Full TV Apps Drawer Grid Screen with Real Icons + Pin/Unpin Favorites.
 */
@Composable
fun TvAppsGridScreen(
    palette: KPlayerThemePalette,
    installedApps: List<InstalledTvApp>,
    pinnedAppPackages: Set<String> = emptySet(),
    launcherStatus: LauncherStatus,
    gridColumns: Int,
    onTogglePinApp: (String) -> Unit = {},
    onLaunchApp: (String) -> Unit,
    onRequestDefaultLauncher: () -> Unit,
) {
    val sortedApps = remember(installedApps, pinnedAppPackages) {
        installedApps.sortedWith(
            compareByDescending<InstalledTvApp> { pinnedAppPackages.contains(it.packageName) }
                .thenByDescending { it.isLeanback }
                .thenBy { it.label.lowercase() },
        )
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 28.dp, vertical = 18.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text(
                    text = "Aplicativos do Android TV Box",
                    color = palette.text,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    text = "${installedApps.size} detectados · ${pinnedAppPackages.size} fixado(s) na tela inicial",
                    color = palette.muted,
                    fontSize = 12.sp,
                )
            }
            OutlinedButton(
                onClick = onRequestDefaultLauncher,
                shape = RoundedCornerShape(12.dp),
            ) {
                Icon(Icons.Rounded.Home, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = if (launcherStatus.isDefaultHome) "Lançador Padrão Ativo" else "Definir como Launcher Padrão",
                    color = palette.text,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }

        LazyVerticalGrid(
            columns = GridCells.Fixed(gridColumns.coerceAtLeast(2)),
            contentPadding = PaddingValues(bottom = 80.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items(sortedApps, key = { it.packageName }) { app ->
                TvAppLauncherTile(
                    palette = palette,
                    app = app,
                    isPinned = pinnedAppPackages.contains(app.packageName),
                    onTogglePin = { onTogglePinApp(app.packageName) },
                    onClick = { onLaunchApp(app.packageName) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

/**
 * Unified Global Search Overlay with Android TV Remote Voice Microphone support.
 * Searches IPTV channels, Online Radios, Local Music, Local Videos, and Installed Apps.
 */
@Composable
fun TvGlobalSearchOverlay(
    palette: KPlayerThemePalette,
    initialQuery: String,
    channels: List<IptvChannel>,
    radios: List<RadioStation>,
    tracks: List<AudioTrack>,
    videos: List<VideoItem>,
    apps: List<InstalledTvApp>,
    onStartVoiceSearch: () -> Unit,
    onPlayChannel: (IptvChannel) -> Unit,
    onPlayRadio: (RadioStation) -> Unit,
    onPlayTrack: (AudioTrack) -> Unit,
    onPlayVideo: (VideoItem) -> Unit,
    onLaunchApp: (String) -> Unit,
    onClose: () -> Unit,
) {
    var query by remember(initialQuery) { mutableStateOf(initialQuery) }
    val q = query.trim().lowercase()

    val matchedChannels = remember(q, channels) {
        if (q.isBlank()) channels.take(6) else channels.filter { it.name.lowercase().contains(q) || it.group.lowercase().contains(q) }.take(8)
    }
    val matchedRadios = remember(q, radios) {
        if (q.isBlank()) radios.take(5) else radios.filter { it.name.lowercase().contains(q) || it.country.lowercase().contains(q) }.take(6)
    }
    val matchedTracks = remember(q, tracks) {
        if (q.isBlank()) tracks.take(5) else tracks.filter { it.title.lowercase().contains(q) || it.artist.lowercase().contains(q) }.take(6)
    }
    val matchedVideos = remember(q, videos) {
        if (q.isBlank()) videos.take(4) else videos.filter { it.title.lowercase().contains(q) }.take(6)
    }
    val matchedApps = remember(q, apps) {
        if (q.isBlank()) apps.take(6) else apps.filter { it.label.lowercase().contains(q) || it.packageName.lowercase().contains(q) }.take(8)
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black.copy(alpha = 0.86f))
            .padding(horizontal = 32.dp, vertical = 24.dp),
        contentAlignment = Alignment.TopCenter,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 920.dp)
                .fillMaxSize()
                .clip(RoundedCornerShape(24.dp))
                .background(palette.bg)
                .border(1.dp, palette.accent.copy(alpha = 0.35f), RoundedCornerShape(24.dp))
                .padding(22.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = { Text("Buscar canais IPTV, filmes, rádios, músicas ou apps...") },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = palette.accent) },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = onStartVoiceSearch,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
                ) {
                    Icon(Icons.Rounded.Mic, contentDescription = "Busca por voz", tint = if (palette.isLight) Color.White else Color(0xFF080A0C))
                    Spacer(Modifier.width(6.dp))
                    Text("Voz", color = if (palette.isLight) Color.White else Color(0xFF080A0C), fontWeight = FontWeight.Bold)
                }
                IconButton(onClick = onClose) {
                    Icon(Icons.Rounded.Close, contentDescription = "Fechar busca", tint = palette.text)
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                if (matchedChannels.isNotEmpty()) {
                    item { Text("Canais IPTV (${matchedChannels.size})", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                    items(matchedChannels, key = { "ch:${it.id}" }) { ch ->
                        SearchResultRow(
                            palette = palette,
                            icon = Icons.Rounded.Tv,
                            title = ch.name,
                            subtitle = ch.epgNow?.title ?: ch.group.ifBlank { "IPTV ao vivo" },
                            onClick = { onPlayChannel(ch); onClose() },
                        )
                    }
                }
                if (matchedApps.isNotEmpty()) {
                    item { Text("Apps do TV Box (${matchedApps.size})", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                    items(matchedApps, key = { "app:${it.packageName}" }) { app ->
                        SearchResultRow(
                            palette = palette,
                            icon = Icons.Rounded.Apps,
                            title = app.label,
                            subtitle = if (app.isLeanback) "Android TV" else "App Android",
                            onClick = { onLaunchApp(app.packageName); onClose() },
                        )
                    }
                }
                if (matchedRadios.isNotEmpty()) {
                    item { Text("Rádios Online (${matchedRadios.size})", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                    items(matchedRadios, key = { "rad:${it.id}" }) { st ->
                        SearchResultRow(
                            palette = palette,
                            icon = Icons.Rounded.Radio,
                            title = st.name,
                            subtitle = "${st.country} · ${st.codec}",
                            onClick = { onPlayRadio(st); onClose() },
                        )
                    }
                }
                if (matchedTracks.isNotEmpty()) {
                    item { Text("Músicas Locais (${matchedTracks.size})", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                    items(matchedTracks, key = { "trk:${it.id}" }) { t ->
                        SearchResultRow(
                            palette = palette,
                            icon = Icons.Rounded.LibraryMusic,
                            title = t.title,
                            subtitle = "${t.artist} · ${t.format}",
                            onClick = { onPlayTrack(t); onClose() },
                        )
                    }
                }
                if (matchedVideos.isNotEmpty()) {
                    item { Text("Vídeos Locais (${matchedVideos.size})", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                    items(matchedVideos, key = { "vid:${it.id}" }) { v ->
                        SearchResultRow(
                            palette = palette,
                            icon = Icons.Rounded.Movie,
                            title = v.title,
                            subtitle = v.folderName,
                            onClick = { onPlayVideo(v); onClose() },
                        )
                    }
                }
                if (matchedChannels.isEmpty() && matchedApps.isEmpty() && matchedRadios.isEmpty() && matchedTracks.isEmpty() && matchedVideos.isEmpty()) {
                    item {
                        Text(
                            text = "Nenhum resultado encontrado para \"$query\".",
                            color = palette.muted,
                            fontSize = 14.sp,
                            modifier = Modifier.padding(vertical = 24.dp),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SearchResultRow(
    palette: KPlayerThemePalette,
    icon: ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(if (focused) palette.elevated else palette.panel)
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                shape = RoundedCornerShape(14.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Icon(icon, contentDescription = null, tint = palette.accent, modifier = Modifier.size(20.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(title, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, color = palette.muted, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

/**
 * Broadcast News-Channel style lower-third ticker docked at the bottom of the TV screen.
 * Smoothly rotates across: Weather forecast, Live news headlines, Favorite team score, and Live broadcast status.
 */
@Composable
fun TvBottomNewsTicker(
    palette: KPlayerThemePalette,
    weather: WeatherSummary?,
    newsHeadlines: List<NewsHeadline>,
    matches: List<FootballMatch>,
    favoriteTeam: String,
    quickChannels: List<IptvChannel>,
    playback: PlaybackUiState,
    onOpenTab: (AndroidTab) -> Unit,
    onOpenMatch: (FootballMatch) -> Unit,
    onPlayChannel: (IptvChannel) -> Unit,
) {
    val slideLabels = remember { listOf("Clima", "Notícias", "Meu Time", "Ao Vivo") }
    var activeSlide by remember { mutableIntStateOf(0) }
    var newsIdx by remember { mutableIntStateOf(0) }
    var liveIdx by remember { mutableIntStateOf(0) }
    var paused by remember { mutableStateOf(false) }
    var barFocused by remember { mutableStateOf(false) }

    LaunchedEffect(paused, barFocused, newsHeadlines.size, quickChannels.size) {
        if (paused || barFocused) return@LaunchedEffect
        while (true) {
            delay(6500L)
            activeSlide = (activeSlide + 1) % slideLabels.size
            if (activeSlide == 1 && newsHeadlines.isNotEmpty()) {
                newsIdx = (newsIdx + 1) % newsHeadlines.size
            }
            if (activeSlide == 3 && quickChannels.isNotEmpty()) {
                liveIdx = (liveIdx + 1) % quickChannels.size.coerceAtMost(12)
            }
        }
    }

    val favoriteMatch = remember(matches, favoriteTeam) {
        val needle = normalizeTeamQuery(favoriteTeam)
        if (needle.length >= 3) {
            matches.firstOrNull { m ->
                val h = normalizeTeamQuery(m.home)
                val a = normalizeTeamQuery(m.away)
                h.contains(needle) || needle.contains(h) || a.contains(needle) || needle.contains(a)
            }
        } else null
    }
    val tickerMatch = favoriteMatch
        ?: matches.firstOrNull { it.state == "live" }
        ?: matches.firstOrNull()
    val liveMatchesCount = remember(matches) { matches.count { it.state == "live" } }
    val featuredChannel = remember(quickChannels, liveIdx) {
        if (quickChannels.isEmpty()) null else quickChannels[liveIdx % quickChannels.size]
    }
    val activeHeadline = remember(newsHeadlines, newsIdx) {
        if (newsHeadlines.isEmpty()) null else newsHeadlines[newsIdx % newsHeadlines.size]
    }

    val badgeColor = if (activeSlide == 3) Color(0xFFDC2626) else palette.accent
    val badgeTextColor = if (activeSlide == 3) {
        Color.White
    } else if (palette.isLight) {
        Color.White
    } else {
        Color(0xFF080A0C)
    }
    val badgeIcon = when (activeSlide) {
        0 -> if (weather?.isDay == false) Icons.Rounded.Cloud else Icons.Rounded.WbSunny
        1 -> Icons.Rounded.Newspaper
        2 -> Icons.Rounded.SportsSoccer
        else -> if (playback.activeRadio != null && playback.isPlaying) Icons.Rounded.Radio else Icons.Rounded.Tv
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(palette.panel.copy(alpha = 0.96f)),
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(1.dp)
                .background(palette.text.copy(alpha = 0.14f)),
        )
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(46.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            // Left Broadcast Category Block
            Row(
                modifier = Modifier
                    .width(126.dp)
                    .height(46.dp)
                    .background(badgeColor)
                    .clickable { activeSlide = (activeSlide + 1) % slideLabels.size }
                    .padding(horizontal = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
            ) {
                Icon(
                    imageVector = badgeIcon,
                    contentDescription = null,
                    tint = badgeTextColor,
                    modifier = Modifier.size(16.dp),
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    text = slideLabels[activeSlide],
                    color = badgeTextColor,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.ExtraBold,
                    maxLines = 1,
                )
            }

            // Center Smoothly Animated Ticker Stage
            Box(
                modifier = Modifier
                    .weight(1f)
                    .height(46.dp)
                    .onFocusChanged { barFocused = it.isFocused }
                    .border(
                        width = if (barFocused) 2.dp else 0.dp,
                        color = if (barFocused) palette.accent else Color.Transparent,
                    )
                    .clickable {
                        when (activeSlide) {
                            0 -> onOpenTab(AndroidTab.HOME)
                            1 -> onOpenTab(AndroidTab.HOME)
                            2 -> if (tickerMatch != null) onOpenMatch(tickerMatch) else onOpenTab(AndroidTab.FOOTBALL)
                            else -> if (featuredChannel != null) onPlayChannel(featuredChannel) else onOpenTab(AndroidTab.IPTV)
                        }
                    }
                    .focusable()
                    .padding(horizontal = 16.dp),
                contentAlignment = Alignment.CenterStart,
            ) {
                AnimatedContent(
                    targetState = Triple(activeSlide, newsIdx, liveIdx),
                    transitionSpec = {
                        (slideInVertically(animationSpec = tween(340)) { it / 2 } + fadeIn(tween(340))) togetherWith
                            (slideOutVertically(animationSpec = tween(240)) { -it / 2 } + fadeOut(tween(240)))
                    },
                    label = "tvBottomNewsTickerSlide",
                ) { (slide, _, _) ->
                    when (slide) {
                        // 0: CLIMA + PREVISÃO
                        0 -> Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (weather != null) {
                                Text(
                                    text = "${weather.tempC}°C",
                                    color = palette.accent,
                                    fontSize = 14.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                )
                                val weekSummary = weather.daily.take(3).joinToString(" / ") { d ->
                                    "${d.dayLabel} ${d.tempMaxC}°/${d.tempMinC}°"
                                }
                                Text(
                                    text = buildString {
                                        append("${weather.city} · ${weather.condition}")
                                        if (weekSummary.isNotBlank()) append(" · $weekSummary")
                                    },
                                    color = palette.text,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            } else {
                                Text(
                                    text = "Atualizando previsão do tempo local e tendência da semana...",
                                    color = palette.muted,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }

                        // 1: MANCHETES DE NOTÍCIAS
                        1 -> Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (activeHeadline != null) {
                                Text(
                                    text = activeHeadline.source,
                                    color = palette.accent,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                )
                                Text(
                                    text = "· ${activeHeadline.title}",
                                    color = palette.text,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            } else {
                                Text(
                                    text = "Sincronizando principais manchetes do Brasil e do mundo...",
                                    color = palette.muted,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }

                        // 2: PLACAR DO TIME FAVORITO
                        2 -> Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (tickerMatch != null) {
                                Text(
                                    text = if (favoriteMatch != null) favoriteTeam else tickerMatch.league,
                                    color = if (tickerMatch.state == "live") Color(0xFFEF4444) else palette.accent,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                )
                                Text(
                                    text = "· ${tickerMatch.home} ${tickerMatch.homeScore} × ${tickerMatch.awayScore} ${tickerMatch.away} · ${tickerMatch.status}",
                                    color = palette.text,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            } else {
                                Text(
                                    text = "$favoriteTeam · Aguardando placares e jogos da rodada",
                                    color = palette.muted,
                                    fontSize = 13.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }

                        // 3: STATUS DE TRANSMISSÕES AO VIVO
                        else -> Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            val activeRadio = playback.activeRadio
                            val activeTrack = playback.activeTrack
                            when {
                                activeRadio != null && playback.isPlaying -> {
                                    Text(
                                        text = "No ar agora",
                                        color = Color(0xFFEF4444),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                    )
                                    Text(
                                        text = "· Rádio ${activeRadio.name} · ${quickChannels.size} canais de TV ao vivo",
                                        color = palette.text,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }

                                activeTrack != null && playback.isPlaying -> {
                                    Text(
                                        text = "Tocando",
                                        color = palette.accent,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                    )
                                    Text(
                                        text = "· ${activeTrack.title} — ${activeTrack.artist} · ${quickChannels.size} canais ao vivo",
                                        color = palette.text,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }

                                featuredChannel != null -> {
                                    Text(
                                        text = "${quickChannels.size} canais no ar",
                                        color = Color(0xFFEF4444),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                        maxLines = 1,
                                    )
                                    val liveSportsNote = if (liveMatchesCount > 0) " · $liveMatchesCount jogos ao vivo" else ""
                                    Text(
                                        text = "· ${featuredChannel.name} (${featuredChannel.group})$liveSportsNote",
                                        color = palette.text,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.SemiBold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }

                                else -> {
                                    Text(
                                        text = if (liveMatchesCount > 0) {
                                            "$liveMatchesCount partidas ao vivo · Abrir grade de canais IPTV"
                                        } else {
                                            "Grade de TV ao vivo e rádios pronta para sintonizar"
                                        },
                                        color = palette.muted,
                                        fontSize = 13.sp,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // Right Controls: Prev / Pause / Next + 4-Segment Indicator
            Row(
                modifier = Modifier.padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                IconButton(
                    onClick = { activeSlide = (activeSlide - 1 + slideLabels.size) % slideLabels.size },
                    modifier = Modifier.size(32.dp),
                ) {
                    Icon(
                        Icons.Rounded.ChevronLeft,
                        contentDescription = "Item anterior",
                        tint = palette.muted,
                        modifier = Modifier.size(18.dp),
                    )
                }
                IconButton(
                    onClick = { paused = !paused },
                    modifier = Modifier.size(32.dp),
                ) {
                    Icon(
                        if (paused) Icons.Rounded.PlayArrow else Icons.Rounded.Pause,
                        contentDescription = if (paused) "Retomar" else "Pausar",
                        tint = if (paused) palette.accent else palette.muted,
                        modifier = Modifier.size(16.dp),
                    )
                }
                IconButton(
                    onClick = { activeSlide = (activeSlide + 1) % slideLabels.size },
                    modifier = Modifier.size(32.dp),
                ) {
                    Icon(
                        Icons.Rounded.ChevronRight,
                        contentDescription = "Próximo item",
                        tint = palette.muted,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
        }
    }
}

