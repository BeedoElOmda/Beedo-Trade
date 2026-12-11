# The ad banner (Android, from 2.3.3)

The Google Play app shows one small AdMob banner at the very top of the screen, above the app's own header. It never covers the charts, the tables or the tab bar. The Windows and Mac apps have no ads.

Until you set your own AdMob IDs, every build uses **Google's sample IDs**, which only ever show test ads and earn nothing. The build prints a "Test ads" warning while that is the case. Don't upload a bundle with test IDs to the production track.

## 1. Create the AdMob app (once)

1. Sign in at [admob.google.com](https://admob.google.com) with the Google account you want to be paid on, and finish the payment and tax details.
2. **Apps › Add app › Android**. If the app is already on Google Play choose **Yes** and search for Mo'ashir Trade; otherwise choose **No** and link it to the Play listing later.
3. Copy the **App ID**. It looks like `ca-app-pub-1234567890123456~1234567890` (with a `~`).
4. **Ad units › Add ad unit › Banner**, name it "Top banner". Copy the **ad unit ID**. It looks like `ca-app-pub-1234567890123456/1234567890` (with a `/`).
5. **Privacy & messaging › European regulations**: create a GDPR consent message for the app and publish it. The app shows it to users in the EEA, the UK and Switzerland before any ad (Google's User Messaging Platform is built in).

## 2. Give the IDs to GitHub (once)

On GitHub: **Settings › Secrets and variables › Actions › Variables › New repository variable**. These are variables, not secrets: AdMob IDs are not passwords.

| Name | Value | Placeholder used until you set it |
|---|---|---|
| `ADMOB_APP_ID` | Your App ID (with `~`) | `ca-app-pub-3940256099942544~3347511713` (Google's sample app) |
| `ADMOB_BANNER_ID` | Your banner ad unit ID (with `/`) | `ca-app-pub-3940256099942544/9214589741` (Google's sample adaptive banner) |

The next build puts them into the app (`.github/workflows/build-android.yml`, step "Build the APK").

## 3. While you test

- Keep testing on your own phone with the sample IDs, or add your phone as a **test device** in AdMob (Settings › Test devices). Never tap your own live ads: AdMob can close the account for invalid clicks.
- Ads can take a few hours to start after a new ad unit is created. An empty strip at the top means no ad was available, not an error.

## 4. Optional: app-ads.txt

AdMob asks for an `app-ads.txt` file at the root of the website on your Play listing, so buyers can check the ads are really yours. A GitHub repository page can't host it. If you want it, publish a small GitHub Pages site (for example `https://beedoelomda.github.io/`), put the line AdMob shows you (**Apps › app-ads.txt**) in `app-ads.txt` there, and use that site as the website on the Play listing.

## What the ads change for users

- **Privacy policy**: `PRIVACY.md` explains the ads and what Google's ad library collects.
- **Play Console**: answer **Yes, my app contains ads**, and use the ads answers in the data safety table in `GOOGLE-PLAY.md`.
- The ad never appears inside the analysis, so a user can't mistake an ad for a signal.
