package io.kplayer.android.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Backup
import androidx.compose.material.icons.rounded.Restore
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.kplayer.android.data.FlixLauncherSettingsState
import io.kplayer.android.data.WeatherSummary
import io.kplayer.android.theme.KPlayerThemePalette
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

@Composable
fun FlixDuoClockCompose(
    settings: FlixLauncherSettingsState,
    large: Boolean = false,
) {
    var nowMs by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(Unit) {
        while (true) {
            nowMs = System.currentTimeMillis()
            delay(15_000)
        }
    }
    val date = Date(nowMs)
    val cal = Calendar.getInstance().apply { time = date }
    val hour24 = cal.get(Calendar.HOUR_OF_DAY)
    val hourStr = if (settings.clock24h) {
        String.format(Locale.US, "%02d", hour24)
    } else {
        val h12 = if (hour24 % 12 == 0) 12 else hour24 % 12
        String.format(Locale.US, "%02d", h12)
    }
    val minStr = String.format(Locale.US, "%02d", cal.get(Calendar.MINUTE))
    val amPm = if (hour24 >= 12) "PM" else "AM"

    val greeting = when (hour24) {
        in 5..11 -> "Bom dia"
        in 12..17 -> "Boa tarde"
        else -> "Boa noite"
    }
    val dateStr = remember(nowMs / 60_000L) {
        SimpleDateFormat("EEEE, dd 'de' MMMM", Locale("pt", "BR"))
            .format(date)
            .replaceFirstChar { it.uppercase() }
    }

    val hourWeight = if (settings.clockStyle == "thin") FontWeight.Light else FontWeight.SemiBold
    val minWeight = if (settings.clockStyle == "bold") FontWeight.SemiBold else FontWeight.ExtraLight
    val minColor = if (settings.clockStyle == "bold") Color(0xFFFFD8A8) else Color(0xFFA9DCFF)
    val fontSize = if (large) 56.sp else 38.sp

    Column {
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                text = hourStr,
                color = Color.White,
                fontSize = fontSize,
                fontWeight = hourWeight,
                lineHeight = fontSize,
            )
            Text(
                text = ":",
                color = Color.White.copy(alpha = 0.65f),
                fontSize = fontSize,
                fontWeight = FontWeight.ExtraLight,
                lineHeight = fontSize,
            )
            Text(
                text = minStr,
                color = minColor,
                fontSize = fontSize,
                fontWeight = minWeight,
                lineHeight = fontSize,
            )
            if (!settings.clock24h) {
                Spacer(Modifier.width(6.dp))
                Text(
                    text = amPm,
                    color = Color.White.copy(alpha = 0.72f),
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.padding(bottom = 6.dp),
                )
            }
        }
        if (settings.showGreeting || settings.showDate) {
            val subtitle = buildString {
                if (settings.showGreeting) append(greeting)
                if (settings.showGreeting && settings.showDate) append(" · ")
                if (settings.showDate) append(dateStr)
            }
            Text(
                text = subtitle,
                color = Color(0xFFD4D4D8),
                fontSize = if (large) 14.sp else 12.sp,
                fontWeight = FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
fun FlixSunArcCompose(
    modifier: Modifier = Modifier.size(width = 148.dp, height = 50.dp),
) {
    val cal = Calendar.getInstance()
    val nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val riseMin = 6 * 60 + 5
    val setMin = 18 * 60 + 15
    val t = ((nowMin - riseMin).toFloat() / (setMin - riseMin).toFloat()).coerceIn(0f, 1f)
    val daytime = nowMin in riseMin..setMin

    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Canvas(modifier = modifier) {
            val pad = 8.dp.toPx()
            val horizonY = size.height - 6.dp.toPx()
            val peakY = 4.dp.toPx()
            val w = size.width

            drawLine(
                color = Color.White.copy(alpha = 0.22f),
                start = Offset(0f, horizonY),
                end = Offset(w, horizonY),
                strokeWidth = 1.dp.toPx(),
            )

            val arcPath = Path().apply {
                moveTo(pad, horizonY)
                quadraticTo(w / 2f, peakY, w - pad, horizonY)
            }
            drawPath(
                path = arcPath,
                color = Color.White.copy(alpha = 0.34f),
                style = Stroke(
                    width = 1.2.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 10f)),
                ),
            )

            val oneMinusT = 1f - t
            val p0x = pad
            val p0y = horizonY
            val p1x = w / 2f
            val p1y = peakY
            val p2x = w - pad
            val p2y = horizonY
            val sunX = oneMinusT * oneMinusT * p0x + 2f * oneMinusT * t * p1x + t * t * p2x
            val sunY = oneMinusT * oneMinusT * p0y + 2f * oneMinusT * t * p1y + t * t * p2y

            if (daytime && t > 0.02f) {
                val subCpX = p0x + t * (p1x - p0x)
                val subCpY = p0y + t * (p1y - p0y)
                val travelled = Path().apply {
                    moveTo(p0x, p0y)
                    quadraticTo(subCpX, subCpY, sunX, sunY)
                }
                drawPath(
                    path = travelled,
                    brush = Brush.horizontalGradient(listOf(Color(0xFFFFB35C), Color(0xFFFFE6A8))),
                    style = Stroke(width = 2.2.dp.toPx(), cap = StrokeCap.Round),
                )
            }

            drawCircle(
                color = if (daytime) Color(0x55FFE082) else Color(0x4493C5FD),
                radius = 9.dp.toPx(),
                center = Offset(sunX, sunY),
            )
            drawCircle(
                color = if (daytime) Color(0xFFFFF7D6) else Color(0xFFCBD5E1),
                radius = 3.5.dp.toPx(),
                center = Offset(sunX, sunY),
            )
        }
        Row(
            modifier = Modifier.width(136.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text("06:05", color = Color.White.copy(alpha = 0.65f), fontSize = 9.sp, fontWeight = FontWeight.Medium)
            Text("18:15", color = Color.White.copy(alpha = 0.65f), fontSize = 9.sp, fontWeight = FontWeight.Medium)
        }
    }
}

@Composable
fun FlixAmbientSceneryOverlay(
    settings: FlixLauncherSettingsState,
    wallpaper: TvWallpaperPreset,
    weather: WeatherSummary?,
    onCycleWallpaper: () -> Unit,
    onDismiss: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color.Black)
            .clickable { onDismiss() }
            .focusable(),
    ) {
        Image(
            painter = painterResource(id = wallpaper.resId),
            contentDescription = wallpaper.label,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color.Black.copy(alpha = 0.55f),
                            Color.Transparent,
                            Color.Black.copy(alpha = 0.72f),
                        ),
                    ),
                ),
        )
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(32.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Row(
                    verticalAlignment = Alignment.Bottom,
                    horizontalArrangement = Arrangement.spacedBy(24.dp),
                ) {
                    FlixDuoClockCompose(settings = settings, large = true)
                    if (settings.showSunArc) {
                        FlixSunArcCompose()
                    }
                }
                if (weather != null) {
                    val tempStr = if (settings.tempFahrenheit) {
                        "${(weather.tempC * 9 / 5) + 32}°F"
                    } else {
                        "${weather.tempC}°C"
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(tempStr, color = Color.White, fontSize = 36.sp, fontWeight = FontWeight.Bold)
                        Text("${weather.city} · ${weather.condition}", color = Color(0xFFD4D4D8), fontSize = 13.sp)
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                if (settings.showSceneName) {
                    Column {
                        Text("MODO PAISAGEM", color = Color.White.copy(alpha = 0.6f), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        Text(wallpaper.label, color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                    }
                } else {
                    Spacer(Modifier.width(1.dp))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = onCycleWallpaper, shape = CircleShape) {
                        Text("Próxima paisagem", color = Color.White, fontSize = 12.sp)
                    }
                    Button(
                        onClick = onDismiss,
                        shape = CircleShape,
                        colors = ButtonDefaults.buttonColors(containerColor = Color.White, contentColor = Color.Black),
                    ) {
                        Text("Voltar à tela inicial", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun FlixSettingsCardSection(
    palette: KPlayerThemePalette,
    settings: FlixLauncherSettingsState,
    backupStatus: String,
    onUpdateSettings: (FlixLauncherSettingsState) -> Unit,
    onExportBackup: () -> Unit,
    onRestoreBackup: () -> Unit,
    onOpenScenery: () -> Unit,
) {
    var filterQuery by remember { mutableStateOf("") }
    val q = filterQuery.trim().lowercase()
    fun matches(vararg keys: String): Boolean = q.isBlank() || keys.any { it.lowercase().contains(q) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(palette.panel)
            .border(1.dp, palette.text.copy(alpha = 0.12f), RoundedCornerShape(18.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Personalização Flix Launcher (v0.0.1)", color = palette.text, fontWeight = FontWeight.Bold, fontSize = 16.sp)

        OutlinedTextField(
            value = filterQuery,
            onValueChange = { filterQuery = it },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null, tint = palette.muted) },
            label = { Text("Buscar ajuste (relógio, ícone, brilho, top 10, perfil, backup...)") },
            singleLine = true,
            modifier = Modifier.fillMaxWidth(),
        )

        if (matches("icone", "formato", "circulo", "squircle", "banner", "tamanho", "nome", "animacao")) {
            Text("Apps & Dock (Formato, Tamanho & Rótulos)", color = palette.muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("circle" to "Círculo", "squircle" to "Squircle", "rounded" to "Quadrado", "banner" to "Banner 16:9")) { (id, label) ->
                    val active = settings.iconShape == id
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(iconShape = id)) },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = if (active) palette.accent.copy(alpha = 0.22f) else palette.elevated,
                        ),
                    ) {
                        Text(label, color = if (active) palette.accent else palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("small" to "Ícone P", "medium" to "Ícone M", "large" to "Ícone G")) { (id, label) ->
                    val active = settings.iconSize == id
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(iconSize = id)) },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = if (active) palette.accent.copy(alpha = 0.22f) else palette.elevated,
                        ),
                    ) {
                        Text(label, color = if (active) palette.accent else palette.text, fontSize = 12.sp)
                    }
                }
                items(listOf("always" to "Nomes: Sempre", "focus" to "Nomes: Foco", "never" to "Nomes: Oculto")) { (id, label) ->
                    val active = settings.appLabels == id
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(appLabels = id)) },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = if (active) palette.accent.copy(alpha = 0.22f) else palette.elevated,
                        ),
                    ) {
                        Text(label, color = if (active) palette.accent else palette.text, fontSize = 12.sp)
                    }
                }
            }
        }

        if (matches("relogio", "duo", "fino", "negrito", "12", "24", "arco", "sol", "saudacao", "data")) {
            Text("Relógio, Saudação & Arco Solar", color = palette.muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("duo" to "Duo", "thin" to "Fino", "bold" to "Negrito")) { (id, label) ->
                    val active = settings.clockStyle == id
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(clockStyle = id)) },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = if (active) palette.accent.copy(alpha = 0.22f) else palette.elevated,
                        ),
                    ) {
                        Text(label, color = if (active) palette.accent else palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(clock24h = !settings.clock24h)) },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(if (settings.clock24h) "24h" else "12h", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(showSunArc = !settings.showSunArc)) },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(if (settings.showSunArc) "Arco Solar: ON" else "Arco Solar: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(showGreeting = !settings.showGreeting)) },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(if (settings.showGreeting) "Saudação: ON" else "Saudação: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onUpdateSettings(settings.copy(showDate = !settings.showDate)) },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text(if (settings.showDate) "Data: ON" else "Data: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
            }
        }

        if (matches("brilho", "glow", "top 10", "billboard", "apps", "grade", "clima", "fahrenheit", "paisagem", "escurecer", "perfil", "quem")) {
            Text("Catálogo, Perfil & Modo Paisagem", color = palette.muted, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                item {
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(colorGlow = !settings.colorGlow)) }) {
                        Text(if (settings.colorGlow) "Brilho Colorido: ON" else "Brilho Colorido: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(showTopTen = !settings.showTopTen)) }) {
                        Text(if (settings.showTopTen) "Top 10: ON" else "Top 10: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(showAllAppsRow = !settings.showAllAppsRow)) }) {
                        Text(if (settings.showAllAppsRow) "Grade Todos Apps: ON" else "Grade Todos Apps: OFF", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(tempFahrenheit = !settings.tempFahrenheit)) }) {
                        Text(if (settings.tempFahrenheit) "Unidade: °F" else "Unidade: °C", color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    val nextDim = when (settings.bgDimming) {
                        "low" -> "medium"
                        "medium" -> "high"
                        else -> "low"
                    }
                    val dimLabel = when (settings.bgDimming) {
                        "low" -> "Fundo: Claro"
                        "high" -> "Fundo: Escuro"
                        else -> "Fundo: Médio"
                    }
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(bgDimming = nextDim)) }) {
                        Text(dimLabel, color = palette.text, fontSize = 12.sp)
                    }
                }
                item {
                    val profiles = listOf("Principal", "Família", "Infantil", "Cinema")
                    val nextProf = profiles[(profiles.indexOf(settings.activeProfile) + 1) % profiles.size]
                    OutlinedButton(onClick = { onUpdateSettings(settings.copy(activeProfile = nextProf)) }) {
                        Text("Perfil: ${settings.activeProfile}", color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                item {
                    OutlinedButton(onClick = onOpenScenery) {
                        Text("Abrir Modo Paisagem", color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        if (matches("backup", "restaurar", "exportar", "json")) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Button(
                    onClick = onExportBackup,
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Icon(Icons.Rounded.Backup, contentDescription = null, tint = palette.bg, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Fazer Backup", color = palette.bg, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                }
                OutlinedButton(
                    onClick = onRestoreBackup,
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Icon(Icons.Rounded.Restore, contentDescription = null, tint = palette.text, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Restaurar Backup", color = palette.text, fontWeight = FontWeight.SemiBold, fontSize = 12.sp)
                }
            }
            if (backupStatus.isNotBlank()) {
                Text(backupStatus, color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }
        }
    }
}
