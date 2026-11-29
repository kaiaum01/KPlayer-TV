package io.kplayer.android.ui

import androidx.compose.animation.core.animateFloatAsState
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
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Bolt
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Key
import androidx.compose.material.icons.rounded.Lightbulb
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material.icons.rounded.QrCode2
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SettingsRemote
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material.icons.rounded.Tune
import androidx.compose.material.icons.rounded.Wifi
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import io.kplayer.android.smarthome.TuyaQrAuthManager
import io.kplayer.android.smarthome.TuyaQrSession
import io.kplayer.android.smarthome.TuyaSmartDevice
import io.kplayer.android.smarthome.TuyaSmartManager
import io.kplayer.android.theme.KPlayerThemePalette
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

private data class SmartColorPreset(
    val label: String,
    val hue: Int,
    val color: Color,
)

private val SMART_COLOR_PRESETS = listOf(
    SmartColorPreset("Quente", 35, Color(0xFFF59E0B)),
    SmartColorPreset("Rubi", 0, Color(0xFFEF4444)),
    SmartColorPreset("Esmeralda", 140, Color(0xFF10B981)),
    SmartColorPreset("Oceano", 215, Color(0xFF3B82F6)),
    SmartColorPreset("Violeta", 275, Color(0xFF8B5CF6)),
    SmartColorPreset("Rosa", 325, Color(0xFFEC4899)),
)

private val SMART_CATEGORY_OPTIONS = listOf(
    "dj" to "Lâmpada",
    "cz" to "Tomada",
    "kg" to "Interruptor",
    "kt" to "Ar-Cond.",
    "qt" to "Outro",
)

private fun categoryIcon(cat: String): ImageVector = when (cat) {
    "dj" -> Icons.Rounded.Lightbulb
    "cz", "kg" -> Icons.Rounded.Bolt
    "kt" -> Icons.Rounded.AcUnit
    else -> Icons.Rounded.SettingsRemote
}

private fun categoryLabel(cat: String): String = when (cat) {
    "dj" -> "Iluminação"
    "cz" -> "Tomada Smart"
    "kg" -> "Interruptor"
    "kt" -> "Climatização"
    else -> "Smart IoT"
}

/**
 * 10-Foot Android TV Casa Inteligente (Tuya Smart / Smart Life) Screen.
 * Supports automatic LAN UDP discovery (6666/6667), live ON/OFF switching,
 * Modo Cinema / Desligar Tudo, brightness, color temp, RGB scenes, countdown timer,
 * custom DP commands, and manual LAN device pairing.
 */
@Composable
fun TvSmartHomeScreen(
    palette: KPlayerThemePalette,
    devices: List<TuyaSmartDevice>,
    qrSession: TuyaQrSession?,
    scanning: Boolean,
    busyDeviceId: String?,
    statusMessage: String,
    isWide: Boolean,
    onScanNetwork: () -> Unit,
    onQrLoginSuccess: (TuyaQrSession) -> Unit,
    onQrLogout: () -> Unit,
    onTogglePower: (TuyaSmartDevice, Boolean) -> Unit,
    onBulkPowerOff: (lightsOnly: Boolean) -> Unit,
    onSendDps: (TuyaSmartDevice, Map<String, Any>, String) -> Unit,
    onSaveDeviceConfig: (TuyaSmartDevice) -> Unit,
    onAddManualDevice: (id: String, name: String, ip: String, localKey: String, category: String) -> Unit,
    onDeleteDevice: (String) -> Unit,
    homePinnedIds: Set<String> = emptySet(),
    onToggleHomePin: (String) -> Unit = {},
) {
    var selectedId by remember { mutableStateOf(devices.firstOrNull()?.id.orEmpty()) }
    var showAddForm by remember { mutableStateOf(false) }
    var showQrLogin by remember { mutableStateOf(false) }

    // Keep selection valid as devices refresh
    LaunchedEffect(devices) {
        if (selectedId.isBlank() || devices.none { it.id == selectedId }) {
            selectedId = devices.firstOrNull()?.id.orEmpty()
        }
    }

    val selectedDevice = devices.firstOrNull { it.id == selectedId }
    val activeOnCount = devices.count { it.isOn }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = if (isWide) 28.dp else 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Header Bar with Quick Actions (Identificar na Rede, Modo Cinema, Desligar Tudo, Adicionar)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(18.dp))
                .background(palette.panel.copy(alpha = 0.86f))
                .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(18.dp))
                .padding(horizontal = 18.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        Icons.Rounded.Lightbulb,
                        contentDescription = null,
                        tint = palette.accent,
                        modifier = Modifier.size(22.dp),
                    )
                    Text(
                        text = "Casa Inteligente · Tuya Smart",
                        color = palette.text,
                        fontSize = 19.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Text(
                    text = if (statusMessage.isNotBlank()) {
                        statusMessage
                    } else {
                        "${devices.size} identificados na rede Wi-Fi · $activeOnCount ligados"
                    },
                    color = palette.muted,
                    fontSize = 12.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            LazyRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                item {
                    if (qrSession != null) {
                        OutlinedButton(
                            onClick = onQrLogout,
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                        ) {
                            Icon(Icons.Rounded.QrCode2, contentDescription = null, tint = Color(0xFF34D399), modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(5.dp))
                            Text(
                                text = "Smart Life (${qrSession.userCode}) · Sair",
                                color = palette.text,
                                fontSize = 12.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    } else {
                        Button(
                            onClick = {
                                showAddForm = false
                                showQrLogin = !showQrLogin
                            },
                            shape = RoundedCornerShape(12.dp),
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 8.dp),
                        ) {
                            Icon(
                                Icons.Rounded.QrCode2,
                                contentDescription = null,
                                tint = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = if (showQrLogin) "Fechar QR" else "Conectar QR",
                                color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                                fontSize = 12.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
                item {
                    OutlinedButton(
                        onClick = onScanNetwork,
                        enabled = !scanning,
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        if (scanning) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(15.dp),
                                strokeWidth = 2.dp,
                                color = palette.accent,
                            )
                        } else {
                            Icon(
                                Icons.Rounded.Refresh,
                                contentDescription = null,
                                tint = palette.accent,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (scanning) "Buscando..." else "Atualizar",
                            color = palette.text,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onBulkPowerOff(true) },
                        enabled = devices.isNotEmpty(),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.Rounded.Movie, contentDescription = null, tint = palette.accent, modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Modo Cinema", color = palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = { onBulkPowerOff(false) },
                        enabled = devices.isNotEmpty(),
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.Rounded.PowerSettingsNew, contentDescription = null, tint = Color(0xFFEF4444), modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(5.dp))
                        Text("Desligar Tudo", color = palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                    }
                }
                item {
                    OutlinedButton(
                        onClick = {
                            showQrLogin = false
                            showAddForm = !showAddForm
                        },
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                    ) {
                        Icon(Icons.Rounded.Add, contentDescription = null, tint = palette.text, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(if (showAddForm) "Fechar" else "Adicionar IP", color = palette.text, fontSize = 12.sp)
                    }
                }
            }
        }

        // Optional Smart Life QR Code Login Panel
        if (showQrLogin && qrSession == null) {
            TuyaQrLoginCard(
                palette = palette,
                onLoginSuccess = { session ->
                    showQrLogin = false
                    onQrLoginSuccess(session)
                },
                onClose = { showQrLogin = false },
            )
        }

        // Optional Manual Add-By-IP Drawer
        if (showAddForm) {
            ManualTuyaDeviceCard(
                palette = palette,
                onSave = { id, name, ip, key, cat ->
                    onAddManualDevice(id, name, ip, key, cat)
                    selectedId = id
                    showAddForm = false
                },
                onCancel = { showAddForm = false },
            )
        }

        // Main Split Stage: Device Grid (Left) + Configuration Inspector (Right)
        if (devices.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
                    .clip(RoundedCornerShape(20.dp))
                    .background(palette.panel.copy(alpha = 0.72f))
                    .border(1.dp, Color.White.copy(alpha = 0.08f), RoundedCornerShape(20.dp))
                    .padding(28.dp),
                contentAlignment = Alignment.Center,
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Icon(
                        Icons.Rounded.QrCode2,
                        contentDescription = null,
                        tint = palette.accent,
                        modifier = Modifier.size(46.dp),
                    )
                    Text(
                        text = "Conecte sua conta Smart Life por QR Code",
                        color = palette.text,
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Use o Código do Usuário do app Smart Life (Eu → Configurações → Conta e Segurança) para gerar o QR Code na TV e sincronizar todos os seus dispositivos automaticamente.",
                        color = palette.muted,
                        fontSize = 13.sp,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        if (qrSession == null) {
                            Button(
                                onClick = { showQrLogin = true },
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            ) {
                                Icon(
                                    Icons.Rounded.QrCode2,
                                    contentDescription = null,
                                    tint = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                                    modifier = Modifier.size(16.dp),
                                )
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    "Login com QR Code",
                                    color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                        OutlinedButton(
                            onClick = onScanNetwork,
                            enabled = !scanning,
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Icon(Icons.Rounded.Wifi, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Identificar no Wi-Fi", color = palette.text)
                        }
                        OutlinedButton(
                            onClick = { showAddForm = true },
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Adicionar IP", color = palette.text)
                        }
                    }
                }
            }
        } else if (isWide) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                horizontalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                // Left Pane: Focusable Device Cards
                LazyVerticalGrid(
                    columns = GridCells.Fixed(2),
                    modifier = Modifier
                        .weight(1.15f)
                        .fillMaxHeight(),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    contentPadding = PaddingValues(bottom = 24.dp),
                ) {
                    items(devices, key = { it.id }) { dev ->
                        SmartDeviceGridCard(
                            palette = palette,
                            dev = dev,
                            isSelected = dev.id == selectedId,
                            isBusy = busyDeviceId == dev.id,
                            isPinnedHome = homePinnedIds.contains(dev.id),
                            onSelect = { selectedId = dev.id },
                            onTogglePower = { onTogglePower(dev, !dev.isOn) },
                            onTogglePinHome = { onToggleHomePin(dev.id) },
                        )
                    }
                }

                // Right Pane: Configuration & Controls Inspector for Selected Device
                if (selectedDevice != null) {
                    SmartDeviceInspectorPane(
                        palette = palette,
                        device = selectedDevice,
                        isBusy = busyDeviceId == selectedDevice.id,
                        isPinnedHome = homePinnedIds.contains(selectedDevice.id),
                        modifier = Modifier
                            .weight(0.95f)
                            .fillMaxHeight(),
                        onTogglePower = { nextOn -> onTogglePower(selectedDevice, nextOn) },
                        onTogglePinHome = { onToggleHomePin(selectedDevice.id) },
                        onSendDps = { dps, summary -> onSendDps(selectedDevice, dps, summary) },
                        onSaveDeviceConfig = onSaveDeviceConfig,
                        onDeleteDevice = { onDeleteDevice(selectedDevice.id) },
                    )
                }
            }
        } else {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                LazyVerticalGrid(
                    columns = GridCells.Fixed(1),
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(0.85f),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    items(devices, key = { it.id }) { dev ->
                        SmartDeviceGridCard(
                            palette = palette,
                            dev = dev,
                            isSelected = dev.id == selectedId,
                            isBusy = busyDeviceId == dev.id,
                            isPinnedHome = homePinnedIds.contains(dev.id),
                            onSelect = { selectedId = dev.id },
                            onTogglePower = { onTogglePower(dev, !dev.isOn) },
                            onTogglePinHome = { onToggleHomePin(dev.id) },
                        )
                    }
                }
                if (selectedDevice != null) {
                    SmartDeviceInspectorPane(
                        palette = palette,
                        device = selectedDevice,
                        isBusy = busyDeviceId == selectedDevice.id,
                        isPinnedHome = homePinnedIds.contains(selectedDevice.id),
                        modifier = Modifier
                            .fillMaxWidth()
                            .weight(1.15f),
                        onTogglePower = { nextOn -> onTogglePower(selectedDevice, nextOn) },
                        onTogglePinHome = { onToggleHomePin(selectedDevice.id) },
                        onSendDps = { dps, summary -> onSendDps(selectedDevice, dps, summary) },
                        onSaveDeviceConfig = onSaveDeviceConfig,
                        onDeleteDevice = { onDeleteDevice(selectedDevice.id) },
                    )
                }
            }
        }
    }
}

@Composable
private fun SmartDeviceGridCard(
    palette: KPlayerThemePalette,
    dev: TuyaSmartDevice,
    isSelected: Boolean,
    isBusy: Boolean,
    isPinnedHome: Boolean = false,
    onSelect: () -> Unit,
    onTogglePower: () -> Unit,
    onTogglePinHome: () -> Unit = {},
) {
    var focused by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (focused) 1.03f else 1f, label = "smartCardScale")

    Column(
        modifier = Modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clip(RoundedCornerShape(18.dp))
            .onFocusChanged {
                focused = it.isFocused
                if (it.isFocused) onSelect()
            }
            .background(
                if (isSelected) palette.elevated.copy(alpha = 0.96f)
                else palette.panel.copy(alpha = 0.80f),
            )
            .border(
                width = if (focused) 2.dp else 1.dp,
                color = when {
                    focused -> Color(0xFFF1F3F4)
                    isSelected -> palette.accent.copy(alpha = 0.75f)
                    else -> Color.White.copy(alpha = 0.08f)
                },
                shape = RoundedCornerShape(18.dp),
            )
            .clickable(onClick = onSelect)
            .focusable()
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                Box(
                    modifier = Modifier
                        .size(38.dp)
                        .clip(CircleShape)
                        .background(
                            if (dev.isOn) palette.accent.copy(alpha = 0.22f)
                            else Color.White.copy(alpha = 0.08f),
                        ),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = categoryIcon(dev.category),
                        contentDescription = null,
                        tint = if (dev.isOn) palette.accent else palette.muted,
                        modifier = Modifier.size(20.dp),
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = dev.name,
                        color = palette.text,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                    Text(
                        text = "${categoryLabel(dev.category)} · ${dev.ip} (v${dev.version})",
                        color = palette.muted,
                        fontSize = 11.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            Button(
                onClick = onTogglePower,
                enabled = !isBusy,
                shape = CircleShape,
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (dev.isOn) palette.accent else Color.White.copy(alpha = 0.12f),
                ),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
            ) {
                Icon(
                    Icons.Rounded.PowerSettingsNew,
                    contentDescription = "Ligar ou Desligar",
                    tint = if (dev.isOn) {
                        if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                    } else {
                        palette.text
                    },
                    modifier = Modifier.size(16.dp),
                )
                Spacer(Modifier.width(4.dp))
                Text(
                    text = if (isBusy) "..." else if (dev.isOn) "ON" else "OFF",
                    color = if (dev.isOn) {
                        if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                    } else {
                        palette.text
                    },
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = when {
                    dev.fromCloud -> "Smart Life Nuvem"
                    dev.localKey.length == 16 -> "Local Key pronta"
                    else -> "Falta Local Key (16 chars)"
                },
                color = if (dev.fromCloud || dev.localKey.length == 16) Color(0xFF34D399) else Color(0xFFFBBF24),
                fontSize = 11.sp,
                fontWeight = FontWeight.Medium,
            )
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(8.dp))
                        .clickable(onClick = onTogglePinHome)
                        .padding(horizontal = 6.dp, vertical = 3.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(
                        Icons.Rounded.PushPin,
                        contentDescription = if (isPinnedHome) "Remover da inicial" else "Fixar na inicial",
                        tint = if (isPinnedHome) palette.accent else palette.muted,
                        modifier = Modifier.size(13.dp),
                    )
                    Text(
                        text = if (isPinnedHome) "Na inicial" else "Fixar",
                        color = if (isPinnedHome) palette.accent else palette.muted,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
                Text(
                    text = if (dev.online) "Online" else "Offline",
                    color = palette.muted,
                    fontSize = 11.sp,
                )
            }
        }
    }
}

@Composable
private fun TuyaQrLoginCard(
    palette: KPlayerThemePalette,
    onLoginSuccess: (TuyaQrSession) -> Unit,
    onClose: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var userCode by remember { mutableStateOf("") }
    var qrToken by remember { mutableStateOf("") }
    var qrUri by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf("") }

    val qrBitmap = remember(qrUri) {
        if (qrUri.isNotBlank()) TuyaQrAuthManager.generateQrBitmap(qrUri, 420) else null
    }

    // Automatically poll Tuya every 2.5 seconds while QR Code is visible
    LaunchedEffect(qrToken) {
        if (qrToken.isBlank()) return@LaunchedEffect
        while (qrToken.isNotBlank()) {
            delay(2_500L)
            val res = TuyaQrAuthManager.pollQrLogin(context, qrToken, userCode)
            if (res.loggedIn && res.session != null) {
                qrToken = ""
                onLoginSuccess(res.session)
                break
            } else if (!res.pending && res.message.isNotBlank()) {
                feedback = res.message
                qrToken = ""
                qrUri = ""
                break
            }
        }
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(18.dp))
            .background(palette.elevated.copy(alpha = 0.96f))
            .border(1.dp, palette.accent.copy(alpha = 0.50f), RoundedCornerShape(18.dp))
            .padding(16.dp),
        horizontalArrangement = Arrangement.spacedBy(18.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Rounded.QrCode2, contentDescription = null, tint = palette.accent, modifier = Modifier.size(20.dp))
                    Text(
                        text = "Login Smart Life / Tuya por QR Code",
                        color = palette.text,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                OutlinedButton(
                    onClick = onClose,
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp),
                ) {
                    Icon(Icons.Rounded.Close, contentDescription = "Fechar", tint = palette.text, modifier = Modifier.size(16.dp))
                }
            }
            Text(
                text = "1. No celular, abra Smart Life → Eu → Configurações → Conta e Segurança e copie o Código do Usuário.\n2. Digite o código abaixo, clique em Gerar QR Code e escaneie com o app Smart Life.",
                color = palette.muted,
                fontSize = 12.sp,
            )
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = userCode,
                    onValueChange = { userCode = it.trim().take(32) },
                    label = { Text("Código do Usuário (ex: BabZw6W)") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                Button(
                    onClick = {
                        scope.launch {
                            busy = true
                            feedback = "Gerando QR Code na Tuya..."
                            val res = TuyaQrAuthManager.startQrLogin(userCode)
                            busy = false
                            if (res.ok) {
                                qrToken = res.token
                                qrUri = res.qrUri
                                feedback = res.message
                            } else {
                                qrToken = ""
                                qrUri = ""
                                feedback = res.message
                            }
                        }
                    },
                    enabled = !busy,
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                ) {
                    Text(
                        text = if (busy) "Gerando..." else "Gerar QR Code",
                        color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                if (qrToken.isNotBlank()) {
                    OutlinedButton(
                        onClick = {
                            scope.launch {
                                val res = TuyaQrAuthManager.pollQrLogin(context, qrToken, userCode)
                                if (res.loggedIn && res.session != null) {
                                    qrToken = ""
                                    onLoginSuccess(res.session)
                                } else if (res.message.isNotBlank()) {
                                    feedback = res.message
                                }
                            }
                        },
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Já Escaneei", color = palette.text, fontSize = 12.sp)
                    }
                }
            }
            if (feedback.isNotBlank()) {
                Text(feedback, color = palette.accent, fontSize = 12.sp, fontWeight = FontWeight.Medium)
            }
        }

        if (qrBitmap != null) {
            Column(
                modifier = Modifier
                    .clip(RoundedCornerShape(16.dp))
                    .background(Color.White)
                    .padding(10.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Image(
                    bitmap = qrBitmap.asImageBitmap(),
                    contentDescription = "QR Code de login Smart Life",
                    modifier = Modifier.size(164.dp),
                )
                Text(
                    text = "Escaneie no Smart Life",
                    color = Color(0xFF18181B),
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
    }
}

@Composable
private fun SmartDeviceInspectorPane(
    palette: KPlayerThemePalette,
    device: TuyaSmartDevice,
    isBusy: Boolean,
    isPinnedHome: Boolean = false,
    modifier: Modifier = Modifier,
    onTogglePower: (Boolean) -> Unit,
    onTogglePinHome: () -> Unit = {},
    onSendDps: (Map<String, Any>, String) -> Unit,
    onSaveDeviceConfig: (TuyaSmartDevice) -> Unit,
    onDeleteDevice: () -> Unit,
) {
    var editName by remember(device.id) { mutableStateOf(device.name) }
    var editLocalKey by remember(device.id) { mutableStateOf(device.localKey) }
    var editPowerDp by remember(device.id) { mutableStateOf(device.powerDp) }
    var editCategory by remember(device.id) { mutableStateOf(device.category) }
    var brightness by remember(device.id, device.brightnessPct) { mutableFloatStateOf(device.brightnessPct.toFloat()) }
    var colorTemp by remember(device.id, device.colorTempPct) { mutableFloatStateOf(device.colorTempPct.toFloat()) }
    var customDpCode by remember(device.id) { mutableStateOf("1") }
    var customDpValue by remember(device.id) { mutableStateOf("false") }

    LazyColumn(
        modifier = modifier
            .clip(RoundedCornerShape(20.dp))
            .background(palette.panel.copy(alpha = 0.88f))
            .border(1.dp, Color.White.copy(alpha = 0.10f), RoundedCornerShape(20.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
        contentPadding = PaddingValues(bottom = 20.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(Icons.Rounded.Tune, contentDescription = null, tint = palette.accent, modifier = Modifier.size(18.dp))
                        Text(
                            text = device.name,
                            color = palette.text,
                            fontSize = 17.sp,
                            fontWeight = FontWeight.Bold,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                    Text(
                        text = "ID: ${device.id} · IP: ${device.ip}",
                        color = palette.muted,
                        fontSize = 11.sp,
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = onTogglePinHome,
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    ) {
                        Icon(
                            Icons.Rounded.PushPin,
                            contentDescription = null,
                            tint = if (isPinnedHome) palette.accent else palette.muted,
                            modifier = Modifier.size(14.dp),
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            text = if (isPinnedHome) "Na inicial" else "Fixar",
                            color = if (isPinnedHome) palette.accent else palette.text,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                    Button(
                        onClick = { onTogglePower(true) },
                        enabled = !isBusy,
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    ) {
                        Text(
                            "Ligar",
                            color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    OutlinedButton(
                        onClick = { onTogglePower(false) },
                        enabled = !isBusy,
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    ) {
                        Text("Desligar", color = Color(0xFFEF4444), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Brightness & Color Temp Controls (Lamps / Lighting)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White.copy(alpha = 0.04f))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text("Brilho (${brightness.toInt()}%)", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("DP 22", color = palette.muted, fontSize = 11.sp)
                }
                Slider(
                    value = brightness,
                    onValueChange = { brightness = it },
                    onValueChangeFinished = {
                        val raw = ((brightness / 100f) * 990f + 10f).toInt().coerceIn(10, 1000)
                        onSaveDeviceConfig(device.copy(brightnessPct = brightness.toInt()))
                        onSendDps(mapOf("22" to raw), "Brilho ajustado para ${brightness.toInt()}%")
                    },
                    valueRange = 10f..100f,
                    colors = SliderDefaults.colors(
                        thumbColor = palette.accent,
                        activeTrackColor = palette.accent,
                    ),
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text("Temperatura de Cor (${colorTemp.toInt()}%)", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                    Text("DP 23", color = palette.muted, fontSize = 11.sp)
                }
                Slider(
                    value = colorTemp,
                    onValueChange = { colorTemp = it },
                    onValueChangeFinished = {
                        val raw = ((colorTemp / 100f) * 1000f).toInt().coerceIn(0, 1000)
                        onSaveDeviceConfig(device.copy(colorTempPct = colorTemp.toInt()))
                        onSendDps(mapOf("23" to raw), "Temperatura de cor ajustada para ${colorTemp.toInt()}%")
                    },
                    valueRange = 0f..100f,
                    colors = SliderDefaults.colors(
                        thumbColor = palette.accent,
                        activeTrackColor = palette.accent,
                    ),
                )

                Text("Cores RGB (DP 21 + 24)", color = palette.text, fontSize = 12.sp, fontWeight = FontWeight.SemiBold)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(SMART_COLOR_PRESETS) { preset ->
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(preset.color.copy(alpha = 0.24f))
                                .border(1.dp, preset.color.copy(alpha = 0.7f), RoundedCornerShape(10.dp))
                                .clickable {
                                    val hsvHex = TuyaSmartManager.encodeTuyaHsvHex(preset.hue)
                                    onSendDps(
                                        mapOf("21" to "colour", "24" to hsvHex),
                                        "Cor alterada para ${preset.label}",
                                    )
                                }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                        ) {
                            Text(preset.label, color = Color.White, fontSize = 11.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // Countdown Timer
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White.copy(alpha = 0.04f))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Rounded.Timer, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                    Text("Temporizador para Desligar", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0 to "Off", 15 to "15 min", 30 to "30 min", 60 to "1 hora").forEach { (mins, lbl) ->
                        OutlinedButton(
                            onClick = {
                                onSaveDeviceConfig(device.copy(timerMinutes = mins))
                                onSendDps(
                                    mapOf("9" to mins * 60),
                                    if (mins == 0) "Temporizador desativado" else "Desligamento agendado em $lbl",
                                )
                            },
                            shape = RoundedCornerShape(10.dp),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                        ) {
                            Text(lbl, color = palette.text, fontSize = 11.sp)
                        }
                    }
                }
            }
        }

        // Device Pairing & Configuration (Name, Category, Power DP, 16-char LAN Local Key)
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White.copy(alpha = 0.04f))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Rounded.Key, contentDescription = null, tint = palette.accent, modifier = Modifier.size(16.dp))
                    Text("Configuração & Chave Local Wi-Fi", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                }
                OutlinedTextField(
                    value = editName,
                    onValueChange = { editName = it.take(40) },
                    label = { Text("Nome do dispositivo") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = editLocalKey,
                        onValueChange = { editLocalKey = it.trim().take(24) },
                        label = { Text("Local Key (16 chars)") },
                        singleLine = true,
                        visualTransformation = PasswordVisualTransformation(),
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = editPowerDp,
                        onValueChange = { editPowerDp = it.trim().take(4) },
                        label = { Text("DP Liga") },
                        singleLine = true,
                        modifier = Modifier.width(96.dp),
                    )
                }
                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(SMART_CATEGORY_OPTIONS) { (code, label) ->
                        val active = editCategory == code
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (active) palette.accent else Color.White.copy(alpha = 0.08f))
                                .clickable {
                                    editCategory = code
                                    if (code == "dj" && editPowerDp == "1") editPowerDp = "20"
                                    if (code != "dj" && editPowerDp == "20") editPowerDp = "1"
                                }
                                .padding(horizontal = 10.dp, vertical = 6.dp),
                        ) {
                            Text(
                                text = label,
                                color = if (active) {
                                    if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                                } else {
                                    palette.text
                                },
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Button(
                        onClick = {
                            onSaveDeviceConfig(
                                device.copy(
                                    name = editName.ifBlank { device.name },
                                    localKey = editLocalKey.trim(),
                                    powerDp = editPowerDp.ifBlank { "1" },
                                    category = editCategory,
                                ),
                            )
                        },
                        shape = RoundedCornerShape(10.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    ) {
                        Icon(
                            Icons.Rounded.Check,
                            contentDescription = null,
                            tint = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(Modifier.width(5.dp))
                        Text(
                            "Salvar Config",
                            color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    OutlinedButton(
                        onClick = onDeleteDevice,
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Icon(Icons.Rounded.Delete, contentDescription = null, tint = Color(0xFFEF4444), modifier = Modifier.size(15.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Remover", color = Color(0xFFEF4444), fontSize = 12.sp)
                    }
                }
            }
        }

        // Custom DP Command Sender
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(Color.White.copy(alpha = 0.04f))
                    .padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Comando DP Avançado", color = palette.text, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedTextField(
                        value = customDpCode,
                        onValueChange = { customDpCode = it.trim().take(12) },
                        label = { Text("DP") },
                        singleLine = true,
                        modifier = Modifier.width(86.dp),
                    )
                    OutlinedTextField(
                        value = customDpValue,
                        onValueChange = { customDpValue = it.trim().take(32) },
                        label = { Text("Valor (true/false/num)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    Button(
                        onClick = {
                            val parsed: Any = when {
                                customDpValue.equals("true", ignoreCase = true) -> true
                                customDpValue.equals("false", ignoreCase = true) -> false
                                customDpValue.toIntOrNull() != null -> customDpValue.toInt()
                                else -> customDpValue
                            }
                            onSendDps(mapOf(customDpCode to parsed), "DP $customDpCode = $customDpValue")
                        },
                        enabled = !isBusy && customDpCode.isNotBlank(),
                        shape = RoundedCornerShape(10.dp),
                    ) {
                        Text("Enviar", fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun ManualTuyaDeviceCard(
    palette: KPlayerThemePalette,
    onSave: (id: String, name: String, ip: String, localKey: String, category: String) -> Unit,
    onCancel: () -> Unit,
) {
    var devId by remember { mutableStateOf("") }
    var devName by remember { mutableStateOf("") }
    var devIp by remember { mutableStateOf("192.168.") }
    var localKey by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("dj") }
    var errorMsg by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(palette.elevated.copy(alpha = 0.94f))
            .border(1.dp, palette.accent.copy(alpha = 0.45f), RoundedCornerShape(16.dp))
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(
            text = "Adicionar Dispositivo Tuya pela Rede Local (Wi-Fi)",
            color = palette.text,
            fontSize = 14.sp,
            fontWeight = FontWeight.Bold,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = devName,
                onValueChange = { devName = it.take(40) },
                label = { Text("Nome (ex: Luz Sala)") },
                singleLine = true,
                modifier = Modifier.weight(1f),
            )
            OutlinedTextField(
                value = devIp,
                onValueChange = { devIp = it.trim().take(15) },
                label = { Text("IP Local (192.168.x.x)") },
                singleLine = true,
                modifier = Modifier.weight(1f),
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            OutlinedTextField(
                value = devId,
                onValueChange = { devId = it.trim().take(36) },
                label = { Text("Device ID Tuya") },
                singleLine = true,
                modifier = Modifier.weight(1f),
            )
            OutlinedTextField(
                value = localKey,
                onValueChange = { localKey = it.trim().take(24) },
                label = { Text("Local Key (16 chars)") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.weight(1f),
            )
        }
        if (errorMsg.isNotBlank()) {
            Text(errorMsg, color = Color(0xFFEF4444), fontSize = 12.sp)
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                items(SMART_CATEGORY_OPTIONS) { (code, label) ->
                    val active = category == code
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .background(if (active) palette.accent else Color.White.copy(alpha = 0.08f))
                            .clickable { category = code }
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                    ) {
                        Text(
                            label,
                            color = if (active) {
                                if (palette.isLight) Color.White else Color(0xFF0A0A0D)
                            } else {
                                palette.text
                            },
                            fontSize = 11.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onCancel, shape = RoundedCornerShape(10.dp)) {
                    Text("Cancelar", color = palette.text, fontSize = 12.sp)
                }
                Button(
                    onClick = {
                        val cleanId = TuyaSmartManager.sanitizeDeviceId(devId)
                        if (cleanId.isBlank()) {
                            errorMsg = "Informe um Device ID válido (mínimo 4 caracteres alfanuméricos)."
                            return@Button
                        }
                        if (!TuyaSmartManager.isSafeLanIp(devIp)) {
                            errorMsg = "Informe um IP privado da rede Wi-Fi (192.168.x.x, 10.x.x.x ou 172.16-31.x.x)."
                            return@Button
                        }
                        onSave(
                            cleanId,
                            devName.ifBlank { "Dispositivo Tuya" },
                            devIp.trim(),
                            localKey.trim(),
                            category,
                        )
                    },
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                ) {
                    Text(
                        "Salvar",
                        color = if (palette.isLight) Color.White else Color(0xFF0A0A0D),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}
