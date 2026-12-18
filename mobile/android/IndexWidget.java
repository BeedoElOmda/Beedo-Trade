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
import android.view.Gravity;
import android.widget.RemoteViews;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/**
 * 4.0: a small 1x1 Home screen widget, "EGX30": the index and today's change. It reads the first line
 * "#EGX30|value|change" of files/beedo_widget.txt, which the app writes at each alert check (see WatchWidget).
 * A tap opens the app. build-android.yml adds its XML and manifest entry.
 */
public class IndexWidget extends AppWidgetProvider {
    private static final String TAG = "BeedoWidget";

    public static void refresh(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, IndexWidget.class));
        if (ids.length > 0) new IndexWidget().onUpdate(ctx, m, ids);
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] ids) {
        try {
            RemoteViews v = new RemoteViews(ctx.getPackageName(), android.R.layout.simple_list_item_1);
            v.setTextViewText(android.R.id.text1, text(ctx));
            v.setTextViewTextSize(android.R.id.text1, TypedValue.COMPLEX_UNIT_SP, 13);
            v.setTextColor(android.R.id.text1, Color.WHITE);
            v.setInt(android.R.id.text1, "setBackgroundColor", Color.parseColor("#1A1D21"));
            v.setInt(android.R.id.text1, "setGravity", Gravity.CENTER);
            v.setViewPadding(android.R.id.text1, 12, 12, 12, 12);
            Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            if (open != null) {
                v.setOnClickPendingIntent(android.R.id.text1,
                    PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            }
            for (int id : ids) manager.updateAppWidget(id, v);
        } catch (Exception e) {
            Log.e(TAG, "Index widget update failed", e);
        }
    }

    private static CharSequence text(Context ctx) {
        SpannableStringBuilder b = new SpannableStringBuilder();
        int s = b.length();
        b.append("EGX30");
        b.setSpan(new ForegroundColorSpan(Color.parseColor("#C4B5FD")), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        String[] p = null;
        try {
            File f = new File(ctx.getFilesDir(), WatchWidget.FILE);
            if (f.exists()) {
                String first = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8).split("\n")[0];
                if (first.startsWith("#EGX30|")) p = first.split("\\|", -1);
            }
        } catch (Exception e) {
            Log.w(TAG, "No index data", e);
        }
        if (p == null || p.length < 3) return b.append("\nOpen the app");
        b.append("\n");
        s = b.length();
        b.append(p[1]);
        b.setSpan(new StyleSpan(Typeface.BOLD), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        b.setSpan(new RelativeSizeSpan(1.25f), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        if (!p[2].isEmpty()) {
            boolean down = p[2].startsWith("-");
            b.append("\n");
            s = b.length();
            b.append(down ? "\u25BC " : "\u25B2 ").append(p[2]);  // the arrow, so the move never rides on colour alone
            b.setSpan(new ForegroundColorSpan(down ? 0xFFF87171 : 0xFF4ADE80), s, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        return b;
    }
}
