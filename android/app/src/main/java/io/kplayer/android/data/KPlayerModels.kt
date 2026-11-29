package io.kplayer.android.data

import android.net.Uri

enum class AndroidTab { HOME, IPTV, RADIO, MUSIC, FOOTBALL, SMARTHOME, APPS }

enum class RepeatMode { OFF, ONE, ALL }

enum class VideoFit(val label: String) {
    CONTAIN("Conter"),
    COVER("Preencher"),
    ORIGINAL("Original"),
}

enum class EqPreset(val label: String, val gainsMb: IntArray) {
    OFF("Desligado", intArrayOf(0, 0, 0, 0, 0)),
    BASS("Grave", intArrayOf(600, 400, 0, -100, -100)),
    VOICE("Voz", intArrayOf(-200, 100, 450, 350, -100)),
    ROCK("Rock", intArrayOf(450, 200, -100, 250, 450)),
    SOFT("Suave", intArrayOf(200, 100, 0, 100, 200)),
}

enum class IptvSource(val slug: String, val label: String) {
    CANAIS("canais", "Canais"),
    FILMES("filmes", "Filmes"),
    SERIES("series", "Séries"),
    USUARIO("usuario", "Usuário"),
}

data class LrcLine(
    val timeMs: Long,
    val text: String,
)

data class AudioTrack(
    val id: String,
    val title: String,
    val artist: String,
    val album: String,
    val durationMs: Long,
    val uri: Uri,
    val artUri: Uri? = null,
    val format: String = "MP3",
    val sizeBytes: Long = 0L,
    val folderName: String = "Músicas",
    val lrcLines: List<LrcLine> = emptyList(),
)

data class VideoItem(
    val id: String,
    val title: String,
    val durationMs: Long,
    val uri: Uri,
    val sizeBytes: Long = 0L,
    val folderName: String = "Vídeos",
)

data class RadioStation(
    val id: String,
    val name: String,
    val url: String,
    val country: String = "Brasil",
    val tags: String = "",
    val codec: String = "MP3",
    val bitrate: Int = 128,
    val favicon: String = "",
    val isUser: Boolean = false,
)

data class IptvCategory(
    val id: String,
    val name: String,
    val count: Int,
)

data class EpgProgram(
    val title: String,
    val desc: String = "",
    val category: String = "",
    val startMs: Long = 0L,
    val stopMs: Long = 0L,
    val startLabel: String = "",
    val stopLabel: String = "",
    val progressPct: Int = 0,
)

data class IptvChannel(
    val id: String,
    val name: String,
    val url: String,
    val group: String = "",
    val logo: String = "",
    val mediaType: String = "live", // live | movie | series | episode
    val year: String = "",
    val rating: String = "",
    val synopsis: String = "",
    val seriesLetter: String = "",
    val seriesShard: String = "",
    val season: Int = 0,
    val episode: Int = 0,
    val epgNow: EpgProgram? = null,
    val epgNext: EpgProgram? = null,
)

data class FootballMatch(
    val id: String,
    val league: String,
    val region: String, // br | eu | intl
    val home: String,
    val away: String,
    val homeScore: String,
    val awayScore: String,
    val status: String,
    val state: String, // live | pre | post
    val timeLabel: String = "",
)

data class MatchStatRow(
    val label: String,
    val home: String,
    val away: String,
    val homeNum: Double = 0.0,
    val awayNum: Double = 0.0,
)

data class MatchEventRow(
    val minute: String,
    val team: String,
    val player: String,
    val detail: String,
)

data class MatchDetail(
    val venue: String = "",
    val referee: String = "",
    val homeFormation: String = "",
    val awayFormation: String = "",
    val stats: List<MatchStatRow> = emptyList(),
    val events: List<MatchEventRow> = emptyList(),
    val homeLineup: List<String> = emptyList(),
    val awayLineup: List<String> = emptyList(),
)

data class TermsPage(
    val title: String,
    val body: String,
)

data class ReleaseHistoryItem(
    val version: String,
    val releasedAt: String = "",
    val notes: List<String> = emptyList(),
)

data class WeatherDayForecast(
    val dayLabel: String,
    val tempMaxC: Int,
    val tempMinC: Int,
    val condition: String,
    val precipProb: Int = 0,
)

data class WeatherSummary(
    val city: String,
    val tempC: Int,
    val condition: String,
    val isDay: Boolean = true,
    val daily: List<WeatherDayForecast> = emptyList(),
)

data class NewsHeadline(
    val id: String,
    val title: String,
    val source: String,
    val summary: String = "",
    val publishedAt: String = "",
)

data class RecentMediaItem(
    val id: String,
    val kind: String, // iptv | radio | video | music
    val title: String,
    val subtitle: String,
    val url: String = "",
    val logo: String = "",
    val timestampMs: Long = System.currentTimeMillis(),
)

data class AppUpdateInfo(
    val currentVersion: String,
    val latestVersion: String,
    val updateAvailable: Boolean,
    val apkUrl: String = "",
    val sha256: String = "",
    val sizeBytes: Long = 0L,
    val releasedAt: String = "",
    val repository: String = "",
    val releasePageUrl: String = "",
    val source: String = "local",
    val errorMessage: String = "",
    val notes: List<String> = emptyList(),
    val history: List<ReleaseHistoryItem> = emptyList(),
)

val KPLAYER_TERMS_PAGES = listOf(
    TermsPage(
        title = "1. Sobre o KPlayer TV (Android TV Box)",
        body = "O KPlayer TV v0.0.1 é um lançador e central de mídia independente desenvolvido para Android TV Box e TVs com controle remoto D-Pad, refeito do zero com inspiração no Flix Launcher. Traz 4 temas cinematográficos (Cinema, Glass, Midnight, Minimal), Relógio Duo com Arco Solar, Dock de apps personalizável com brilho colorido dinâmico, Top 10 Em Alta, Modo Paisagem, ajustes pesquisáveis, backup/restauração em JSON, IPTV com EPG, Placar da Bola e Auto-Update com assinatura fixa.",
    ),
    TermsPage(
        title = "2. Fontes Abertas e Agregadores (IPTV e Rádio)",
        body = "Todos os dados, listas e metadados de IPTV e Rádio Online exibidos no KPlayer TV são retirados de agregadores públicos da internet ou de fontes abertas (como o diretório Radio-Browser e catálogos web públicos). O KPlayer TV atua exclusivamente como reprodutor e não hospeda nem transmite conteúdo próprio.",
    ),
    TermsPage(
        title = "3. Direito de Usar Seu Próprio Link",
        body = "Com total transparência ao usuário, você tem o direito e a liberdade de inserir seus próprios links e playlists a qualquer momento — adicionando URLs .m3u/.m3u8 diretamente na aba IPTV do Usuário (com proteção opcional por PIN) ou importando arquivos locais e de pen drive USB.",
    ),
    TermsPage(
        title = "4. Licenças e Privacidade",
        body = "Código original distribuído sob GPL-2.0-or-later. O aplicativo não exige conta, não coleta telemetria comercial e não exibe anúncios. Rádio Online, IPTV, Placar da Bola, Notícias, Clima e Auto-Update requerem conexão com a internet.",
    ),
)
