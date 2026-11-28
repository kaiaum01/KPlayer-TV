package io.kplayer.android.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

data class KPlayerThemePalette(
    val id: String,
    val name: String,
    val isLight: Boolean,
    val bg: Color,
    val panel: Color,
    val elevated: Color,
    val text: Color,
    val muted: Color,
    val accent: Color,
    val dim: Color,
)

// KPlayer TV v0.0.1 — Flix Launcher Signature Themes (Cinema, Glass, Midnight, Minimal) + Extras
val KPLAYER_THEMES = listOf(
    KPlayerThemePalette(
        id = "flix-cinema",
        name = "Cinema (Flix)",
        isLight = false,
        bg = Color(0xFF080C12),
        panel = Color(0xFF10151D),
        elevated = Color(0xFF1A212C),
        text = Color(0xFFF5F7FA),
        muted = Color(0xFFA0A8B4),
        accent = Color(0xFFE50914),
        dim = Color(0xFF707A88),
    ),
    KPlayerThemePalette(
        id = "flix-glass",
        name = "Glass (Apple TV)",
        isLight = false,
        bg = Color(0xFF0E121A),
        panel = Color(0xFF1C222E),
        elevated = Color(0xFF2C3444),
        text = Color(0xFFF5F5F7),
        muted = Color(0xFFBAC2D0),
        accent = Color(0xFF8EC5FF),
        dim = Color(0xFF8A94A6),
    ),
    KPlayerThemePalette(
        id = "flix-midnight",
        name = "Midnight (Violeta)",
        isLight = false,
        bg = Color(0xFF0E091C),
        panel = Color(0xFF181030),
        elevated = Color(0xFF261A48),
        text = Color(0xFFF6F3FF),
        muted = Color(0xFFB6AAD6),
        accent = Color(0xFF8B5CF6),
        dim = Color(0xFF8A7AAE),
    ),
    KPlayerThemePalette(
        id = "flix-minimal",
        name = "Minimal (Monocromático)",
        isLight = false,
        bg = Color(0xFF0B0C0E),
        panel = Color(0xFF141619),
        elevated = Color(0xFF202227),
        text = Color(0xFFF2F4F7),
        muted = Color(0xFFA8ACB4),
        accent = Color(0xFFE5E7EB),
        dim = Color(0xFF7A7E86),
    ),
    KPlayerThemePalette(
        id = "google-tv-obsidian",
        name = "Obsidiana Azul",
        isLight = false,
        bg = Color(0xFF0E1014),
        panel = Color(0xFF16191F),
        elevated = Color(0xFF222730),
        text = Color(0xFFEEF0F4),
        muted = Color(0xFF9AA0A6),
        accent = Color(0xFF8AB4F8),
        dim = Color(0xFF7A808A),
    ),
    KPlayerThemePalette(
        id = "white-black",
        name = "Branco e preto",
        isLight = true,
        bg = Color(0xFFF7F7F8),
        panel = Color(0xFFECEEEF),
        elevated = Color(0xFFE0E3E7),
        text = Color(0xFF141619),
        muted = Color(0xFF4B525E),
        accent = Color(0xFF181B20),
        dim = Color(0xFF6B7280),
    ),
    KPlayerThemePalette(
        id = "black-gold",
        name = "Preto e dourado",
        isLight = false,
        bg = Color(0xFF0F0D0A),
        panel = Color(0xFF19150F),
        elevated = Color(0xFF272116),
        text = Color(0xFFFFFAEB),
        muted = Color(0xFFC6BA9C),
        accent = Color(0xFFF5B731),
        dim = Color(0xFF94886C),
    ),
)

@Composable
fun KPlayerAndroidTheme(
    palette: KPlayerThemePalette,
    content: @Composable () -> Unit,
) {
    val scheme = if (palette.isLight) {
        lightColorScheme(
            primary = palette.accent,
            onPrimary = palette.bg,
            background = palette.bg,
            onBackground = palette.text,
            surface = palette.panel,
            onSurface = palette.text,
            surfaceVariant = palette.elevated,
            onSurfaceVariant = palette.muted,
        )
    } else {
        darkColorScheme(
            primary = palette.accent,
            onPrimary = palette.bg,
            background = palette.bg,
            onBackground = palette.text,
            surface = palette.panel,
            onSurface = palette.text,
            surfaceVariant = palette.elevated,
            onSurfaceVariant = palette.muted,
        )
    }
    MaterialTheme(colorScheme = scheme, content = content)
}
