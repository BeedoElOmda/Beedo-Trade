package io.github.beedoelomda.beedotrade;

import android.app.Activity;
import android.util.Log;

import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

/**
 * 3.2: Google Play's own "Rate this app" box, shown inside the app. The page asks once, after a few days of use
 * (app.js); Google decides whether the box really shows (it limits how often), and never says if the user rated.
 * Copied into the Briefcase Android project by .github/workflows/build-android.yml.
 */
public class Review {
    private static final String TAG = "BeedoReview";

    /** Called from Python (main.RATE). Safe from any thread. */
    public static void ask(final Activity activity) {
        activity.runOnUiThread(() -> {
            try {
                ReviewManager manager = ReviewManagerFactory.create(activity);
                manager.requestReviewFlow().addOnCompleteListener(task -> {
                    if (task.isSuccessful()) manager.launchReviewFlow(activity, task.getResult());
                    else Log.w(TAG, "Review flow not available");
                });
            } catch (Exception e) {
                Log.e(TAG, "Review failed", e);
            }
        });
    }
}
