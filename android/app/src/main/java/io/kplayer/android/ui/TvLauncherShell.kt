package io.kplayer.android.ui

import androidx.annotation.DrawableRes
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Apps
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LibraryMusic
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.SportsSoccer
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.kplayer.android.R
import io.kplayer.android.data.AndroidTab
import io.kplayer.android.data.AppUpdateInfo
import io.kplayer.android.data.AudioTrack
import io.kplayer.android.data.FootballMatch
import io.kplayer.android.data.InstalledTvApp
import io.kplayer.android.data.IptvChannel
import io.kplayer.android.data.RadioStation
import io.kplayer.android.data.VideoItem
import io.kplayer.android.launcher.LauncherStatus
import io.kplayer.android.player.PlaybackUiState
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
 * Zone 1: Brand wordmark | Zone 2: Horizontal single-line tabs | Zone 3: Clock + Update + Settings
 */
@Composable
fun TvTopLauncherBar(
    palette: KPlayerThemePalette,
    currentTab: AndroidTab,
    updateAvailable: Boolean,
    latestVersion: String,
    onSelectTab: (AndroidTab) -> Unit,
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
        AndroidTab.HOME to "Início",
        AndroidTab.IPTV to "TV & Filmes",
        AndroidTab.RADIO to "Rádio",
        AndroidTab.MUSIC to "Músicas",
        AndroidTab.FOOTBALL to "Esportes",
        AndroidTab.APPS to "Apps",
    )

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(64.dp)
            .background(palette.bg.copy(alpha = 0.84f))
            .border(0.5.dp, palette.text.copy(alpha = 0.08f))
            .padding(horizontal = 24.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        // Zone 1: Brand Wordmark
        Text(
            text = "KPlayer TV",
            color = palette.text,
            fontSize = 19.sp,
            fontWeight = FontWeight.ExtraBold,
            maxLines = 1,
            modifier = Modifier
                .clip(RoundedCornerShape(8.dp))
                .clickable { onSelectTab(AndroidTab.HOME) }
                .padding(horizontal = 6.dp, vertical = 4.dp),
        )

        // Zone 2: Single-line Horizontal Launcher Tabs with Accent Underline
        LazyRow(
            modifier = Modifier
                .weight(1f)
                .padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(20.dp, Alignment.CenterHorizontally),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            items(navTabs) { (tab, label) ->
                val active = tab == currentTab
                var focused by remember { mutableStateOf(false) }
                Column(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .onFocusChanged { focused = it.isFocused }
                        .background(if (focused) palette.text.copy(alpha = 0.12f) else Color.Transparent)
                        .clickable { onSelectTab(tab) }
                        .focusable()
                        .padding(horizontal = 8.dp, vertical = 6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = label,
                        color = if (active || focused) palette.text else palette.muted,
                        fontSize = 14.sp,
                        fontWeight = if (active) FontWeight.Bold else FontWeight.SemiBold,
                        maxLines = 1,
                    )
                    Spacer(Modifier.height(4.dp))
                    Box(
                        modifier = Modifier
                            .width(if (active) 28.dp else 0.dp)
                            .height(2.5.dp)
                            .clip(CircleShape)
                            .background(if (active) palette.accent else Color.Transparent),
                    )
                }
            }
        }

        // Zone 3: TV System Tray (Update trigger + Clock + Settings)
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (updateAvailable) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(palette.accent.copy(alpha = 0.16f))
                        .border(1.dp, palette.accent.copy(alpha = 0.5f), RoundedCornerShape(10.dp))
                        .clickable(onClick = onOpenSettings)
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        Icons.Rounded.SystemUpdate,
                        contentDescription = "Atualização",
                        tint = palette.accent,
                        modifier = Modifier.size(16.dp),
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
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(palette.panel.copy(alpha = 0.8f)),
            ) {
                Icon(
                    Icons.Rounded.Settings,
                    contentDescription = "Ajustes",
                    tint = palette.text,
                    modifier = Modifier.size(20.dp),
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
) {
    Box(modifier = Modifier.fillMaxSize()) {
        Image(
            painter = painterResource(id = wallpaper.resId),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .alpha(0.18f),
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            palette.bg.copy(alpha = 0.84f),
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
 * 10-Foot TV Launcher Home Screen matching the Web Viewer's Cinema Spotlight Hero,
 * Central Embutida module grid, Seus Apps do TV Box rail, and embedded live shelves.
 */
@Composable
fun TvLauncherHomeScreen(
    palette: KPlayerThemePalette,
    wallpaper: TvWallpaperPreset,
    playback: PlaybackUiState,
    audioTracks: List<AudioTrack>,
    videos: List<VideoItem>,
    matches: List<FootballMatch>,
    quickRadios: List<RadioStation>,
    quickChannels: List<IptvChannel>,
    installedApps: List<InstalledTvApp>,
    launcherStatus: LauncherStatus,
    updateInfo: AppUpdateInfo?,
    isWide: Boolean,
    onOpenTab: (AndroidTab) -> Unit,
    onOpenVideos: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenNowPlaying: () -> Unit,
    onTogglePlayPause: () -> Unit,
    onPlayChannel: (IptvChannel) -> Unit,
    onPlayRadio: (RadioStation) -> Unit,
    onLaunchApp: (String) -> Unit,
    onRequestDefaultLauncher: () -> Unit,
    onCycleWallpaper: () -> Unit,
) {
    val greeting = remember { currentGreeting() }
    val modules = listOf(
        BuiltInTvModule("TV ao Vivo", "Canais + Guia EPG", Icons.Rounded.Tv) { onOpenTab(AndroidTab.IPTV) },
        BuiltInTvModule("Filmes & Séries", "Catálogo sob demanda", Icons.Rounded.Movie) { onOpenTab(AndroidTab.IPTV) },
        BuiltInTvModule("Rádio Online", "Brasil e mundo", Icons.Rounded.Radio) { onOpenTab(AndroidTab.RADIO) },
        BuiltInTvModule("Músicas Hi-Fi", "${audioTracks.size} faixas · .LRC e EQ", Icons.Rounded.LibraryMusic) { onOpenTab(AndroidTab.MUSIC) },
        BuiltInTvModule("Vídeos Locais", "${videos.size} vídeos · USB", Icons.Rounded.PlayArrow) { onOpenVideos() },
        BuiltInTvModule("Placar da Bola", "${matches.count { it.state == "live" }} ao vivo", Icons.Rounded.SportsSoccer) { onOpenTab(AndroidTab.FOOTBALL) },
        BuiltInTvModule("Apps da TV", "${installedApps.size} instalados", Icons.Rounded.Apps) { onOpenTab(AndroidTab.APPS) },
        BuiltInTvModule(
            title = "Ajustes & Update",
            subtitle = if (updateInfo?.updateAvailable == true) "Nova v${updateInfo.latestVersion}!" else "Temas e Launcher",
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
        verticalArrangement = Arrangement.spacedBy(26.dp),
    ) {
        // 1. CINEMA SPOTLIGHT HERO STAGE
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(if (isWide) 310.dp else 280.dp)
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
                                    Color.Black.copy(alpha = 0.90f),
                                    Color.Black.copy(alpha = 0.62f),
                                    Color.Black.copy(alpha = 0.22f),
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
                                    Color.Black.copy(alpha = 0.25f),
                                    Color.Transparent,
                                    Color.Black.copy(alpha = 0.80f),
                                ),
                            ),
                        ),
                )

                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(if (isWide) 28.dp else 20.dp),
                    verticalArrangement = Arrangement.SpaceBetween,
                ) {
                    // Top subtle contextual line (zero pills)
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
                            Text(
                                text = if (launcherStatus.isLauncherModeActive) {
                                    "· Modo Lançador Padrão · Barra de status oculta"
                                } else {
                                    "· Android TV Box · v3.1.0"
                                },
                                color = Color(0xFFD4D4D8),
                                fontSize = 12.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .clickable(onClick = onCycleWallpaper)
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                Icons.Rounded.AutoAwesome,
                                contentDescription = "Trocar fundo",
                                tint = palette.accent,
                                modifier = Modifier.size(14.dp),
                            )
                            Text(
                                text = "Fundo: ${wallpaper.label}",
                                color = Color(0xFFE4E4E7),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Medium,
                            )
                        }
                    }

                    // Bottom Hero Content + Live Now Playing Card
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom,
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = "Tudo na sua TV,",
                                color = Color.White,
                                fontSize = if (isWide) 32.sp else 24.sp,
                                fontWeight = FontWeight.ExtraBold,
                                lineHeight = if (isWide) 36.sp else 28.sp,
                            )
                            Text(
                                text = "direto na tela inicial.",
                                color = palette.accent,
                                fontSize = if (isWide) 32.sp else 24.sp,
                                fontWeight = FontWeight.ExtraBold,
                                lineHeight = if (isWide) 36.sp else 28.sp,
                            )
                            Text(
                                text = "Canais IPTV, filmes, séries, rádios, músicas Hi-Fi, esportes ao vivo, USB e seus apps Android reunidos em um só lançador.",
                                color = Color(0xFFE4E4E7),
                                fontSize = 13.sp,
                                lineHeight = 18.sp,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.widthIn(max = 560.dp),
                            )
                            Spacer(Modifier.height(4.dp))
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Button(
                                    onClick = { onOpenTab(AndroidTab.IPTV) },
                                    shape = RoundedCornerShape(12.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = palette.accent,
                                        contentColor = if (palette.isLight) Color.White else Color(0xFF080A0C),
                                    ),
                                    contentPadding = PaddingValues(horizontal = 20.dp, vertical = 12.dp),
                                ) {
                                    Icon(Icons.Rounded.Tv, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text("Assistir TV ao Vivo", fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                }

                                OutlinedButton(
                                    onClick = onRequestDefaultLauncher,
                                    shape = RoundedCornerShape(12.dp),
                                    contentPadding = PaddingValues(horizontal = 18.dp, vertical = 12.dp),
                                    colors = ButtonDefaults.outlinedButtonColors(
                                        containerColor = Color.White.copy(alpha = 0.14f),
                                        contentColor = Color.White,
                                    ),
                                ) {
                                    Icon(
                                        Icons.Rounded.Home,
                                        contentDescription = null,
                                        tint = if (launcherStatus.isDefaultHome) palette.accent else Color.White,
                                        modifier = Modifier.size(18.dp),
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        text = if (launcherStatus.isDefaultHome) "Lançador Padrão Ativo" else "Definir como Launcher Padrão",
                                        fontWeight = FontWeight.SemiBold,
                                        fontSize = 13.sp,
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
                                    .widthIn(min = 240.dp, max = 320.dp)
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
                                    sizeDp = 48,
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

        // 2. CENTRAL EMBUTIDA (10-Foot Focus Modules Grid)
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
                        text = "Use as setas do controle remoto e OK para abrir",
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

        // 3. SEUS APPS DO TV BOX (Real Installed Android TV Apps)
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Seus Apps do TV Box",
                        color = palette.text,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Ver todos (${installedApps.size})",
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
                    items(installedApps.take(12), key = { it.packageName }) { app ->
                        TvAppLauncherTile(
                            palette = palette,
                            app = app,
                            onClick = { onLaunchApp(app.packageName) },
                        )
                    }
                    item {
                        var focused by remember { mutableStateOf(false) }
                        Column(
                            modifier = Modifier
                                .width(148.dp)
                                .height(116.dp)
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
        }

        // 4. ZAPPING RÁPIDO · IPTV & RÁDIOS AO VIVO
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
                                Row(
                                    modifier = Modifier
                                        .width(220.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(palette.panel)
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
                                Row(
                                    modifier = Modifier
                                        .width(220.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .background(palette.panel)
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

        // 5. PLACAR DA BOLA EMBEDDED SHELF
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
                            Column(
                                modifier = Modifier
                                    .width(250.dp)
                                    .clip(RoundedCornerShape(16.dp))
                                    .background(palette.panel)
                                    .onFocusChanged { focused = it.isFocused }
                                    .border(
                                        width = if (focused) 2.dp else 1.dp,
                                        color = if (focused) palette.accent else palette.text.copy(alpha = 0.08f),
                                        shape = RoundedCornerShape(16.dp),
                                    )
                                    .clickable { onOpenTab(AndroidTab.FOOTBALL) }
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
    Column(
        modifier = modifier
            .height(114.dp)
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
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    var focused by remember { mutableStateOf(false) }
    val badgeColor = remember(app.packageName) {
        val idx = (app.packageName.hashCode() and 0x7FFFFFFF) % APP_BADGE_COLORS.size
        APP_BADGE_COLORS[idx]
    }
    Column(
        modifier = modifier
            .width(156.dp)
            .height(116.dp)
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
            .padding(14.dp),
        verticalArrangement = Arrangement.SpaceBetween,
    ) {
        Box(
            modifier = Modifier
                .size(42.dp)
                .clip(RoundedCornerShape(12.dp))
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

/**
 * Full TV Apps Drawer Grid Screen matching TvAppsDrawerView.tsx.
 */
@Composable
fun TvAppsGridScreen(
    palette: KPlayerThemePalette,
    installedApps: List<InstalledTvApp>,
    launcherStatus: LauncherStatus,
    gridColumns: Int,
    onLaunchApp: (String) -> Unit,
    onRequestDefaultLauncher: () -> Unit,
) {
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
                    text = "${installedApps.size} aplicativos detectados no sistema",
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
            items(installedApps, key = { it.packageName }) { app ->
                TvAppLauncherTile(
                    palette = palette,
                    app = app,
                    onClick = { onLaunchApp(app.packageName) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}
