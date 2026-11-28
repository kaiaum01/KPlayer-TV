package io.kplayer.android.data

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.drawable.Drawable
import android.provider.Settings

data class InstalledTvApp(
    val packageName: String,
    val label: String,
    val isLeanback: Boolean,
    val icon: Drawable? = null,
)

/**
 * Discovers installed Android TV & standard apps on the TV Box and launches them
 * directly from the KPlayer TV Default Home Launcher.
 */
object InstalledAppsRepository {
    fun loadInstalledApps(context: Context): List<InstalledTvApp> {
        val pm = context.packageManager
        val selfPkg = context.packageName
        val map = LinkedHashMap<String, InstalledTvApp>()

        val leanbackIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER)
        for (ri in pm.queryIntentActivities(leanbackIntent, PackageManager.MATCH_ALL)) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == selfPkg) continue
            val label = ri.loadLabel(pm)?.toString()?.trim().orEmpty().ifBlank { pkg }
            map[pkg] = InstalledTvApp(
                packageName = pkg,
                label = label,
                isLeanback = true,
                icon = runCatching { ri.loadIcon(pm) }.getOrNull(),
            )
        }

        val launcherIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        for (ri in pm.queryIntentActivities(launcherIntent, PackageManager.MATCH_ALL)) {
            val pkg = ri.activityInfo?.packageName ?: continue
            if (pkg == selfPkg || map.containsKey(pkg)) continue
            val label = ri.loadLabel(pm)?.toString()?.trim().orEmpty().ifBlank { pkg }
            map[pkg] = InstalledTvApp(
                packageName = pkg,
                label = label,
                isLeanback = false,
                icon = runCatching { ri.loadIcon(pm) }.getOrNull(),
            )
        }

        return map.values.sortedWith(
            compareByDescending<InstalledTvApp> { it.isLeanback }
                .thenBy { it.label.lowercase() },
        )
    }

    fun launchPackage(context: Context, packageName: String): Boolean {
        val pm = context.packageManager
        val intent = pm.getLeanbackLaunchIntentForPackage(packageName)
            ?: pm.getLaunchIntentForPackage(packageName)
            ?: return false
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return runCatching {
            context.startActivity(intent)
            true
        }.getOrDefault(false)
    }

    fun openDefaultHomeSettings(context: Context) {
        val homeSettings = Intent(Settings.ACTION_HOME_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        val fallback = Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { context.startActivity(homeSettings) }
            .onFailure { runCatching { context.startActivity(fallback) } }
    }
}
