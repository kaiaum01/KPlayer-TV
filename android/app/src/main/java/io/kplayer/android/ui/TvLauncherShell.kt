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
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Check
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
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SettingsEthernet
import androidx.compose.material.icons.rounded.SettingsRemote
import androidx.compose.material.icons.rounded.SportsSoccer
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material.icons.rounded.Usb
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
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
import io.kplayer.android.smarthome.TuyaSmartDevice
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
 * Minimalist 3-Zone Top Android TV Launcher Bar optimized for D-Pad remote navigation.
 * Zone 1: Brand wordmark
 * Zone 2: Clean single-line navigation tabs with crisp D-Pad focus highlight
 * Zone 3: Single primary action (Ajustes / Update)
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
    val navTabs = listOf(
        AndroidTab.HOME to "Início",
        AndroidTab.IPTV to "Ao Vivo",
        AndroidTab.RADIO to "Rádio",
        AndroidTab.MUSIC to "Músicas",
        AndroidTab.SMARTHOME to "Casa Smart",
        AndroidTab.APPS to "Apps",
    )

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(64.dp)
            .background(palette.bg.copy(alpha = 0.92f))
            .padding(horizontal = 28.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        // Zone 1: Brand Wordmark
        var brandFocused by remember { mutableStateOf(false) }
        Text(
            text = "KPlayer TV",
            color = if (brandFocused) Color(0xFF0E1014) else palette.text,
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            modifier = Modifier
                .clip(RoundedCornerShape(10.dp))
                .onFocusChanged { brandFocused = it.isFocused }
                .background(if (brandFocused) Color(0xFFF1F3F4) else Color.Transparent)
                .clickable { onSelectTab(AndroidTab.HOME) }
                .focusable()
                .padding(horizontal = 10.dp, vertical = 6.dp),
        )

        // Zone 2: Clean Single-Line Navigation Links
        LazyRow(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 20.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterHorizontally),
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
                        .clip(RoundedCornerShape(10.dp))
                        .onFocusChanged { focused = it.isFocused }
                        .background(if (focused) Color(0xFFF1F3F4) else Color.Transparent)
                        .clickable { onSelectTab(tab) }
                        .focusable()
                        .padding(horizontal = 14.dp, vertical = 7.dp),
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

        // Zone 3: Single Primary Action (Ajustes / Atualizar)
        var settingsFocused by remember { mutableStateOf(false) }
        val settingsScale by animateFloatAsState(if (settingsFocused) 1.05f else 1f, label = "settingsBtnScale")
        Row(
            modifier = Modifier
                .graphicsLayer {
                    scaleX = settingsScale
                    scaleY = settingsScale
                }
                .clip(RoundedCornerShape(12.dp))
                .onFocusChanged { settingsFocused = it.isFocused }
                .background(
                    when {
                        settingsFocused -> Color(0xFFF1F3F4)
                        updateAvailable -> palette.accent
                        else -> palette.panel
                    },
                )
                .border(
                    width = if (settingsFocused) 2.dp else 1.dp,
                    color = if (settingsFocused) Color(0xFFF1F3F4) else palette.text.copy(alpha = 0.12f),
                    shape = RoundedCornerShape(12.dp),
                )
                .clickable(onClick = onOpenSettings)
                .focusable()
                .padding(horizontal = 14.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(7.dp),
        ) {
            Icon(
                imageVector = if (updateAvailable) Icons.Rounded.SystemUpdate else Icons.Rounded.Settings,
                contentDescription = "Ajustes",
                tint = when {
                    settingsFocused -> Color(0xFF0E1014)
                    updateAvailable -> if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                    else -> palette.text
                },
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = if (updateAvailable) "Atualizar v$latestVersion" else "Ajustes",
                color = when {
                    settingsFocused -> Color(0xFF0E1014)
                    updateAvailable -> if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                    else -> palette.text
                },
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
            )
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
    smartDevices: List<TuyaSmartDevice> = emptyList(),
    homeSmartPins: Set<String> = emptySet(),
    homeSmartCustomized: Boolean = false,
    smartBusyDeviceId: String? = null,
    updateDownloading: Boolean = false,
    updateDownloadProgress: Float = 0f,
    onToggleSmartDevice: (TuyaSmartDevice, Boolean) -> Unit = { _, _ -> },
    onToggleHomeSmartPin: (String) -> Unit = {},
    onBulkSmartOff: () -> Unit = {},
    onRefreshSmartDevices: () -> Unit = {},
    onInstallUpdateNow: () -> Unit = onOpenSettings,
) {
    val firstTileFocusRequester = remember { FocusRequester() }
    var showSmartPicker by remember { mutableStateOf(false) }
    var nowMillis by remember { mutableStateOf(System.currentTimeMillis()) }

    LaunchedEffect(Unit) {
        runCatching { firstTileFocusRequester.requestFocus() }
        while (true) {
            nowMillis = System.currentTimeMillis()
            delay(30_000L)
        }
    }

    val localeBr = remember { Locale("pt", "BR") }
    val timeText = remember(nowMillis) {
        SimpleDateFormat("HH:mm", localeBr).format(Date(nowMillis))
    }
    val dateText = remember(nowMillis) {
        SimpleDateFormat("EEEE, dd 'de' MMMM", localeBr)
            .format(Date(nowMillis))
            .replaceFirstChar { it.uppercase(localeBr) }
    }

    val homeSmartDevices = remember(smartDevices, homeSmartPins, homeSmartCustomized) {
        if (homeSmartCustomized) {
            smartDevices.filter { it.id in homeSmartPins }
        } else {
            smartDevices.take(6)
        }
    }
    val activeSmartCount = remember(smartDevices) {
        smartDevices.count { it.online && it.isOn }
    }

    val primaryModules = remember(
        quickChannels.size,
        quickRadios.size,
        audioTracks.size,
        videos.size,
        smartDevices.size,
        installedApps.size,
    ) {
        listOf(
            BuiltInTvModule(
                title = "TV ao Vivo",
                subtitle = if (quickChannels.isNotEmpty()) "${quickChannels.size} canais" else "IPTV",
                icon = Icons.Rounded.Tv,
                onClick = { onOpenTab(AndroidTab.IPTV) },
            ),
            BuiltInTvModule(
                title = "Rádio",
                subtitle = if (quickRadios.isNotEmpty()) "${quickRadios.size} estações" else "Ao vivo",
                icon = Icons.Rounded.Radio,
                onClick = { onOpenTab(AndroidTab.RADIO) },
            ),
            BuiltInTvModule(
                title = "Músicas",
                subtitle = if (audioTracks.isNotEmpty()) "${audioTracks.size} faixas" else "Biblioteca",
                icon = Icons.Rounded.LibraryMusic,
                onClick = { onOpenTab(AndroidTab.MUSIC) },
            ),
            BuiltInTvModule(
                title = "Vídeos",
                subtitle = if (videos.isNotEmpty()) "${videos.size} arquivos" else "Mídia local",
                icon = Icons.Rounded.Movie,
                onClick = {
                    if (videos.isNotEmpty()) onOpenVideos() else onOpenTab(AndroidTab.MUSIC)
                },
            ),
            BuiltInTvModule(
                title = "Casa Smart",
                subtitle = if (smartDevices.isNotEmpty()) "${smartDevices.size} dispositivos" else "Smart Life",
                icon = Icons.Rounded.Lightbulb,
                onClick = { onOpenTab(AndroidTab.SMARTHOME) },
            ),
            BuiltInTvModule(
                title = "Apps",
                subtitle = if (installedApps.isNotEmpty()) "${installedApps.size} instalados" else "TV Box",
                icon = Icons.Rounded.Apps,
                onClick = { onOpenTab(AndroidTab.APPS) },
            ),
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = if (isWide) 36.dp else 20.dp),
        contentPadding = PaddingValues(top = 18.dp, bottom = 36.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        // 1. Minimalist Header: Time + Date + Weather + Active Playback shortcut
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = timeText,
                        color = palette.text,
                        fontSize = if (isWide) 46.sp else 38.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = dateText,
                            color = palette.muted,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Medium,
                        )
                        if (weather != null) {
                            Text(
                                text = "• ${weather.tempC}°C ${weather.city}",
                                color = palette.muted,
                                fontSize = 15.sp,
                            )
                        }
                    }
                }

                val activePlaybackTitle = playback.activeIptv?.name
                    ?: playback.activeVideo?.title
                    ?: playback.activeTrack?.title
                    ?: playback.activeRadio?.name
                    ?: ""

                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (activePlaybackTitle.isNotBlank()) {
                        TvMinimalActionButton(
                            palette = palette,
                            label = activePlaybackTitle,
                            icon = if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                            highlighted = true,
                            onClick = onOpenNowPlaying,
                        )
                    }
                    if (!launcherStatus.isDefaultHome) {
                        TvMinimalActionButton(
                            palette = palette,
                            label = "Definir Launcher",
                            icon = Icons.Rounded.Home,
                            highlighted = false,
                            onClick = onRequestDefaultLauncher,
                        )
                    }
                }
            }
        }

        // Optional Automatic Update Progress / Install Banner
        if (updateDownloading || updateInfo?.updateAvailable == true) {
            item {
                val latestLabel = updateInfo?.latestVersion?.ifBlank { "nova" } ?: "nova"
                val firstUpdateNote = updateInfo?.notes?.firstOrNull().orEmpty()
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(palette.panel)
                        .border(1.5.dp, palette.accent.copy(alpha = 0.65f), RoundedCornerShape(16.dp))
                        .padding(horizontal = 20.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = if (updateDownloading) {
                                "Atualização automática v$latestLabel em andamento (${(updateDownloadProgress * 100).toInt()}%)"
                            } else {
                                "Nova versão v$latestLabel disponível"
                            },
                            color = palette.text,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                        if (updateDownloading) {
                            LinearProgressIndicator(
                                progress = { updateDownloadProgress.coerceIn(0f, 1f) },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(5.dp)
                                    .clip(RoundedCornerShape(4.dp)),
                                color = palette.accent,
                                trackColor = palette.elevated,
                            )
                        } else if (firstUpdateNote.isNotBlank()) {
                            Text(
                                text = firstUpdateNote,
                                color = palette.muted,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                    if (!updateDownloading) {
                        Spacer(Modifier.width(16.dp))
                        TvMinimalActionButton(
                            palette = palette,
                            label = "Instalar agora",
                            icon = Icons.Rounded.SystemUpdate,
                            highlighted = true,
                            onClick = onInstallUpdateNow,
                        )
                    }
                }
            }
        }

        // 2. Primary 6-Button D-Pad Navigation Grid
        item {
            val cols = if (isWide) 3 else 2
            val rows = primaryModules.chunked(cols)
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                rows.forEachIndexed { rowIdx, rowModules ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        rowModules.forEachIndexed { colIdx, mod ->
                            val isFirst = rowIdx == 0 && colIdx == 0
                            TvFocusModuleCard(
                                palette = palette,
                                title = mod.title,
                                subtitle = mod.subtitle,
                                icon = mod.icon,
                                onClick = mod.onClick,
                                modifier = Modifier
                                    .weight(1f)
                                    .then(
                                        if (isFirst) Modifier.focusRequester(firstTileFocusRequester)
                                        else Modifier,
                                    ),
                            )
                        }
                        repeat(cols - rowModules.size) {
                            Spacer(Modifier.weight(1f))
                        }
                    }
                }
            }
        }

        // 3. Configurable ON/OFF Smart Device Buttons right on Home
        item {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = "Botões Liga / Desliga",
                            color = palette.text,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = when {
                                smartDevices.isEmpty() -> "Conecte sua conta Smart Life para acionar pela tela inicial"
                                activeSmartCount > 0 -> "$activeSmartCount de ${smartDevices.size} ligados agora"
                                else -> "Todos os ${smartDevices.size} dispositivos desligados"
                            },
                            color = palette.muted,
                            fontSize = 13.sp,
                        )
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        if (smartDevices.isNotEmpty()) {
                            TvMinimalActionButton(
                                palette = palette,
                                label = if (showSmartPicker) "Concluir" else "Escolher botões",
                                icon = if (showSmartPicker) Icons.Rounded.Check else Icons.Rounded.Tune,
                                highlighted = showSmartPicker,
                                onClick = { showSmartPicker = !showSmartPicker },
                            )
                            TvMinimalActionButton(
                                palette = palette,
                                label = "Atualizar",
                                icon = Icons.Rounded.Refresh,
                                highlighted = false,
                                onClick = onRefreshSmartDevices,
                            )
                        }
                        if (activeSmartCount > 0) {
                            TvMinimalActionButton(
                                palette = palette,
                                label = "Desligar tudo",
                                icon = Icons.Rounded.PowerSettingsNew,
                                highlighted = false,
                                onClick = onBulkSmartOff,
                            )
                        }
                    }
                }

                // Inline D-Pad picker to add/remove ON/OFF buttons from Home
                if (showSmartPicker && smartDevices.isNotEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(palette.panel)
                            .border(1.dp, palette.dim, RoundedCornerShape(16.dp))
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "Selecione quais dispositivos aparecem na tela inicial:",
                            color = palette.muted,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Medium,
                        )
                        val pickerCols = if (isWide) 3 else 2
                        smartDevices.chunked(pickerCols).forEach { chunk ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                chunk.forEach { dev ->
                                    val isPinned = if (homeSmartCustomized) {
                                        dev.id in homeSmartPins
                                    } else {
                                        homeSmartDevices.any { it.id == dev.id }
                                    }
                                    TvSmartPinChoiceChip(
                                        palette = palette,
                                        label = dev.name,
                                        selected = isPinned,
                                        onClick = { onToggleHomeSmartPin(dev.id) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                                repeat(pickerCols - chunk.size) {
                                    Spacer(Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }

                when {
                    smartDevices.isEmpty() -> {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(palette.panel)
                                .border(1.dp, palette.dim, RoundedCornerShape(16.dp))
                                .padding(horizontal = 20.dp, vertical = 18.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    text = "Nenhum dispositivo vinculado",
                                    color = palette.text,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                Text(
                                    text = "Faça login com QR Code na Casa Smart para adicionar botões de liga e desliga aqui.",
                                    color = palette.muted,
                                    fontSize = 13.sp,
                                )
                            }
                            Spacer(Modifier.width(16.dp))
                            TvMinimalActionButton(
                                palette = palette,
                                label = "Conectar QR Code",
                                icon = Icons.Rounded.QrCode2,
                                highlighted = true,
                                onClick = { onOpenTab(AndroidTab.SMARTHOME) },
                            )
                        }
                    }

                    homeSmartDevices.isEmpty() -> {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(palette.panel)
                                .border(1.dp, palette.dim, RoundedCornerShape(16.dp))
                                .padding(horizontal = 20.dp, vertical = 18.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Nenhum botão fixado na tela inicial.",
                                color = palette.muted,
                                fontSize = 14.sp,
                            )
                            TvMinimalActionButton(
                                palette = palette,
                                label = "Escolher botões",
                                icon = Icons.Rounded.Tune,
                                highlighted = true,
                                onClick = { showSmartPicker = true },
                            )
                        }
                    }

                    else -> {
                        val smartCols = if (isWide) 3 else 2
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            homeSmartDevices.chunked(smartCols).forEach { rowDevices ->
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                ) {
                                    rowDevices.forEach { dev ->
                                        TvSmartQuickToggleButton(
                                            palette = palette,
                                            device = dev,
                                            busy = smartBusyDeviceId == dev.id,
                                            onToggle = { onToggleSmartDevice(dev, !dev.isOn) },
                                            modifier = Modifier.weight(1f),
                                        )
                                    }
                                    repeat(smartCols - rowDevices.size) {
                                        Spacer(Modifier.weight(1f))
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // 4. Continue Watching / Recent History (only shown when user has real playback history)
        if (recentHistory.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            Icons.Rounded.History,
                            contentDescription = null,
                            tint = palette.muted,
                            modifier = Modifier.size(18.dp),
                        )
                        Text(
                            text = "Continuar",
                            color = palette.text,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(recentHistory.take(8), key = { it.id }) { item ->
                            TvRecentResumeCard(
                                palette = palette,
                                item = item,
                                onClick = { onResumeRecent(item) },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun TvMinimalActionButton(
    palette: KPlayerThemePalette,
    label: String,
    icon: ImageVector,
    highlighted: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (focused) 1.05f else 1f, label = "actionBtnScale")
    Row(
        modifier = modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(12.dp))
            .background(
                when {
                    focused -> Color(0xFFF1F3F4)
                    highlighted -> palette.accent
                    else -> palette.panel
                },
            )
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = if (focused) Color.White else if (highlighted) palette.accent else palette.dim,
                shape = RoundedCornerShape(12.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(horizontal = 14.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val contentColor = when {
            focused -> Color(0xFF0E1014)
            highlighted -> Color(0xFF0E1014)
            else -> palette.text
        }
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = contentColor,
            modifier = Modifier.size(17.dp),
        )
        Text(
            text = label,
            color = contentColor,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun TvSmartPinChoiceChip(
    palette: KPlayerThemePalette,
    label: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    Row(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(
                when {
                    focused -> Color(0xFFF1F3F4)
                    selected -> palette.accent.copy(alpha = 0.2f)
                    else -> palette.elevated
                },
            )
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = when {
                    focused -> Color.White
                    selected -> palette.accent
                    else -> palette.dim
                },
                shape = RoundedCornerShape(12.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(horizontal = 12.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(
            imageVector = if (selected) Icons.Rounded.Check else Icons.Rounded.PushPin,
            contentDescription = null,
            tint = if (focused) Color(0xFF0E1014) else if (selected) palette.accent else palette.muted,
            modifier = Modifier.size(16.dp),
        )
        Text(
            text = label,
            color = if (focused) Color(0xFF0E1014) else palette.text,
            fontSize = 13.sp,
            fontWeight = FontWeight.Medium,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
    }
}

@Composable
private fun TvSmartQuickToggleButton(
    palette: KPlayerThemePalette,
    device: TuyaSmartDevice,
    busy: Boolean,
    onToggle: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "smartBtnScale")
    val isOn = device.isOn
    val isOffline = !device.online

    val bgColor = when {
        focused -> Color(0xFFF1F3F4)
        isOn -> palette.accent.copy(alpha = 0.22f)
        else -> palette.panel
    }
    val borderColor = when {
        focused -> Color.White
        isOn -> palette.accent
        else -> palette.dim
    }
    val titleColor = if (focused) Color(0xFF0E1014) else palette.text
    val subColor = when {
        focused -> Color(0xFF334155)
        isOffline -> Color(0xFF94A3B8)
        isOn -> palette.accent
        else -> palette.muted
    }

    Row(
        modifier = modifier
            .height(92.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(16.dp))
            .background(bgColor)
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.5.dp else 1.5.dp,
                color = borderColor,
                shape = RoundedCornerShape(16.dp),
            )
            .clickable(enabled = !busy, onClick = onToggle)
            .focusable()
            .padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = device.name,
                color = titleColor,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = when {
                    busy -> "Enviando..."
                    isOffline -> "Offline"
                    isOn -> "LIGADO"
                    else -> "DESLIGADO"
                },
                color = subColor,
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                maxLines = 1,
            )
            val deviceSubtitle = when (device.category.lowercase(Locale.ROOT)) {
                "dj" -> "Lâmpada"
                "cz" -> "Tomada"
                "kg" -> "Interruptor"
                "kt" -> "Ar-condicionado"
                else -> if (device.fromCloud) "Smart Life" else device.ip
            }
            if (deviceSubtitle.isNotBlank()) {
                Text(
                    text = deviceSubtitle,
                    color = if (focused) Color(0xFF475569) else palette.muted,
                    fontSize = 11.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }

        Spacer(Modifier.width(12.dp))

        Box(
            modifier = Modifier
                .size(44.dp)
                .clip(CircleShape)
                .background(
                    when {
                        focused && isOn -> palette.accent
                        focused -> Color(0xFFCBD5E1)
                        isOn -> palette.accent
                        else -> palette.elevated
                    },
                ),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = Icons.Rounded.PowerSettingsNew,
                contentDescription = if (isOn) "Desligar" else "Ligar",
                tint = if (isOn || focused) Color(0xFF0E1014) else palette.muted,
                modifier = Modifier.size(22.dp),
            )
        }
    }
}

@Composable
private fun TvRecentResumeCard(
    palette: KPlayerThemePalette,
    item: RecentMediaItem,
    onClick: () -> Unit,
) {
    var focused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (focused) 1.04f else 1f, label = "recentScale")
    Column(
        modifier = Modifier
            .width(210.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(14.dp))
            .background(if (focused) Color(0xFFF1F3F4) else palette.panel)
            .onFocusChanged { focused = it.isFocused }
            .border(
                width = if (focused) 2.5.dp else 1.dp,
                color = if (focused) Color.White else palette.dim,
                shape = RoundedCornerShape(14.dp),
            )
            .clickable(onClick = onClick)
            .focusable()
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(
            text = item.title,
            color = if (focused) Color(0xFF0E1014) else palette.text,
            fontSize = 14.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            text = item.subtitle.ifBlank { item.kind.uppercase(Locale.ROOT) },
            color = if (focused) Color(0xFF475569) else palette.muted,
            fontSize = 12.sp,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )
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

