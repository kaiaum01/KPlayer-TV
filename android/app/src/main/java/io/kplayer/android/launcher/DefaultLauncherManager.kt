package io.kplayer.android.launcher

import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import android.view.View
import android.view.Window
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

data class LauncherStatus(
    val isDefaultHome: Boolean = false,
    val launchedAsHomeIntent: Boolean = false,
    val forceImmersiveLauncher: Boolean = false,
    val currentHomePackage: String? = null,
) {
    /**
     * True whenever KPlayer TV is running as the Android TV Home Launcher
     * (set as default HOME app, invoked via CATEGORY_HOME, or forced in settings).
     */
    val isLauncherModeActive: Boolean
        get() = isDefaultHome || launchedAsHomeIntent || forceImmersiveLauncher
}

/**
 * Detects whether KPlayer TV is configured or launched as the Android TV Box
 * Default Home Launcher (CATEGORY_HOME / RoleManager.ROLE_HOME) and controls
 * system status/navigation bar removal in launcher mode.
 */
object DefaultLauncherManager {

    fun isHomeLaunchIntent(intent: Intent?): Boolean {
        if (intent == null) return false
        return intent.action == Intent.ACTION_MAIN &&
            intent.hasCategory(Intent.CATEGORY_HOME)
    }

    fun resolveDefaultHomePackage(context: Context): String? {
        val homeIntent = Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
        }
        val pm = context.packageManager
        val resolveInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.resolveActivity(
                homeIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong()),
            )
        } else {
            @Suppress("DEPRECATION")
            pm.resolveActivity(homeIntent, PackageManager.MATCH_DEFAULT_ONLY)
        }
        return resolveInfo?.activityInfo?.packageName
    }

    fun isDefaultHomeLauncher(context: Context): Boolean {
        val myPkg = context.packageName

        // 1. Android 10+ (API 29+) official RoleManager check
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(RoleManager::class.java)
            if (roleManager != null &&
                roleManager.isRoleAvailable(RoleManager.ROLE_HOME) &&
                roleManager.isRoleHeld(RoleManager.ROLE_HOME)
            ) {
                return true
            }
        }

        // 2. PackageManager CATEGORY_HOME default resolution (works on all AOSP TV Boxes)
        val resolvedPkg = resolveDefaultHomePackage(context)
        return resolvedPkg == myPkg
    }

    fun detectStatus(
        context: Context,
        intent: Intent?,
        forceImmersiveLauncher: Boolean = false,
    ): LauncherStatus {
        val resolvedPkg = resolveDefaultHomePackage(context)
        val isDefault = isDefaultHomeLauncher(context)
        val fromHomeIntent = isHomeLaunchIntent(intent)
        return LauncherStatus(
            isDefaultHome = isDefault,
            launchedAsHomeIntent = fromHomeIntent,
            forceImmersiveLauncher = forceImmersiveLauncher,
            currentHomePackage = resolvedPkg,
        )
    }

    /**
     * Builds the best system intent to prompt the user to set KPlayer TV as
     * the Default Home Launcher on Android TV / AOSP TV Boxes.
     */
    fun createRequestDefaultHomeIntent(context: Context): Intent {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(RoleManager::class.java)
            if (roleManager != null &&
                roleManager.isRoleAvailable(RoleManager.ROLE_HOME) &&
                !roleManager.isRoleHeld(RoleManager.ROLE_HOME)
            ) {
                return roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME)
            }
        }

        val homeSettings = Intent(Settings.ACTION_HOME_SETTINGS)
        if (homeSettings.resolveActivity(context.packageManager) != null) {
            return homeSettings
        }
        return Intent(Settings.ACTION_SETTINGS)
    }

    /**
     * Removes the Android system status bar and navigation bar completely when
     * running in Launcher Mode (immersive sticky 10-foot TV surface), and restores
     * them gracefully when operating as a regular standalone app.
     */
    fun applySystemBarsForLauncherMode(window: Window, launcherModeActive: Boolean) {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        val controller = WindowInsetsControllerCompat(window, window.decorView)

        if (launcherModeActive) {
            controller.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            controller.hide(
                WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars(),
            )

            // Fallback for Android 8/9 (API 26-29) AOSP TV Boxes
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = (
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        or View.SYSTEM_UI_FLAG_FULLSCREEN
                    )
            }
        } else {
            controller.show(
                WindowInsetsCompat.Type.statusBars() or WindowInsetsCompat.Type.navigationBars(),
            )
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
                @Suppress("DEPRECATION")
                window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            }
        }
    }
}
