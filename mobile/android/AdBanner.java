package io.github.beedoelomda.beedotrade;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;

import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.MobileAds;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * One small AdMob banner at the very top of the screen, above the app's own header, so it never covers the charts,
 * the tables or the tab bar at the bottom. The ad unit comes from the manifest (io.github.beedoelomda.beedotrade.AD_UNIT_ID),
 * which the build fills in with Mo'ashir Trade's banner. A debuggable build (the test APK) always uses Google's test
 * unit instead, so testing never requests live ads; only the Play bundle, a release build, shows real ads.
 * Users in the EEA, the UK and Switzerland are asked for consent first (Google's User Messaging Platform).
 * Copied into the Briefcase Android project by .github/workflows/build-android.yml.
 */
public class AdBanner {
    private static final String TAG = "BeedoAds";
    private static final String TEST_UNIT = "ca-app-pub-3940256099942544/9214589741";  // Google's sample adaptive banner
    private static final AtomicBoolean started = new AtomicBoolean(false);

    /** Called from Python once the main window shows. Safe to call more than once. */
    public static void show(final Activity activity) {
        if (!started.compareAndSet(false, true)) return;
        activity.runOnUiThread(() -> {
            try {
                ConsentInformation consent = UserMessagingPlatform.getConsentInformation(activity);
                consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
                    () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, error -> {
                        if (error != null) Log.w(TAG, "Consent form: " + error.getMessage());
                        if (consent.canRequestAds()) start(activity);
                    }),
                    error -> {
                        Log.w(TAG, "Consent update: " + error.getMessage());
                        if (consent.canRequestAds()) start(activity);
                    });
                if (consent.canRequestAds()) start(activity);  // consent from an earlier visit: no need to wait
            } catch (Exception e) {
                Log.e(TAG, "Ad banner failed", e);
            }
        });
    }

    /** 3.2: true when the user must be able to change their ad consent (EEA, UK, Switzerland): the page then shows
     *  a "Privacy choices" button under More, as Google's User Messaging Platform requires. */
    public static boolean privacyNeeded(Activity activity) {
        try {
            return UserMessagingPlatform.getConsentInformation(activity).getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
        } catch (Exception e) {
            return false;
        }
    }

    /** 3.2: opens Google's consent form again, so the user can change or withdraw consent. */
    public static void showPrivacy(final Activity activity) {
        activity.runOnUiThread(() -> {
            try {
                UserMessagingPlatform.showPrivacyOptionsForm(activity, error -> {
                    if (error != null) Log.w(TAG, "Privacy options: " + error.getMessage());
                });
            } catch (Exception e) {
                Log.e(TAG, "Privacy options failed", e);
            }
        });
    }

    private static final AtomicBoolean loaded = new AtomicBoolean(false);

    private static void start(final Activity activity) {
        if (!loaded.compareAndSet(false, true)) return;
        MobileAds.initialize(activity, status -> activity.runOnUiThread(() -> {
            try {
                place(activity);
            } catch (Exception e) {
                Log.e(TAG, "Ad banner failed", e);
            }
        }));
    }

    private static void place(Activity activity) {
        ViewGroup content = activity.findViewById(android.R.id.content);
        if (content == null || content.getChildCount() == 0) return;
        View page = content.getChildAt(0);
        content.removeView(page);

        LinearLayout column = new LinearLayout(activity);
        column.setOrientation(LinearLayout.VERTICAL);
        AdView ad = new AdView(activity);
        ad.setAdUnitId(unitId(activity));
        DisplayMetrics m = activity.getResources().getDisplayMetrics();
        ad.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(activity, (int) (m.widthPixels / m.density)));
        LinearLayout.LayoutParams adBox = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        adBox.bottomMargin = (int) (6 * m.density);  // a small gap between the ad and the app's header buttons
        column.addView(ad, adBox);
        column.addView(page, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        content.addView(column, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        ad.loadAd(new AdRequest.Builder().build());
        Log.i(TAG, "Beedo-Trade ad banner placed");
    }

    private static String unitId(Activity activity) {
        try {
            ApplicationInfo info = activity.getPackageManager().getApplicationInfo(activity.getPackageName(), PackageManager.GET_META_DATA);
            if ((info.flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
                return TEST_UNIT;  // debug and test builds: Google's test ads only
            }
            Bundle meta = info.metaData;
            String id = meta == null ? null : meta.getString("io.github.beedoelomda.beedotrade.AD_UNIT_ID");
            return id == null || id.isEmpty() ? TEST_UNIT : id;
        } catch (Exception e) {
            return TEST_UNIT;
        }
    }
}
