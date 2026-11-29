package io.kplayer.android.ui

import androidx.annotation.OptIn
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
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.List
import androidx.compose.material.icons.automirrored.rounded.QueueMusic
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AspectRatio
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Equalizer
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FavoriteBorder
import androidx.compose.material.icons.rounded.Fullscreen
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.KeyboardArrowUp
import androidx.compose.material.icons.rounded.LibraryMusic
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Lyrics
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Radio
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Repeat
import androidx.compose.material.icons.rounded.RepeatOne
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material.icons.rounded.SportsSoccer
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.SystemUpdate
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Tv
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import coil.compose.AsyncImage
import io.kplayer.android.data.AndroidTab
import io.kplayer.android.data.AppUpdateInfo
import io.kplayer.android.data.AudioTrack
import io.kplayer.android.data.EqPreset
import io.kplayer.android.data.FlixLauncherSettingsState
import io.kplayer.android.data.FootballMatch
import io.kplayer.android.data.InstalledTvApp
import io.kplayer.android.data.IptvCategory
import io.kplayer.android.data.IptvChannel
import io.kplayer.android.data.IptvSource
import io.kplayer.android.data.KPLAYER_TERMS_PAGES
import io.kplayer.android.data.MatchDetail
import io.kplayer.android.data.RadioStation
import io.kplayer.android.data.RepeatMode
import io.kplayer.android.data.VideoFit
import io.kplayer.android.data.VideoItem
import io.kplayer.android.launcher.LauncherStatus
import io.kplayer.android.player.PlaybackUiState
import io.kplayer.android.theme.KPLAYER_THEMES
import io.kplayer.android.theme.KPlayerThemePalette

fun formatDuration(ms: Long): String {
    val totalSec = (ms / 1000L).coerceAtLeast(0L)
    val min = totalSec / 60L
    val sec = totalSec % 60L
    return "%d:%02d".format(min, sec)
}

@Composable
fun VinylEmblem(
    palette: KPlayerThemePalette,
    sizeDp: Int,
    artUri: Any? = null,
) {
    Box(
        modifier = Modifier
            .size(sizeDp.dp)
            .clip(CircleShape)
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0xFF1F232A), Color(0xFF0A0C0F)),
                ),
            )
            .border(1.5.dp, palette.text.copy(alpha = 0.14f), CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        if (artUri != null) {
            AsyncImage(
                model = artUri,
                contentDescription = "Capa",
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxSize()
                    .clip(CircleShape),
            )
        } else {
            Box(
                modifier = Modifier
                    .size((sizeDp * 0.42f).dp)
                    .clip(CircleShape)
                    .background(palette.accent),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = "K",
                    color = palette.bg,
                    fontWeight = FontWeight.ExtraBold,
                    fontSize = (sizeDp * 0.24f).sp,
                )
            }
        }
    }
}

@Composable
fun TransparencyNoticeScreen(
    palette: KPlayerThemePalette,
    targetLabel: String,
    onContinue: () -> Unit,
    onOpenTerms: () -> Unit,
    onBack: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
            .verticalScroll(rememberScrollState())
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 520.dp)
                .fillMaxWidth(),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            VinylEmblem(palette = palette, sizeDp = 76)
        Spacer(Modifier.height(18.dp))
        Text(
            text = "Aviso de Transparência",
            color = palette.text,
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(8.dp))
        Text(
            text = targetLabel,
            color = palette.accent,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
        )
        Spacer(Modifier.height(18.dp))
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .background(palette.panel)
                .border(1.dp, palette.text.copy(alpha = 0.08f), RoundedCornerShape(20.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Todos os dados de IPTV e Rádio Online exibidos no KPlayer são obtidos de agregadores públicos da internet ou fontes abertas.",
                color = palette.text,
                fontSize = 14.sp,
                lineHeight = 20.sp,
            )
            Text(
                text = "O KPlayer atua apenas como reprodutor e não hospeda nenhum canal, filme, série ou estação própria.",
                color = palette.muted,
                fontSize = 13.sp,
                lineHeight = 19.sp,
            )
            Text(
                text = "Você tem total direito e liberdade para inserir seu próprio link (.m3u / .m3u8) ou importar arquivos locais a qualquer momento.",
                color = palette.accent,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
                lineHeight = 19.sp,
            )
        }
        Spacer(Modifier.height(22.dp))
        Button(
            onClick = onContinue,
            modifier = Modifier
                .fillMaxWidth()
                .height(50.dp),
            shape = RoundedCornerShape(14.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = palette.accent,
                contentColor = palette.bg,
            ),
        ) {
            Text("Entendi, continuar", fontWeight = FontWeight.Bold, fontSize = 15.sp)
        }
        Spacer(Modifier.height(10.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            OutlinedButton(
                onClick = onOpenTerms,
                modifier = Modifier
                    .weight(1f)
                    .height(46.dp),
                shape = RoundedCornerShape(14.dp),
            ) {
                Text("Termos de uso", color = palette.text, fontSize = 13.sp)
            }
            OutlinedButton(
                onClick = onBack,
                modifier = Modifier
                    .weight(1f)
                    .height(46.dp),
                shape = RoundedCornerShape(14.dp),
            ) {
                Text("Voltar", color = palette.muted, fontSize = 13.sp)
            }
        }
        }
    }
}

@Composable
fun HomePortraitScreen(
    palette: KPlayerThemePalette,
    playback: PlaybackUiState,
    audioTracks: List<AudioTrack>,
    videos: List<VideoItem>,
    matches: List<FootballMatch>,
    installedApps: List<InstalledTvApp> = emptyList(),
    launcherStatus: LauncherStatus = LauncherStatus(),
    isWide: Boolean = false,
    deviceProfile: String = "Adaptativo",
    onOpenTab: (AndroidTab) -> Unit,
    onOpenVideos: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenNowPlaying: () -> Unit,
    onPlayTrack: (AudioTrack) -> Unit,
    onPlayVideo: (VideoItem) -> Unit,
    onLaunchApp: (String) -> Unit = {},
    onRequestDefaultLauncher: () -> Unit = {},
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg),
        contentPadding = PaddingValues(
            start = if (isWide) 24.dp else 18.dp,
            end = if (isWide) 24.dp else 18.dp,
            top = 14.dp,
            bottom = if (isWide) 96.dp else 148.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "KPlayer TV",
                        color = palette.text,
                        fontSize = if (isWide) 28.sp else 26.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = if (launcherStatus.isLauncherModeActive) {
                            "$deviceProfile · Barra de status oculta · v0.0.1"
                        } else {
                            "Android $deviceProfile · v0.0.1"
                        },
                        color = palette.muted,
                        fontSize = 12.sp,
                    )
                }
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (!launcherStatus.isDefaultHome) {
                        OutlinedButton(
                            onClick = onRequestDefaultLauncher,
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Definir como Launcher", color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    if (!isWide) {
                        IconButton(
                            onClick = onOpenSettings,
                            modifier = Modifier
                                .size(44.dp)
                                .clip(CircleShape)
                                .background(palette.panel),
                        ) {
                            Icon(Icons.Rounded.Settings, contentDescription = "Opções", tint = palette.text)
                        }
                    }
                }
            }
        }

        // Featured Hero Now-Playing / Quick Start Card
        item {
            val activeTitle = playback.activeTrack?.title
                ?: playback.activeRadio?.name
                ?: playback.activeIptv?.name
                ?: "Pronto para dar o play"
            val activeSub = playback.activeTrack?.let { "${it.artist} · ${it.format}" }
                ?: playback.activeRadio?.let { "${it.country} · Ao vivo" }
                ?: playback.activeIptv?.let { "${it.group} · IPTV" }
                ?: "${audioTracks.size} músicas · ${videos.size} vídeos locais"

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(
                        Brush.linearGradient(
                            listOf(palette.elevated, palette.panel),
                        ),
                    )
                    .border(1.dp, palette.accent.copy(alpha = 0.25f), RoundedCornerShape(22.dp))
                    .clickable {
                        if (playback.activeTrack != null || playback.activeRadio != null) onOpenNowPlaying()
                        else onOpenTab(AndroidTab.MUSIC)
                    }
                    .padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                VinylEmblem(
                    palette = palette,
                    sizeDp = 64,
                    artUri = playback.activeTrack?.artUri,
                )
                Spacer(Modifier.width(14.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (playback.isPlaying) "Tocando agora" else "Central de mídia",
                        color = palette.accent,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = activeTitle,
                        color = palette.text,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = activeSub,
                        color = palette.muted,
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }

        // Adaptive Quick Access Grid (2x2+1 on compact phones, 5-column or 3+2 strip on wide screens)
        item {
            if (isWide) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    HomeModuleCard(
                        palette = palette,
                        title = "Músicas",
                        subtitle = "${audioTracks.size} faixas · LRC",
                        icon = { Icon(Icons.Rounded.LibraryMusic, null, tint = palette.accent) },
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenTab(AndroidTab.MUSIC) },
                    )
                    HomeModuleCard(
                        palette = palette,
                        title = "Vídeos",
                        subtitle = "${videos.size} arquivos",
                        icon = { Icon(Icons.Rounded.Movie, null, tint = palette.accent) },
                        modifier = Modifier.weight(1f),
                        onClick = onOpenVideos,
                    )
                    HomeModuleCard(
                        palette = palette,
                        title = "IPTV",
                        subtitle = "Canais · Filmes · Séries",
                        icon = { Icon(Icons.Rounded.Tv, null, tint = palette.accent) },
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenTab(AndroidTab.IPTV) },
                    )
                    HomeModuleCard(
                        palette = palette,
                        title = "Rádio",
                        subtitle = "Brasil e Mundo",
                        icon = { Icon(Icons.Rounded.Radio, null, tint = palette.accent) },
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenTab(AndroidTab.RADIO) },
                    )
                    HomeModuleCard(
                        palette = palette,
                        title = "Placar",
                        subtitle = "${matches.count { it.state == "live" }} ao vivo",
                        icon = { Icon(Icons.Rounded.SportsSoccer, null, tint = palette.accent) },
                        modifier = Modifier.weight(1f),
                        onClick = { onOpenTab(AndroidTab.FOOTBALL) },
                    )
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        HomeModuleCard(
                            palette = palette,
                            title = "Músicas",
                            subtitle = "${audioTracks.size} faixas · LRC",
                            icon = { Icon(Icons.Rounded.LibraryMusic, null, tint = palette.accent) },
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenTab(AndroidTab.MUSIC) },
                        )
                        HomeModuleCard(
                            palette = palette,
                            title = "Vídeos",
                            subtitle = "${videos.size} arquivos",
                            icon = { Icon(Icons.Rounded.Movie, null, tint = palette.accent) },
                            modifier = Modifier.weight(1f),
                            onClick = onOpenVideos,
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        HomeModuleCard(
                            palette = palette,
                            title = "IPTV",
                            subtitle = "Canais · Filmes · Séries",
                            icon = { Icon(Icons.Rounded.Tv, null, tint = palette.accent) },
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenTab(AndroidTab.IPTV) },
                        )
                        HomeModuleCard(
                            palette = palette,
                            title = "Rádio Online",
                            subtitle = "Brasil e Mundo",
                            icon = { Icon(Icons.Rounded.Radio, null, tint = palette.accent) },
                            modifier = Modifier.weight(1f),
                            onClick = { onOpenTab(AndroidTab.RADIO) },
                        )
                    }
                    HomeModuleCard(
                        palette = palette,
                        title = "Placar da Bola",
                        subtitle = "${matches.count { it.state == "live" }} ao vivo · ${matches.size} jogos",
                        icon = { Icon(Icons.Rounded.SportsSoccer, null, tint = palette.accent) },
                        modifier = Modifier.fillMaxWidth(),
                        onClick = { onOpenTab(AndroidTab.FOOTBALL) },
                    )
                }
            }
        }

        if (installedApps.isNotEmpty()) {
            item {
                Text(
                    text = "Apps instalados no TV Box",
                    color = palette.text,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            item {
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    items(installedApps.take(16), key = { it.packageName }) { app ->
                        Column(
                            modifier = Modifier
                                .width(136.dp)
                                .clip(RoundedCornerShape(16.dp))
                                .background(palette.panel)
                                .border(1.dp, palette.text.copy(alpha = 0.08f), RoundedCornerShape(16.dp))
                                .clickable { onLaunchApp(app.packageName) }
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(palette.accent.copy(alpha = 0.18f)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = app.label.take(2).uppercase(),
                                    color = palette.accent,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 13.sp,
                                )
                            }
                            Text(
                                text = app.label,
                                color = palette.text,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp,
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
        }

        if (audioTracks.isNotEmpty()) {
            item {
                Text(
                    text = "Suas músicas",
                    color = palette.text,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            items(audioTracks.take(6), key = { it.id }) { track ->
                TrackListRow(
                    palette = palette,
                    track = track,
                    isActive = playback.activeTrack?.id == track.id,
                    onClick = { onPlayTrack(track) },
                )
            }
        }

        if (videos.isNotEmpty()) {
            item {
                Text(
                    text = "Vídeos recentes",
                    color = palette.text,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            items(videos.take(4), key = { it.id }) { vid ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(palette.panel)
                        .clickable { onPlayVideo(vid) }
                        .padding(14.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(Icons.Rounded.Movie, contentDescription = null, tint = palette.accent)
                    Spacer(Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(vid.title, color = palette.text, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text("${vid.folderName} · ${formatDuration(vid.durationMs)}", color = palette.muted, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun HomeModuleCard(
    palette: KPlayerThemePalette,
    title: String,
    subtitle: String,
    icon: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    onClick: () -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(18.dp))
            .background(palette.panel)
            .border(1.dp, palette.text.copy(alpha = 0.06f), RoundedCornerShape(18.dp))
            .clickable(onClick = onClick)
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        icon()
        Column {
            Text(title, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp, maxLines = 1)
            Text(subtitle, color = palette.muted, fontSize = 12.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

@Composable
fun TrackListRow(
    palette: KPlayerThemePalette,
    track: AudioTrack,
    isActive: Boolean,
    onClick: () -> Unit,
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(if (isActive) palette.elevated else palette.panel)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        VinylEmblem(palette = palette, sizeDp = 44, artUri = track.artUri)
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = track.title,
                color = if (isActive) palette.accent else palette.text,
                fontWeight = FontWeight.SemiBold,
                fontSize = 14.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = "${track.artist} · ${track.format}" + if (track.lrcLines.isNotEmpty()) " · LRC" else "",
                color = palette.muted,
                fontSize = 12.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Text(
            text = formatDuration(track.durationMs),
            color = palette.dim,
            fontSize = 12.sp,
        )
    }
}

@Composable
fun MusicLibraryPortraitScreen(
    palette: KPlayerThemePalette,
    tracks: List<AudioTrack>,
    favorites: Set<String>,
    playback: PlaybackUiState,
    gridColumns: Int = 1,
    bottomInsetDp: Int = 148,
    onPlayTrack: (AudioTrack, List<AudioTrack>) -> Unit,
    onRescan: () -> Unit,
    onOpenNowPlaying: () -> Unit,
) {
    var query by remember { mutableStateOf("") }
    var onlyFavorites by remember { mutableStateOf(false) }

    val filtered = remember(tracks, query, onlyFavorites, favorites) {
        tracks.filter { t ->
            (!onlyFavorites || favorites.contains(t.id)) &&
                (query.isBlank() || t.title.contains(query, true) || t.artist.contains(query, true))
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
            .padding(horizontal = if (gridColumns > 1) 24.dp else 16.dp),
    ) {
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Músicas", color = palette.text, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("${filtered.size} faixas disponíveis", color = palette.muted, fontSize = 12.sp)
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                IconButton(onClick = { onlyFavorites = !onlyFavorites }) {
                    Icon(
                        if (onlyFavorites) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                        contentDescription = "Favoritas",
                        tint = if (onlyFavorites) palette.accent else palette.muted,
                    )
                }
                IconButton(onClick = onRescan) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Reescanear", tint = palette.text)
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Buscar música ou artista", color = palette.muted) },
            leadingIcon = { Icon(Icons.Rounded.Search, null, tint = palette.muted) },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(12.dp))
        if (filtered.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(
                    text = "Nenhuma música encontrada.\nConceda permissão de mídia ou toque em atualizar.",
                    color = palette.muted,
                    textAlign = TextAlign.Center,
                )
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(gridColumns.coerceAtLeast(1)),
                contentPadding = PaddingValues(bottom = bottomInsetDp.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(filtered, key = { it.id }) { track ->
                    TrackListRow(
                        palette = palette,
                        track = track,
                        isActive = playback.activeTrack?.id == track.id,
                        onClick = {
                            onPlayTrack(track, filtered)
                            onOpenNowPlaying()
                        },
                    )
                }
            }
        }
    }
}

@Composable
fun FullNowPlayingSheet(
    palette: KPlayerThemePalette,
    playback: PlaybackUiState,
    isFavorite: Boolean,
    isWide: Boolean = false,
    availableHeightDp: Int = 720,
    onClose: () -> Unit,
    onToggleFavorite: () -> Unit,
    onTogglePlay: () -> Unit,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onSeek: (Long) -> Unit,
    onCycleRepeat: () -> Unit,
    onToggleShuffle: () -> Unit,
    onSelectEq: (EqPreset) -> Unit,
    onSelectSleep: (Int) -> Unit,
) {
    var subPanel by remember { mutableStateOf("art") } // art | lyrics | queue | eq
    var wideSidePanel by remember { mutableStateOf("lyrics") } // lyrics | queue | eq
    val track = playback.activeTrack
    val radio = playback.activeRadio
    val title = track?.title ?: radio?.name ?: "Sem mídia"
    val subtitle = track?.let { "${it.artist} · ${it.format}" } ?: radio?.let { "${it.country} · ${it.codec}" } ?: ""
    val vinylSize = when {
        isWide && availableHeightDp < 480 -> 136
        isWide -> 212
        availableHeightDp < 640 -> 184
        else -> 248
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    listOf(palette.elevated, palette.bg, palette.bg),
                ),
            )
            .padding(horizontal = if (isWide) 24.dp else 20.dp, vertical = 14.dp),
    ) {
        // Top Bar
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onClose, modifier = Modifier.size(44.dp)) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Voltar", tint = palette.text)
            }
            Text(
                text = if (radio != null) "Rádio ao vivo" else "Tocando agora",
                color = palette.muted,
                fontSize = 13.sp,
                fontWeight = FontWeight.SemiBold,
            )
            IconButton(onClick = onToggleFavorite, modifier = Modifier.size(44.dp)) {
                Icon(
                    if (isFavorite) Icons.Rounded.Favorite else Icons.Rounded.FavoriteBorder,
                    contentDescription = "Favorita",
                    tint = if (isFavorite) palette.accent else palette.text,
                )
            }
        }

        if (isWide) {
            // Adaptive 2-Pane Layout for Landscape Phones, Foldables & Tablets
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .padding(top = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(24.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight(),
                    verticalArrangement = Arrangement.Center,
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    VinylEmblem(
                        palette = palette,
                        sizeDp = vinylSize,
                        artUri = track?.artUri ?: radio?.favicon?.takeIf { it.isNotBlank() },
                    )
                    Spacer(Modifier.height(14.dp))
                    Text(
                        text = title,
                        color = palette.text,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.ExtraBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        textAlign = TextAlign.Center,
                    )
                    Text(
                        text = subtitle,
                        color = palette.muted,
                        fontSize = 13.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        textAlign = TextAlign.Center,
                    )
                    if (radio == null) {
                        val dur = playback.durationMs.coerceAtLeast(1L)
                        Slider(
                            value = (playback.positionMs.toFloat() / dur.toFloat()).coerceIn(0f, 1f),
                            onValueChange = { frac -> onSeek((frac * dur).toLong()) },
                            colors = SliderDefaults.colors(
                                thumbColor = palette.accent,
                                activeTrackColor = palette.accent,
                                inactiveTrackColor = palette.elevated,
                            ),
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(formatDuration(playback.positionMs), color = palette.dim, fontSize = 11.sp)
                            Text(formatDuration(playback.durationMs), color = palette.dim, fontSize = 11.sp)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        IconButton(onClick = onToggleShuffle, modifier = Modifier.size(44.dp)) {
                            Icon(Icons.Rounded.Shuffle, contentDescription = "Aleatório", tint = if (playback.shuffle) palette.accent else palette.muted)
                        }
                        IconButton(onClick = onPrev, modifier = Modifier.size(48.dp)) {
                            Icon(Icons.Rounded.SkipPrevious, contentDescription = "Anterior", tint = palette.text, modifier = Modifier.size(30.dp))
                        }
                        Box(
                            modifier = Modifier
                                .size(58.dp)
                                .clip(CircleShape)
                                .background(palette.accent)
                                .clickable(onClick = onTogglePlay),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                contentDescription = "Tocar/Pausar",
                                tint = palette.bg,
                                modifier = Modifier.size(32.dp),
                            )
                        }
                        IconButton(onClick = onNext, modifier = Modifier.size(48.dp)) {
                            Icon(Icons.Rounded.SkipNext, contentDescription = "Próxima", tint = palette.text, modifier = Modifier.size(30.dp))
                        }
                        IconButton(onClick = onCycleRepeat, modifier = Modifier.size(44.dp)) {
                            Icon(
                                if (playback.repeatMode == RepeatMode.ONE) Icons.Rounded.RepeatOne else Icons.Rounded.Repeat,
                                contentDescription = "Repetição",
                                tint = if (playback.repeatMode != RepeatMode.OFF) palette.accent else palette.muted,
                            )
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .clip(RoundedCornerShape(22.dp))
                        .background(palette.panel)
                        .border(1.dp, palette.text.copy(alpha = 0.08f), RoundedCornerShape(22.dp))
                        .padding(16.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        listOf("lyrics" to "Letras", "queue" to "Fila", "eq" to "EQ & Sono").forEach { (key, label) ->
                            val active = wideSidePanel == key
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (active) palette.accent else palette.elevated,
                                modifier = Modifier
                                    .weight(1f)
                                    .clickable { wideSidePanel = key },
                            ) {
                                Text(
                                    text = label,
                                    color = if (active) palette.bg else palette.text,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier.padding(vertical = 8.dp),
                                )
                            }
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Box(modifier = Modifier.fillMaxWidth().weight(1f), contentAlignment = Alignment.Center) {
                        when (wideSidePanel) {
                            "queue" -> {
                                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxSize()) {
                                    items(playback.queue, key = { it.id }) { qTrack ->
                                        TrackListRow(palette = palette, track = qTrack, isActive = qTrack.id == track?.id, onClick = {})
                                    }
                                }
                            }
                            "eq" -> {
                                Column(modifier = Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                    Text("Equalizador", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        items(EqPreset.entries) { preset ->
                                            val selected = playback.eqPreset == preset
                                            Surface(
                                                shape = RoundedCornerShape(12.dp),
                                                color = if (selected) palette.accent else palette.elevated,
                                                modifier = Modifier.clickable { onSelectEq(preset) },
                                            ) {
                                                Text(
                                                    text = preset.label,
                                                    color = if (selected) palette.bg else palette.text,
                                                    fontWeight = FontWeight.SemiBold,
                                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                                )
                                            }
                                        }
                                    }
                                    Spacer(Modifier.height(6.dp))
                                    Text("Timer de sono", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        items(listOf(0, 15, 30, 60, 90)) { mins ->
                                            val selected = playback.sleepMinutes == mins
                                            Surface(
                                                shape = RoundedCornerShape(12.dp),
                                                color = if (selected) palette.accent else palette.elevated,
                                                modifier = Modifier.clickable { onSelectSleep(mins) },
                                            ) {
                                                Text(
                                                    text = if (mins == 0) "Desligado" else "${mins} min",
                                                    color = if (selected) palette.bg else palette.text,
                                                    fontWeight = FontWeight.SemiBold,
                                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 9.dp),
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                            else -> {
                                val lines = track?.lrcLines.orEmpty()
                                if (lines.isEmpty()) {
                                    Text(
                                        text = "Nenhuma letra .LRC sincronizada encontrada para esta faixa.",
                                        color = palette.muted,
                                        textAlign = TextAlign.Center,
                                    )
                                } else {
                                    val activeIdx = lines.indexOfLast { it.timeMs <= playback.positionMs }
                                    LazyColumn(
                                        contentPadding = PaddingValues(vertical = 12.dp),
                                        verticalArrangement = Arrangement.spacedBy(12.dp),
                                    ) {
                                        items(lines.indices.toList()) { i ->
                                            val active = i == activeIdx
                                            Text(
                                                text = lines[i].text,
                                                color = if (active) palette.accent else palette.muted.copy(alpha = 0.65f),
                                                fontSize = if (active) 19.sp else 14.sp,
                                                fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                                                textAlign = TextAlign.Center,
                                                modifier = Modifier
                                                    .fillMaxWidth()
                                                    .clickable { onSeek(lines[i].timeMs) }
                                                    .padding(vertical = 4.dp),
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        } else {
            // Compact Portrait Phone Layout (Thumb-Zone Ergonomics)
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                contentAlignment = Alignment.Center,
            ) {
                when (subPanel) {
                    "lyrics" -> {
                        val lines = track?.lrcLines.orEmpty()
                        if (lines.isEmpty()) {
                            Text(
                                text = "Nenhuma letra .LRC sincronizada encontrada para esta faixa.",
                                color = palette.muted,
                                textAlign = TextAlign.Center,
                            )
                        } else {
                            val activeIdx = lines.indexOfLast { it.timeMs <= playback.positionMs }
                            LazyColumn(
                                contentPadding = PaddingValues(vertical = 24.dp),
                                verticalArrangement = Arrangement.spacedBy(14.dp),
                            ) {
                                items(lines.indices.toList()) { i ->
                                    val active = i == activeIdx
                                    Text(
                                        text = lines[i].text,
                                        color = if (active) palette.accent else palette.muted.copy(alpha = 0.65f),
                                        fontSize = if (active) 20.sp else 15.sp,
                                        fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                                        textAlign = TextAlign.Center,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clickable { onSeek(lines[i].timeMs) }
                                            .padding(vertical = 4.dp),
                                    )
                                }
                            }
                        }
                    }

                    "queue" -> {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.fillMaxSize(),
                        ) {
                            items(playback.queue, key = { it.id }) { qTrack ->
                                TrackListRow(
                                    palette = palette,
                                    track = qTrack,
                                    isActive = qTrack.id == track?.id,
                                    onClick = {},
                                )
                            }
                        }
                    }

                    "eq" -> {
                        Column(
                            modifier = Modifier.fillMaxWidth(),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text("Equalizador", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(EqPreset.entries) { preset ->
                                    val selected = playback.eqPreset == preset
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (selected) palette.accent else palette.panel,
                                        modifier = Modifier.clickable { onSelectEq(preset) },
                                    ) {
                                        Text(
                                            text = preset.label,
                                            color = if (selected) palette.bg else palette.text,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                        )
                                    }
                                }
                            }
                            Spacer(Modifier.height(10.dp))
                            Text("Timer de sono", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                items(listOf(0, 15, 30, 60, 90)) { mins ->
                                    val selected = playback.sleepMinutes == mins
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (selected) palette.accent else palette.panel,
                                        modifier = Modifier.clickable { onSelectSleep(mins) },
                                    ) {
                                        Text(
                                            text = if (mins == 0) "Desligado" else "${mins} min",
                                            color = if (selected) palette.bg else palette.text,
                                            fontWeight = FontWeight.SemiBold,
                                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }

                    else -> {
                        VinylEmblem(
                            palette = palette,
                            sizeDp = vinylSize,
                            artUri = track?.artUri ?: radio?.favicon?.takeIf { it.isNotBlank() },
                        )
                    }
                }
            }

            // Title & Metadata
            Text(
                text = title,
                color = palette.text,
                fontSize = 22.sp,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = subtitle,
                color = palette.muted,
                fontSize = 13.sp,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )

            Spacer(Modifier.height(12.dp))

            // Seek Scrubber
            if (radio == null) {
                val dur = playback.durationMs.coerceAtLeast(1L)
                Slider(
                    value = (playback.positionMs.toFloat() / dur.toFloat()).coerceIn(0f, 1f),
                    onValueChange = { frac -> onSeek((frac * dur).toLong()) },
                    colors = SliderDefaults.colors(
                        thumbColor = palette.accent,
                        activeTrackColor = palette.accent,
                        inactiveTrackColor = palette.elevated,
                    ),
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(formatDuration(playback.positionMs), color = palette.dim, fontSize = 11.sp)
                    Text(formatDuration(playback.durationMs), color = palette.dim, fontSize = 11.sp)
                }
            }

            Spacer(Modifier.height(10.dp))

            // Primary Transport Controls (Ergonomic Thumb Zone)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                IconButton(onClick = onToggleShuffle, modifier = Modifier.size(46.dp)) {
                    Icon(
                        Icons.Rounded.Shuffle,
                        contentDescription = "Aleatório",
                        tint = if (playback.shuffle) palette.accent else palette.muted,
                    )
                }
                IconButton(onClick = onPrev, modifier = Modifier.size(50.dp)) {
                    Icon(Icons.Rounded.SkipPrevious, contentDescription = "Anterior", tint = palette.text, modifier = Modifier.size(32.dp))
                }
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(palette.accent)
                        .clickable(onClick = onTogglePlay),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        if (playback.isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = "Tocar/Pausar",
                        tint = palette.bg,
                        modifier = Modifier.size(34.dp),
                    )
                }
                IconButton(onClick = onNext, modifier = Modifier.size(50.dp)) {
                    Icon(Icons.Rounded.SkipNext, contentDescription = "Próxima", tint = palette.text, modifier = Modifier.size(32.dp))
                }
                IconButton(onClick = onCycleRepeat, modifier = Modifier.size(46.dp)) {
                    Icon(
                        if (playback.repeatMode == RepeatMode.ONE) Icons.Rounded.RepeatOne else Icons.Rounded.Repeat,
                        contentDescription = "Repetição",
                        tint = if (playback.repeatMode != RepeatMode.OFF) palette.accent else palette.muted,
                    )
                }
            }

            Spacer(Modifier.height(14.dp))

            // Sub-panel Switches: Lyrics · Queue · EQ/Timer
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly,
            ) {
                IconButton(onClick = { subPanel = if (subPanel == "lyrics") "art" else "lyrics" }) {
                    Icon(Icons.Rounded.Lyrics, contentDescription = "Letras", tint = if (subPanel == "lyrics") palette.accent else palette.muted)
                }
                IconButton(onClick = { subPanel = if (subPanel == "queue") "art" else "queue" }) {
                    Icon(Icons.AutoMirrored.Rounded.QueueMusic, contentDescription = "Fila", tint = if (subPanel == "queue") palette.accent else palette.muted)
                }
                IconButton(onClick = { subPanel = if (subPanel == "eq") "art" else "eq" }) {
                    Icon(Icons.Rounded.Equalizer, contentDescription = "EQ", tint = if (subPanel == "eq") palette.accent else palette.muted)
                }
                IconButton(onClick = { subPanel = if (subPanel == "eq") "art" else "eq" }) {
                    Icon(Icons.Rounded.Timer, contentDescription = "Sono", tint = if (playback.sleepMinutes > 0) palette.accent else palette.muted)
                }
            }
        }
    }
}

@OptIn(UnstableApi::class)
@Composable
fun VideoAndIptvPlayerOverlay(
    palette: KPlayerThemePalette,
    title: String,
    exoPlayer: ExoPlayer,
    activeChannel: IptvChannel? = null,
    channels: List<IptvChannel> = emptyList(),
    videoFit: VideoFit = VideoFit.CONTAIN,
    errorMessage: String? = null,
    onCycleFit: () -> Unit = {},
    onReconnect: () -> Unit = {},
    onStepChannel: (Int) -> Unit = {},
    onSelectChannel: (IptvChannel) -> Unit = {},
    onClose: () -> Unit,
) {
    var showChannelDrawer by remember { mutableStateOf(false) }
    val resizeMode = when (videoFit) {
        VideoFit.CONTAIN -> AspectRatioFrameLayout.RESIZE_MODE_FIT
        VideoFit.COVER -> AspectRatioFrameLayout.RESIZE_MODE_ZOOM
        VideoFit.ORIGINAL -> AspectRatioFrameLayout.RESIZE_MODE_FILL
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black),
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    player = exoPlayer
                    useController = true
                    this.resizeMode = resizeMode
                }
            },
            update = { view ->
                view.resizeMode = resizeMode
            },
            modifier = Modifier.fillMaxSize(),
        )

        // Google TV Floating Top OSD Bar (Title, Live EPG, Aspect Ratio, Zapping, Reconnect)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color(0xEB080A0D), Color(0x66080A0D), Color.Transparent),
                    ),
                )
                .padding(horizontal = 22.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                IconButton(
                    onClick = onClose,
                    modifier = Modifier
                        .size(44.dp)
                        .clip(CircleShape)
                        .background(Color.White.copy(alpha = 0.14f)),
                ) {
                    Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Voltar", tint = Color(0xFFF1F3F4))
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = title,
                        color = Color(0xFFF1F3F4),
                        fontWeight = FontWeight.Bold,
                        fontSize = 19.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    val epgNow = activeChannel?.epgNow
                    val epgNext = activeChannel?.epgNext
                    if (epgNow != null) {
                        Text(
                            text = buildString {
                                append("Agora: ${epgNow.title}")
                                if (epgNow.startLabel.isNotBlank()) append(" (${epgNow.startLabel}–${epgNow.stopLabel})")
                                if (epgNext != null) append("  ·  A seguir: ${epgNext.title}")
                            },
                            color = Color(0xFFBDC1C6),
                            fontSize = 12.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    } else if (activeChannel != null && activeChannel.group.isNotBlank()) {
                        Text(
                            text = "Ao vivo · ${activeChannel.group}",
                            color = Color(0xFFBDC1C6),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        )
                    }
                }

                if (channels.size > 1) {
                    IconButton(
                        onClick = { onStepChannel(-1) },
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(Color.White.copy(alpha = 0.14f)),
                    ) {
                        Icon(Icons.Rounded.KeyboardArrowDown, contentDescription = "Canal anterior", tint = Color(0xFFF1F3F4))
                    }
                    IconButton(
                        onClick = { onStepChannel(1) },
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(Color.White.copy(alpha = 0.14f)),
                    ) {
                        Icon(Icons.Rounded.KeyboardArrowUp, contentDescription = "Próximo canal", tint = Color(0xFFF1F3F4))
                    }
                }

                OutlinedButton(
                    onClick = onCycleFit,
                    shape = CircleShape,
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = Color.White.copy(alpha = 0.12f),
                        contentColor = Color(0xFFF1F3F4),
                    ),
                ) {
                    Icon(Icons.Rounded.AspectRatio, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(videoFit.label, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }

                if (activeChannel != null) {
                    IconButton(
                        onClick = onReconnect,
                        modifier = Modifier
                            .size(40.dp)
                            .clip(CircleShape)
                            .background(Color.White.copy(alpha = 0.14f)),
                    ) {
                        Icon(Icons.Rounded.Refresh, contentDescription = "Reconectar", tint = Color(0xFFF1F3F4))
                    }
                }

                if (channels.isNotEmpty()) {
                    Button(
                        onClick = { showChannelDrawer = !showChannelDrawer },
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (showChannelDrawer) Color(0xFFF1F3F4) else Color.White.copy(alpha = 0.16f),
                            contentColor = if (showChannelDrawer) Color(0xFF0E1014) else Color(0xFFF1F3F4),
                        ),
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.AutoMirrored.Rounded.List, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Guia (${channels.size})", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }

            // Live EPG Progress Bar
            val progressPct = activeChannel?.epgNow?.progressPct ?: 0
            if (progressPct > 0) {
                LinearProgressIndicator(
                    progress = { (progressPct / 100f).coerceIn(0f, 1f) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(3.dp)
                        .clip(CircleShape),
                    color = Color(0xFFF1F3F4),
                    trackColor = Color.White.copy(alpha = 0.22f),
                )
            }

            // Auto-reconnect / stream status notice
            if (!errorMessage.isNullOrBlank()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color(0xE613161B))
                        .border(1.dp, Color.White.copy(alpha = 0.14f), RoundedCornerShape(16.dp))
                        .padding(horizontal = 16.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(errorMessage, color = Color(0xFFF1F3F4), fontSize = 12.sp, modifier = Modifier.weight(1f))
                    Button(
                        onClick = onReconnect,
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color(0xFFF1F3F4),
                            contentColor = Color(0xFF0E1014),
                        ),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                    ) {
                        Text("Reconectar", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Google TV Floating Slide-Over Live Guide Drawer
        if (showChannelDrawer && channels.isNotEmpty()) {
            Column(
                modifier = Modifier
                    .align(Alignment.CenterEnd)
                    .fillMaxHeight()
                    .width(320.dp)
                    .padding(14.dp)
                    .clip(RoundedCornerShape(24.dp))
                    .background(Color(0xF213161B))
                    .border(1.dp, Color.White.copy(alpha = 0.12f), RoundedCornerShape(24.dp))
                    .padding(horizontal = 16.dp, vertical = 18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "Guia ao vivo",
                    color = Color(0xFFF1F3F4),
                    fontWeight = FontWeight.Bold,
                    fontSize = 16.sp,
                )
                LazyColumn(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(channels, key = { it.id }) { ch ->
                        val isCurrent = ch.id == activeChannel?.id
                        var focused by remember { mutableStateOf(false) }
                        val inverted = isCurrent || focused
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(
                                    if (inverted) Color(0xFFF1F3F4) else Color.White.copy(alpha = 0.06f),
                                )
                                .onFocusChanged { focused = it.isFocused }
                                .clickable {
                                    onSelectChannel(ch)
                                    showChannelDrawer = false
                                }
                                .focusable()
                                .padding(horizontal = 14.dp, vertical = 11.dp),
                        ) {
                            Text(
                                text = ch.name,
                                color = if (inverted) Color(0xFF0E1014) else Color(0xFFF1F3F4),
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = ch.epgNow?.title ?: ch.group.ifBlank { "Transmissão ao vivo" },
                                color = if (inverted) Color(0xFF3C4043) else Color(0xFF9AA0A6),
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

@OptIn(UnstableApi::class)
@Composable
fun IptvPortraitScreen(
    palette: KPlayerThemePalette,
    source: IptvSource,
    categories: List<IptvCategory>,
    items: List<IptvChannel>,
    selectedCategory: IptvCategory?,
    loading: Boolean,
    gridColumns: Int = 1,
    bottomInsetDp: Int = 148,
    privateListLocked: Boolean = false,
    exoPlayer: ExoPlayer? = null,
    activeChannel: IptvChannel? = null,
    playerErrorMessage: String? = null,
    onUnlockPrivateList: (String) -> Boolean = { true },
    onSelectSource: (IptvSource) -> Unit,
    onSelectCategory: (IptvCategory) -> Unit,
    onBackToCategories: () -> Unit,
    onPlayChannel: (IptvChannel) -> Unit,
    onExpandFullscreen: (IptvChannel) -> Unit = onPlayChannel,
    onReconnect: () -> Unit = {},
    onAddUserUrl: (String) -> Unit,
    onRefresh: () -> Unit,
) {
    var searchOpen by remember { mutableStateOf(false) }
    var query by remember { mutableStateOf("") }
    var showAzCategories by remember { mutableStateOf(false) }
    var userUrlInput by remember { mutableStateOf("https://") }
    var showAddUrl by remember { mutableStateOf(false) }
    var pinAttempt by remember { mutableStateOf("") }
    var pinError by remember { mutableStateOf(false) }

    val isWideSplit = gridColumns >= 2
    val isVodSource = source == IptvSource.FILMES || source == IptvSource.SERIES

    val primaryCategories = remember(categories, isVodSource) {
        if (isVodSource) {
            val nonAz = categories.filterNot { it.id.startsWith("az:") }
            nonAz.ifEmpty { categories }
        } else {
            categories
        }
    }
    val azCategories = remember(categories, isVodSource) {
        if (isVodSource) categories.filter { it.id.startsWith("az:") } else emptyList()
    }
    val visibleCategories = if (showAzCategories && azCategories.isNotEmpty()) azCategories else primaryCategories

    val filteredItems = remember(items, query) {
        if (query.isBlank()) items
        else items.filter { it.name.contains(query, ignoreCase = true) || it.group.contains(query, ignoreCase = true) }
    }

    val activeIndex = remember(filteredItems, activeChannel) {
        if (activeChannel == null) 0
        else (filteredItems.indexOfFirst { it.id == activeChannel.id || (it.name == activeChannel.name && it.url == activeChannel.url) } + 1).coerceAtLeast(0)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
            .padding(horizontal = if (isWideSplit) 24.dp else 14.dp, vertical = 10.dp),
    ) {
        // Compact Top Strip: Search Button + Source Tabs + Refresh (no bulky permanent search bar)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier.weight(1f),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                var searchBtnFocused by remember { mutableStateOf(false) }
                val searchActive = searchOpen || query.isNotBlank()
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(
                            when {
                                searchBtnFocused -> Color(0xFFF1F3F4)
                                searchActive -> palette.accent
                                else -> palette.panel
                            },
                        )
                        .onFocusChanged { searchBtnFocused = it.isFocused }
                        .border(
                            width = if (searchBtnFocused) 2.dp else 1.dp,
                            color = if (searchBtnFocused) Color.White else palette.dim,
                            shape = RoundedCornerShape(10.dp),
                        )
                        .clickable { searchOpen = !searchOpen }
                        .focusable()
                        .padding(horizontal = 12.dp, vertical = 7.dp),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    val fg = if (searchBtnFocused || searchActive) Color(0xFF0E1014) else palette.text
                    Icon(Icons.Rounded.Search, contentDescription = "Buscar", tint = fg, modifier = Modifier.size(16.dp))
                    Text(
                        text = if (query.isNotBlank()) "Busca: $query" else "Buscar",
                        color = fg,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                    )
                }

                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(IptvSource.entries) { src ->
                        val active = src == source
                        var tabFocused by remember { mutableStateOf(false) }
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    when {
                                        tabFocused -> Color(0xFFF1F3F4)
                                        active -> palette.accent
                                        else -> palette.panel
                                    },
                                )
                                .onFocusChanged { tabFocused = it.isFocused }
                                .border(
                                    width = if (tabFocused) 2.dp else 1.dp,
                                    color = if (tabFocused) Color.White else if (active) palette.accent else palette.dim,
                                    shape = RoundedCornerShape(10.dp),
                                )
                                .clickable {
                                    showAzCategories = false
                                    query = ""
                                    searchOpen = false
                                    onSelectSource(src)
                                }
                                .focusable()
                                .padding(horizontal = 13.dp, vertical = 7.dp),
                        ) {
                            Text(
                                text = src.label,
                                color = if (tabFocused || active) Color(0xFF0E1014) else palette.text,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp,
                                maxLines = 1,
                            )
                        }
                    }
                }
            }

            Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                if (source == IptvSource.USUARIO) {
                    IconButton(onClick = { showAddUrl = !showAddUrl }) {
                        Icon(Icons.Rounded.Add, contentDescription = "Adicionar link", tint = palette.accent)
                    }
                }
                IconButton(onClick = onRefresh) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Atualizar", tint = palette.text)
                }
            }
        }

        // Collapsible Search Bar (ONLY appears when user clicks the Buscar button)
        if (searchOpen) {
            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = {
                        Text(
                            text = when (source) {
                                IptvSource.CANAIS -> "Filtrar canais..."
                                IptvSource.FILMES -> "Filtrar filmes..."
                                IptvSource.SERIES -> "Filtrar séries..."
                                IptvSource.USUARIO -> "Filtrar lista..."
                            },
                            color = palette.muted,
                        )
                    },
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = palette.accent) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.weight(1f),
                )
                if (query.isNotBlank()) {
                    OutlinedButton(onClick = { query = "" }) {
                        Text("Limpar")
                    }
                }
                IconButton(onClick = { searchOpen = false }) {
                    Icon(Icons.Rounded.Close, contentDescription = "Fechar busca", tint = palette.text)
                }
            }
        }

        if (showAddUrl && source == IptvSource.USUARIO) {
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = userUrlInput,
                    onValueChange = { userUrlInput = it },
                    placeholder = { Text("https://sua-playlist.m3u8", color = palette.muted) },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(12.dp),
                )
                Button(
                    onClick = {
                        if (userUrlInput.startsWith("http")) {
                            onAddUserUrl(userUrlInput.trim())
                            showAddUrl = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent, contentColor = palette.bg),
                ) {
                    Text("Salvar")
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        if (source == IptvSource.USUARIO && privateListLocked) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(
                    modifier = Modifier
                        .widthIn(max = 420.dp)
                        .clip(RoundedCornerShape(20.dp))
                        .background(palette.panel)
                        .border(1.dp, palette.accent.copy(alpha = 0.4f), RoundedCornerShape(20.dp))
                        .padding(22.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(Icons.Rounded.Lock, contentDescription = null, tint = palette.accent, modifier = Modifier.size(32.dp))
                    Text("Listas Privadas Bloqueadas por PIN", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                    Text("Digite seu PIN de 4 dígitos para acessar suas listas do usuário.", color = palette.muted, fontSize = 12.sp, textAlign = TextAlign.Center)
                    OutlinedTextField(
                        value = pinAttempt,
                        onValueChange = {
                            pinAttempt = it.filter(Char::isDigit).take(4)
                            pinError = false
                        },
                        label = { Text("PIN (4 dígitos)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    if (pinError) {
                        Text("PIN incorreto. Tente novamente.", color = Color(0xFFEF4444), fontSize = 12.sp)
                    }
                    Button(
                        onClick = {
                            if (onUnlockPrivateList(pinAttempt)) {
                                pinAttempt = ""
                                pinError = false
                            } else {
                                pinError = true
                            }
                        },
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text("Desbloquear", color = palette.bg, fontWeight = FontWeight.Bold)
                    }
                }
            }
        } else if (isWideSplit) {
            // TV BOX SPLIT-SCREEN LAYOUT (Matches TV photo):
            // Left ~42%: Header + Horizontal Category Selector + Numbered Channel/Movie List
            // Right ~58%: Live Side-by-Side ExoPlayer PlayerView + EPG / Info Card
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                horizontalArrangement = Arrangement.spacedBy(18.dp),
            ) {
                // LEFT PANE: Categories + Channel/Movie List
                Column(
                    modifier = Modifier
                        .weight(0.43f)
                        .fillMaxHeight(),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Bottom,
                    ) {
                        Text(
                            text = source.label,
                            color = palette.text,
                            fontSize = 22.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = if (activeIndex > 0) "$activeIndex / ${filteredItems.size}" else "${filteredItems.size}",
                            color = palette.accent,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    // Horizontal Category Strip right under Title
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.padding(bottom = 10.dp),
                    ) {
                        items(visibleCategories, key = { it.id }) { cat ->
                            val isCatSelected = selectedCategory?.id == cat.id
                            var catFocused by remember { mutableStateOf(false) }
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(999.dp))
                                    .background(
                                        when {
                                            catFocused -> Color(0xFFF1F3F4)
                                            isCatSelected -> palette.accent.copy(alpha = 0.24f)
                                            else -> palette.panel
                                        },
                                    )
                                    .onFocusChanged { catFocused = it.isFocused }
                                    .border(
                                        width = if (catFocused || isCatSelected) 1.5.dp else 1.dp,
                                        color = when {
                                            catFocused -> Color.White
                                            isCatSelected -> palette.accent
                                            else -> palette.dim
                                        },
                                        shape = RoundedCornerShape(999.dp),
                                    )
                                    .clickable { onSelectCategory(cat) }
                                    .focusable()
                                    .padding(horizontal = 12.dp, vertical = 6.dp),
                            ) {
                                Text(
                                    text = cat.name,
                                    color = if (catFocused) Color(0xFF0E1014) else if (isCatSelected) palette.text else palette.muted,
                                    fontSize = 12.sp,
                                    fontWeight = if (isCatSelected || catFocused) FontWeight.Bold else FontWeight.Medium,
                                    maxLines = 1,
                                )
                            }
                        }

                        if (azCategories.isNotEmpty()) {
                            item {
                                var azFocused by remember { mutableStateOf(false) }
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(999.dp))
                                        .background(if (azFocused) Color(0xFFF1F3F4) else palette.elevated)
                                        .onFocusChanged { azFocused = it.isFocused }
                                        .border(
                                            width = if (azFocused) 1.5.dp else 1.dp,
                                            color = if (azFocused) Color.White else palette.dim,
                                            shape = RoundedCornerShape(999.dp),
                                        )
                                        .clickable { showAzCategories = !showAzCategories }
                                        .focusable()
                                        .padding(horizontal = 12.dp, vertical = 6.dp),
                                ) {
                                    Text(
                                        text = if (showAzCategories) "Gêneros" else "A–Z",
                                        color = if (azFocused) Color(0xFF0E1014) else palette.accent,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                    }

                    if (loading) {
                        Box(modifier = Modifier.weight(1f).fillMaxWidth(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = palette.accent)
                        }
                    } else if (filteredItems.isEmpty()) {
                        Box(
                            modifier = Modifier
                                .weight(1f)
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(palette.panel),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "Nenhum item nesta categoria.",
                                color = palette.muted,
                                fontSize = 13.sp,
                            )
                        }
                    } else {
                        LazyColumn(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                            contentPadding = PaddingValues(bottom = 12.dp),
                        ) {
                            itemsIndexed(filteredItems, key = { idx, ch -> "${ch.id}-$idx" }) { idx, ch ->
                                val isPlayingNow = activeChannel != null &&
                                    (activeChannel.id == ch.id || (activeChannel.name == ch.name && activeChannel.url == ch.url))
                                var rowFocused by remember { mutableStateOf(false) }
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .clip(RoundedCornerShape(13.dp))
                                        .background(
                                            when {
                                                rowFocused -> palette.accent.copy(alpha = 0.24f)
                                                isPlayingNow -> palette.panel.copy(alpha = 0.95f)
                                                else -> palette.panel.copy(alpha = 0.7f)
                                            },
                                        )
                                        .onFocusChanged { rowFocused = it.isFocused }
                                        .border(
                                            width = if (rowFocused || isPlayingNow) 2.dp else 1.dp,
                                            color = when {
                                                rowFocused -> Color(0xFF38BDF8)
                                                isPlayingNow -> palette.accent
                                                else -> palette.dim.copy(alpha = 0.4f)
                                            },
                                            shape = RoundedCornerShape(13.dp),
                                        )
                                        .clickable {
                                            if (isPlayingNow) onExpandFullscreen(ch) else onPlayChannel(ch)
                                        }
                                        .focusable()
                                        .padding(horizontal = 10.dp, vertical = 9.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "${idx + 1}",
                                        color = if (rowFocused || isPlayingNow) palette.accent else palette.muted,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.End,
                                        modifier = Modifier.width(26.dp),
                                    )
                                    Spacer(Modifier.width(8.dp))
                                    VinylEmblem(
                                        palette = palette,
                                        sizeDp = 38,
                                        artUri = ch.logo.takeIf { it.isNotBlank() },
                                    )
                                    Spacer(Modifier.width(10.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = ch.name,
                                            color = palette.text,
                                            fontSize = 14.sp,
                                            fontWeight = FontWeight.Bold,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                        val subLine = ch.epgNow?.title
                                            ?: listOfNotNull(
                                                ch.group.takeIf { it.isNotBlank() },
                                                ch.year.takeIf { it.isNotBlank() },
                                            ).joinToString(" · ")
                                        if (subLine.isNotBlank()) {
                                            Text(
                                                text = subLine,
                                                color = palette.muted,
                                                fontSize = 11.sp,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis,
                                            )
                                        }
                                    }
                                    if (isPlayingNow) {
                                        Spacer(Modifier.width(6.dp))
                                        Icon(
                                            Icons.Rounded.PlayArrow,
                                            contentDescription = "No ar",
                                            tint = palette.accent,
                                            modifier = Modifier.size(18.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Text(
                        text = "OK: reproduzir ao lado · OK novamente: tela cheia",
                        color = palette.muted,
                        fontSize = 11.sp,
                        modifier = Modifier.padding(top = 4.dp),
                    )
                }

                // RIGHT PANE: Embedded Live ExoPlayer Preview + EPG Info Card
                Column(
                    modifier = Modifier
                        .weight(0.57f)
                        .fillMaxHeight(),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(16f / 9f)
                            .clip(RoundedCornerShape(18.dp))
                            .background(Color.Black)
                            .border(1.dp, palette.dim, RoundedCornerShape(18.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        if (exoPlayer != null && activeChannel != null) {
                            AndroidView(
                                factory = { ctx ->
                                    PlayerView(ctx).apply {
                                        player = exoPlayer
                                        useController = false
                                        resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
                                        keepScreenOn = true
                                    }
                                },
                                update = { view ->
                                    if (view.player !== exoPlayer) {
                                        view.player = exoPlayer
                                    }
                                },
                                modifier = Modifier.fillMaxSize(),
                            )
                        } else {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Icon(
                                    imageVector = if (isVodSource) Icons.Rounded.Movie else Icons.Rounded.Tv,
                                    contentDescription = null,
                                    tint = palette.muted,
                                    modifier = Modifier.size(40.dp),
                                )
                                Text(
                                    text = "Selecione um título à esquerda",
                                    color = palette.text,
                                    fontSize = 15.sp,
                                    fontWeight = FontWeight.SemiBold,
                                )
                                Text(
                                    text = "O player reproduz automaticamente aqui ao lado.",
                                    color = palette.muted,
                                    fontSize = 12.sp,
                                )
                            }
                        }

                        if (!playerErrorMessage.isNullOrBlank() && activeChannel != null) {
                            Box(
                                modifier = Modifier
                                    .fillMaxSize()
                                    .background(Color.Black.copy(alpha = 0.72f)),
                                contentAlignment = Alignment.Center,
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    Text(playerErrorMessage, color = Color.White, fontSize = 13.sp, textAlign = TextAlign.Center)
                                    Button(
                                        onClick = onReconnect,
                                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent, contentColor = palette.bg),
                                    ) {
                                        Text("Recarregar sinal")
                                    }
                                }
                            }
                        }
                    }

                    // Bottom EPG / Title Info Card (matches the sleek card under the video in the photo)
                    val infoTarget = activeChannel ?: filteredItems.firstOrNull()
                    if (infoTarget != null) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(16.dp))
                                .background(palette.panel)
                                .border(1.dp, palette.dim, RoundedCornerShape(16.dp))
                                .padding(horizontal = 18.dp, vertical = 14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(
                                modifier = Modifier.weight(1f),
                                verticalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Text(
                                    text = listOfNotNull(
                                        activeIndex.takeIf { it > 0 }?.toString(),
                                        infoTarget.name,
                                    ).joinToString(" · "),
                                    color = palette.accent,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                Text(
                                    text = infoTarget.epgNow?.title ?: infoTarget.name,
                                    color = palette.text,
                                    fontSize = 17.sp,
                                    fontWeight = FontWeight.Bold,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                                if (infoTarget.epgNow != null) {
                                    Text(
                                        text = "${infoTarget.epgNow.startLabel} – ${infoTarget.epgNow.stopLabel}",
                                        color = palette.muted,
                                        fontSize = 12.sp,
                                    )
                                    infoTarget.epgNext?.let { next ->
                                        Text(
                                            text = "A seguir: ${next.title}",
                                            color = palette.muted,
                                            fontSize = 12.sp,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                    }
                                } else {
                                    Text(
                                        text = listOfNotNull(
                                            infoTarget.group.takeIf { it.isNotBlank() },
                                            infoTarget.year.takeIf { it.isNotBlank() },
                                        ).joinToString(" · "),
                                        color = palette.muted,
                                        fontSize = 12.sp,
                                        maxLines = 1,
                                    )
                                }
                            }

                            Spacer(Modifier.width(12.dp))
                            var fullFocused by remember { mutableStateOf(false) }
                            Row(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(if (fullFocused) Color(0xFFF1F3F4) else palette.accent)
                                    .onFocusChanged { fullFocused = it.isFocused }
                                    .border(
                                        width = if (fullFocused) 2.dp else 1.dp,
                                        color = if (fullFocused) Color.White else palette.accent,
                                        shape = RoundedCornerShape(12.dp),
                                    )
                                    .clickable { onExpandFullscreen(infoTarget) }
                                    .focusable()
                                    .padding(horizontal = 14.dp, vertical = 10.dp),
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(
                                    Icons.Rounded.Fullscreen,
                                    contentDescription = "Tela Cheia",
                                    tint = Color(0xFF0E1014),
                                    modifier = Modifier.size(18.dp),
                                )
                                Text(
                                    text = "Tela Cheia",
                                    color = Color(0xFF0E1014),
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }
            }
        } else {
            // Compact Portrait / Phone Fallback: Horizontal Categories + List
            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                modifier = Modifier.padding(bottom = 8.dp),
            ) {
                items(visibleCategories, key = { it.id }) { cat ->
                    val isCatSelected = selectedCategory?.id == cat.id
                    Surface(
                        shape = RoundedCornerShape(999.dp),
                        color = if (isCatSelected) palette.accent else palette.panel,
                        modifier = Modifier.clickable { onSelectCategory(cat) },
                    ) {
                        Text(
                            text = cat.name,
                            color = if (isCatSelected) palette.bg else palette.text,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        )
                    }
                }
            }

            if (loading) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = palette.accent)
                }
            } else {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    contentPadding = PaddingValues(bottom = bottomInsetDp.dp),
                ) {
                    itemsIndexed(filteredItems, key = { idx, ch -> "${ch.id}-$idx" }) { idx, ch ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(palette.panel)
                                .clickable { onExpandFullscreen(ch) }
                                .padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("${idx + 1}", color = palette.muted, fontSize = 12.sp, modifier = Modifier.width(24.dp))
                            VinylEmblem(palette = palette, sizeDp = 40, artUri = ch.logo.takeIf { it.isNotBlank() })
                            Spacer(Modifier.width(10.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(ch.name, color = palette.text, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(
                                    text = ch.epgNow?.title ?: ch.group,
                                    color = palette.muted,
                                    fontSize = 12.sp,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                            Icon(Icons.Rounded.PlayArrow, contentDescription = "Assistir", tint = palette.accent)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun RadioPortraitScreen(
    palette: KPlayerThemePalette,
    selectedCategory: String,
    stations: List<RadioStation>,
    activeStation: RadioStation?,
    loading: Boolean,
    gridColumns: Int = 1,
    bottomInsetDp: Int = 148,
    onSelectCategory: (String) -> Unit,
    onPlayStation: (RadioStation) -> Unit,
    onRefresh: () -> Unit,
) {
    val categories = listOf("Brasil", "Mais ouvidas", "Pop", "Rock", "Notícias")
    var query by remember { mutableStateOf("") }
    val filtered = stations.filter { query.isBlank() || it.name.contains(query, true) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
            .padding(horizontal = if (gridColumns > 1) 24.dp else 16.dp),
    ) {
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text("Rádio Online", color = palette.text, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("Diretório aberto Radio-Browser", color = palette.muted, fontSize = 12.sp)
            }
            IconButton(onClick = onRefresh) {
                Icon(Icons.Rounded.Refresh, contentDescription = "Atualizar", tint = palette.text)
            }
        }
        Spacer(Modifier.height(10.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(categories) { cat ->
                val active = cat == selectedCategory
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (active) palette.accent else palette.panel,
                    modifier = Modifier.clickable { onSelectCategory(cat) },
                ) {
                    Text(
                        text = cat,
                        color = if (active) palette.bg else palette.text,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    )
                }
            }
        }
        Spacer(Modifier.height(10.dp))
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Buscar estação...", color = palette.muted) },
            leadingIcon = { Icon(Icons.Rounded.Search, null, tint = palette.muted) },
            singleLine = true,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(10.dp))
        if (loading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = palette.accent)
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(gridColumns.coerceAtLeast(1)),
                contentPadding = PaddingValues(bottom = bottomInsetDp.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(filtered, key = { it.id }) { st ->
                    val playing = activeStation?.id == st.id
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (playing) palette.elevated else palette.panel)
                            .clickable { onPlayStation(st) }
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        VinylEmblem(palette = palette, sizeDp = 42, artUri = st.favicon.takeIf { it.isNotBlank() })
                        Spacer(Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                st.name,
                                color = if (playing) palette.accent else palette.text,
                                fontWeight = FontWeight.SemiBold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text("${st.country} · ${st.codec} · ${st.bitrate} kbps", color = palette.muted, fontSize = 12.sp)
                        }
                    }
                }
            }
        }
    }
}

private val SPORTS_POPULAR_TEAMS = listOf(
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

private fun normalizeSportsClub(raw: String): String {
    return java.text.Normalizer.normalize(raw, java.text.Normalizer.Form.NFD)
        .replace(Regex("[\\u0300-\\u036f]"), "")
        .lowercase(java.util.Locale.ROOT)
        .replace(Regex("[^a-z0-9]+"), "")
}

@Composable
fun FootballPortraitScreen(
    palette: KPlayerThemePalette,
    matches: List<FootballMatch>,
    loading: Boolean,
    favoriteTeam: String = "Flamengo",
    selectedMatch: FootballMatch? = null,
    matchDetail: MatchDetail? = null,
    detailLoading: Boolean = false,
    gridColumns: Int = 1,
    bottomInsetDp: Int = 148,
    onSelectFavoriteTeam: (String) -> Unit = {},
    onSelectMatch: (FootballMatch) -> Unit = {},
    onCloseMatchDetail: () -> Unit = {},
    onRefreshMatchDetail: () -> Unit = {},
    onOpenLiveSports: () -> Unit = {},
    onRefresh: () -> Unit,
) {
    var filter by remember { mutableStateOf("Todos") }
    var detailTab by remember { mutableStateOf("stats") }
    var showTeamPicker by remember { mutableStateOf(false) }

    if (selectedMatch != null) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(palette.bg)
                .padding(horizontal = if (gridColumns > 1) 24.dp else 16.dp),
        ) {
            Spacer(Modifier.height(12.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedButton(
                    onClick = onCloseMatchDetail,
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Icon(
                        Icons.AutoMirrored.Rounded.ArrowBack,
                        contentDescription = "Voltar",
                        tint = palette.text,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(Modifier.width(6.dp))
                    Text("Voltar ao Placar", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Button(
                        onClick = onOpenLiveSports,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.Rounded.Tv, contentDescription = null, tint = palette.bg, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Assistir Esportes Ao Vivo", color = palette.bg, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                    IconButton(onClick = onRefreshMatchDetail) {
                        Icon(Icons.Rounded.Refresh, contentDescription = "Atualizar estatísticas", tint = palette.text)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Match Scoreboard Hero
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(18.dp))
                    .background(palette.panel)
                    .border(
                        width = 1.dp,
                        color = if (selectedMatch.state == "live") palette.accent.copy(alpha = 0.65f) else palette.text.copy(alpha = 0.10f),
                        shape = RoundedCornerShape(18.dp),
                    )
                    .padding(18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "${selectedMatch.league} · ${selectedMatch.status}",
                    color = if (selectedMatch.state == "live") palette.accent else palette.muted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = selectedMatch.home,
                        color = palette.text,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        textAlign = TextAlign.End,
                        modifier = Modifier.weight(1f),
                    )
                    Text(
                        text = "${selectedMatch.homeScore}  ×  ${selectedMatch.awayScore}",
                        color = palette.accent,
                        fontWeight = FontWeight.Black,
                        fontSize = 26.sp,
                        modifier = Modifier.padding(horizontal = 18.dp),
                    )
                    Text(
                        text = selectedMatch.away,
                        color = palette.text,
                        fontWeight = FontWeight.ExtraBold,
                        fontSize = 18.sp,
                        textAlign = TextAlign.Start,
                        modifier = Modifier.weight(1f),
                    )
                }
                val metaInfo = buildList {
                    if (!matchDetail?.venue.isNullOrBlank()) add(matchDetail!!.venue)
                    if (!matchDetail?.referee.isNullOrBlank()) add("Árbitro: ${matchDetail!!.referee}")
                }.joinToString(" · ")
                if (metaInfo.isNotBlank()) {
                    Text(metaInfo, color = palette.muted, fontSize = 11.sp, textAlign = TextAlign.Center)
                }
            }

            Spacer(Modifier.height(12.dp))

            // Detail Sub-tabs
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(
                    "stats" to "Estatísticas (${matchDetail?.stats?.size ?: 0})",
                    "events" to "Eventos (${matchDetail?.events?.size ?: 0})",
                    "lineups" to "Escalações",
                ).forEach { (id, label) ->
                    val active = detailTab == id
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = if (active) palette.accent else palette.panel,
                        modifier = Modifier.clickable { detailTab = id },
                    ) {
                        Text(
                            text = label,
                            color = if (active) palette.bg else palette.text,
                            fontWeight = FontWeight.Bold,
                            fontSize = 13.sp,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                        )
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            if (detailLoading) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = palette.accent)
                }
            } else if (matchDetail == null) {
                Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text(
                        text = "Estatísticas detalhadas ficam disponíveis assim que a partida iniciar.",
                        color = palette.muted,
                        fontSize = 14.sp,
                        textAlign = TextAlign.Center,
                    )
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(bottom = bottomInsetDp.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    when (detailTab) {
                        "stats" -> {
                            if (matchDetail.stats.isEmpty()) {
                                item {
                                    Text(
                                        "Nenhuma estatística registrada ainda para esta partida.",
                                        color = palette.muted,
                                        fontSize = 13.sp,
                                    )
                                }
                            } else {
                                items(matchDetail.stats) { st ->
                                    val sum = (st.homeNum + st.awayNum).coerceAtLeast(1.0)
                                    val homeFraction = (st.homeNum / sum).toFloat().coerceIn(0.05f, 0.95f)
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(palette.panel)
                                            .padding(horizontal = 14.dp, vertical = 10.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth(),
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                        ) {
                                            Text(st.home, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                            Text(st.label, color = palette.muted, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                                            Text(st.away, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                                        }
                                        LinearProgressIndicator(
                                            progress = { homeFraction },
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(6.dp)
                                                .clip(RoundedCornerShape(4.dp)),
                                            color = palette.accent,
                                            trackColor = palette.text.copy(alpha = 0.16f),
                                        )
                                    }
                                }
                            }
                        }

                        "events" -> {
                            if (matchDetail.events.isEmpty()) {
                                item {
                                    Text("Nenhum lance/evento registrado ainda.", color = palette.muted, fontSize = 13.sp)
                                }
                            } else {
                                items(matchDetail.events) { ev ->
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(12.dp))
                                            .background(palette.panel)
                                            .padding(12.dp),
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Text(
                                            text = ev.minute,
                                            color = palette.accent,
                                            fontWeight = FontWeight.ExtraBold,
                                            fontSize = 13.sp,
                                            modifier = Modifier.width(46.dp),
                                        )
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(ev.detail, color = palette.text, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                                            if (ev.team.isNotBlank() || ev.player.isNotBlank()) {
                                                Text(
                                                    text = listOf(ev.team, ev.player).filter { it.isNotBlank() }.joinToString(" · "),
                                                    color = palette.muted,
                                                    fontSize = 11.sp,
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }

                        else -> {
                            item {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(palette.panel)
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Text(
                                            text = selectedMatch.home + if (matchDetail.homeFormation.isNotBlank()) " (${matchDetail.homeFormation})" else "",
                                            color = palette.accent,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                        )
                                        if (matchDetail.homeLineup.isEmpty()) {
                                            Text("Escalação ainda não divulgada.", color = palette.muted, fontSize = 12.sp)
                                        } else {
                                            matchDetail.homeLineup.forEach { p ->
                                                Text(p, color = palette.text, fontSize = 12.sp)
                                            }
                                        }
                                    }
                                    Column(
                                        modifier = Modifier
                                            .weight(1f)
                                            .clip(RoundedCornerShape(14.dp))
                                            .background(palette.panel)
                                            .padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(6.dp),
                                    ) {
                                        Text(
                                            text = selectedMatch.away + if (matchDetail.awayFormation.isNotBlank()) " (${matchDetail.awayFormation})" else "",
                                            color = palette.accent,
                                            fontWeight = FontWeight.Bold,
                                            fontSize = 13.sp,
                                        )
                                        if (matchDetail.awayLineup.isEmpty()) {
                                            Text("Escalação ainda não divulgada.", color = palette.muted, fontSize = 12.sp)
                                        } else {
                                            matchDetail.awayLineup.forEach { p ->
                                                Text(p, color = palette.text, fontSize = 12.sp)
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
        return
    }

    val liveCount = matches.count { it.state == "live" }
    val filters = listOf("Todos", "Ao vivo", "Meu Time", "Brasil", "Europa")
    val favNeedle = remember(favoriteTeam) { normalizeSportsClub(favoriteTeam) }
    val filtered = matches.filter { m ->
        when (filter) {
            "Ao vivo" -> m.state == "live"
            "Meu Time" -> favNeedle.length >= 3 && (
                normalizeSportsClub(m.home).contains(favNeedle) ||
                    normalizeSportsClub(m.away).contains(favNeedle)
                )
            "Brasil" -> m.region == "br"
            "Europa" -> m.region == "eu"
            else -> true
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg)
            .padding(horizontal = if (gridColumns > 1) 24.dp else 16.dp),
    ) {
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("Placar da Bola", color = palette.text, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text(
                    text = "$liveCount ao vivo agora · Seu time: $favoriteTeam · Toque em qualquer partida para estatísticas",
                    color = palette.accent,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Button(
                    onClick = onOpenLiveSports,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                ) {
                    Icon(Icons.Rounded.Tv, contentDescription = null, tint = palette.bg, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Esportes Ao Vivo", color = palette.bg, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                }
                OutlinedButton(
                    onClick = { showTeamPicker = !showTeamPicker },
                    shape = RoundedCornerShape(12.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    Icon(Icons.Rounded.Star, contentDescription = null, tint = palette.accent, modifier = Modifier.size(15.dp))
                    Spacer(Modifier.width(5.dp))
                    Text(favoriteTeam, color = palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                }
                IconButton(onClick = onRefresh) {
                    Icon(Icons.Rounded.Refresh, contentDescription = "Atualizar", tint = palette.text)
                }
            }
        }

        if (showTeamPicker) {
            Spacer(Modifier.height(8.dp))
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(SPORTS_POPULAR_TEAMS) { club ->
                    val active = club.equals(favoriteTeam, ignoreCase = true)
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = if (active) palette.accent else palette.elevated,
                        modifier = Modifier.clickable {
                            onSelectFavoriteTeam(club)
                            showTeamPicker = false
                        },
                    ) {
                        Text(
                            text = club,
                            color = if (active) palette.bg else palette.text,
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(10.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(filters) { f ->
                val active = f == filter
                val label = if (f == "Ao vivo") "Ao vivo ($liveCount)" else f
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (active) palette.accent else palette.panel,
                    modifier = Modifier.clickable { filter = f },
                ) {
                    Text(
                        text = label,
                        color = if (active) palette.bg else palette.text,
                        fontWeight = FontWeight.SemiBold,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                    )
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        if (loading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = palette.accent)
            }
        } else if (filtered.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = if (filter == "Ao vivo") "Nenhuma partida em andamento neste momento."
                        else if (filter == "Meu Time") "Nenhuma partida de $favoriteTeam na rodada atual."
                        else "Nenhuma partida encontrada para este filtro.",
                        color = palette.muted,
                        fontSize = 14.sp,
                    )
                    Button(
                        onClick = onOpenLiveSports,
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    ) {
                        Icon(Icons.Rounded.Tv, contentDescription = null, tint = palette.bg, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Abrir Canais de Esportes Ao Vivo", color = palette.bg, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                    }
                }
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(gridColumns.coerceAtLeast(1)),
                contentPadding = PaddingValues(bottom = bottomInsetDp.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(filtered, key = { it.id }) { m ->
                    var focused by remember { mutableStateOf(false) }
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (focused) palette.elevated else palette.panel)
                            .onFocusChanged { focused = it.isFocused }
                            .border(
                                width = if (focused) 2.dp else 1.dp,
                                color = when {
                                    focused -> palette.accent
                                    m.state == "live" -> palette.accent.copy(alpha = 0.55f)
                                    else -> palette.text.copy(alpha = 0.08f)
                                },
                                shape = RoundedCornerShape(16.dp),
                            )
                            .clickable { onSelectMatch(m) }
                            .focusable()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(m.league, color = palette.muted, fontSize = 11.sp, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            Text(
                                text = if (m.state == "live") "● ${m.status}" else m.status,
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
                            Text(m.home, color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            Text(
                                text = "${m.homeScore}  ×  ${m.awayScore}",
                                color = palette.accent,
                                fontWeight = FontWeight.ExtraBold,
                                fontSize = 17.sp,
                                modifier = Modifier.padding(horizontal = 12.dp),
                            )
                            Text(
                                m.away,
                                color = palette.text,
                                fontWeight = FontWeight.Bold,
                                fontSize = 15.sp,
                                textAlign = TextAlign.End,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f),
                            )
                        }
                        Text(
                            text = "Ver estatísticas, lances e escalações →",
                            color = palette.muted,
                            fontSize = 11.sp,
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun SettingsAndTermsSheet(
    palette: KPlayerThemePalette,
    themeIndex: Int,
    wallpaperIndex: Int = 0,
    isWide: Boolean = false,
    launcherStatus: LauncherStatus = LauncherStatus(),
    autoStartOnBoot: Boolean = true,
    canDrawOverlays: Boolean = true,
    hasParentalPin: Boolean = false,
    updateInfo: AppUpdateInfo? = null,
    updateRepo: String = "",
    updateChecking: Boolean = false,
    updateDownloading: Boolean = false,
    updateDownloadProgress: Float = 0f,
    updateStatusMessage: String = "",
    autoUpdateEnabled: Boolean = true,
    onToggleAutoUpdate: (Boolean) -> Unit = {},
    onSelectTheme: (Int) -> Unit,
    onSelectWallpaper: (Int) -> Unit = {},
    onRequestDefaultLauncher: () -> Unit = {},
    onToggleForceImmersive: (Boolean) -> Unit = {},
    onToggleAutoStartOnBoot: (Boolean) -> Unit = {},
    onRequestOverlayPermission: () -> Unit = {},
    onSetParentalPin: (String) -> Unit = {},
    onClearParentalPin: () -> Unit = {},
    onSaveUpdateRepo: (String) -> Unit = {},
    onCheckUpdates: () -> Unit = {},
    onDownloadAndInstallUpdate: () -> Unit = {},
    flixSettings: FlixLauncherSettingsState = FlixLauncherSettingsState(),
    backupStatus: String = "",
    onUpdateFlixSettings: (FlixLauncherSettingsState) -> Unit = {},
    onExportBackup: () -> Unit = {},
    onRestoreBackup: () -> Unit = {},
    onOpenScenery: () -> Unit = {},
    onClose: () -> Unit,
) {
    var repoInput by remember(updateRepo) { mutableStateOf(updateRepo) }
    var newPinInput by remember { mutableStateOf("") }
    var pinFeedback by remember { mutableStateOf("") }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.bg),
        contentAlignment = Alignment.TopCenter,
    ) {
        LazyColumn(
            modifier = Modifier
                .widthIn(max = if (isWide) 820.dp else 1000.dp)
                .fillMaxSize()
                .padding(horizontal = if (isWide) 28.dp else 18.dp),
            contentPadding = PaddingValues(top = 14.dp, bottom = 36.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = onClose) {
                        Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Voltar", tint = palette.text)
                    }
                    Text("Ajustes · Flix Launcher v0.0.1 & Auto-Update", color = palette.text, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                }
            }

            // 0. Flix Launcher Searchable Customization & Backup Card
            item {
                FlixSettingsCardSection(
                    palette = palette,
                    settings = flixSettings,
                    backupStatus = backupStatus,
                    onUpdateSettings = onUpdateFlixSettings,
                    onExportBackup = onExportBackup,
                    onRestoreBackup = onRestoreBackup,
                    onOpenScenery = onOpenScenery,
                )
            }

            // 1. Default TV Launcher (Home Intent) Card
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(palette.panel)
                        .border(1.dp, palette.accent.copy(alpha = 0.25f), RoundedCornerShape(18.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(
                        text = "Lançador Padrão da TV (Home Intent)",
                        color = palette.text,
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                    Text(
                        text = when {
                            launcherStatus.isDefaultHome ->
                                "Ativo como Lançador Padrão do Android TV. A barra de status e a barra de navegação do sistema permanecem ocultas automaticamente."
                            launcherStatus.launchedAsHomeIntent ->
                                "Aberto pelo botão Home em modo imersivo. Defina como padrão para iniciar sempre no KPlayer TV."
                            else ->
                                "Atualmente em modo aplicativo (${launcherStatus.currentHomePackage ?: "outro launcher"}). Defina o KPlayer TV como Home padrão para ocultar a barra de status."
                        },
                        color = palette.muted,
                        fontSize = 13.sp,
                        lineHeight = 19.sp,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Button(
                            onClick = onRequestDefaultLauncher,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text(
                                text = if (launcherStatus.isDefaultHome) "Trocar App de Início" else "Definir como Lançador Padrão",
                                color = palette.bg,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                            )
                        }
                        OutlinedButton(
                            onClick = { onToggleForceImmersive(!launcherStatus.forceImmersiveLauncher) },
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text(
                                text = if (launcherStatus.forceImmersiveLauncher) "Barra oculta: Forçada" else "Ocultar barra sempre",
                                color = palette.text,
                                fontSize = 13.sp,
                            )
                        }
                    }
                    HorizontalDivider(color = palette.text.copy(alpha = 0.08f))
                    Text(
                        text = "Iniciar Primeiro com o Sistema (Direct Boot)",
                        color = palette.text,
                        fontWeight = FontWeight.Bold,
                        fontSize = 14.sp,
                    )
                    Text(
                        text = if (autoStartOnBoot) {
                            "Ativo com prioridade máxima (LOCKED_BOOT_COMPLETED + BOOT_COMPLETED + QUICKBOOT). O KPlayer TV abre automaticamente ao ligar a TV Box antes dos demais apps."
                        } else {
                            "Desativado. Ative para abrir o KPlayer TV automaticamente assim que o sistema Android ligar."
                        },
                        color = palette.muted,
                        fontSize = 12.sp,
                        lineHeight = 18.sp,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Button(
                            onClick = { onToggleAutoStartOnBoot(!autoStartOnBoot) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (autoStartOnBoot) palette.accent else palette.elevated,
                            ),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text(
                                text = if (autoStartOnBoot) "Início no Boot: ATIVO" else "Ativar Início no Boot",
                                color = if (autoStartOnBoot) palette.bg else palette.text,
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp,
                            )
                        }
                        if (!canDrawOverlays) {
                            OutlinedButton(
                                onClick = onRequestOverlayPermission,
                                shape = RoundedCornerShape(12.dp),
                            ) {
                                Text(
                                    text = "Autorizar Sobrepor Apps (Android 10+)",
                                    color = palette.accent,
                                    fontWeight = FontWeight.SemiBold,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                    }
                }
            }

            // 2. Native Android TV Box Auto-Update (GitHub Releases & Updater Manifest)
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(palette.panel)
                        .border(
                            width = 1.dp,
                            color = if (updateInfo?.updateAvailable == true) palette.accent else palette.text.copy(alpha = 0.12f),
                            shape = RoundedCornerShape(18.dp),
                        )
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Icon(Icons.Rounded.SystemUpdate, contentDescription = null, tint = palette.accent)
                            Column {
                                Text("Auto-Update (GitHub Releases & Updater)", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                                Text(
                                    text = "Instalada: v${updateInfo?.currentVersion ?: "0.0.2"} · Mais recente: v${updateInfo?.latestVersion ?: "0.0.2"}",
                                    color = palette.muted,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                        OutlinedButton(
                            onClick = onCheckUpdates,
                            enabled = !updateChecking && !updateDownloading,
                            shape = RoundedCornerShape(10.dp),
                        ) {
                            Text(if (updateChecking) "Verificando..." else "Verificar", color = palette.text, fontSize = 12.sp)
                        }
                    }

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(palette.elevated)
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Atualização automática a cada nova versão",
                                color = palette.text,
                                fontWeight = FontWeight.SemiBold,
                                fontSize = 13.sp,
                            )
                            Text(
                                text = "Verifica na abertura e a cada 30 min, baixa o APK validado (SHA-256) e abre o instalador automaticamente.",
                                color = palette.muted,
                                fontSize = 11.sp,
                            )
                        }
                        Spacer(Modifier.width(10.dp))
                        Button(
                            onClick = { onToggleAutoUpdate(!autoUpdateEnabled) },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (autoUpdateEnabled) palette.accent else palette.panel,
                            ),
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text(
                                text = if (autoUpdateEnabled) "Ativada" else "Desativada",
                                color = if (autoUpdateEnabled) palette.bg else palette.text,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        OutlinedTextField(
                            value = repoInput,
                            onValueChange = { repoInput = it },
                            label = { Text("Repositório GitHub (usuario/repositorio)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        Button(
                            onClick = { onSaveUpdateRepo(repoInput) },
                            enabled = !updateChecking && !updateDownloading,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.elevated),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Salvar", color = palette.text, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        }
                    }

                    if (updateDownloading) {
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            LinearProgressIndicator(
                                progress = { updateDownloadProgress.coerceIn(0f, 1f) },
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(8.dp)
                                    .clip(CircleShape),
                                color = palette.accent,
                                trackColor = palette.elevated,
                            )
                            Text(
                                text = "Baixando e validando SHA-256... ${(updateDownloadProgress * 100).toInt()}%",
                                color = palette.accent,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    }

                    val infoError = updateInfo?.errorMessage.orEmpty()
                    if (updateStatusMessage.isNotBlank()) {
                        Text(updateStatusMessage, color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.Medium)
                    } else if (infoError.isNotBlank()) {
                        Text(infoError, color = palette.muted, fontSize = 12.sp)
                    }

                    val info = updateInfo
                    if (info != null && info.notes.isNotEmpty()) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            info.notes.forEach { note ->
                                Text("· $note", color = palette.muted, fontSize = 12.sp, lineHeight = 17.sp)
                            }
                        }
                    }

                    if (info != null && (info.updateAvailable || info.apkUrl.isNotBlank())) {
                        Button(
                            onClick = onDownloadAndInstallUpdate,
                            enabled = !updateDownloading,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text(
                                text = if (info.updateAvailable) {
                                    "Baixar e Instalar v${info.latestVersion} (APK)"
                                } else {
                                    "Reinstalar v${info.latestVersion} (APK)"
                                },
                                color = palette.bg,
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                            )
                        }
                    }

                    if (info != null && info.history.isNotEmpty()) {
                        HorizontalDivider(color = palette.text.copy(alpha = 0.08f))
                        Text("Histórico de Releases no Updater", color = palette.text, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
                        info.history.take(3).forEach { rel ->
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text("v${rel.version}", color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                rel.notes.take(2).forEach { n ->
                                    Text("· $n", color = palette.muted, fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
            }

            // 2.5 Parental PIN Lock for Private IPTV Lists
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(18.dp))
                        .background(palette.panel)
                        .border(1.dp, palette.text.copy(alpha = 0.12f), RoundedCornerShape(18.dp))
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Icon(Icons.Rounded.Lock, contentDescription = null, tint = palette.accent)
                        Column {
                            Text("Bloqueio por PIN (Listas Privadas)", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            Text(
                                text = if (hasParentalPin) "Ativo — exige PIN de 4 dígitos para abrir listas do usuário." else "Desativado — defina um PIN de 4 dígitos para proteger suas listas.",
                                color = palette.muted,
                                fontSize = 12.sp,
                            )
                        }
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        OutlinedTextField(
                            value = newPinInput,
                            onValueChange = {
                                newPinInput = it.filter(Char::isDigit).take(4)
                                pinFeedback = ""
                            },
                            label = { Text("Novo PIN (4 dígitos)") },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        Button(
                            onClick = {
                                if (newPinInput.length == 4) {
                                    onSetParentalPin(newPinInput)
                                    newPinInput = ""
                                    pinFeedback = "PIN salvo com criptografia SHA-256."
                                } else {
                                    pinFeedback = "Informe exatamente 4 números."
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Salvar PIN", color = palette.bg, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                        if (hasParentalPin) {
                            OutlinedButton(
                                onClick = {
                                    onClearParentalPin()
                                    pinFeedback = "Bloqueio por PIN removido."
                                },
                                shape = RoundedCornerShape(12.dp),
                            ) {
                                Text("Remover", color = palette.text, fontSize = 13.sp)
                            }
                        }
                    }
                    if (pinFeedback.isNotBlank()) {
                        Text(pinFeedback, color = palette.accent, fontSize = 12.sp)
                    }
                }
            }

            // 3. Wallpapers & Themes
            item {
                Text("Papel de Parede da Tela Inicial", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Spacer(Modifier.height(8.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    TV_WALLPAPERS.forEachIndexed { idx, wp ->
                        val active = idx == wallpaperIndex
                        OutlinedButton(
                            onClick = { onSelectWallpaper(idx) },
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = if (active) palette.accent.copy(alpha = 0.18f) else palette.panel,
                            ),
                        ) {
                            Text(
                                text = wp.label,
                                color = if (active) palette.accent else palette.text,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }
            }

            item {
                Text("7 Temas de Cores", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    KPLAYER_THEMES.forEachIndexed { idx, th ->
                        val chosen = idx == themeIndex
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                                .border(
                                    width = if (chosen) 2.5.dp else 1.dp,
                                    color = if (chosen) palette.text else palette.muted.copy(alpha = 0.35f),
                                    shape = CircleShape,
                                )
                                .clickable { onSelectTheme(idx) },
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(if (th.isLight) th.bg else th.accent),
                            )
                        }
                    }
                }
                Spacer(Modifier.height(6.dp))
                Text("Ativo: ${palette.name}", color = palette.muted, fontSize = 12.sp)
            }

            item {
                HorizontalDivider(color = palette.text.copy(alpha = 0.08f))
                Spacer(Modifier.height(6.dp))
                Text("Termos de Uso & Transparência", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 15.sp)
            }

            items(KPLAYER_TERMS_PAGES) { page ->
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(palette.panel)
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Text(page.title, color = palette.accent, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                    Text(page.body, color = palette.muted, fontSize = 13.sp, lineHeight = 19.sp)
                }
            }
        }
    }
}

@Composable
fun AdaptiveNavRail(
    palette: KPlayerThemePalette,
    currentTab: AndroidTab,
    expanded: Boolean,
    onSelect: (AndroidTab) -> Unit,
    onOpenSettings: () -> Unit,
) {
    val entries = listOf(
        Triple(AndroidTab.HOME, "Início", Icons.Rounded.Home),
        Triple(AndroidTab.MUSIC, "Música", Icons.Rounded.LibraryMusic),
        Triple(AndroidTab.IPTV, "IPTV", Icons.Rounded.Tv),
        Triple(AndroidTab.RADIO, "Rádio", Icons.Rounded.Radio),
        Triple(AndroidTab.FOOTBALL, "Placar", Icons.Rounded.SportsSoccer),
    )
    Column(
        modifier = Modifier
            .fillMaxHeight()
            .width(if (expanded) 196.dp else 80.dp)
            .background(palette.panel)
            .border(0.5.dp, palette.text.copy(alpha = 0.08f))
            .padding(vertical = 14.dp, horizontal = 10.dp),
        horizontalAlignment = if (expanded) Alignment.Start else Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(horizontal = if (expanded) 8.dp else 0.dp, vertical = 6.dp),
        ) {
            VinylEmblem(palette = palette, sizeDp = 34)
            if (expanded) {
                Spacer(Modifier.width(10.dp))
                Column {
                    Text("KPlayer TV", color = palette.text, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                    Text("v0.0.1", color = palette.accent, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        entries.forEach { (tab, label, icon) ->
            val active = tab == currentTab
            if (expanded) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (active) palette.accent.copy(alpha = 0.16f) else Color.Transparent)
                        .clickable { onSelect(tab) }
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(icon, contentDescription = label, tint = if (active) palette.accent else palette.muted, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.width(12.dp))
                    Text(
                        text = label,
                        color = if (active) palette.accent else palette.text,
                        fontSize = 14.sp,
                        fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                    )
                }
            } else {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (active) palette.accent.copy(alpha = 0.16f) else Color.Transparent)
                        .clickable { onSelect(tab) }
                        .padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(icon, contentDescription = label, tint = if (active) palette.accent else palette.muted, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.height(2.dp))
                    Text(label, color = if (active) palette.accent else palette.muted, fontSize = 10.sp, fontWeight = if (active) FontWeight.Bold else FontWeight.Medium)
                }
            }
        }
        Spacer(Modifier.weight(1f))
        if (expanded) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .clickable(onClick = onOpenSettings)
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Rounded.Settings, contentDescription = "Opções", tint = palette.muted, modifier = Modifier.size(20.dp))
                Spacer(Modifier.width(12.dp))
                Text("Opções", color = palette.muted, fontSize = 13.sp, fontWeight = FontWeight.Medium)
            }
        } else {
            IconButton(onClick = onOpenSettings, modifier = Modifier.size(44.dp)) {
                Icon(Icons.Rounded.Settings, contentDescription = "Opções", tint = palette.muted)
            }
        }
    }
}

@Composable
fun BottomNavBar(
    palette: KPlayerThemePalette,
    currentTab: AndroidTab,
    onSelect: (AndroidTab) -> Unit,
) {
    val entries = listOf(
        Triple(AndroidTab.HOME, "Início", Icons.Rounded.Home),
        Triple(AndroidTab.MUSIC, "Música", Icons.Rounded.LibraryMusic),
        Triple(AndroidTab.IPTV, "IPTV", Icons.Rounded.Tv),
        Triple(AndroidTab.RADIO, "Rádio", Icons.Rounded.Radio),
        Triple(AndroidTab.FOOTBALL, "Placar", Icons.Rounded.SportsSoccer),
    )
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(palette.panel)
            .border(0.5.dp, palette.text.copy(alpha = 0.08f))
            .padding(vertical = 8.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        entries.forEach { (tab, label, icon) ->
            val active = tab == currentTab
            Column(
                modifier = Modifier
                    .clip(RoundedCornerShape(12.dp))
                    .clickable { onSelect(tab) }
                    .padding(horizontal = 10.dp, vertical = 4.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = label,
                    tint = if (active) palette.accent else palette.muted,
                    modifier = Modifier.size(22.dp),
                )
                Spacer(Modifier.height(2.dp))
                Text(
                    text = label,
                    color = if (active) palette.accent else palette.muted,
                    fontSize = 10.sp,
                    fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                )
            }
        }
    }
}
