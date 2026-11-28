package io.kplayer.android.data

import android.content.Context
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class FlixLauncherSettingsState(
    val iconShape: String = "circle",        // circle | squircle | rounded | banner
    val iconSize: String = "medium",         // small | medium | large
    val appLabels: String = "always",        // always | focus | never
    val colorGlow: Boolean = true,
    val focusMotion: String = "spring",      // spring | smooth | none
    val showAllAppsRow: Boolean = false,
    val showAllAppsTile: Boolean = true,
    val clockStyle: String = "duo",          // duo | thin | bold
    val clock24h: Boolean = true,
    val showGreeting: Boolean = true,
    val showDate: Boolean = true,
    val showSunArc: Boolean = true,
    val showForecast3Day: Boolean = true,
    val tempFahrenheit: Boolean = false,
    val bgDimming: String = "medium",        // low | medium | high
    val showSceneName: Boolean = true,
    val idleSeconds: Int = 60,               // 0 | 30 | 60 | 120 | 300
    val showBillboard: Boolean = true,
    val showTopTen: Boolean = true,
    val backdropPreview: Boolean = true,
    val showRatingBadge: Boolean = true,
    val playTrailers: Boolean = true,
    val trailerSound: Boolean = false,
    val activeProfile: String = "Principal",
    val genreFilter: String = "Todos",
)

object FlixLauncherPrefs {
    private const val PREF_NAME = "kplayer_flix_v001"

    fun load(context: Context): FlixLauncherSettingsState {
        val p = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)
        return FlixLauncherSettingsState(
            iconShape = p.getString("icon_shape", "circle") ?: "circle",
            iconSize = p.getString("icon_size", "medium") ?: "medium",
            appLabels = p.getString("app_labels", "always") ?: "always",
            colorGlow = p.getBoolean("color_glow", true),
            focusMotion = p.getString("focus_motion", "spring") ?: "spring",
            showAllAppsRow = p.getBoolean("show_all_apps_row", false),
            showAllAppsTile = p.getBoolean("show_all_apps_tile", true),
            clockStyle = p.getString("clock_style", "duo") ?: "duo",
            clock24h = p.getBoolean("clock_24h", true),
            showGreeting = p.getBoolean("show_greeting", true),
            showDate = p.getBoolean("show_date", true),
            showSunArc = p.getBoolean("show_sun_arc", true),
            showForecast3Day = p.getBoolean("show_forecast_3day", true),
            tempFahrenheit = p.getBoolean("temp_f", false),
            bgDimming = p.getString("bg_dimming", "medium") ?: "medium",
            showSceneName = p.getBoolean("show_scene_name", true),
            idleSeconds = p.getInt("idle_seconds", 60),
            showBillboard = p.getBoolean("show_billboard", true),
            showTopTen = p.getBoolean("show_top_ten", true),
            backdropPreview = p.getBoolean("backdrop_preview", true),
            showRatingBadge = p.getBoolean("show_rating_badge", true),
            playTrailers = p.getBoolean("play_trailers", true),
            trailerSound = p.getBoolean("trailer_sound", false),
            activeProfile = p.getString("active_profile", "Principal") ?: "Principal",
            genreFilter = p.getString("genre_filter", "Todos") ?: "Todos",
        )
    }

    fun save(context: Context, s: FlixLauncherSettingsState) {
        context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE).edit()
            .putString("icon_shape", s.iconShape)
            .putString("icon_size", s.iconSize)
            .putString("app_labels", s.appLabels)
            .putBoolean("color_glow", s.colorGlow)
            .putString("focus_motion", s.focusMotion)
            .putBoolean("show_all_apps_row", s.showAllAppsRow)
            .putBoolean("show_all_apps_tile", s.showAllAppsTile)
            .putString("clock_style", s.clockStyle)
            .putBoolean("clock_24h", s.clock24h)
            .putBoolean("show_greeting", s.showGreeting)
            .putBoolean("show_date", s.showDate)
            .putBoolean("show_sun_arc", s.showSunArc)
            .putBoolean("show_forecast_3day", s.showForecast3Day)
            .putBoolean("temp_f", s.tempFahrenheit)
            .putString("bg_dimming", s.bgDimming)
            .putBoolean("show_scene_name", s.showSceneName)
            .putInt("idle_seconds", s.idleSeconds)
            .putBoolean("show_billboard", s.showBillboard)
            .putBoolean("show_top_ten", s.showTopTen)
            .putBoolean("backdrop_preview", s.backdropPreview)
            .putBoolean("show_rating_badge", s.showRatingBadge)
            .putBoolean("play_trailers", s.playTrailers)
            .putBoolean("trailer_sound", s.trailerSound)
            .putString("active_profile", s.activeProfile)
            .putString("genre_filter", s.genreFilter)
            .apply()
    }

    fun exportBackup(context: Context, state: FlixLauncherSettingsState): String {
        return runCatching {
            val dir = File(context.getExternalFilesDir(null) ?: context.filesDir, "backups").apply { mkdirs() }
            val stamp = SimpleDateFormat("yyyyMMdd-HHmm", Locale.US).format(Date())
            val file = File(dir, "kplayer-flix-backup-$stamp.json")
            val json = JSONObject().apply {
                put("app", "KPlayer TV")
                put("version", "0.0.1")
                put("iconShape", state.iconShape)
                put("iconSize", state.iconSize)
                put("appLabels", state.appLabels)
                put("colorGlow", state.colorGlow)
                put("focusMotion", state.focusMotion)
                put("showAllAppsRow", state.showAllAppsRow)
                put("showAllAppsTile", state.showAllAppsTile)
                put("clockStyle", state.clockStyle)
                put("clock24h", state.clock24h)
                put("showGreeting", state.showGreeting)
                put("showDate", state.showDate)
                put("showSunArc", state.showSunArc)
                put("showForecast3Day", state.showForecast3Day)
                put("tempFahrenheit", state.tempFahrenheit)
                put("bgDimming", state.bgDimming)
                put("showSceneName", state.showSceneName)
                put("idleSeconds", state.idleSeconds)
                put("showBillboard", state.showBillboard)
                put("showTopTen", state.showTopTen)
                put("backdropPreview", state.backdropPreview)
                put("showRatingBadge", state.showRatingBadge)
                put("playTrailers", state.playTrailers)
                put("trailerSound", state.trailerSound)
                put("activeProfile", state.activeProfile)
                put("genreFilter", state.genreFilter)
            }
            file.writeText(json.toString(2))
            "Backup salvo em ${file.name}"
        }.getOrElse { "Erro ao salvar backup: ${it.localizedMessage}" }
    }

    fun restoreLatestBackup(context: Context): Pair<FlixLauncherSettingsState?, String> {
        return runCatching {
            val dir = File(context.getExternalFilesDir(null) ?: context.filesDir, "backups")
            val latest = dir.listFiles { f -> f.name.endsWith(".json") }
                ?.maxByOrNull { it.lastModified() }
                ?: return@runCatching null to "Nenhum backup encontrado na pasta backups."
            val json = JSONObject(latest.readText())
            val restored = FlixLauncherSettingsState(
                iconShape = json.optString("iconShape", "circle"),
                iconSize = json.optString("iconSize", "medium"),
                appLabels = json.optString("appLabels", "always"),
                colorGlow = json.optBoolean("colorGlow", true),
                focusMotion = json.optString("focusMotion", "spring"),
                showAllAppsRow = json.optBoolean("showAllAppsRow", false),
                showAllAppsTile = json.optBoolean("showAllAppsTile", true),
                clockStyle = json.optString("clockStyle", "duo"),
                clock24h = json.optBoolean("clock24h", true),
                showGreeting = json.optBoolean("showGreeting", true),
                showDate = json.optBoolean("showDate", true),
                showSunArc = json.optBoolean("showSunArc", true),
                showForecast3Day = json.optBoolean("showForecast3Day", true),
                tempFahrenheit = json.optBoolean("tempFahrenheit", false),
                bgDimming = json.optString("bgDimming", "medium"),
                showSceneName = json.optBoolean("showSceneName", true),
                idleSeconds = json.optInt("idleSeconds", 60),
                showBillboard = json.optBoolean("showBillboard", true),
                showTopTen = json.optBoolean("showTopTen", true),
                backdropPreview = json.optBoolean("backdropPreview", true),
                showRatingBadge = json.optBoolean("showRatingBadge", true),
                playTrailers = json.optBoolean("playTrailers", true),
                trailerSound = json.optBoolean("trailerSound", false),
                activeProfile = json.optString("activeProfile", "Principal"),
                genreFilter = json.optString("genreFilter", "Todos"),
            )
            save(context, restored)
            restored to "Backup restaurado de ${latest.name}!"
        }.getOrElse { null to "Erro ao restaurar backup: ${it.localizedMessage}" }
    }
}
