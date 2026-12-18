package io.github.beedoelomda.beedotrade;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.util.Log;
import android.util.TypedValue;
import android.widget.RemoteViews;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * 3.2: the Home screen widget "Watchlist signals": each watchlist stock's code, signal and day change. The app writes
 * the lines into files/beedo_widget.txt at each alert check (every 15 minutes while it is open, and the daily check
 * after the close), one stock a line: CODE|signal|change|rung. A tap opens the app.
 * Uses Android's own one-line layout, so the build needs no layout file; build-android.yml adds the widget's XML and
 * its manifest entry. Copied into the Briefcase Android project by .github/workflows/build-android.yml.
 */
public class WatchWidget extends AppWidgetProvider {
    private static final String TAG = "BeedoWidget";
    static final String FILE = "beedo_widget.txt";

    /** Called from Python after it wrote the file: redraws every placed widget. */
    public static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, WatchWidget.class));
        if (ids.length > 0) new WatchWidget().onUpdate(ctx, m, ids);
        IndexWidget.refresh(ctx);  // 4.0: the small EGX30 widget reads the same file
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] ids) {
        try {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), android.R.layout.simple_list_item_1);
            v.setTextViewText(android.R.id.text1, text(ctx));
            v.setTextViewTextSize(android.R.id.text1, TypedValue.COMPLEX_UNIT_SP, 14);
            v.setTextColor(android.R.id.text1, Color.WHITE);
            v.setInt(android.R.id.text1, "setBackgroundColor", Color.parseColor("#1A1D21"));  // the app's graphite
            v.setInt(android.R.id.text1, "setMaxLines", 12);
            v.setViewPadding(android.R.id.text1, 36, 28, 36, 28);
            Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            if (open != null) {
                v.setOnClickPendingIntent(android.R.id.text1,
                    PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            for (int id : ids) manager.updateAppWidget(id, v);
        } catch (Exception e) {
            Log.e(TAG, "Widget update failed", e);
        }
    }

    private static CharSequence text(Context ctx) {
        SpannableStringBuilder b = new SpannableStringBuilder();
        int start = b.length();
        b.append("Watchlist signals");
        b.setSpan(new StyleSpan(Typeface.BOLD), start, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        b.setSpan(new ForegroundColorSpan(Color.parseColor("#C4B5FD")), start, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        String[] lines = new String[0];
        try {
            File f = new File(ctx.getFilesDir(), FILE);
            if (f.exists()) lines = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).trim().split("\n");
        } catch (Exception e) {
            Log.w(TAG, "No widget data", e);
        }
        int shown = 0;
        for (String line : lines) {
            String[] p = line.split("\\|", -1);
            if (p.length < 4 || p[0].isEmpty() || p[0].startsWith("#")) continue;  // 4.0: #EGX30 is for IndexWidget
            int rung = 0;
            try { rung = Integer.parseInt(p[3].trim()); } catch (NumberFormatException ignored) { }
            b.append("\n");
            int s = b.length();
            b.append(p[0]);
            b.setSpan(new StyleSpan(Typeface.BOLD), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            b.append("  ");
            s = b.length();
            b.append(p[1]);  // the signal in words, so it never rides on colour alone
            int c = rung >= 2 ? 0xFF4ADE80 : rung <= -2 ? 0xFFF87171 : rung != 0 ? 0xFFFBBF24 : 0xFFD1D5DB;
            b.setSpan(new ForegroundColorSpan(c), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            if (p.length > 4 && !p[4].isEmpty()) b.append("  ").append(p[4]);  // 4.0: the price
            if (!p[2].isEmpty()) {
                s = b.length();
                b.append("  ").append(p[2].startsWith("-") ? "\u25BC " : "\u25B2 ").append(p[2]);  // 4.0: ▲ / ▼ arrow
                b.setSpan(new RelativeSizeSpan(0.85f), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                b.setSpan(new ForegroundColorSpan(0xFFAEB4BD), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            }
            if (++shown >= 11) break;
        }
        if (shown == 0) b.append("\nOpen Mo'ashir Trade and add stocks to your watchlist.");
        return b;
    }
}
