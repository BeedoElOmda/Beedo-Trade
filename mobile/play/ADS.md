# The ad banner (Android, from 2.3.3)

The Google Play app shows one small AdMob banner at the very top of the screen, above the app's own header. It never covers the charts, the tables or the tab bar. The Windows and Mac apps have no ads.

The build already uses Mo'ashir Trade's own AdMob IDs:

| | ID |
|---|---|
| App ID | `ca-app-pub-9892407897847325~2032359161` |
| Top banner ad unit | `ca-app-pub-9892407897847325/5396889101` |

The Google Play bundle (a release build) shows real ads from this unit. The test APK is a debug build, and debug builds always ask for **Google's test ads**, so testing in the emulator or on your phone never requests live ads.

## 1. AdMob setup (once)

The app and the banner unit above are already created. What's left in AdMob:

1. Sign in at [admob.google.com](https://admob.google.com) with the Google account you want to be paid on, and finish the payment and tax details.
2. Once the app is live on Google Play, link it: **Apps › Mo'ashir Trade › App settings › Add store**.
3. **Privacy & messaging › European regulations**: create a GDPR consent message for the app and publish it. The app shows it to users in the EEA, the UK and Switzerland before any ad (Google's User Messaging Platform is built in).

## 2. Changing the IDs (only if you ever need to)

The IDs live in `.github/workflows/build-android.yml` (the `ADMOB_APP_ID` and `ADMOB_BANNER_ID` lines). To use other IDs without editing it, add GitHub repository variables with those names (**Settings › Secrets and variables › Actions › Variables**); they take priority. These are not secrets: AdMob IDs ship inside the app.

## 3. While you test

- The test APK always shows test ads. On a phone with the Play version installed, add the phone as a **test device** in AdMob (Settings › Test devices) before you open the app. Never tap your own live ads: AdMob can close the account for invalid clicks.
- Ads can take a few hours to start after a new ad unit is created. An empty strip at the top means no ad was available, not an error.

## 4. Optional: app-ads.txt

AdMob asks for an `app-ads.txt` file at the root of the website on your Play listing, so buyers can check the ads are really yours. A GitHub repository page can't host it. If you want it, publish a small GitHub Pages site (for example `https://beedoelomda.github.io/`), put the line AdMob shows you (**Apps › app-ads.txt**) in `app-ads.txt` there, and use that site as the website on the Play listing.

## What the ads change for users

- **Privacy policy**: `PRIVACY.md` explains the ads and what Google's ad library collects.
- **Play Console**: answer **Yes, my app contains ads**, and use the ads answers in the data safety table in `GOOGLE-PLAY.md`.
- The ad never appears inside the analysis, so a user can't mistake an ad for a signal.
