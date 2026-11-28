package io.kplayer.android.system

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.storage.StorageManager
import java.io.File

enum class NetworkKind { ETHERNET, WIFI, MOBILE, OFFLINE }

data class SystemHardwareStatus(
    val networkKind: NetworkKind = NetworkKind.OFFLINE,
    val usbConnected: Boolean = false,
    val usbLabel: String = "",
)

/**
 * Monitors real Android TV Box hardware connectivity (Ethernet / Wi-Fi / Offline)
 * and removable USB flash drives (StorageManager + mount broadcasts).
 */
object SystemStatusMonitor {

    fun readNetworkKind(context: Context): NetworkKind {
        return runCatching {
            val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
                ?: return NetworkKind.OFFLINE
            val active = cm.activeNetwork ?: return NetworkKind.OFFLINE
            val caps = cm.getNetworkCapabilities(active) ?: return NetworkKind.OFFLINE
            when {
                caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> NetworkKind.ETHERNET
                caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> NetworkKind.WIFI
                caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> NetworkKind.MOBILE
                else -> NetworkKind.OFFLINE
            }
        }.getOrDefault(NetworkKind.OFFLINE)
    }

    fun detectUsbStorage(context: Context): Pair<Boolean, String> {
        return runCatching {
            val sm = context.getSystemService(Context.STORAGE_SERVICE) as? StorageManager
            val removable = sm?.storageVolumes
                ?.firstOrNull { it.isRemovable && it.state == android.os.Environment.MEDIA_MOUNTED }
            if (removable != null) {
                val label = removable.getDescription(context)?.trim().orEmpty().ifBlank { "USB" }
                return true to label
            }
            // Fallback check for AOSP TV Boxes that mount under /storage/<UUID>
            val storageRoot = File("/storage")
            val usbDir = storageRoot.listFiles()?.firstOrNull { f ->
                f.isDirectory &&
                    f.name != "emulated" &&
                    f.name != "self" &&
                    f.canRead()
            }
            if (usbDir != null) {
                true to usbDir.name
            } else {
                false to ""
            }
        }.getOrDefault(false to "")
    }

    fun snapshot(context: Context): SystemHardwareStatus {
        val net = readNetworkKind(context)
        val (usb, label) = detectUsbStorage(context)
        return SystemHardwareStatus(
            networkKind = net,
            usbConnected = usb,
            usbLabel = label,
        )
    }

    fun registerNetworkCallback(
        context: Context,
        onChanged: () -> Unit,
    ): ConnectivityManager.NetworkCallback? {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
            ?: return null
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = onChanged()
            override fun onLost(network: Network) = onChanged()
            override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) = onChanged()
        }
        return runCatching {
            cm.registerDefaultNetworkCallback(cb)
            cb
        }.getOrNull()
    }

    fun unregisterNetworkCallback(context: Context, callback: ConnectivityManager.NetworkCallback?) {
        if (callback == null) return
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return
        runCatching { cm.unregisterNetworkCallback(callback) }
    }

    fun registerUsbReceiver(
        context: Context,
        onChanged: () -> Unit,
    ): BroadcastReceiver {
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context?, intent: Intent?) {
                onChanged()
            }
        }
        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_MEDIA_MOUNTED)
            addAction(Intent.ACTION_MEDIA_UNMOUNTED)
            addAction(Intent.ACTION_MEDIA_REMOVED)
            addAction(Intent.ACTION_MEDIA_EJECT)
            addDataScheme("file")
        }
        runCatching {
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                @Suppress("DEPRECATION")
                context.registerReceiver(receiver, filter)
            }
        }
        return receiver
    }
}
