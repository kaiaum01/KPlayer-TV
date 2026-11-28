package io.kplayer.android.launcher

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import io.kplayer.android.MainActivity

/**
 * High-priority Direct-Boot BroadcastReceiver that starts KPlayer TV first
 * alongside Android TV Box system boot — before regular user applications load.
 *
 * Uses device-protected storage so preferences remain readable during
 * ACTION_LOCKED_BOOT_COMPLETED before credential-encrypted storage unlocks.
 */
class BootCompletedReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent?) {
        val action = intent?.action ?: return
        if (action !in SUPPORTED_BOOT_ACTIONS) return

        if (!isAutoStartEnabled(context)) return

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            this.action = Intent.ACTION_MAIN
            addCategory(Intent.CATEGORY_HOME)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT,
            )
            putExtra(EXTRA_BOOT_LAUNCH, true)
            putExtra(EXTRA_BOOT_ACTION, action)
        }
        runCatching {
            context.startActivity(launchIntent)
        }
    }

    companion object {
        const val PREFS_NAME = "kplayer_boot_prefs"
        const val KEY_AUTO_START_ON_BOOT = "auto_start_on_boot"
        const val EXTRA_BOOT_LAUNCH = "io.kplayer.android.EXTRA_BOOT_LAUNCH"
        const val EXTRA_BOOT_ACTION = "io.kplayer.android.EXTRA_BOOT_ACTION"

        private val SUPPORTED_BOOT_ACTIONS = setOf(
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_BOOT_COMPLETED,
            "android.intent.action.QUICKBOOT_POWERON",
            "com.htc.intent.action.QUICKBOOT_POWERON",
            Intent.ACTION_REBOOT,
            Intent.ACTION_MY_PACKAGE_REPLACED,
        )

        private fun safeBootContext(context: Context): Context {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                context.createDeviceProtectedStorageContext()
            } else {
                context
            }
        }

        fun isAutoStartEnabled(context: Context): Boolean {
            return runCatching {
                safeBootContext(context)
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .getBoolean(KEY_AUTO_START_ON_BOOT, true)
            }.getOrDefault(true)
        }

        fun setAutoStartEnabled(context: Context, enabled: Boolean) {
            runCatching {
                safeBootContext(context)
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                    .edit()
                    .putBoolean(KEY_AUTO_START_ON_BOOT, enabled)
                    .apply()
            }
        }

        fun canStartFromBootBackground(context: Context): Boolean {
            return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                runCatching { Settings.canDrawOverlays(context) }.getOrDefault(true)
            } else {
                true
            }
        }

        fun openOverlayPermissionSettings(context: Context): Boolean {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return false
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:${context.packageName}"),
            ).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            return runCatching {
                context.startActivity(intent)
                true
            }.getOrDefault(false)
        }
    }
}
