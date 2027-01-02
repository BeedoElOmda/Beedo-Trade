# Publishing Mo'ashir Trade on Google Play

Everything Google Play asks for, ready to copy, and the steps in order. The pictures are in `mobile/play/store/`.

## The whole path at a glance

You do each of these yourself in Play Console; the sections below give the exact answers.

1. Get the signed `.aab` for 3.0 (section 2, "Where to get the `.aab`").
2. Create the app (section 3).
3. Fill in every item under **Policy › App content** and the store settings (section 4).
4. Fill in the main store listing in English and Arabic (section 5).
5. Internal test: upload the `.aab`, accept Play App Signing, install it yourself (section 6, step 1).
6. Closed test with at least 12 testers for 14 days in a row (section 6, step 2).
7. Apply for production, then send the production release for review (section 6, step 3).

Before you start, have ready: your developer account with identity verification finished, the email to show on the store page, and the Gmail addresses of at least 12 testers.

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

**Where to get the `.aab` (from 3.0):** nothing Android is attached to GitHub releases any more, so the phone app reaches people only through Google Play. The bundle is built in either of two ways:

- **Publish the GitHub release v3.0.0.** This starts the build by itself.
- **Or run it by hand:** on GitHub open **Actions › Build Android app › Run workflow**, leave the branch on **main** and press **Run workflow**.

The build takes about 15 to 20 minutes. Then open that run (Actions › Build Android app › the newest run) and download **Moashir-Trade-play-bundle** under **Artifacts**, at the bottom of the run's summary page. It is a zip; unzip it to get `Moashir-Trade-3.0.0-play.aab`. Artifacts are deleted after 7 days; run the workflow again by hand for a fresh one. The test `.apk` is there too, as **Beedo-Trade-android**. The bundle appears only when the two upload-key secrets above are set.

**Ads:** the build already uses Mo'ashir Trade's own AdMob IDs (`mobile/play/ADS.md`), so the bundle shows real ads. Finish the AdMob payment details and the European consent message before the production release.

## 3. Create the app in Play Console

[play.google.com/console](https://play.google.com/console) › **Create app**:

- App name: **Mo'ashir Trade**
- Default language: **English (United States) – en-US**
- App or game: **App** · Free or paid: **Free**
- Tick the declarations (developer policies, US export laws) after reading them.

## 4. Set up your app (the "Dashboard" checklist)

| Item | Answer |
|---|---|
| Where | Most items are under **Policy › App content**; category and contact details are under **Grow › Store presence › Store settings** |
| Privacy policy | `https://github.com/BeedoElOmda/Beedo-Trade/blob/main/PRIVACY.md` |
| App access | All functionality is available without special access (no login) |
| Ads | **Yes, my app contains ads** (one AdMob banner, see `ADS.md`) |
| Content rating | Category **Reference, News, or Educational**. Answer **No** to every question about violence, sexuality, language, controlled substances, gambling, user interaction and sharing location. Expected rating: Everyone / PEGI 3 |
| Target audience | **18 and over** only (it is about investing) |
| News app | No |
| Data safety | See the table below |
| Government app | No |
| Financial features | See "Financial features declaration" below |
| Health | No |
| App category | **Finance** |
| Contact details | Your email (required by Google, shown on the store page) and optionally `https://github.com/BeedoElOmda/Beedo-Trade` as the website |
| Foreground service | If Play Console asks about foreground service permissions: the app shows no foreground service of its own; the permission comes from Android's WorkManager library, used only for the once-a-day alert check after the close. Explain it that way in the form; the app starts no foreground service itself |

**Financial features declaration** (Policy › App content › Financial features)

Google's list (Banking and loans, Payments and transfers, Purchase agreements, Trading and funds, Support services) has no option for "analysis only". Google's financial services policy counts "personalized advice" about investing as a financial service, and from 3.0 the app tailors Buy and Sell actions to each user's risk profile and keeps a portfolio list. So declaring "My app doesn't provide any financial features" risks a rejection for an inaccurate declaration.

- Tick **Support services › Financial advice**. That is the closest match for buy and sell signals tailored to the user.
- Leave everything else unticked: the app doesn't trade, hold money, take payments, lend or link to a bank or broker.
- Where the form asks for a description, use: "Educational technical-analysis signals for Egyptian Exchange stocks, tailored to the user's own risk questionnaire. The app never places orders, holds money, takes payments or connects to a broker or bank. All data stays on the phone."
- If Play Console then asks for a licence for a country, decide with an adviser before you answer. In Egypt, investment advice is regulated by the Financial Regulatory Authority. You can also leave a country out under **Production › Countries / regions**.

This declaration is yours to make; the text above is a suggestion based on what the app does.

**Data safety answers (from 3.0, with ads)**

The app itself still keeps everything on the phone. The answers below come from Google's ad library (Google Mobile Ads SDK). They follow Google's page "Google Play data disclosure" for the Google Mobile Ads SDK (developers.google.com/admob/android/play-data-disclosure), which lists the IP address (approximate location), app interactions (launches, taps, video views), diagnostics including crash logs, and device identifiers (advertising ID, app set ID), all for advertising, analytics and fraud prevention, and all encrypted in transit. Check that page again before you submit, because Google updates it.

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** |
| Do you provide a way for users to request that their data is deleted? | **No** (the developer holds no user data; Google's ad data is managed through the user's Google and Android ad settings) |
| Location › Approximate location | Collected and shared. Purposes: **Advertising or marketing**, **Analytics**, **Fraud prevention, security and compliance**. Not processed ephemerally. Required |
| App activity › App interactions (app launches, taps, ad views) | Collected and shared, same purposes. Required |
| App info and performance › Crash logs, Diagnostics | Collected and shared. Purposes: **Analytics**, **Fraud prevention, security and compliance**. Required |
| Device or other IDs (advertising ID, app set ID) | Collected and shared. Purposes: **Advertising or marketing**, **Analytics**, **Fraud prevention, security and compliance**. Required |
| Everything else (personal info, financial info, messages, photos, contacts, files, health, web history) | Not collected |

The watchlist, portfolio, alerts, budget and risk profile never leave the phone, and the requests to Yahoo Finance and TradingView contain only stock codes. From 3.0, News › My stocks asks Google News for headlines using the company names of the watchlist and portfolio stocks (no quantities, prices or amounts); the request goes straight from the phone to Google News and the developer receives nothing. Like the stock-code requests, this is the app fetching public content, so the answers above don't change. The gold fund prices come the same way, from SNDUK's public fund prices page, with nothing about the user in the request; read Google's current Data safety guidance once more before you submit.

**Advertising ID declaration** (Policy › App content › Advertising ID): **Yes**, the app uses an advertising ID, for **Advertising or marketing**. Google's ad library adds the permission `com.google.android.gms.permission.AD_ID`.

## 5. Store listing (Grow › Store presence › Main store listing)

**App name** (30 characters max)

```
Mo'ashir Trade
```

**Short description, English** (80 max)

```
EGX technical and fundamental analysis: one signal, alerts, weekly check, gold.
```

**Full description, English** (4,000 max)

```
Mo'ashir Trade analyses Egyptian Exchange (EGX) stocks with technical and fundamental analysis and turns it into a clear signal: Alarm, First or Confirm, Buy or Sell, with separate advice for a cash holder and a shareholder.

HOW THE SIGNAL WORKS
The checklist reads support and resistance, the trend (higher highs and lows), moving-average crossovers (5 / 9 / 18 by default, or your own), RSI zones and divergence, volume, reversal candles, gaps and MACD, plus the company's fundamentals (valuation, profitability, debt, growth and dividend). Each step gives a score; the total sets the signal. Tick or untick any step and see the signal change.

WHAT YOU GET
• Analysis of any EGX stock with chart, RSI and MACD
• Weekly check: warns when the daily and weekly signals disagree
• Watchlist and Screener with scores, company ratings and key ratios
• Market health: the EGX30 and how many stocks are in an uptrend, also per industry
• Alerts on price, score and signal changes, as phone notifications, checked every trading day after the close
• Trade plan: entry, stop, target and position size from your cash and risk
• Risk profile questionnaire: actions tailored to you as a Careful, Balanced or Bold investor, with your own limits
• Back-test and "time machine" odds for a planned trade
• Gold and silver in Egyptian pounds per gram (24k, 21k, 18k)
• Home dashboard for your level: Rookie, Intermediate, Advanced or Professional, with your watchlist
• Budget planner: emergency fund first, what you can invest, and a split across stocks, gold and deposits by your risk profile, with a how-to-invest guide
• Sharia-compliant badge on stocks in the EGX33 Shariah Index, and a Sharia-only filter in the Screener, with the list's source and review date
• Gold funds available in Egypt, each with its latest unit price and the date of that price
• Market calendar: countdowns to US Fed and Central Bank of Egypt rate decisions
• News on the stocks you follow and own, plus general EGX and gold headlines
• Arabic and English, light and dark themes, new graphite and violet look
• Works without an account; your data stays on your phone

Mo'ashir Trade is a learning and decision-support tool, not general investment advice. It never places orders. Prices are up to 15 minutes delayed: always check the live price and the day's disclosures before trading. The app shows one small ad banner at the top; your watchlist and portfolio stay on your phone.
```

**Short description, Arabic** (add a translation: Store listing › Manage translations › Arabic)

```
تحليل فني وأساسي لأسهم البورصة المصرية: إشارة واحدة وتنبيهات وفحص أسبوعي وذهب.
```

**Full description, Arabic**

```
يحلل مؤشر تريد أسهم البورصة المصرية بالتحليل الفني والأساسي، ويحوّل النتيجة إلى إشارة واضحة: تنبيه أو أولي أو تأكيد، شراء أو بيع، مع نصيحة منفصلة لصاحب السيولة ولحامل السهم.

كيف تُحسب الإشارة
قائمة الخطوات تقرأ الدعم والمقاومة والاتجاه (قمم وقيعان أعلى) وتقاطعات المتوسطات المتحركة (5 / 9 / 18 افتراضيًا أو متوسطاتك أنت) ومناطق RSI والانحراف والحجم وشموع الانعكاس والفجوات وMACD، إلى جانب أساسيات الشركة (التقييم والربحية والديون والنمو والتوزيعات). كل خطوة تعطي نقاطًا، ومجموعها يحدد الإشارة. يمكنك تحديد أي خطوة أو إلغاؤها ورؤية أثرها فورًا.

المميزات
• تحليل أي سهم مصري مع الرسم البياني وRSI وMACD
• فحص أسبوعي ينبهك عندما تختلف الإشارة اليومية عن الأسبوعية
• قائمة متابعة وفلتر للأسهم بالنقاط وتقييم الشركة وأهم النسب
• صحة السوق: مؤشر EGX30 ونسبة الأسهم الصاعدة، ولكل قطاع
• تنبيهات السعر والنقاط وتغيّر الإشارة كإشعارات على الهاتف، تُفحص كل يوم تداول بعد الإغلاق
• خطة تداول: الدخول ووقف الخسارة والهدف وحجم المركز
• استبيان تحمّل المخاطر: إجراءات مفصّلة لك كمستثمر متحفظ أو متوازن أو جريء، بحدودك أنت
• اختبار تاريخي واحتمالات "آلة الزمن" للصفقة
• الذهب والفضة بالجنيه المصري للجرام (عيار 24 و21 و18)
• لوحة رئيسية حسب مستواك: مبتدئ أو متوسط أو متقدم أو محترف، مع قائمة المتابعة
• مخطط الميزانية: صندوق الطوارئ أولًا، وما يمكنك استثماره، وتوزيعه بين الأسهم والذهب والودائع حسب ملف المخاطرة، مع دليل خطوات الاستثمار
• علامة "شرعي" على أسهم مؤشر EGX33 الشرعي، وفلتر للأسهم المتوافقة مع الشريعة، مع مصدر القائمة وتاريخ المراجعة
• صناديق الذهب المتاحة في مصر، مع آخر سعر لوثيقة كل صندوق وتاريخه
• تقويم السوق: عدّ تنازلي لقرارات الفائدة من الفيدرالي الأمريكي والبنك المركزي المصري
• أخبار الأسهم التي تتابعها وتملكها، وأخبار عامة عن البورصة والذهب
• العربية والإنجليزية، ومظهر فاتح وداكن، وتصميم جديد بالرمادي والبنفسجي
• بدون حساب، وبياناتك تبقى على هاتفك

مؤشر تريد أداة للتعلم ودعم القرار وليست نصيحة استثمارية عامة، ولا تنفذ أي أوامر. الأسعار متأخرة حتى 15 دقيقة: تحقق دائمًا من السعر الحالي وإفصاحات اليوم قبل التداول. يعرض التطبيق إعلانًا صغيرًا واحدًا في الأعلى، وقائمة متابعتك ومحفظتك تبقى على هاتفك.
```

**Graphics** (in `mobile/play/store/`)

| Field | File |
|---|---|
| App icon (512 × 512) | `icon-512.png` |
| Feature graphic (1024 × 500) | `feature-graphic-1024x500.png` |
| Phone screenshots (2 to 8) | `phone-1-analyze-COMI.png`, `phone-2-analyze-ETEL.png`, `phone-3-watchlist.png`, `phone-4-gold-silver.png` |
| Arabic phone screenshots (Arabic listing) | `ar-phone-1-analyze-COMI.png`, `ar-phone-2-analyze-ETEL.png`, `ar-phone-3-watchlist.png`, `ar-phone-4-gold-silver.png` |

To redo the icon and banner after changing `app/packaging/icon.png`: `python mobile/play/make_store_art.py`.

## Release checks (checked on the 2.3.2 bundle; 3.0 adds the ad banner)

- Target API level **36** (Android 16), which Google requires for new apps and updates since 31 August 2026. Minimum Android 7.0 (API 24).
- Version code from the version number: 3.0.0 → `3000000`. Each release must be higher than the last one uploaded.
- Native libraries aligned for 16 KB memory pages.
- No trial or unlock code in any version from 3.0, the Android app included (Google Play's payments policy doesn't allow unlocking features with codes sold outside Play).
- Permissions: Internet, notifications, the ones WorkManager adds for the daily alert check, and the advertising ID that Google's ad library adds (from 3.0).
- Ads: one AdMob banner at the top, outside the page, with the consent message for the EEA, UK and Switzerland. Built with Mo'ashir Trade's own AdMob app and banner IDs; the debug test APK always shows Google's test ads.
- No Android file on GitHub releases: the `.aab` is only a 7-day build artifact (from 3.0).

## 6. Test, then publish

New personal developer accounts must run a **closed test with at least 12 testers for 14 days in a row** before Google allows a public (production) release.

1. **Internal testing** (Test and release › Testing › Internal testing):
   - **Testers** tab › **Create email list**, name it "Me", add your own Gmail, save, tick it.
   - **Releases** tab › **Create new release**. Accept **Play App Signing** when asked (Google keeps the final signing key; you keep the upload key).
   - Upload `Moashir-Trade-3.0.0-play.aab`. Release name: `3.0`. Release notes (en-US): `First release: EGX signals tailored to your risk profile, a Home dashboard for your level, a budget planner, Sharia-compliant stocks, gold and silver with gold funds, alerts, and a market calendar with news on your stocks.` Arabic (ar): `الإصدار الأول: إشارات البورصة المصرية حسب ملف المخاطرة، ولوحة رئيسية حسب مستواك، ومخطط ميزانية، والأسهم المتوافقة مع الشريعة، والذهب والفضة مع صناديق الذهب، والتنبيهات، وتقويم السوق مع أخبار أسهمك.`
   - **Next › Save and publish**. Open the **Copy link** on the Testers tab on your phone, accept, and install. Check that the app opens, the consent message shows if you're in Europe, and the banner appears (an empty strip is normal for the first hour of a new ad unit). Don't tap your own ad.
2. **Closed testing** (Test and release › Testing › Closed testing › the "Alpha" track, or **Create track**):
   - **Countries / regions**: add Egypt (and any others you want).
   - **Testers**: **Create email list** "Closed testers" with at least **12** Gmail addresses, tick it, and set a **Feedback URL or email address** (your email).
   - **Create new release** › **Add from library** › pick the 3.0 bundle › same release notes › **Save and publish**. Google reviews the first closed release, usually within a few days.
   - Send the testers the **Join on the web** link. Each one must open it, accept, and install from Play. Keep at least 12 of them opted in for **14 days in a row**; ask them to open the app a few times and send feedback, since Google asks about it.
3. **Production**, after the 14 days:
   - **Dashboard › Apply for production**. Google asks how you recruited testers, what feedback you got and what you changed, and how you know the app is ready. Answer from the test (for example: friends and colleagues who invest on EGX; feedback on wording and phone layout; fixes in 3.0).
   - After Google approves (usually within 7 days), open **Production › Countries / regions** and add Egypt and any others, then **Create new release › Add from library** › 3.0 › **Save** › **Send for review** (Publishing overview). Review usually takes from a few hours to a few days.

Testers who installed an older GitHub `.apk` must **uninstall it first**: the Play version is signed with a different key, so Android won't install it over the test build.

## 7. Each new version

Publish the release on GitHub as usual. The build makes a new `-play.aab` signed with your key and with a higher version code, as an artifact of that Actions run (not on the release). Download it, then in Play Console create a new release on the same track and upload it.

**4.1.0** (version code 4010000). Release notes, each under 500 characters:
- en-GB: `4.1: your portfolio fits the phone screen and holdings can be edited. Every signal shows the points behind it. Better Arabic: opens in your phone's language, Arabic company names, dates and amounts in the right order. Large text fits. You are told if notifications are off. The Back button closes what is open, pages start at the top, and news is only about your companies.`
- ar: `4.1: المحفظة تناسب شاشة الهاتف ويمكن تعديل ما تملكه. كل إشارة تعرض النقاط وراءها. عربية أفضل: يفتح بلغة هاتفك، وأسماء الشركات بالعربية، والتواريخ والمبالغ بالترتيب الصحيح. الخط الكبير يناسب الشاشة. يخبرك إن كانت الإشعارات متوقفة. زر الرجوع يغلق المفتوح أولًا، والصفحات تبدأ من أعلاها، والأخبار عن شركاتك فقط.`

**4.0.0, third upload** (version code 4000002): fixes wrong signals that could appear while other stocks were being rated. Release notes:
- en-GB: `Fixes a rare wrong signal while the app was rating several stocks at once. The list picker on the Watchlist now matches the buttons beside it.`
- ar: `إصلاح إشارة خاطئة نادرة كانت قد تظهر أثناء تقييم عدة أسهم في وقت واحد. واختيار القائمة في صفحة المتابعة أصبح بنفس شكل الأزرار المجاورة.`

**4.0.0, second upload** (version code 4000001): phone only, fixes a crash at start-up. Release notes:
- en-US: `Fixes a crash when you opened the app after its daily alert check had run in the background.`
- ar: `إصلاح توقف التطبيق عند فتحه بعد أن يعمل فحص التنبيهات اليومي في الخلفية.`

**4.0.0** (version code 4000000). Release notes, each under 500 characters:
- en-US: `4.0: easier to start (welcome tour, Rookie or Pro, sample data), find stocks by Arabic or English name, several watchlists, a plain-words reason for each signal and its track record, Plan this trade with a practice portfolio, share a chart picture, quiet hours and a daily summary, more tools for short sellers, compare stocks on one chart, dividends per holding, WhatsApp feedback and a 1x1 EGX30 widget.`
- ar: `4.0: بداية أسهل (جولة ترحيب، مبتدئ أو محترف، بيانات تجريبية)، البحث عن الأسهم بالاسم عربي أو إنجليزي، عدة قوائم متابعة، سبب بسيط لكل إشارة وسجل أدائها، خطط لهذه الصفقة مع محفظة تجريبية، مشاركة صورة الرسم، ساعات هدوء وملخص يومي، أدوات أكثر للبيع على المكشوف، مقارنة الأسهم على رسم واحد، التوزيعات لكل سهم، ملاحظاتك على واتساب، وأداة EGX30 صغيرة.`

4.0 adds a second Home screen widget (EGX30, 1x1), turns on Android Auto Backup, and points the build at an NDK for native debug symbols (the build log says whether they made it into the bundle).

**3.2.0** (version code 3020000). Release notes, each under 500 characters:
- en-US: `3.2: short selling on the EGX: a Short badge on the 80 stocks you can sell short, a Screener filter, an "If you short" plan with margin-call prices, and shorts in your Portfolio with alerts. New: trade journal with your win rate, compare 2 to 4 stocks, sector heatmap, backup file, and a Watchlist signals widget for your Home screen. The user guide opens in your language.`
- ar: `3.2: البيع على المكشوف في البورصة المصرية: علامة على الأسهم الثمانين المسموح بها، وفلتر في الفلتر، وخطة "لو بعت على المكشوف" بأسعار طلب الهامش، ومراكز المكشوف في محفظتك مع التنبيهات. جديد: سجل الصفقات ونسبة نجاحك، مقارنة من 2 إلى 4 أسهم، خريطة القطاعات، ملف نسخة احتياطية، وأداة إشارات قائمة المتابعة على الشاشة الرئيسية. دليل الاستخدام يفتح بلغتك.`

3.2 adds native debug symbols to the bundle (Play's "no debug symbols" warning) and the Play In-App Review library.
**3.1.0** (version code 3010000). Release notes, each under 500 characters:
- en-US: `3.1: chart patterns (head and shoulders, double and triple tops and bottoms, triangles) found for you in steps 10 and 11. Import CSV, Save to Excel and Save as PDF now work on the phone. Pull the page down to refresh prices. A link to the new website on the About page. A smaller, faster app.`
- ar: `3.1: النماذج الفنية (الرأس والكتفين، القمم والقيعان المزدوجة والثلاثية، والمثلثات) تُكتشف لك في الخطوتين 10 و11. استيراد CSV والحفظ إلى Excel والحفظ PDF تعمل الآن على الهاتف. اسحب الصفحة لأسفل لتحديث الأسعار. رابط الموقع الجديد في صفحة حول. تطبيق أصغر وأسرع.`

3.1 turns on R8 code shrinking (Google's "DEX code optimisation" warning). The mapping file goes inside the bundle, so Play needs no separate upload.
