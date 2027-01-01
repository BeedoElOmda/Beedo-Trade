package io.github.beedoelomda.beedotrade;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.provider.Settings;
import android.webkit.WebView;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.NotificationManagerCompat;

/**
 * 4.0.1: how the app behaves around its page. Android's Back button first closes what is open in the page (a dialog,
 * the full-screen chart, the More menu) and then returns to Home; only from Home does it leave the app. The status bar
 * is graphite instead of the theme's teal, and the notification question comes when the user sets an alert.
 */
public class Shell {
    private static final String POST = "android.permission.POST_NOTIFICATIONS";

    public static void install(final Activity activity, final WebView web) {
        activity.runOnUiThread(() -> {
            activity.getWindow().setStatusBarColor(Color.rgb(14, 16, 19));
            if (!(activity instanceof ComponentActivity)) return;
            ComponentActivity host = (ComponentActivity) activity;
            host.getOnBackPressedDispatcher().addCallback(host, new OnBackPressedCallback(true) {
                @Override public void handleOnBackPressed() {
                    web.evaluateJavascript("!!(window.appBack && window.appBack())", used -> {
                        if (!"true".equals(used)) activity.moveTaskToBack(true);
                    });
                }
            });
        });
    }

    public static boolean notificationsOn(Context ctx) {
        return NotificationManagerCompat.from(ctx).areNotificationsEnabled();
    }

    /** Android's own question while it can still be asked; after a refusal, the app's notification settings. */
    public static void askNotifications(final Activity activity) {
        activity.runOnUiThread(() -> {
            SharedPreferences seen = activity.getSharedPreferences("shell", Context.MODE_PRIVATE);
            boolean canAsk = Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(POST) != PackageManager.PERMISSION_GRANTED
                && (!seen.getBoolean("asked", false) || activity.shouldShowRequestPermissionRationale(POST));
            if (canAsk) {
                seen.edit().putBoolean("asked", true).apply();
                AlertWorker.askPermission(activity);
            } else if (Build.VERSION.SDK_INT >= 26) {
                activity.startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.getPackageName()));
            }
        });
    }
}
