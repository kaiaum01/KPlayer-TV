package io.kplayer.android.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.text.Normalizer
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit
import java.util.zip.GZIPInputStream

object NetworkRepository {
    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(18, TimeUnit.SECONDS)
        .followRedirects(true)
        .build()

    private const val UA =
        "Mozilla/5.0 (Linux; Android 14; KPlayerTV/0.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
    private const val CANAIS_BASE = "https://canais-saimo.pages.dev"
    private const val FILMES_BASE = "https://filmes-saimo.pages.dev"
    private const val RAMYS_CANAIS_URL =
        "https://raw.githubusercontent.com/Ramys/Iptv-Brasil-2026/master/Canais.m3u8"
    private const val IPTV_ORG_BR_URL =
        "https://iptv-org.github.io/iptv/countries/br.m3u"
    private const val IPTV_ORG_POR_URL =
        "https://iptv-org.github.io/iptv/languages/por.m3u"
    private val REPO_SLUG_REGEX = Regex("^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$")

    private val RADIO_MIRRORS = listOf(
        "https://de1.api.radio-browser.info",
        "https://nl1.api.radio-browser.info",
        "https://at1.api.radio-browser.info",
    )

    private val EPG_FEEDS = listOf(
        "https://epgshare01.online/epgshare01/epg_ripper_BR1.xml.gz",
        "https://epgshare01.online/epgshare01/epg_ripper_BR2.xml.gz",
    )
    private const val EPG_TTL_MS = 3L * 60L * 60L * 1000L
    private const val MAX_EPG_GZIP_BYTES = 12 * 1024 * 1024
    private const val MAX_EPG_XML_BYTES = 28 * 1024 * 1024

    private data class EpgIndex(
        val fetchedAt: Long,
        val aliasToIds: Map<String, List<String>>,
        val programsById: Map<String, List<EpgProgram>>,
    )

    private data class SaimoFeaturedEntry(
        val kind: String, // "f" | "s"
        val title: String,
        val letter: String,
        val year: String,
        val logo: String,
        val shelf: String,
    )

    private data class SaimoCategoryEntry(
        val kind: String,
        val title: String,
        val cats: List<String>,
    )

    private data class SaimoGenreEntry(
        val kind: String,
        val title: String,
        val gens: List<String>,
    )

    private data class SaimoMovieRow(
        val title: String,
        val url: String,
    )

    private data class SaimoSeriesRow(
        val title: String,
        val year: String,
        val shard: String,
    )

    private data class SaimoVodMeta(
        val fetchedAt: Long,
        val bases: Map<String, String>,
        val movieCounts: Map<String, Int>,
        val seriesCounts: Map<String, Int>,
        val featured: List<SaimoFeaturedEntry>,
        val categories: List<SaimoCategoryEntry>,
        val genres: List<SaimoGenreEntry>,
        val posterByMovie: Map<String, String>,
        val yearByMovie: Map<String, String>,
        val posterBySeries: Map<String, String>,
    )

    private val saimoCatLabels = mapOf(
        "anime" to "Animes",
        "dorama" to "Doramas",
        "kids" to "Infantil",
        "novela" to "Novelas",
    )

    @Volatile
    private var cachedEpgIndex: EpgIndex? = null

    @Volatile
    private var cachedLiveChannels: List<IptvChannel>? = null

    @Volatile
    private var cachedVodMeta: SaimoVodMeta? = null

    private val cachedMovieLetters = java.util.concurrent.ConcurrentHashMap<String, List<SaimoMovieRow>>()
    private val cachedSeriesLetters = java.util.concurrent.ConcurrentHashMap<String, List<SaimoSeriesRow>>()

    private fun fetchText(url: String, referer: String? = null): String? {
        val builder = Request.Builder()
            .url(url)
            .header("User-Agent", UA)
            .header("Accept", "*/*")
        if (!referer.isNullOrBlank()) {
            builder.header("Referer", referer)
        }
        return runCatching {
            client.newCall(builder.build()).execute().use { resp ->
                if (!resp.isSuccessful) return null
                resp.body?.string()
            }
        }.getOrNull()
    }

    // ==================== ONLINE RADIO (Radio-Browser Open Directory) ====================

    suspend fun fetchRadioStations(category: String): List<RadioStation> = withContext(Dispatchers.IO) {
        val path = when (category) {
            "Brasil" -> "/json/stations/bycountrycodeexact/BR?limit=60&order=clickcount&reverse=true&hidebroken=true"
            "Mais ouvidas" -> "/json/stations/topclick/60?hidebroken=true"
            "Pop" -> "/json/stations/bytag/pop?limit=60&order=clickcount&reverse=true&hidebroken=true"
            "Rock" -> "/json/stations/bytag/rock?limit=60&order=clickcount&reverse=true&hidebroken=true"
            "Notícias" -> "/json/stations/bytag/news?limit=60&order=clickcount&reverse=true&hidebroken=true"
            else -> "/json/stations/bycountrycodeexact/BR?limit=60&order=clickcount&reverse=true&hidebroken=true"
        }

        for (mirror in RADIO_MIRRORS) {
            val body = fetchText("$mirror$path") ?: continue
            val arr = runCatching { JSONArray(body) }.getOrNull() ?: continue
            val stations = mutableListOf<RadioStation>()
            for (i in 0 until arr.length()) {
                val o = arr.optJSONObject(i) ?: continue
                val streamUrl = o.optString("url_resolved").ifBlank { o.optString("url") }.trim()
                if (!streamUrl.startsWith("http://") && !streamUrl.startsWith("https://")) continue
                stations.add(
                    RadioStation(
                        id = o.optString("stationuuid").ifBlank { "radio-$i" },
                        name = o.optString("name").trim().ifBlank { "Rádio ${i + 1}" },
                        url = streamUrl,
                        country = o.optString("country").ifBlank { "Internacional" },
                        tags = o.optString("tags"),
                        codec = o.optString("codec").ifBlank { "STREAM" },
                        bitrate = o.optInt("bitrate", 128),
                        favicon = o.optString("favicon"),
                    ),
                )
            }
            if (stations.isNotEmpty()) return@withContext stations
        }
        emptyList()
    }

    // ==================== IPTV (SAIMO + RAMYS + IPTV-ORG BR FALLBACK) ====================

    private fun normalizeChannelKey(raw: String): String {
        return Normalizer.normalize(raw, Normalizer.Form.NFD)
            .replace(Regex("[\\u0300-\\u036f]"), "")
            .lowercase(Locale.ROOT)
            .replace(Regex("[^a-z0-9]+"), "")
    }

    private fun cleanGroupLabel(raw: String): String {
        val cleaned = raw
            .replace(Regex("^\\s*CANAIS\\s*:\\s*", RegexOption.IGNORE_CASE), "")
            .replace(Regex("[^\\p{L}\\p{N}\\s+&/-]"), "")
            .replace(Regex("\\s{2,}"), " ")
            .trim()
        val upper = cleaned.uppercase(Locale.ROOT)
        return when {
            upper.isBlank() -> "TV Brasil"
            upper.contains("ABERT") || upper == "GENERAL" -> "TV Aberta"
            upper.contains("ESPORT") || upper.contains("SPORT") || upper.contains("ESPN") -> "Esportes"
            upper.contains("FILME") || upper.contains("MOVIE") || upper.contains("SERIES") || upper.contains("CINE") -> "Filmes e Séries"
            upper.contains("INFANT") || upper.contains("KIDS") || upper.contains("ANIMATION") -> "Infantil"
            upper.contains("NOTIC") || upper.contains("NEWS") -> "Notícias"
            upper.contains("DOCUMENT") -> "Documentários"
            upper.contains("RELIGIO") -> "Religiosos"
            upper.contains("MUSIC") -> "Música"
            upper.contains("NOVELA") -> "Novelas"
            upper.contains("VARIEDAD") || upper.contains("ENTERTAIN") -> "Variedades"
            else -> cleaned
        }
    }

    private fun cleanRamysName(raw: String): String {
        return raw
            .replace(Regex("[¹²³⁴⁵⁶⁷⁸⁹⁰]+"), " ")
            .replace(Regex("\\s*(?:4K|UHD|FHD|HD|SD|H\\.?265|HEVC)\\b", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s{2,}"), " ")
            .trim()
            .ifBlank { raw.trim() }
    }

    private data class RawSaimoSrc(
        val url: String,
        var hasKey: Boolean = false,
        var hasReferer: Boolean = false,
        val order: Int = 0,
    )

    private data class RawSaimoCh(
        val name: String,
        var group: String = "TV Brasil",
        var logo: String = "",
        val sources: MutableList<RawSaimoSrc> = mutableListOf(),
    )

    /**
     * Parses Saimo key-value catalog files (`catalogo.txt` / `canais.txt`):
     *   canal: Nome
     *   logo: https://...
     *   categoria: Esportes
     *   fonte: https://.../index.m3u8
     *   chave: ...
     */
    private fun parseSaimoCatalogo(raw: String): List<IptvChannel> {
        val parsed = mutableListOf<RawSaimoCh>()
        var cur: RawSaimoCh? = null
        var curSrc: RawSaimoSrc? = null

        raw.lineSequence().forEach { rawLine ->
            val line = rawLine.removePrefix("\uFEFF").trim()
            if (line.isEmpty() || line.startsWith("#")) return@forEach
            val colonIdx = line.indexOf(':')
            if (colonIdx <= 0) return@forEach
            val key = line.substring(0, colonIdx).trim().lowercase(Locale.ROOT)
            val value = line.substring(colonIdx + 1).trim()

            when (key) {
                "canal" -> {
                    val prev = cur
                    if (prev != null && prev.sources.isNotEmpty()) parsed.add(prev)
                    cur = RawSaimoCh(name = value.ifBlank { "Canal" })
                    curSrc = null
                }
                "categoria" -> if (value.isNotBlank()) cur?.group = value
                "logo" -> if (value.isNotBlank()) cur?.logo = value
                "fonte" -> {
                    val active = cur
                    if (active != null && (value.startsWith("http://") || value.startsWith("https://"))) {
                        val s = RawSaimoSrc(url = value, order = active.sources.size)
                        active.sources.add(s)
                        curSrc = s
                    }
                }
                "chave" -> if (value.isNotBlank()) curSrc?.hasKey = true
                "referer" -> if (value.isNotBlank()) curSrc?.hasReferer = true
            }
        }
        cur?.let { if (it.sources.isNotEmpty()) parsed.add(it) }

        fun score(s: RawSaimoSrc): Int {
            val low = s.url.lowercase(Locale.ROOT)
            var sc = 0
            when {
                s.hasKey || low.contains(".mpd") -> sc -= 50
                low.contains(".m3u8") && !s.hasReferer -> sc += 30
                low.contains(".m3u8") -> sc += 24
                else -> sc += 14
            }
            if (low.startsWith("https://")) sc += 3
            return sc
        }

        return parsed.mapIndexedNotNull { idx, ch ->
            val best = ch.sources.sortedWith(compareByDescending<RawSaimoSrc> { score(it) }.thenBy { it.order }).firstOrNull()
                ?: return@mapIndexedNotNull null
            IptvChannel(
                id = "saimo-$idx-${ch.name.hashCode()}",
                name = ch.name,
                url = best.url,
                group = cleanGroupLabel(ch.group),
                logo = ch.logo,
                mediaType = "live",
            )
        }
    }

    private fun loadAllLiveChannels(forceRefresh: Boolean = false): List<IptvChannel> {
        if (!forceRefresh && !cachedLiveChannels.isNullOrEmpty()) return cachedLiveChannels!!
        val combined = linkedMapOf<String, IptvChannel>()

        fun addChannel(ch: IptvChannel) {
            if (!ch.url.startsWith("http://") && !ch.url.startsWith("https://")) return
            val key = normalizeChannelKey(ch.name)
            if (key.isBlank()) return
            if (!combined.containsKey(key)) {
                combined[key] = ch
            }
        }

        // 1) Saimo TV catalog (key-value format -> ~408 channels)
        val catRaw = fetchText("$CANAIS_BASE/catalogo.txt", "$CANAIS_BASE/")
        if (!catRaw.isNullOrBlank()) {
            val fromCatalog = parseSaimoCatalogo(catRaw)
            if (fromCatalog.isNotEmpty()) {
                fromCatalog.forEach { addChannel(it) }
            } else {
                MediaScanner.parseM3uPlaylist(catRaw, "TV ao Vivo").forEach { addChannel(it) }
            }
        }

        // 2) Saimo reserve list (key-value or M3U)
        val reserveRaw = fetchText("$CANAIS_BASE/canais.txt", "$CANAIS_BASE/")
        if (!reserveRaw.isNullOrBlank()) {
            val fromReserve = parseSaimoCatalogo(reserveRaw)
            if (fromReserve.isNotEmpty()) {
                fromReserve.forEach { addChannel(it) }
            } else {
                MediaScanner.parseM3uPlaylist(reserveRaw, "TV Brasil").forEach { addChannel(it) }
            }
        }

        // 3) Ramys/Iptv-Brasil-2026 M3U8
        val ramysRaw = fetchText(RAMYS_CANAIS_URL)
        if (!ramysRaw.isNullOrBlank()) {
            val parsed = MediaScanner.parseM3uPlaylist(ramysRaw, "TV Brasil")
            val preferred = parsed.sortedBy { ch ->
                val upper = ch.name.uppercase(Locale.ROOT)
                when {
                    upper.contains("H.265") || upper.contains("H265") || upper.contains("HEVC") -> 3
                    upper.contains("FHD") -> 0
                    upper.contains("HD") -> 1
                    else -> 2
                }
            }
            preferred.forEach { ch ->
                val cleanName = cleanRamysName(ch.name)
                addChannel(
                    ch.copy(
                        name = cleanName,
                        group = cleanGroupLabel(ch.group),
                    ),
                )
            }
        }

        // 4) Open HTTPS iptv-org Brazil playlist (reliable public fallback/supplement)
        val orgBrRaw = fetchText(IPTV_ORG_BR_URL)
        if (!orgBrRaw.isNullOrBlank()) {
            MediaScanner.parseM3uPlaylist(orgBrRaw, "TV Aberta").forEach { ch ->
                addChannel(ch.copy(group = cleanGroupLabel(ch.group)))
            }
        }

        // 5) Emergency Portuguese fallback if still sparse
        if (combined.size < 20) {
            val orgPorRaw = fetchText(IPTV_ORG_POR_URL)
            if (!orgPorRaw.isNullOrBlank()) {
                MediaScanner.parseM3uPlaylist(orgPorRaw, "TV Português").forEach { ch ->
                    addChannel(ch.copy(group = cleanGroupLabel(ch.group)))
                }
            }
        }

        val list = combined.values.toList()
        if (list.isNotEmpty()) cachedLiveChannels = list
        return list
    }

    // ==================== SAIMO VOD (FILMES & SÉRIES REAL INDEX) ====================

    private fun saimoLetterSlug(letter: String): String {
        val ch = letter.trim().uppercase(Locale.ROOT)
        return if (ch.length == 1 && ch[0] in 'A'..'Z') ch else "%23"
    }

    private fun resolveSaimoToken(token: String, bases: Map<String, String>): String {
        val t = token.trim()
        if (t.isBlank()) return ""
        if (t.startsWith("http://") || t.startsWith("https://")) {
            return if (t.contains("desativado.invalid")) "" else t
        }
        val colon = t.indexOf(':')
        if (colon <= 0) return ""
        val bid = t.substring(0, colon).trim()
        var rest = t.substring(colon + 1).trim()
        val base = bases[bid] ?: return ""
        if (rest.isBlank() || base.contains("desativado.invalid")) return ""
        val low = rest.lowercase(Locale.ROOT)
        if (!low.contains(".mp4") && !low.contains(".m3u8") && !low.contains(".mkv") && !low.contains(".ts") && !low.contains("?")) {
            rest += ".mp4"
        }
        return base + rest
    }

    private fun resolveBestSaimoMovieUrl(cols: List<String>, bases: Map<String, String>): String {
        val dubTokens = mutableListOf<String>()
        val legTokens = mutableListOf<String>()
        for (raw in cols) {
            val col = raw.trim()
            when {
                col.startsWith("dub=") -> dubTokens.addAll(col.substring(4).split(","))
                col.startsWith("leg=") -> legTokens.addAll(col.substring(4).split(","))
            }
        }
        val ordered = (dubTokens + legTokens).map { resolveSaimoToken(it, bases) }.filter { it.isNotBlank() }
        return ordered.sortedByDescending { u ->
            var s = 0
            if (u.startsWith("https://")) s += 4
            if (u.contains("nixplay")) s += 3
            if (u.lowercase(Locale.ROOT).endsWith(".mp4") || u.lowercase(Locale.ROOT).contains(".m3u8")) s += 2
            s
        }.firstOrNull().orEmpty()
    }

    private fun saimoNormTitle(raw: String): String {
        val nfd = java.text.Normalizer.normalize(raw, java.text.Normalizer.Form.NFD)
        return nfd.replace(Regex("[\\u0300-\\u036f]"), "")
            .lowercase(Locale.ROOT)
            .replace(Regex("[^a-z0-9]+"), "")
    }

    private fun saimoLetterForTitle(title: String): String {
        val nfd = java.text.Normalizer.normalize(title.trim(), java.text.Normalizer.Form.NFD)
            .replace(Regex("[\\u0300-\\u036f]"), "")
            .uppercase(Locale.ROOT)
        val first = nfd.firstOrNull { it.isLetterOrDigit() } ?: return "#"
        return if (first in 'A'..'Z') first.toString() else "#"
    }

    private fun loadSaimoMovieLetterRows(letter: String, bases: Map<String, String>, force: Boolean = false): List<SaimoMovieRow> {
        val key = letter.trim().uppercase(Locale.ROOT).ifBlank { "#" }
        if (!force) cachedMovieLetters[key]?.let { return it }
        val raw = fetchText("$FILMES_BASE/filmes-${saimoLetterSlug(key)}.txt", "$FILMES_BASE/") ?: return emptyList()
        val rows = mutableListOf<SaimoMovieRow>()
        raw.lineSequence().forEach { line ->
            val cols = line.trimEnd('\r').split('\t')
            if (cols.size < 2) return@forEach
            val title = cols[0].trim()
            val url = resolveBestSaimoMovieUrl(cols.drop(1), bases)
            if (title.isNotBlank() && url.isNotBlank()) {
                rows.add(SaimoMovieRow(title = title, url = url))
            }
        }
        cachedMovieLetters[key] = rows
        return rows
    }

    private fun loadSaimoSeriesLetterRows(letter: String, force: Boolean = false): List<SaimoSeriesRow> {
        val key = letter.trim().uppercase(Locale.ROOT).ifBlank { "#" }
        if (!force) cachedSeriesLetters[key]?.let { return it }
        val raw = fetchText("$FILMES_BASE/series-${saimoLetterSlug(key)}.txt", "$FILMES_BASE/") ?: return emptyList()
        val rows = mutableListOf<SaimoSeriesRow>()
        raw.lineSequence().forEach { line ->
            val cols = line.trimEnd('\r').split('\t')
            if (cols.size < 3) return@forEach
            val title = cols[0].trim()
            val year = cols[1].trim()
            val shard = cols[2].trim()
            if (title.isNotBlank() && shard.isNotBlank()) {
                rows.add(SaimoSeriesRow(title = title, year = year, shard = shard))
            }
        }
        cachedSeriesLetters[key] = rows
        return rows
    }

    private fun loadSaimoVodMeta(forceRefresh: Boolean = false): SaimoVodMeta? {
        val existing = cachedVodMeta
        if (!forceRefresh && existing != null && System.currentTimeMillis() - existing.fetchedAt < 45L * 60_000L) {
            return existing
        }
        if (forceRefresh) {
            cachedMovieLetters.clear()
            cachedSeriesLetters.clear()
        }
        val indiceText = fetchText("$FILMES_BASE/indice.txt", "$FILMES_BASE/") ?: return existing
        val destaquesText = fetchText("$FILMES_BASE/destaques.txt", "$FILMES_BASE/").orEmpty()
        val categoriasText = fetchText("$FILMES_BASE/categorias.txt", "$FILMES_BASE/").orEmpty()
        val generosText = fetchText("$FILMES_BASE/generos.txt", "$FILMES_BASE/").orEmpty()

        val bases = mutableMapOf<String, String>()
        val movieCounts = linkedMapOf<String, Int>()
        val seriesCounts = linkedMapOf<String, Int>()

        indiceText.lineSequence().forEach { raw ->
            val line = raw.trim()
            if (line.startsWith("base:")) {
                val parts = line.substring(5).trim().split(Regex("\\s+"), limit = 2)
                if (parts.size >= 2) bases[parts[0]] = parts[1].trim()
                return@forEach
            }
            val cols = line.split('\t')
            if (cols.size >= 3 && cols[0].trim().length == 1) {
                val ltr = cols[0].trim().uppercase(Locale.ROOT)
                val mc = cols[1].trim().toIntOrNull()
                val sc = cols[2].trim().toIntOrNull()
                if (mc != null && sc != null) {
                    movieCounts[ltr] = mc
                    seriesCounts[ltr] = sc
                }
            }
        }

        var capaBase = "https://image.tmdb.org/t/p/w342"
        var shelf = "Em alta"
        val featured = mutableListOf<SaimoFeaturedEntry>()
        val posterByMovie = mutableMapOf<String, String>()
        val yearByMovie = mutableMapOf<String, String>()
        val posterBySeries = mutableMapOf<String, String>()

        destaquesText.lineSequence().forEach { raw ->
            val trimmed = raw.trim()
            if (trimmed.isEmpty() || trimmed.startsWith("#")) return@forEach
            if (trimmed.startsWith("capa:")) {
                capaBase = trimmed.substring(5).trim()
                return@forEach
            }
            val cols = raw.trimEnd('\r').split('\t')
            if (cols.size >= 2 && cols[0] == "fila") {
                shelf = cols[1].trim().ifBlank { "Destaques" }
                return@forEach
            }
            if (cols.size >= 3 && (cols[0] == "f" || cols[0] == "s")) {
                val kind = cols[0]
                val title = cols[1].trim()
                val letter = cols[2].trim().uppercase(Locale.ROOT).ifBlank { "#" }
                val year = cols.getOrNull(3)?.trim().orEmpty()
                val posterRaw = cols.getOrNull(4)?.trim().orEmpty()
                val poster = if (posterRaw.startsWith("/")) capaBase + posterRaw else posterRaw
                featured.add(SaimoFeaturedEntry(kind, title, letter, year, poster, shelf))
                val titleKey = title.lowercase(Locale.ROOT)
                if (kind == "f") {
                    if (poster.isNotBlank()) posterByMovie[titleKey] = poster
                    if (year.isNotBlank()) yearByMovie[titleKey] = year
                } else if (poster.isNotBlank()) {
                    posterBySeries[titleKey] = poster
                }
            }
        }

        val categories = mutableListOf<SaimoCategoryEntry>()
        categoriasText.lineSequence().forEach { raw ->
            if (raw.isBlank() || raw.startsWith("#")) return@forEach
            val cols = raw.trimEnd('\r').split('\t')
            if (cols.size >= 3 && (cols[0] == "f" || cols[0] == "s")) {
                val cats = cols[2].split(',').map { it.trim().lowercase(Locale.ROOT) }.filter { it.isNotBlank() }
                if (cats.isNotEmpty()) categories.add(SaimoCategoryEntry(cols[0], cols[1].trim(), cats))
            }
        }

        val genres = mutableListOf<SaimoGenreEntry>()
        generosText.lineSequence().forEach { raw ->
            if (raw.isBlank() || raw.startsWith("#")) return@forEach
            val cols = raw.trimEnd('\r').split('\t')
            if (cols.size >= 3 && (cols[0] == "f" || cols[0] == "s")) {
                val gens = cols[2].split(',').map { it.trim() }.filter { it.isNotBlank() }
                if (gens.isNotEmpty()) genres.add(SaimoGenreEntry(cols[0], cols[1].trim(), gens))
            }
        }

        val built = SaimoVodMeta(
            fetchedAt = System.currentTimeMillis(),
            bases = bases,
            movieCounts = movieCounts,
            seriesCounts = seriesCounts,
            featured = featured,
            categories = categories,
            genres = genres,
            posterByMovie = posterByMovie,
            yearByMovie = yearByMovie,
            posterBySeries = posterBySeries,
        )
        cachedVodMeta = built
        return built
    }

    // ==================== AUTO-UPDATE CHECKER (GitHub updates/ folder) ====================

    private fun compareSemver(a: String, b: String): Int {
        val pa = a.trim().removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        val pb = b.trim().removePrefix("v").removePrefix("V").split(".").map { it.toIntOrNull() ?: 0 }
        for (i in 0 until 3) {
            val diff = (pa.getOrElse(i) { 0 }) - (pb.getOrElse(i) { 0 })
            if (diff != 0) return diff
        }
        return 0
    }

    suspend fun checkAppUpdate(
        repoSlug: String,
        currentVersion: String = "0.0.1",
        branch: String = "main",
    ): AppUpdateInfo? = withContext(Dispatchers.IO) {
        val cleanRepo = repoSlug.trim()
        if (!REPO_SLUG_REGEX.matches(cleanRepo)) return@withContext null
        val cleanBranch = branch.trim().ifBlank { "main" }.replace(Regex("[^A-Za-z0-9._/-]"), "")
        val manifestUrl = "https://raw.githubusercontent.com/$cleanRepo/$cleanBranch/updates/latest.json"
        val raw = fetchText(manifestUrl) ?: return@withContext null
        val obj = runCatching { JSONObject(raw) }.getOrNull() ?: return@withContext null
        val latest = obj.optString("version").trim().ifBlank { return@withContext null }
        val androidObj = obj.optJSONObject("android")
        val apkPath = androidObj?.optString("path").orEmpty().trimStart('/')
        val apkUrl = androidObj?.optString("url").orEmpty()
            .ifBlank { androidObj?.optString("downloadUrl").orEmpty() }
            .ifBlank {
                if (apkPath.isNotBlank()) "https://raw.githubusercontent.com/$cleanRepo/$cleanBranch/$apkPath" else ""
            }
        val notesArr = obj.optJSONArray("notes")
        val notes = buildList {
            if (notesArr != null) {
                for (i in 0 until notesArr.length()) {
                    val line = notesArr.optString(i).trim()
                    if (line.isNotBlank()) add(line)
                }
            }
        }
        AppUpdateInfo(
            currentVersion = currentVersion,
            latestVersion = latest,
            updateAvailable = compareSemver(latest, currentVersion) > 0,
            apkUrl = apkUrl,
            sha256 = androidObj?.optString("sha256").orEmpty(),
            notes = notes,
        )
    }

    suspend fun fetchIptvCategories(
        source: IptvSource,
        userPlaylists: Map<String, List<IptvChannel>>,
        forceRefresh: Boolean = false,
    ): List<IptvCategory> = withContext(Dispatchers.IO) {
        when (source) {
            IptvSource.CANAIS -> {
                val all = loadAllLiveChannels(forceRefresh)
                if (all.isEmpty()) return@withContext emptyList()
                val grouped = all.groupBy { it.group.ifBlank { "TV Brasil" } }
                val cats = mutableListOf(IptvCategory("all", "Todos os Canais", all.size))
                grouped.entries.sortedByDescending { it.value.size }.forEach { (grp, items) ->
                    cats.add(IptvCategory("grp:$grp", grp, items.size))
                }
                cats
            }

            IptvSource.FILMES, IptvSource.SERIES -> {
                val meta = loadSaimoVodMeta(forceRefresh)
                val kind = if (source == IptvSource.FILMES) "f" else "s"
                val prefix = if (source == IptvSource.FILMES) "Filmes" else "Séries"
                val cats = mutableListOf<IptvCategory>()

                if (meta != null) {
                    // 1) Destaques shelves (Em alta, Lançamentos, etc.)
                    val shelfCounts = linkedMapOf<String, Int>()
                    meta.featured.forEach { d ->
                        if (d.kind == kind) shelfCounts[d.shelf] = (shelfCounts[d.shelf] ?: 0) + 1
                    }
                    shelfCounts.forEach { (sh, cnt) ->
                        cats.add(IptvCategory("shelf:$sh", sh, cnt))
                    }

                    // 2) Special categories (Animes, Doramas, Infantil, Novelas)
                    val catCounts = mutableMapOf<String, Int>()
                    meta.categories.forEach { row ->
                        if (row.kind == kind) {
                            row.cats.forEach { c -> catCounts[c] = (catCounts[c] ?: 0) + 1 }
                        }
                    }
                    listOf("anime", "dorama", "kids", "novela").forEach { slug ->
                        val cnt = catCounts[slug] ?: 0
                        if (cnt > 0) {
                            cats.add(IptvCategory("cat:$slug", saimoCatLabels[slug] ?: slug, cnt))
                        }
                    }

                    // 3) TMDB Genres sorted by count desc
                    val genCounts = mutableMapOf<String, Int>()
                    meta.genres.forEach { row ->
                        if (row.kind == kind) {
                            row.gens.forEach { g -> genCounts[g] = (genCounts[g] ?: 0) + 1 }
                        }
                    }
                    genCounts.entries
                        .sortedWith(compareByDescending<Map.Entry<String, Int>> { it.value }.thenBy { it.key })
                        .forEach { (g, cnt) ->
                            cats.add(IptvCategory("gen:$g", g, cnt))
                        }
                }

                // 4) Full A-Z catalog fallback
                val letters = listOf("#") + ('A'..'Z').map { it.toString() }
                letters.forEach { l ->
                    val cnt = if (source == IptvSource.FILMES) {
                        meta?.movieCounts?.get(l) ?: 0
                    } else {
                        meta?.seriesCounts?.get(l) ?: 0
                    }
                    if (meta == null || cnt > 0) {
                        val idPrefix = if (source == IptvSource.FILMES) "az:" else "az:"
                        cats.add(IptvCategory("$idPrefix$l", "$prefix • $l", cnt))
                    }
                }
                cats
            }

            IptvSource.USUARIO -> {
                userPlaylists.map { (name, items) ->
                    IptvCategory("user:$name", name, items.size)
                }
            }
        }
    }

    suspend fun fetchIptvItems(
        source: IptvSource,
        categoryId: String,
        userPlaylists: Map<String, List<IptvChannel>>,
    ): List<IptvChannel> = withContext(Dispatchers.IO) {
        when (source) {
            IptvSource.CANAIS -> {
                val all = loadAllLiveChannels(false)
                val slice = if (categoryId == "all") all
                else {
                    val target = categoryId.removePrefix("grp:")
                    all.filter { it.group.equals(target, ignoreCase = true) }
                }
                // Never block channel display waiting on 24MB XMLTV download — use cache immediately
                attachCachedEpg(slice)
            }

            IptvSource.FILMES -> {
                val meta = loadSaimoVodMeta(false) ?: return@withContext emptyList()
                when {
                    categoryId.startsWith("shelf:") -> {
                        val shelf = categoryId.removePrefix("shelf:")
                        val wanted = meta.featured.filter { it.kind == "f" && it.shelf == shelf }
                        val byExact = mutableMapOf<String, SaimoMovieRow>()
                        val byNorm = mutableMapOf<String, SaimoMovieRow>()
                        wanted.map { it.letter }.distinct().forEach { ltr ->
                            loadSaimoMovieLetterRows(ltr, meta.bases).forEach { row ->
                                byExact["$ltr:${row.title.lowercase(Locale.ROOT)}"] = row
                                byNorm.putIfAbsent("$ltr:${saimoNormTitle(row.title)}", row)
                            }
                        }
                        val out = mutableListOf<IptvChannel>()
                        wanted.forEachIndexed { idx, d ->
                            val hit = byExact["${d.letter}:${d.title.lowercase(Locale.ROOT)}"]
                                ?: byNorm["${d.letter}:${saimoNormTitle(d.title)}"]
                                ?: return@forEachIndexed
                            out.add(
                                IptvChannel(
                                    id = "movie-shelf-$idx-${d.title.hashCode()}",
                                    name = d.title,
                                    url = hit.url,
                                    group = shelf,
                                    logo = d.logo.ifBlank { meta.posterByMovie[d.title.lowercase(Locale.ROOT)].orEmpty() },
                                    mediaType = "movie",
                                    year = d.year.ifBlank { meta.yearByMovie[d.title.lowercase(Locale.ROOT)].orEmpty() },
                                ),
                            )
                        }
                        out
                    }

                    categoryId.startsWith("cat:") || categoryId.startsWith("gen:") -> {
                        val isCat = categoryId.startsWith("cat:")
                        val target = if (isCat) categoryId.removePrefix("cat:").lowercase(Locale.ROOT) else categoryId.removePrefix("gen:")
                        val grpLabel = if (isCat) (saimoCatLabels[target] ?: target) else target
                        val titles = if (isCat) {
                            meta.categories.filter { it.kind == "f" && target in it.cats }.map { it.title }
                        } else {
                            meta.genres.filter { it.kind == "f" && target in it.gens }.map { it.title }
                        }
                        val byLetterExact = mutableMapOf<String, MutableSet<String>>()
                        val byLetterNorm = mutableMapOf<String, MutableSet<String>>()
                        titles.forEach { t ->
                            val ltr = saimoLetterForTitle(t)
                            byLetterExact.getOrPut(ltr) { mutableSetOf() }.add(t.lowercase(Locale.ROOT))
                            byLetterNorm.getOrPut(ltr) { mutableSetOf() }.add(saimoNormTitle(t))
                        }
                        val out = mutableListOf<IptvChannel>()
                        var idx = 0
                        byLetterExact.keys.forEach { ltr ->
                            val ex = byLetterExact[ltr].orEmpty()
                            val nm = byLetterNorm[ltr].orEmpty()
                            loadSaimoMovieLetterRows(ltr, meta.bases).forEach { row ->
                                val tl = row.title.lowercase(Locale.ROOT)
                                if (tl in ex || saimoNormTitle(row.title) in nm) {
                                    idx++
                                    out.add(
                                        IptvChannel(
                                            id = "movie-cat-$idx-${row.title.hashCode()}",
                                            name = row.title,
                                            url = row.url,
                                            group = grpLabel,
                                            logo = meta.posterByMovie[tl].orEmpty(),
                                            mediaType = "movie",
                                            year = meta.yearByMovie[tl].orEmpty(),
                                        ),
                                    )
                                }
                            }
                        }
                        out.sortedBy { it.name.lowercase(Locale.ROOT) }
                    }

                    else -> {
                        val letter = categoryId.substringAfter(':').ifBlank { "A" }.uppercase(Locale.ROOT)
                        loadSaimoMovieLetterRows(letter, meta.bases).mapIndexed { idx, row ->
                            val tl = row.title.lowercase(Locale.ROOT)
                            IptvChannel(
                                id = "movie-$letter-$idx-${row.title.hashCode()}",
                                name = row.title,
                                url = row.url,
                                group = "Filmes • $letter",
                                logo = meta.posterByMovie[tl].orEmpty(),
                                mediaType = "movie",
                                year = meta.yearByMovie[tl].orEmpty(),
                            )
                        }
                    }
                }
            }

            IptvSource.SERIES -> {
                val meta = loadSaimoVodMeta(false) ?: return@withContext emptyList()
                fun toSeriesChannel(row: SaimoSeriesRow, letter: String, grp: String, idx: Int, posterOverride: String = ""): IptvChannel {
                    val tl = row.title.lowercase(Locale.ROOT)
                    return IptvChannel(
                        id = "series:$letter:${row.shard}:$idx",
                        name = row.title,
                        url = "$FILMES_BASE/series-${saimoLetterSlug(letter)}-${row.shard}.txt",
                        group = grp,
                        logo = posterOverride.ifBlank { meta.posterBySeries[tl].orEmpty() },
                        mediaType = "series",
                        year = row.year,
                    )
                }

                when {
                    categoryId.startsWith("shelf:") -> {
                        val shelf = categoryId.removePrefix("shelf:")
                        val wanted = meta.featured.filter { it.kind == "s" && it.shelf == shelf }
                        val byExact = mutableMapOf<String, SaimoSeriesRow>()
                        val byNorm = mutableMapOf<String, SaimoSeriesRow>()
                        wanted.map { it.letter }.distinct().forEach { ltr ->
                            loadSaimoSeriesLetterRows(ltr).forEach { row ->
                                byExact["$ltr:${row.title.lowercase(Locale.ROOT)}"] = row
                                byNorm.putIfAbsent("$ltr:${saimoNormTitle(row.title)}", row)
                            }
                        }
                        val out = mutableListOf<IptvChannel>()
                        wanted.forEachIndexed { idx, d ->
                            val hit = byExact["${d.letter}:${d.title.lowercase(Locale.ROOT)}"]
                                ?: byNorm["${d.letter}:${saimoNormTitle(d.title)}"]
                                ?: return@forEachIndexed
                            out.add(toSeriesChannel(hit, d.letter, shelf, idx, d.logo))
                        }
                        out
                    }

                    categoryId.startsWith("cat:") || categoryId.startsWith("gen:") -> {
                        val isCat = categoryId.startsWith("cat:")
                        val target = if (isCat) categoryId.removePrefix("cat:").lowercase(Locale.ROOT) else categoryId.removePrefix("gen:")
                        val grpLabel = if (isCat) (saimoCatLabels[target] ?: target) else target
                        val titles = if (isCat) {
                            meta.categories.filter { it.kind == "s" && target in it.cats }.map { it.title }
                        } else {
                            meta.genres.filter { it.kind == "s" && target in it.gens }.map { it.title }
                        }
                        val byLetterExact = mutableMapOf<String, MutableSet<String>>()
                        val byLetterNorm = mutableMapOf<String, MutableSet<String>>()
                        titles.forEach { t ->
                            val ltr = saimoLetterForTitle(t)
                            byLetterExact.getOrPut(ltr) { mutableSetOf() }.add(t.lowercase(Locale.ROOT))
                            byLetterNorm.getOrPut(ltr) { mutableSetOf() }.add(saimoNormTitle(t))
                        }
                        val out = mutableListOf<IptvChannel>()
                        var idx = 0
                        byLetterExact.keys.forEach { ltr ->
                            val ex = byLetterExact[ltr].orEmpty()
                            val nm = byLetterNorm[ltr].orEmpty()
                            loadSaimoSeriesLetterRows(ltr).forEach { row ->
                                val tl = row.title.lowercase(Locale.ROOT)
                                if (tl in ex || saimoNormTitle(row.title) in nm) {
                                    idx++
                                    out.add(toSeriesChannel(row, ltr, grpLabel, idx))
                                }
                            }
                        }
                        out.sortedBy { it.name.lowercase(Locale.ROOT) }
                    }

                    else -> {
                        val letter = categoryId.substringAfter(':').ifBlank { "A" }.uppercase(Locale.ROOT)
                        loadSaimoSeriesLetterRows(letter).mapIndexed { idx, row ->
                            toSeriesChannel(row, letter, "Séries • $letter", idx)
                        }
                    }
                }
            }

            IptvSource.USUARIO -> {
                val key = categoryId.removePrefix("user:")
                attachCachedEpg(userPlaylists[key].orEmpty())
            }
        }
    }

    /** Resolves a series shard file URL to its first playable episode stream URL if needed. */
    suspend fun resolvePlayableChannelUrl(channel: IptvChannel): IptvChannel = withContext(Dispatchers.IO) {
        if (channel.mediaType != "series" || !channel.url.endsWith(".txt")) return@withContext channel
        val meta = loadSaimoVodMeta(false) ?: return@withContext channel
        val txt = fetchText(channel.url, "$FILMES_BASE/") ?: return@withContext channel
        val target = channel.name.trim().lowercase(Locale.ROOT)
        var matched = false
        txt.lineSequence().forEach { raw ->
            if (raw.startsWith("@")) {
                val heading = raw.substring(1).split('\t')[0].trim().lowercase(Locale.ROOT)
                matched = heading == target || heading.startsWith(target)
                return@forEach
            }
            if (!matched) return@forEach
            val cols = raw.trimEnd('\r').split('\t')
            if (cols.size < 4) return@forEach
            val resolved = resolveBestSaimoMovieUrl(cols.drop(2), meta.bases)
            if (resolved.isNotBlank()) {
                return@withContext channel.copy(url = resolved)
            }
        }
        channel
    }

    // ==================== LIVE XMLTV EPG ENGINE (NON-BLOCKING BACKGROUND) ====================

    private fun decodeXmlEntities(raw: String): String {
        if (!raw.contains('&')) return raw
        return raw
            .replace("&amp;", "&")
            .replace("&lt;", "<")
            .replace("&gt;", ">")
            .replace("&quot;", "\"")
            .replace("&apos;", "'")
            .replace("&#39;", "'")
    }

    private fun normalizeEpgKey(raw: String): String {
        var s = Normalizer.normalize(raw, Normalizer.Form.NFD)
            .replace(Regex("[\\u0300-\\u036f]"), "")
            .lowercase(Locale.ROOT)
        s = s
            .replace(Regex("^[a-z0-9\\s.-]+/[a-z]{2}\\s+"), "")
            .replace(Regex("^\\s*br\\s*[:|-]?\\s*"), "")
            .replace(Regex("\\.(br|pt|us|tv|hd|fhd|sd|4k)\\b"), " ")
            .replace(Regex("\\b(fhd|uhd|4k|hd|sd|h265|hevc|fullhd|720p|1080p|60fps|ao vivo|live|brasil|br|sp|rj|mg|rs|ba|pr|pe|df|ce|go|alternativo|backup|reserva|opcao\\s*\\d+|opt\\s*\\d+|canal)\\b"), " ")
            .replace(Regex("\\b(tv\\s+)?globo\\b"), "globo")
            .replace(Regex("\\btelecine\\b"), "tc")
            .replace(Regex("\\bsportv\\s*([1-4])\\b"), "sportv$1")
            .replace(Regex("\\bpremiere\\s*([1-9])\\b"), "premiere$1")
            .replace(Regex("[^a-z0-9]+"), "")
        return s.trim()
    }

    private fun parseXmltvDate(raw: String): Long {
        val clean = raw.trim().replace(Regex("\\s+"), " ")
        val patterns = listOf("yyyyMMddHHmmss Z", "yyyyMMddHHmmss")
        for (pattern in patterns) {
            val sdf = SimpleDateFormat(pattern, Locale.US)
            sdf.timeZone = TimeZone.getTimeZone("UTC")
            val parsed = runCatching { sdf.parse(clean) }.getOrNull()
            if (parsed != null) return parsed.time
        }
        return 0L
    }

    private fun formatBrClock(ms: Long): String {
        val sdf = SimpleDateFormat("HH:mm", Locale("pt", "BR"))
        sdf.timeZone = TimeZone.getTimeZone("America/Sao_Paulo")
        return sdf.format(Date(ms))
    }

    private fun fetchXmltvTextBounded(url: String): String? {
        if (!url.startsWith("https://")) return null
        return runCatching {
            val req = Request.Builder().url(url).header("User-Agent", UA).build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return null
                val body = resp.body ?: return null
                val rawStream = body.byteStream()
                val gzBuffer = ByteArrayOutputStream()
                val chunk = ByteArray(16 * 1024)
                var totalGz = 0
                while (true) {
                    val read = rawStream.read(chunk)
                    if (read <= 0) break
                    totalGz += read
                    if (totalGz > MAX_EPG_GZIP_BYTES) return null
                    gzBuffer.write(chunk, 0, read)
                }
                val bytes = gzBuffer.toByteArray()
                val isGzip = url.endsWith(".gz", ignoreCase = true) ||
                    (bytes.size >= 2 && bytes[0] == 0x1f.toByte() && bytes[1] == 0x8b.toByte())
                if (!isGzip) {
                    if (bytes.size > MAX_EPG_XML_BYTES) return null
                    return@use String(bytes, Charsets.UTF_8)
                }
                GZIPInputStream(bytes.inputStream()).use { gis ->
                    val xmlOut = ByteArrayOutputStream()
                    var totalXml = 0
                    while (true) {
                        val read = gis.read(chunk)
                        if (read <= 0) break
                        totalXml += read
                        if (totalXml > MAX_EPG_XML_BYTES) return null
                        xmlOut.write(chunk, 0, read)
                    }
                    String(xmlOut.toByteArray(), Charsets.UTF_8)
                }
            }
        }.getOrNull()
    }

    private fun loadEpgIndex(): EpgIndex? {
        val now = System.currentTimeMillis()
        val existing = cachedEpgIndex
        if (existing != null && now - existing.fetchedAt < EPG_TTL_MS && existing.programsById.isNotEmpty()) {
            return existing
        }

        val aliasToIds = mutableMapOf<String, MutableList<String>>()
        val programsById = mutableMapOf<String, MutableList<EpgProgram>>()
        val minKeep = now - 6L * 60L * 60L * 1000L
        val maxKeep = now + 30L * 60L * 60L * 1000L

        val chRegex = Regex("<channel\\s+id=\"([^\"]+)\"[^>]*>([\\s\\S]*?)</channel>")
        val nameRegex = Regex("<display-name[^>]*>([\\s\\S]*?)</display-name>")
        val progRegex = Regex("<programme\\s+start=\"([^\"]+)\"\\s+stop=\"([^\"]+)\"\\s+channel=\"([^\"]+)\"[^>]*>([\\s\\S]*?)</programme>")
        val titleRegex = Regex("<title[^>]*>([\\s\\S]*?)</title>")
        val descRegex = Regex("<desc[^>]*>([\\s\\S]*?)</desc>")
        val catRegex = Regex("<category[^>]*>([\\s\\S]*?)</category>")

        fun addAlias(key: String, id: String) {
            if (key.length < 2) return
            val bucket = aliasToIds.getOrPut(key) { mutableListOf() }
            if (!bucket.contains(id)) bucket.add(id)
        }

        for (feed in EPG_FEEDS) {
            val xml = fetchXmltvTextBounded(feed) ?: continue
            chRegex.findAll(xml).forEach { m ->
                val id = decodeXmlEntities(m.groupValues[1]).trim()
                if (id.isBlank()) return@forEach
                addAlias(normalizeEpgKey(id), id)
                nameRegex.findAll(m.groupValues[2]).forEach { nm ->
                    val dn = decodeXmlEntities(nm.groupValues[1]).trim()
                    addAlias(normalizeEpgKey(dn), id)
                }
            }
            progRegex.findAll(xml).forEach { m ->
                val startMs = parseXmltvDate(m.groupValues[1])
                val stopMs = parseXmltvDate(m.groupValues[2])
                if (startMs <= 0L || stopMs <= startMs || stopMs < minKeep || startMs > maxKeep) return@forEach
                val chId = decodeXmlEntities(m.groupValues[3]).trim()
                val body = m.groupValues[4]
                val title = titleRegex.find(body)?.groupValues?.get(1)?.let { decodeXmlEntities(it).trim() }.orEmpty()
                if (title.isBlank()) return@forEach
                val desc = descRegex.find(body)?.groupValues?.get(1)?.let { decodeXmlEntities(it).trim() }.orEmpty()
                val cat = catRegex.find(body)?.groupValues?.get(1)?.let { decodeXmlEntities(it).trim() }.orEmpty()
                val list = programsById.getOrPut(chId) { mutableListOf() }
                list.add(
                    EpgProgram(
                        title = title,
                        desc = desc.take(280),
                        category = cat,
                        startMs = startMs,
                        stopMs = stopMs,
                        startLabel = formatBrClock(startMs),
                        stopLabel = formatBrClock(stopMs),
                    ),
                )
            }
        }

        if (programsById.isEmpty()) return existing
        programsById.values.forEach { it.sortBy { p -> p.startMs } }
        val built = EpgIndex(now, aliasToIds, programsById)
        cachedEpgIndex = built
        return built
    }

    suspend fun warmEpgIndex(): Boolean = withContext(Dispatchers.IO) {
        loadEpgIndex() != null
    }

    private fun pickBestAndroidEpgId(idx: EpgIndex, ids: List<String>?, now: Long): String? {
        if (ids.isNullOrEmpty()) return null
        var bestId: String? = null
        var bestScore = -1
        for (id in ids) {
            val list = idx.programsById[id] ?: continue
            if (list.isEmpty()) continue
            val hasLive = list.any { now in it.startMs until it.stopMs }
            val score = (if (hasLive) 10000 else 0) + list.size
            if (score > bestScore) {
                bestScore = score
                bestId = id
            }
        }
        return bestId
    }

    fun attachCachedEpg(channels: List<IptvChannel>): List<IptvChannel> {
        if (channels.isEmpty()) return channels
        val idx = cachedEpgIndex ?: return channels
        val now = System.currentTimeMillis()
        return channels.map { ch ->
            val key = normalizeEpgKey(ch.name)
            val idKey = normalizeEpgKey(ch.id)
            val epgId = pickBestAndroidEpgId(idx, idx.aliasToIds[idKey], now)
                ?: pickBestAndroidEpgId(idx, idx.aliasToIds[key], now)
                ?: if (key.length >= 4) idx.aliasToIds.entries.firstNotNullOfOrNull { (k, ids) ->
                    if (k.length >= 4 && (k.contains(key) || key.contains(k))) pickBestAndroidEpgId(idx, ids, now) else null
                } else null
            val list = epgId?.let { idx.programsById[it] } ?: return@map ch
            val currentIdx = list.indexOfFirst { now in it.startMs until it.stopMs }
            val current = if (currentIdx >= 0) {
                val p = list[currentIdx]
                val pct = (((now - p.startMs).toDouble() / (p.stopMs - p.startMs).coerceAtLeast(1L).toDouble()) * 100.0)
                    .toInt().coerceIn(0, 100)
                p.copy(progressPct = pct)
            } else null
            val next = when {
                currentIdx >= 0 && currentIdx + 1 < list.size -> list[currentIdx + 1]
                else -> list.firstOrNull { it.startMs >= now }
            }
            if (current == null && next == null) ch else ch.copy(epgNow = current, epgNext = next)
        }
    }

    suspend fun fetchUserPlaylistFromUrl(url: String): List<IptvChannel> = withContext(Dispatchers.IO) {
        val raw = fetchText(url) ?: return@withContext emptyList()
        val m3u = MediaScanner.parseM3uPlaylist(raw, "Lista do Usuário")
        if (m3u.isNotEmpty()) m3u else parseSaimoCatalogo(raw)
    }

    // ==================== PLACAR DA BOLA (LIVE FOOTBALL SCORES & MATCH STATS) ====================

    private fun parseStatNumeric(raw: String): Double {
        val cleaned = raw.replace("%", "").replace(",", ".").trim()
        return cleaned.toDoubleOrNull() ?: 0.0
    }

    private fun translateStatLabel(name: String, fallback: String): String = when (name.lowercase(Locale.ROOT)) {
        "possessionpct" -> "Posse de bola"
        "shotsontarget" -> "Chutes no gol"
        "totalshots" -> "Finalizações"
        "woncorners" -> "Escanteios"
        "foulscommitted" -> "Faltas"
        "yellowcards" -> "Cartões amarelos"
        "redcards" -> "Cartões vermelhos"
        "offsides" -> "Impedimentos"
        "saves" -> "Defesas do goleiro"
        "accuratepasses" -> "Passes certos"
        "passpct" -> "Precisão de passe"
        else -> fallback.ifBlank { name }
    }

    suspend fun fetchFootballMatches(): List<FootballMatch> = withContext(Dispatchers.IO) {
        val leagues = listOf(
            Triple("bra.1", "Brasileirão Série A", "br"),
            Triple("bra.2", "Brasileirão Série B", "br"),
            Triple("bra.copa_do_brazil", "Copa do Brasil", "br"),
            Triple("conmebol.libertadores", "Libertadores", "br"),
            Triple("conmebol.sudamericana", "Sul-Americana", "br"),
            Triple("uefa.champions", "Champions League", "eu"),
            Triple("eng.1", "Premier League", "eu"),
            Triple("esp.1", "La Liga", "eu"),
            Triple("ita.1", "Serie A Itália", "eu"),
        )
        val out = mutableListOf<FootballMatch>()
        for ((slug, leagueName, region) in leagues) {
            val raw = fetchText("https://site.api.espn.com/apis/site/v2/sports/soccer/$slug/scoreboard")
                ?: continue
            val root = runCatching { JSONObject(raw) }.getOrNull() ?: continue
            val events = root.optJSONArray("events") ?: continue
            for (i in 0 until events.length()) {
                val ev = events.optJSONObject(i) ?: continue
                val comp = ev.optJSONArray("competitions")?.optJSONObject(0) ?: continue
                val competitors = comp.optJSONArray("competitors") ?: continue
                if (competitors.length() < 2) continue
                val homeObj = (0 until competitors.length()).mapNotNull { competitors.optJSONObject(it) }
                    .firstOrNull { it.optString("homeAway") == "home" } ?: competitors.optJSONObject(0)
                val awayObj = (0 until competitors.length()).mapNotNull { competitors.optJSONObject(it) }
                    .firstOrNull { it.optString("homeAway") == "away" } ?: competitors.optJSONObject(1)
                val statusObj = comp.optJSONObject("status")
                val typeObj = statusObj?.optJSONObject("type")
                val stateRaw = typeObj?.optString("state") ?: "pre"
                val state = when (stateRaw) {
                    "in" -> "live"
                    "post" -> "post"
                    else -> "pre"
                }
                val detail = typeObj?.optString("shortDetail").orEmpty()
                out.add(
                    FootballMatch(
                        id = "$slug:${ev.optString("id")}",
                        league = leagueName,
                        region = region,
                        home = homeObj.optJSONObject("team")?.optString("shortDisplayName") ?: "Casa",
                        away = awayObj.optJSONObject("team")?.optString("shortDisplayName") ?: "Visitante",
                        homeScore = if (state == "pre") "-" else homeObj.optString("score", "0"),
                        awayScore = if (state == "pre") "-" else awayObj.optString("score", "0"),
                        status = detail.ifBlank { if (state == "live") "AO VIVO" else "Agendado" },
                        state = state,
                        timeLabel = statusObj?.optString("displayClock").orEmpty(),
                    ),
                )
            }
        }
        out.sortedBy {
            when (it.state) {
                "live" -> 0
                "pre" -> 1
                else -> 2
            }
        }
    }

    suspend fun fetchFootballMatchDetail(match: FootballMatch): MatchDetail? = withContext(Dispatchers.IO) {
        val slug = match.id.substringBefore(':', "").trim()
        val eventId = match.id.substringAfter(':', "").trim()
        if (slug.isBlank() || eventId.isBlank()) return@withContext null

        val raw = fetchText("https://site.api.espn.com/apis/site/v2/sports/soccer/$slug/summary?event=$eventId")
            ?: return@withContext null
        val root = runCatching { JSONObject(raw) }.getOrNull() ?: return@withContext null

        val gameInfo = root.optJSONObject("gameInfo")
        val venue = gameInfo?.optJSONObject("venue")?.optString("fullName").orEmpty()
        val officials = gameInfo?.optJSONArray("officials")
        val referee = officials?.optJSONObject(0)?.optString("fullName").orEmpty()

        val headerComp = root.optJSONObject("header")
            ?.optJSONArray("competitions")
            ?.optJSONObject(0)
        val headerCompetitors = headerComp?.optJSONArray("competitors")
        val homeTeamId = (0 until (headerCompetitors?.length() ?: 0))
            .mapNotNull { headerCompetitors?.optJSONObject(it) }
            .firstOrNull { it.optString("homeAway") == "home" }
            ?.optString("id")
            .orEmpty()

        // 1. Boxscore Team Statistics
        val statsOut = mutableListOf<MatchStatRow>()
        val boxTeams = root.optJSONObject("boxscore")?.optJSONArray("teams")
        if (boxTeams != null && boxTeams.length() >= 2) {
            val t0 = boxTeams.optJSONObject(0)
            val t1 = boxTeams.optJSONObject(1)
            val t0IsHome = t0?.optString("homeAway") == "home" ||
                (homeTeamId.isNotBlank() && t0?.optJSONObject("team")?.optString("id") == homeTeamId)
            val homeBox = if (t0IsHome) t0 else t1
            val awayBox = if (t0IsHome) t1 else t0

            val homeStatsArr = homeBox?.optJSONArray("statistics")
            val awayStatsArr = awayBox?.optJSONArray("statistics")
            val awayMap = mutableMapOf<String, String>()
            if (awayStatsArr != null) {
                for (i in 0 until awayStatsArr.length()) {
                    val item = awayStatsArr.optJSONObject(i) ?: continue
                    val key = item.optString("name").ifBlank { item.optString("label") }
                    awayMap[key] = item.optString("displayValue", "0")
                }
            }
            val preferredKeys = setOf(
                "possessionPct", "totalShots", "shotsOnTarget", "wonCorners",
                "foulsCommitted", "yellowCards", "redCards", "offsides", "saves", "passPct",
            )
            val preferredRows = mutableListOf<MatchStatRow>()
            val otherRows = mutableListOf<MatchStatRow>()
            if (homeStatsArr != null) {
                for (i in 0 until homeStatsArr.length()) {
                    val item = homeStatsArr.optJSONObject(i) ?: continue
                    val key = item.optString("name").ifBlank { item.optString("label") }
                    val hVal = item.optString("displayValue", "0")
                    val aVal = awayMap[key] ?: "0"
                    val label = translateStatLabel(key, item.optString("label"))
                    val row = MatchStatRow(
                        label = label,
                        home = if (key == "possessionPct" && !hVal.endsWith("%")) "$hVal%" else hVal,
                        away = if (key == "possessionPct" && !aVal.endsWith("%")) "$aVal%" else aVal,
                        homeNum = parseStatNumeric(hVal),
                        awayNum = parseStatNumeric(aVal),
                    )
                    if (preferredKeys.contains(key)) preferredRows.add(row) else otherRows.add(row)
                }
            }
            statsOut.addAll((preferredRows + otherRows).take(12))
        }

        // 2. Key Match Events (Goals, Cards, Substitutions)
        val eventsOut = mutableListOf<MatchEventRow>()
        val keyEvents = root.optJSONArray("keyEvents")
        if (keyEvents != null) {
            for (i in 0 until keyEvents.length()) {
                val ev = keyEvents.optJSONObject(i) ?: continue
                val clock = ev.optJSONObject("clock")?.optString("displayValue").orEmpty().ifBlank { "--'" }
                val typeText = ev.optJSONObject("type")?.optString("text").orEmpty()
                val text = ev.optString("text").ifBlank { typeText }
                val teamName = ev.optJSONObject("team")?.optString("displayName").orEmpty()
                val participants = ev.optJSONArray("participants")
                val player = participants?.optJSONObject(0)
                    ?.optJSONObject("athlete")
                    ?.optString("displayName")
                    .orEmpty()
                if (text.isNotBlank()) {
                    eventsOut.add(
                        MatchEventRow(
                            minute = clock,
                            team = teamName,
                            player = player,
                            detail = text,
                        ),
                    )
                }
            }
        }

        // 3. Starting Lineups & Formations
        var homeFormation = ""
        var awayFormation = ""
        val homeLineup = mutableListOf<String>()
        val awayLineup = mutableListOf<String>()
        val rosters = root.optJSONArray("rosters")
        if (rosters != null) {
            for (i in 0 until rosters.length()) {
                val r = rosters.optJSONObject(i) ?: continue
                val isHome = r.optString("homeAway") == "home" ||
                    (homeTeamId.isNotBlank() && r.optJSONObject("team")?.optString("id") == homeTeamId) ||
                    (homeTeamId.isBlank() && i == 0)
                val formation = r.optString("formation").trim()
                if (isHome && formation.isNotBlank()) homeFormation = formation
                if (!isHome && formation.isNotBlank()) awayFormation = formation
                val rosterArr = r.optJSONArray("roster") ?: continue
                val targetList = if (isHome) homeLineup else awayLineup
                for (j in 0 until rosterArr.length()) {
                    val p = rosterArr.optJSONObject(j) ?: continue
                    if (!p.optBoolean("starter", true)) continue
                    val jersey = p.optString("jersey").trim()
                    val athlete = p.optJSONObject("athlete")?.optString("displayName").orEmpty().trim()
                    val pos = p.optJSONObject("position")?.optString("abbreviation").orEmpty().trim()
                    if (athlete.isNotBlank()) {
                        val prefix = if (jersey.isNotBlank()) "#$jersey " else ""
                        val suffix = if (pos.isNotBlank()) " ($pos)" else ""
                        targetList.add("$prefix$athlete$suffix")
                    }
                }
            }
        }

        MatchDetail(
            venue = venue,
            referee = referee,
            homeFormation = homeFormation,
            awayFormation = awayFormation,
            stats = statsOut,
            events = eventsOut.take(30),
            homeLineup = homeLineup.take(15),
            awayLineup = awayLineup.take(15),
        )
    }

    // ==================== NEWS HEADLINES FOR HERO CAROUSEL (RSS BRASIL) ====================

    private fun cleanRssText(raw: String): String {
        val noCdata = raw
            .replace("<![CDATA[", "")
            .replace("]]>", "")
        val noTags = noCdata.replace(Regex("<[^>]+>"), " ")
        return decodeXmlEntities(noTags)
            .replace(Regex("\\s{2,}"), " ")
            .trim()
    }

    suspend fun fetchNewsHeadlines(): List<NewsHeadline> = withContext(Dispatchers.IO) {
        val feeds = listOf(
            "G1 Brasil" to "https://g1.globo.com/rss/g1/",
            "ge Esportes" to "https://ge.globo.com/rss/ge/",
            "BBC Brasil" to "https://feeds.bbci.co.uk/portuguese/rss.xml",
        )
        val itemRegex = Regex("<item>([\\s\\S]*?)</item>", RegexOption.IGNORE_CASE)
        val titleRegex = Regex("<title[^>]*>([\\s\\S]*?)</title>", RegexOption.IGNORE_CASE)
        val descRegex = Regex("<description[^>]*>([\\s\\S]*?)</description>", RegexOption.IGNORE_CASE)
        val dateRegex = Regex("<pubDate[^>]*>([\\s\\S]*?)</pubDate>", RegexOption.IGNORE_CASE)

        val out = mutableListOf<NewsHeadline>()
        val seen = mutableSetOf<String>()
        for ((source, url) in feeds) {
            val xml = fetchText(url) ?: continue
            var count = 0
            itemRegex.findAll(xml).forEach { m ->
                if (count >= 5) return@forEach
                val body = m.groupValues[1]
                val title = titleRegex.find(body)?.groupValues?.get(1)?.let(::cleanRssText).orEmpty()
                if (title.length < 12) return@forEach
                val key = title.lowercase(Locale.ROOT)
                if (!seen.add(key)) return@forEach
                val desc = descRegex.find(body)?.groupValues?.get(1)?.let(::cleanRssText).orEmpty().take(180)
                val pub = dateRegex.find(body)?.groupValues?.get(1)?.let(::cleanRssText).orEmpty()
                out.add(
                    NewsHeadline(
                        id = "news-${out.size}-${title.hashCode()}",
                        title = title,
                        source = source,
                        summary = desc,
                        publishedAt = pub,
                    ),
                )
                count++
            }
            if (out.size >= 10) break
        }
        out
    }

    // ==================== LOCAL WEATHER + 7-DAY FORECAST FOR HERO & TOP BAR ====================

    private fun describeWmoCode(code: Int): String = when (code) {
        0 -> "Céu limpo"
        1, 2 -> "Parcialmente nublado"
        3 -> "Nublado"
        45, 48 -> "Neblina"
        51, 53, 55, 56, 57 -> "Garoa"
        61, 63, 65, 66, 67, 80, 81, 82 -> "Chuva"
        71, 73, 75, 77 -> "Neve"
        95, 96, 99 -> "Tempestade"
        else -> "Tempo estável"
    }

    private fun formatShortWeekdayPt(isoDate: String, index: Int): String {
        if (index == 0) return "Hoje"
        if (index == 1) return "Amanhã"
        return runCatching {
            val sdfIn = SimpleDateFormat("yyyy-MM-dd", Locale.US)
            val parsed = sdfIn.parse(isoDate) ?: return@runCatching isoDate.takeLast(5)
            val sdfOut = SimpleDateFormat("EEE", Locale("pt", "BR"))
            sdfOut.format(parsed).replace(".", "").replaceFirstChar { it.uppercase() }
        }.getOrDefault(isoDate.takeLast(5))
    }

    suspend fun fetchLocalWeatherSummary(): WeatherSummary? = withContext(Dispatchers.IO) {
        var city = "São Paulo"
        var lat = -23.5505
        var lon = -46.6333

        val geoRaw = fetchText("https://ipwho.is/")
        if (!geoRaw.isNullOrBlank()) {
            runCatching {
                val geo = JSONObject(geoRaw)
                if (geo.optBoolean("success", true)) {
                    val c = geo.optString("city", "").trim()
                    val la = geo.optDouble("latitude", Double.NaN)
                    val lo = geo.optDouble("longitude", Double.NaN)
                    if (c.isNotBlank()) city = c
                    if (!la.isNaN() && !lo.isNaN()) {
                        lat = la
                        lon = lo
                    }
                }
            }
        }

        val meteoUrl =
            "https://api.open-meteo.com/v1/forecast?latitude=$lat&longitude=$lon&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto"
        val meteoRaw = fetchText(meteoUrl) ?: return@withContext null
        runCatching {
            val root = JSONObject(meteoRaw)
            val current = root.optJSONObject("current") ?: return@runCatching null
            val temp = current.optDouble("temperature_2m", Double.NaN)
            if (temp.isNaN()) return@runCatching null
            val code = current.optInt("weather_code", 0)
            val isDay = current.optInt("is_day", 1) == 1

            val dailyOut = mutableListOf<WeatherDayForecast>()
            val dailyObj = root.optJSONObject("daily")
            val dates = dailyObj?.optJSONArray("time")
            val codes = dailyObj?.optJSONArray("weather_code")
            val maxArr = dailyObj?.optJSONArray("temperature_2m_max")
            val minArr = dailyObj?.optJSONArray("temperature_2m_min")
            val precArr = dailyObj?.optJSONArray("precipitation_probability_max")
            if (dates != null && maxArr != null && minArr != null) {
                val count = minOf(dates.length(), maxArr.length(), minArr.length(), 7)
                for (i in 0 until count) {
                    val dStr = dates.optString(i)
                    val tMax = maxArr.optDouble(i, temp)
                    val tMin = minArr.optDouble(i, temp)
                    val dCode = codes?.optInt(i, code) ?: code
                    val prec = precArr?.optInt(i, 0) ?: 0
                    dailyOut.add(
                        WeatherDayForecast(
                            dayLabel = formatShortWeekdayPt(dStr, i),
                            tempMaxC = kotlin.math.round(tMax).toInt(),
                            tempMinC = kotlin.math.round(tMin).toInt(),
                            condition = describeWmoCode(dCode),
                            precipProb = prec.coerceIn(0, 100),
                        ),
                    )
                }
            }

            WeatherSummary(
                city = city,
                tempC = kotlin.math.round(temp).toInt(),
                condition = describeWmoCode(code),
                isDay = isDay,
                daily = dailyOut,
            )
        }.getOrNull()
    }
}
