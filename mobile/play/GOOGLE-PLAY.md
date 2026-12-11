# Publishing Mo'ashir Trade on Google Play

Everything Google Play asks for, ready to copy, and the steps in order. The pictures are in `mobile/play/store/`.

## 1. Create your upload key (once)

Google Play only accepts a bundle (`.aab`) signed with your own **upload key**. You create it on your PC; nobody else sees the password.

1. In a terminal in the Mo'ashir Trade folder, run:

   ```
   uv run --with cryptography python mobile/play/make_upload_key.py
   ```

2. Type a password twice (it isn't shown). The key is saved as `Documents\Moashir-Trade-keys\beedo-trade-upload-key.p12`, and the key itself is copied to the clipboard as text.
3. **Back up** that file and the password (a USB stick or your password manager). Every future update needs the same key. If you lose it, Google can reset it, but that takes a support request and a few days.

## 2. Give the key to GitHub (once)

On GitHub: **Mo'ashir Trade › Settings › Secrets and variables › Actions › New repository secret**. Add two secrets:

| Name | Value |
|---|---|
| `PLAY_UPLOAD_KEYSTORE` | Paste the clipboard from step 1 (a long line of letters and numbers) |
| `PLAY_UPLOAD_PASSWORD` | The password you chose |

From then on, every build makes `Moashir-Trade-<version>-play.aab`, signed with your key. That is the file you upload to Google Play.

**Where to get the `.aab` (from 2.3.3):** nothing Android is attached to GitHub releases any more, so the phone app reaches people only through Google Play. When you publish a release (or run the workflow by hand: **Actions › Build Android app › Run workflow**), open that run and download **Moashir-Trade-play-bundle** under **Artifacts**. It is a zip with the `.aab` inside. Artifacts are deleted after 7 days; run the workflow again by hand for a fresh one. The test `.apk` is there too, as **Beedo-Trade-android**.

**Ads:** set your AdMob IDs first, as `mobile/play/ADS.md` explains. Until then the bundle shows only Google's test ads.

## 3. Create the app in Play Console

[play.google.com/console](https://play.google.com/console) › **Create app**:

- App name: **Mo'ashir Trade**
- Default language: **English (United States) – en-US**
- App or game: **App** · Free or paid: **Free**
- Tick the declarations (developer policies, US export laws) after reading them.

## 4. Set up your app (the "Dashboard" checklist)

| Item | Answer |
|---|---|
| Privacy policy | `https://github.com/BeedoElOmda/Beedo-Trade/blob/main/PRIVACY.md` |
| App access | All functionality is available without special access (no login) |
| Ads | **Yes, my app contains ads** (one AdMob banner, see `ADS.md`) |
| Content rating | Category **Reference, News, or Educational**. Answer **No** to every question about violence, sexuality, language, controlled substances, gambling, user interaction and sharing location. Expected rating: Everyone / PEGI 3 |
| Target audience | **18 and over** only (it is about investing) |
| News app | No |
| Data safety | See the table below |
| Government app | No |
| Financial features | The app offers **none** of the listed financial services (no trading, payments, loans, crypto or banking). If the list has an "information / analysis only" option, choose that; otherwise choose "My app doesn't provide any financial features" |
| Health | No |
| App category | **Finance** |
| Contact details | Your email (required by Google, shown on the store page) and optionally `https://github.com/BeedoElOmda/Beedo-Trade` as the website |
| Foreground service | If Play Console asks about foreground service permissions: the app shows no foreground service of its own; the permission comes from Android's WorkManager library, used only for the once-a-day alert check after the close. Explain it that way in the form; the app starts no foreground service itself |

**Data safety answers (from 2.3.3, with ads)**

The app itself still keeps everything on the phone. The answers below come from Google's ad library (Google Mobile Ads SDK). Check them against Google's page "Google Mobile Ads SDK: data disclosure" in the AdMob help before you submit, because Google updates it.

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** |
| Do you provide a way for users to request that their data is deleted? | **No** (the developer holds no user data; Google's ad data is managed through the user's Google and Android ad settings) |
| Location › Approximate location | Collected and shared. Purposes: **Advertising or marketing**, **Analytics**, **Fraud prevention, security and compliance**. Not processed ephemerally. Required |
| App activity › Other actions (ad views and taps) | Collected and shared, same purposes. Required |
| App info and performance › Crash logs, Diagnostics | Collected and shared. Purposes: **Analytics**, **Fraud prevention, security and compliance**. Required |
| Device or other IDs (advertising ID) | Collected and shared. Purposes: **Advertising or marketing**, **Analytics**, **Fraud prevention, security and compliance**. Required |
| Everything else (personal info, financial info, messages, photos, contacts, files, health, web history) | Not collected |

The watchlist, portfolio, alerts and risk profile never leave the phone, and the requests to Yahoo Finance and TradingView contain only stock codes.

**Advertising ID declaration** (Policy › App content › Advertising ID): **Yes**, the app uses an advertising ID, for **Advertising or marketing**. Google's ad library adds the permission `com.google.android.gms.permission.AD_ID`.

## 5. Store listing (Grow › Store presence › Main store listing)

**App name** (30 characters max)

```
Mo'ashir Trade
```

**Short description, English** (80 max)

```
EGX stock signals from the 12-indicator method: score, alerts, weekly check, gold.
```

**Full description, English** (4,000 max)

```
Mo'ashir Trade analyses Egyptian Exchange (EGX) stocks with a 12-indicator technical-analysis method and turns it into a clear signal: Alarm, First or Confirm, Buy or Sell, with separate advice for a cash holder and a shareholder.

HOW THE SIGNAL WORKS
A 12-step checklist reads support and resistance, the trend (higher highs and lows), moving-average crossovers (5 / 9 / 18 by default, or your own), RSI zones and divergence, volume, reversal candles, gaps and MACD. Each step gives a score; the total sets the signal. Tick or untick any step and see the signal change.

WHAT YOU GET
• Analysis of any EGX stock with chart, RSI and MACD
• Weekly check: warns when the daily and weekly signals disagree
• Watchlist and Screener with scores, company ratings and key ratios
• Market health: the EGX30 and how many stocks are in an uptrend, also per industry
• Alerts on price, score and signal changes, as phone notifications, checked every trading day after the close
• Trade plan: entry, stop, target and position size from your cash and risk
• Back-test and "time machine" odds for a planned trade
• Gold and silver in Egyptian pounds per gram (24k, 21k, 18k)
• Arabic and English, light and dark themes
• Works without an account; your data stays on your phone

Mo'ashir Trade is a learning and decision-support tool, not investment advice. It never places orders. Prices are 15 minutes delayed: always check the live price and the day's disclosures before trading.
```

**Short description, Arabic** (add a translation: Store listing › Manage translations › Arabic)

```
إشارات أسهم البورصة المصرية بطريقة الكورس: النقاط والتنبيهات والذهب.
```

**Full description, Arabic**

```
يحلل Mo'ashir Trade أسهم البورصة المصرية بطريقة كورس التحليل الفني، ويحوّل النتيجة إلى إشارة واضحة: تنبيه أو أولي أو تأكيد، شراء أو بيع، مع نصيحة منفصلة لصاحب السيولة ولحامل السهم.

كيف تُحسب الإشارة
قائمة من 12 خطوة تقرأ الدعم والمقاومة والاتجاه والمتوسطات المتحركة (5 / 9 / 18 افتراضيًا أو متوسطاتك أنت) ومؤشر RSI والحجم وشموع الانعكاس والفجوات وMACD. كل خطوة تعطي نقاطًا، ومجموعها يحدد الإشارة. يمكنك تحديد أي خطوة أو إلغاؤها ورؤية أثرها فورًا.

المميزات
• تحليل أي سهم مصري مع الرسم البياني وRSI وMACD
• فحص أسبوعي ينبهك عندما تختلف الإشارة اليومية عن الأسبوعية
• قائمة متابعة وفلتر للأسهم بالنقاط وتقييم الشركة وأهم النسب
• صحة السوق: مؤشر EGX30 ونسبة الأسهم الصاعدة، ولكل قطاع
• تنبيهات السعر والنقاط وتغيّر الإشارة كإشعارات على الهاتف، تُفحص كل يوم تداول بعد الإغلاق
• خطة تداول: الدخول ووقف الخسارة والهدف وحجم المركز
• اختبار تاريخي واحتمالات "آلة الزمن" للصفقة
• الذهب والفضة بالجنيه المصري للجرام (عيار 24 و21 و18)
• العربية والإنجليزية، ومظهر فاتح وداكن
• بدون حساب، وبياناتك تبقى على هاتفك

Mo'ashir Trade أداة للتعلم ودعم القرار وليست نصيحة استثمارية، ولا تنفذ أي أوامر. الأسعار متأخرة 15 دقيقة: تحقق دائمًا من السعر الحالي وإفصاحات اليوم قبل التداول.
```

**Graphics** (in `mobile/play/store/`)

| Field | File |
|---|---|
| App icon (512 × 512) | `icon-512.png` |
| Feature graphic (1024 × 500) | `feature-graphic-1024x500.png` |
| Phone screenshots (2 to 8) | `phone-1-analyze-COMI.png`, `phone-2-analyze-ETEL.png`, `phone-3-watchlist.png`, `phone-4-gold-silver.png` |

To redo the icon and banner after changing `app/packaging/icon.png`: `python mobile/play/make_store_art.py`.

## Release checks (checked on the 2.3.2 bundle; 2.3.3 adds the ad banner)

- Target API level **36** (Android 16), which Google requires for new apps and updates since 31 August 2026. Minimum Android 7.0 (API 24).
- Version code from the version number: 2.3.3 → `2030300`. Each release must be higher than the last one uploaded.
- Native libraries aligned for 16 KB memory pages.
- No trial or unlock code in the Android app (Google Play's payments policy doesn't allow unlocking features with codes sold outside Play).
- Permissions: Internet, notifications, the ones WorkManager adds for the daily alert check, and the advertising ID that Google's ad library adds (from 2.3.3).
- Ads: one AdMob banner at the top, outside the page, with the consent message for the EEA, UK and Switzerland. Built with Mo'ashir Trade's own AdMob app and banner IDs; the debug test APK always shows Google's test ads.
- No Android file on GitHub releases: the `.aab` is only a 7-day build artifact (from 2.3.3).

## 6. Test, then publish

New personal developer accounts must run a **closed test with at least 12 testers for 14 days in a row** before Google allows a public (production) release.

1. **Internal testing** (Testing › Internal testing › Create new release): upload the `-play.aab` from the latest build's Artifacts (see step 2). Accept **Play App Signing** when asked (Google keeps the final signing key; you keep the upload key). Add yourself as a tester and install from the link to check it works.
2. **Closed testing** (Testing › Closed testing): same `.aab`; add at least **12 testers** (their Gmail addresses, or a Google Group). Each tester opens the opt-in link and installs the app. Keep them opted in for **14 days**.
3. After 14 days: **Apply for production** on the Dashboard and answer Google's questions about the test. When approved, create a production release with the latest `.aab`. Google's review usually takes from a few hours to a few days.

Testers who installed an older GitHub `.apk` must **uninstall it first**: the Play version is signed with a different key, so Android won't install it over the test build.

## 7. Each new version

Publish the release on GitHub as usual. The build makes a new `-play.aab` signed with your key and with a higher version code, as an artifact of that Actions run (not on the release). Download it, then in Play Console create a new release on the same track and upload it.
