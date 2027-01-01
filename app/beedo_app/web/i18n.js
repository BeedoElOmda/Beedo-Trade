/* Arabic interface. Every piece of text shown on screen is looked up here by its exact English wording;
   text with no entry stays in English. Sentences built from live numbers are matched by AR_RULES.
   Company names, stock codes and source names (TradingView, Yahoo Finance) stay in English on purpose. */
"use strict";
const AR = {
  "Markets": "الأسواق", "My money": "أموالي", "Info": "معلومات", "More": "المزيد", "Today": "اليوم", "Key numbers": "الأرقام الأساسية",
  "Your level changes what Home shows and how much it explains": "مستواك يغيّر ما تعرضه الرئيسية ومقدار الشرح",
  "Design:": "التصميم:",
  "a Today strip and side-by-side Portfolio and Watchlist on Home, the signal first on Analyze, arrows beside the colours, a grouped menu with the market status, and five tabs at the bottom on the phone.": "شريط اليوم والمحفظة وقائمة المتابعة جنبًا إلى جنب في الرئيسية، والإشارة أولًا في التحليل، وأسهم بجانب الألوان، وقائمة مجمّعة مع حالة السوق، وخمسة تبويبات أسفل شاشة الهاتف.",
  "Calendar reminders:": "تذكيرات التقويم:", "Past rate decisions:": "قرارات الفائدة السابقة:", "Readable dates:": "تواريخ أوضح:",
  "press the bell on a date, or remind me of every CBE and US Fed rate decision: a reminder comes the day before and on the day.": "اضغط الجرس على أي موعد، أو فعّل التذكير بكل قرار فائدة من البنك المركزي المصري والفيدرالي الأمريكي: تصلك التذكرة قبله بيوم وفي يومه.",
  "the Calendar shows each CBE and US Fed decision of 2025 and 2026 (cut, hold or hike) and the rate after it, with the source.": "يعرض التقويم كل قرار للبنك المركزي المصري والفيدرالي الأمريكي في 2025 و2026 (خفض أو تثبيت أو رفع) والسعر بعده، مع المصدر.",
  "dates read 11 Dec 2026, in Arabic too, and indicator 13 shows Company quality on its own line under Fundamentals.": "تظهر التواريخ بصيغة 11 ديسمبر 2026، ويعرض المؤشر 13 جودة الشركة في سطر مستقل تحت التحليل الأساسي.",
  /* 3.0: calendar reminders and past rate decisions */
  "Remind me of every CBE and US Fed rate decision": "ذكّرني بكل قرار فائدة من البنك المركزي المصري والفيدرالي الأمريكي",
  "A reminder comes the day before and on the day: a notification on the phone, and an alert in the app on the computer. Press the bell on any date to be reminded of just that one.": "تصلك التذكرة قبل الموعد بيوم وفي يومه: إشعار على الهاتف، وتنبيه داخل التطبيق على الكمبيوتر. اضغط الجرس على أي موعد لتُذكَّر به وحده.",
  "Past rate decisions": "قرارات الفائدة السابقة", "Central Bank of Egypt": "البنك المركزي المصري", "US Fed": "الفيدرالي الأمريكي",
  "Date": "التاريخ", "Decision": "القرار", "Rate after": "السعر بعده",
  // menu and common buttons
  "Mo'ashir Trade": "مؤشر تريد",
  "Analyze": "تحليل", "Watchlist": "قائمة المتابعة", "Portfolio": "المحفظة", "Gold & Silver": "الذهب والفضة", "Screener": "فرز الأسهم", "Headlines from Google News. Tap one to read it on the publisher's site. Mo'ashir Trade doesn't check or endorse the news.": "العناوين من أخبار Google. اضغط على أي عنوان لقراءته في موقع الناشر. مؤشر تريد لا يراجع الأخبار ولا يتبناها.", "Interest-rate decisions and Egypt's debt repayments that move the EGX, the pound and gold, with the latest headlines.": "قرارات الفائدة ومواعيد سداد ديون مصر التي تحرّك البورصة المصرية والجنيه والذهب، مع آخر العناوين.", "Signals in the 3 days before or after a rate decision carry more risk: prices can swing sharply. Dates come from the Federal Reserve and the Central Bank of Egypt; bond repayments are Egypt's listed Eurobonds and can change if a bond is bought back early.": "الإشارات خلال 3 أيام قبل قرار الفائدة أو بعده تحمل مخاطرة أعلى لأن الأسعار قد تتحرك بقوة. المواعيد من الاحتياطي الفيدرالي والبنك المركزي المصري، ومواعيد السداد هي سندات مصر الدولية المدرجة وقد تتغير إذا اشترت مصر سندًا قبل موعده.", "Calendar": "التقويم", "Calendar & News": "التقويم والأخبار", "Coming up": "المواعيد القادمة", "News": "الأخبار", "EGX": "البورصة المصرية", "About": "عن البرنامج",
  "EGX technical analysis": "التحليل الفني للبورصة المصرية", "User guide": "دليل المستخدم", "Open the user guide": "فتح دليل المستخدم", "Privacy choices": "خيارات الخصوصية", "What's new in 3.2": "الجديد في 3.2", "Added in 3.1": "أضيف في 3.1", "Trade journal": "سجل الصفقات", "Write down each trade and why you made it. When you close it, add the exit price: the app then shows how often you win, your average gain and loss, and which signals worked best for you.": "سجّل كل صفقة وسبب دخولها. عند إغلاقها أضف سعر الخروج: يعرض التطبيق بعدها نسبة صفقاتك الرابحة ومتوسط ربحك وخسارتك وأي الإشارات نجحت معك أكثر.", "Entry price": "سعر الدخول", "Exit price": "سعر الخروج", "Signal at entry": "الإشارة عند الدخول", "Not noted": "غير مسجلة", "Why": "السبب", "Add trade": "أضف صفقة", "Opened": "تاريخ الفتح", "Exit": "الخروج", "No trades yet.": "لا توجد صفقات بعد.", "Compare stocks": "قارن الأسهم", "Two to four stocks side by side: price, signal, score, company quality and the main ratios.": "من سهمين إلى أربعة جنبًا إلى جنب: السعر والإشارة والنقاط وجودة الشركة وأهم النسب.", "Codes": "الرموز", "Compare": "قارن", "Or keep a backup file: it also holds your trade journal. Load it on any PC or phone to restore everything.": "أو احتفظ بملف نسخة احتياطية: يضم سجل صفقاتك أيضًا. افتحه على أي كمبيوتر أو هاتف لاستعادة كل شيء.", "Save backup file": "احفظ ملف النسخة الاحتياطية", "Load backup file": "افتح ملف النسخة الاحتياطية", "Neutral": "محايد", "If you short": "إن بعت على المكشوف", "Can be sold short only": "القابلة للبيع على المكشوف فقط", "Type": "النوع", "Owned": "مملوك", "Sold short": "مباع على المكشوف",
  "Special thanks to": "شكر خاص إلى", "Dr. Ahmed El Otefy": "د. احمد العطيفي", "Score": "النقاط", "Alert at score (5 or -5)": "تنبيه عند النقاط (5 أو -5)", "Weekly candles:": "الشموع الأسبوعية:",
  "The daily and weekly signals disagree: be careful.": "الإشارة اليومية والأسبوعية مختلفتان: توخَّ الحذر.",
  "Enter a price or a score to be alerted at": "أدخل سعرًا أو نقاطًا للتنبيه عندها",
  "Copy your settings to another device": "انقل إعداداتك إلى جهاز آخر", "Show my code": "اعرض الرمز", "Apply pasted code": "طبّق الرمز الملصق",
  "Your watchlist, alerts, portfolio, level, budget, moving averages and ticked indicators as one code. Press \"Show my code\", copy it, paste it into this box on your other PC or phone, and press \"Apply pasted code\".": "قائمة المتابعة والتنبيهات والمحفظة والمستوى والميزانية والمتوسطات المتحركة والمؤشرات المحددة في رمز واحد. اضغط «اعرض الرمز» وانسخه، ثم الصقه في هذا المربع على جهازك الآخر واضغط «طبّق الرمز الملصق».",
  "Code copied": "تم نسخ الرمز", "Code ready: copy it from the box": "الرمز جاهز: انسخه من المربع", "That code isn't valid": "هذا الرمز غير صالح", "Settings applied": "تم تطبيق الإعدادات",
  "Theme: Dark": "المظهر: داكن", "Theme: Light": "المظهر: فاتح", "Theme: System": "المظهر: حسب النظام",
  "USD / EGP": "الدولار / الجنيه", "Import CSV": "استيراد CSV", "Save as PDF": "حفظ PDF", "Export to Excel": "تصدير إلى Excel",
  "Refresh": "تحديث", "Add": "إضافة", "Scan all": "فحص الكل", "Scanning…": "جارٍ الفحص…", "Check now": "افحص الآن",
  "Check for updates": "البحث عن تحديثات", "Report a problem": "الإبلاغ عن مشكلة", "You have the latest version": "لديك أحدث إصدار",
  "Saved. Open the file with Excel.": "تم الحفظ. افتح الملف ببرنامج Excel.", "Nothing to export yet": "لا يوجد ما يمكن تصديره بعد",
  "Enter an EGX code such as COMI": "أدخل رمز سهم مثل COMI", "Add a stock first": "أضف سهمًا أولًا",
  "EGX code, e.g. COMI": "رمز السهم، مثل COMI", "Add EGX code": "أضف رمز سهم",

  // signal ladder
  "Confirm Buy": "تأكيد شراء", "First Buy": "شراء أولي", "Alarm Buy": "تنبيه شراء", "Hold": "انتظار",
  "Alarm Sell": "تنبيه بيع", "First Sell": "بيع أولي", "Confirm Sell": "تأكيد بيع",
  "trend, moving averages, RSI and volume all agree upward": "الاتجاه والمتوسطات المتحركة ومؤشر RSI وحجم التداول تتفق كلها على الصعود",
  "an uptrend is starting but isn't confirmed yet": "اتجاه صاعد يبدأ لكنه لم يتأكد بعد",
  "early signs of a turn upward only": "إشارات مبكرة فقط على تحول نحو الصعود",
  "no clear signal": "لا توجد إشارة واضحة",
  "early signs of a turn downward only": "إشارات مبكرة فقط على تحول نحو الهبوط",
  "a downtrend is starting": "اتجاه هابط يبدأ",
  "trend, moving averages, RSI and volume all agree downward": "الاتجاه والمتوسطات المتحركة ومؤشر RSI وحجم التداول تتفق كلها على الهبوط",
  "trend and moving averages are still down": "الاتجاه والمتوسطات المتحركة ما زالت هابطة",
  "trend and moving averages are still up": "الاتجاه والمتوسطات المتحركة ما زالت صاعدة",
  "price is pressing against resistance": "السعر يضغط على مستوى المقاومة",
  "the market is moving sideways: wait for a breakout": "السوق يتحرك عرضيًا: انتظر الاختراق",
  "Industry health": "صحة القطاعات", "Industry": "النشاط", "Stocks": "الأسهم", "Above 50-day": "أعلى من متوسط 50", "Above 200-day": "أعلى من متوسط 200",
  "Up / down today": "صاعد / هابط اليوم", "Avg change": "متوسط التغير", "Health": "الحالة", "Too few stocks": "أسهم قليلة", "No industry data.": "لا توجد بيانات للقطاعات.",
  "Healthy": "قوي", "Mixed": "متذبذب", "All indicators counted": "كل المؤشرات محسوبة",
  "Each indicator lands on one rung of the ladder. Untick an indicator to leave it out of the signal; \"Untick →\" shows what that would do today.": "كل مؤشر يقع على درجة من سلّم الإشارات. ألغِ تحديد أي مؤشر لاستبعاده من الإشارة؛ ويوضح «إلغاء ←» ما سيحدث للإشارة اليوم.",
  "Count this indicator in the signal": "احسب هذا المؤشر في الإشارة", "Switched off: not counted in the signal.": "مستبعَد: لا يُحسب في الإشارة.",
  "Healthy: at least 60% of the industry's stocks are above both their 50-day and 200-day averages. Weak: 40% or fewer above both. Industries with fewer than 3 stocks get no label. TradingView, end of day.": "قوي: 60% على الأقل من أسهم النشاط أعلى من متوسطي 50 و200 يوم. ضعيف: 40% أو أقل. الأنشطة التي بها أقل من 3 أسهم بلا تصنيف. المصدر TradingView، نهاية اليوم.",
  "MACD 12 / 26 / 9": "MACD 12 / 26 / 9", "line, signal and histogram": "الخط والإشارة والأعمدة",
  "Moving averages (fast / mid / slow)": "المتوسطات المتحركة (سريع / متوسط / بطيء)", "Apply": "تطبيق", "Default 5 / 9 / 18": "الافتراضي 5 / 9 / 18", "What the signal would become": "ما ستصبح عليه الإشارة",
  "Fast moving average": "المتوسط السريع", "Mid moving average": "المتوسط الأوسط", "Slow moving average": "المتوسط البطيء", "Chart range": "مدة الرسم",
  "Fast, mid and slow moving averages. They draw the chart lines and give the signals: fast x mid = Alarm, fast x slow = First, mid x slow = Confirm.": "المتوسطات المتحركة السريع والأوسط والبطيء. تُرسم على الشارت وتعطي الإشارات: السريع × الأوسط = تنبيه، السريع × البطيء = أولي، الأوسط × البطيء = تأكيد.",
  "Moving averages must be three whole numbers, fast < mid < slow, between 2 and 250.": "يجب أن تكون المتوسطات ثلاثة أعداد صحيحة، السريع < الأوسط < البطيء، بين 2 و250.",
  "Healthy: EGX30 above its 50- and 200-day averages and most stocks above their 50-day average. Weak: the opposite. TradingView, end of day.": "قوي: مؤشر EGX30 أعلى من متوسطي 50 و200 يوم ومعظم الأسهم أعلى من متوسط 50 يومًا. ضعيف: العكس. المصدر TradingView، نهاية اليوم.",
  "buy and sell evidence balance out": "دلائل الشراء والبيع متعادلة",

  // what to do
  "What to do": "ماذا تفعل", "Cash holder": "صاحب السيولة", "Shareholder": "حامل السهم",
  "Buy the full position.": "اشترِ الكمية كاملة.", "Hold, or add on pullbacks.": "احتفظ، أو زِد عند التراجعات.",
  "Buy part of the position (e.g. half). Add the rest on Confirm Buy.": "اشترِ جزءًا من الكمية (النصف مثلًا) وأكمل الباقي عند تأكيد الشراء.",
  "Hold.": "احتفظ.", "Get ready, but don't buy yet. Wait for First Buy.": "استعد، لكن لا تشترِ بعد. انتظر إشارة الشراء الأولي.",
  "Stay in cash and wait for a clear signal.": "ابقَ في السيولة وانتظر إشارة واضحة.",
  "Hold. In a sideways market, reduce or step out.": "احتفظ. في السوق العرضي خفّف أو اخرج.",
  "Stay out.": "ابقَ خارج السهم.", "Get ready to sell: tighten your stop.": "استعد للبيع: قرّب وقف الخسارة.",
  "Sell part of the position (reduce).": "بِع جزءًا من الكمية (تخفيف).", "Sell.": "بِع.",

  // analyze page
  "Analyze an EGX stock": "حلّل سهمًا في البورصة المصرية",
  "Type a 4-letter code, or pick one below. You get the signal, the actions for your position, the chart, and the technical and fundamental analysis.": "اكتب رمز السهم أو اختر من الأسماء أدناه. ستحصل على الإشارة، وما يجب فعله، والرسم البياني، والتحليل الفني والأساسي.",
  "Volume": "حجم التداول", "Support": "الدعم", "Resistance": "المقاومة", "vs 20-day average": "مقارنة بمتوسط 20 يومًا",
  "none below": "لا يوجد دعم أدنى", "none above": "لا توجد مقاومة أعلى",
  "Combined view: company + chart": "الرؤية المجمّعة: الشركة + الرسم البياني",
  "Key figures": "أهم الأرقام", "Chart": "الرسم البياني", "Daily": "يومي", "Weekly": "أسبوعي",
  "Support / resistance": "الدعم / المقاومة", "Swing points": "القمم والقيعان",
  "Company rating": "تقييم الشركة", "Technical and fundamental analysis": "التحليل الفني والأساسي", "MACD (12 / 26 / 9)": "مؤشر MACD (12 / 26 / 9)", "Fundamentals (company quality)": "التحليل الأساسي (جودة الشركة)", "Fundamentals": "التحليل الأساسي",
  "Not rated: too few reported figures for this company": "غير مقيَّمة: أرقام الشركة المعلنة قليلة",
  "Not counted. Rely on the technical indicators and keep positions small.": "لا تُحسب. اعتمد على المؤشرات الفنية وأبقِ المراكز صغيرة.",
  "From the company's reported figures (P/E, P/B, return on equity, margin, debt, growth, dividend). A Strong company adds +1 to the score, a Weak one -1. See Key figures and the scorecard.":
    "من أرقام الشركة المعلنة (مكرر الربحية، مضاعف القيمة الدفترية، العائد على حقوق الملكية، الهامش، الديون، النمو، التوزيعات). الشركة القوية تضيف +1 إلى النقاط، والضعيفة -1. راجع الأرقام الرئيسية وبطاقة التقييم.", "Each indicator lands on one rung of the ladder": "كل مؤشر يقع على درجة من سلّم الإشارات",
  "What would change the signal": "ما الذي يغيّر الإشارة", "Upward": "صعودًا", "Downward": "هبوطًا",
  "Already fully bullish": "الإشارة صاعدة بالكامل", "Already fully bearish": "الإشارة هابطة بالكامل",
  "Trade plan": "خطة الصفقة", "Cash (EGP)": "السيولة (جنيه)", "Max risk per trade (%)": "أقصى مخاطرة للصفقة (%)",
  "Entry (last close)": "الدخول (آخر إغلاق)", "Stop (below support)": "وقف الخسارة (تحت الدعم)", "Risk per share": "المخاطرة للسهم", "Risk per gram": "المخاطرة للجرام",
  "Target (2R)": "الهدف (ضعف المخاطرة)", "First resistance": "أول مقاومة", "Shares": "عدد الأسهم", "Grams": "عدد الجرامات", "Cost": "التكلفة", "Loss if stopped": "الخسارة عند الوقف",
  "The signal isn't a First or Confirm Buy: treat this as a plan to have ready, not a trade for today.": "الإشارة ليست شراء أوليًا ولا تأكيد شراء: اعتبر هذه خطة جاهزة، لا صفقة لليوم.",
  "Learning and decision-support tool for technical analysis. Not investment advice. Free data can be delayed: check the live price and the day's EGX disclosures before trading.": "أداة للتعلّم ودعم القرار في التحليل الفني. ليست نصيحة استثمارية. البيانات المجانية قد تكون متأخرة: راجع السعر اللحظي وإفصاحات البورصة قبل التداول.",
  "Standard rules on the last 12 months of reported results (TradingView). Each figure is compared with similar companies. Not part of the technical signal.": "قواعد قياسية على نتائج آخر 12 شهرًا (TradingView). كل رقم يُقارن بالشركات المشابهة. ليست جزءًا من الإشارة الفنية.",

  // checklist step names
  "Historical support & resistance": "الدعم والمقاومة التاريخيان", "Recent support & resistance": "الدعم والمقاومة الحديثان", "Price location": "موقع السعر",
  "Trend": "الاتجاه", "Reversal candles": "الشموع الانعكاسية", "RSI (14)": "مؤشر RSI (14)",
  "Price gaps": "الفجوات السعرية", "Reversal patterns": "النماذج الانعكاسية", "Continuation patterns": "النماذج الاستمرارية",
  "Judged on the chart; not scored automatically.": "تُقيَّم على الرسم البياني ولا تُحسب آليًا.",

  // key figures
  "Valuation": "التقييم", "Profitability": "الربحية", "Financial health": "السلامة المالية", "Growth & size": "النمو والحجم", "Price & risk": "السعر والمخاطرة",
  "Market cap": "القيمة السوقية", "EPS (12 m)": "ربحية السهم (12 شهرًا)", "Dividend yield": "عائد التوزيعات", "Return on equity": "العائد على حقوق الملكية",
  "Return on assets": "العائد على الأصول", "Gross margin": "هامش مجمل الربح", "Operating margin": "هامش التشغيل", "Net margin": "هامش صافي الربح",
  "Debt / equity": "الديون / حقوق الملكية", "Current ratio": "نسبة التداول", "Total debt": "إجمالي الديون", "Free cash flow": "التدفق النقدي الحر",
  "Revenue (12 m)": "الإيرادات (12 شهرًا)", "Net income": "صافي الربح", "Revenue growth": "نمو الإيرادات", "EPS growth": "نمو ربحية السهم",
  "Performance 1 M": "الأداء خلال شهر", "Performance 3 M": "الأداء خلال 3 أشهر", "Year to date": "منذ بداية العام", "Performance 1 Y": "الأداء خلال سنة",
  "Beta (1 Y)": "بيتا (سنة)", "Volatility (month)": "التذبذب (شهر)", "Avg volume (30 d)": "متوسط التداول (30 يومًا)", "52-week range": "نطاق 52 أسبوعًا",
  "Last 12 months of reported results · TradingView": "نتائج آخر 12 شهرًا · TradingView",

  // company rating
  "Strong": "قوية", "Fair": "متوسطة", "Weak": "ضعيفة", "Good": "جيد", "Poor": "ضعيف", "No data": "لا بيانات", "Not enough data": "بيانات غير كافية", "Not rated": "غير مقيَّمة", "Metal": "معدن",
  "P/E (valuation)": "مضاعف الربحية (التقييم)", "P/B (price vs book value)": "السعر إلى القيمة الدفترية", "Net profit margin": "هامش صافي الربح",
  "Debt to equity": "الديون إلى حقوق الملكية", "Earnings growth (yearly)": "نمو الأرباح (سنوي)", "Revenue growth (yearly)": "نمو الإيرادات (سنوي)",
  "Best setup": "أفضل فرصة", "Watch": "راقب", "Wait": "انتظر", "Acceptable": "مقبول", "No edge": "لا أفضلية", "Stay out": "ابقَ خارجًا", "Speculative": "مضاربة", "Avoid": "تجنّب", "No rating": "بلا تقييم",
  "Best setup: a strong company with a buy signal.": "أفضل فرصة: شركة قوية مع إشارة شراء.",
  "Strong company, but no buy signal yet: put it on your watchlist and wait.": "شركة قوية لكن بلا إشارة شراء بعد: ضعها في قائمة المتابعة وانتظر.",
  "Strong company in a falling trend: wait for the chart to turn before buying.": "شركة قوية في اتجاه هابط: انتظر تحوّل الرسم البياني قبل الشراء.",
  "Acceptable: a fair company with a buy signal. Consider a smaller position.": "مقبول: شركة متوسطة مع إشارة شراء. فكّر في كمية أصغر.",
  "Fair company with no clear signal: no edge right now.": "شركة متوسطة بلا إشارة واضحة: لا أفضلية الآن.",
  "Fair company in a falling trend: stay out for now.": "شركة متوسطة في اتجاه هابط: ابقَ خارجًا حاليًا.",
  "Speculative: the chart says buy but the business is weak. Use a small size, or skip it.": "مضاربة: الرسم البياني يقول اشترِ لكن الشركة ضعيفة. استخدم كمية صغيرة أو تجاوزها.",
  "Avoid: a weak business without a buy signal.": "تجنّب: شركة ضعيفة بلا إشارة شراء.",
  "No fundamentals rating: rely on the technical signal, and keep positions small.": "لا يوجد تقييم مالي: اعتمد على الإشارة الفنية واجعل الكميات صغيرة.",

  // tables
  "Stock": "السهم", "Close": "الإغلاق", "Signal": "الإشارة", "Company": "الشركة", "Debt/Eq.": "الديون/الملكية", "Div. yield": "عائد التوزيعات",
  "Mkt cap": "القيمة السوقية", "View": "الرؤية", "Quantity": "الكمية", "Buy price": "سعر الشراء", "Value": "القيمة", "Profit / loss": "الربح / الخسارة", "Return": "العائد",
  "Press \"Scan all\" to check every stock on your list.": "اضغط «فحص الكل» لفحص كل الأسهم في قائمتك.",

  // alerts
  "Alerts": "التنبيهات", "Code": "الرمز", "Alert at or above (EGP)": "نبّهني عند السعر أو أعلى (جنيه)", "Alert at or below (EGP)": "نبّهني عند السعر أو أدنى (جنيه)", "Add alert": "إضافة تنبيه",
  "Checked when the app starts and every 15 minutes while it is open, against the latest daily close. You are also told when the signal of a stock on your watchlist or in your portfolio changes. Alerts are information, not orders.": "تُفحص عند فتح البرنامج وكل 15 دقيقة أثناء تشغيله، على آخر إغلاق يومي. ستُبلَّغ أيضًا عند تغيّر إشارة أي سهم في قائمة المتابعة أو المحفظة. التنبيهات معلومات وليست أوامر.",
  "No alerts right now": "لا توجد تنبيهات الآن", "Enter a price to be alerted at": "أدخل السعر الذي تريد التنبيه عنده",

  // portfolio
  "What you own, what it is worth at the last close, and what the signal says a shareholder should do.": "ما تملكه، وقيمته عند آخر إغلاق، وما تقوله الإشارة لحامل السهم.",
  "Average buy price (EGP)": "متوسط سعر الشراء (جنيه)", "Add holding": "إضافة", "at the last close": "عند آخر إغلاق", "Loading prices…": "جارٍ تحميل الأسعار…",
  "Add what you own above. Use GOLD or SILVER with a quantity in grams for metals.": "أضف ما تملكه أعلاه. للمعادن استخدم GOLD أو SILVER مع الكمية بالجرام.",
  "Your holdings are saved only on this device, in its own small database. Values use the last daily close, which can be delayed. Not investment advice.": "ممتلكاتك محفوظة على هذا الجهاز فقط، في قاعدة بيانات صغيرة خاصة به. القيم محسوبة على آخر إغلاق يومي وقد يكون متأخرًا. ليست نصيحة استثمارية.",
  "Enter the quantity and the price you paid": "أدخل الكمية وسعر الشراء",

  // time machine
  "Time machine": "آلة الزمن", "Run time machine": "تشغيل آلة الزمن", "Target first": "الهدف أولًا", "Stop first": "وقف الخسارة أولًا", "Neither": "لا هذا ولا ذاك", "Average R": "متوسط R",
  "Time machine failed": "تعذّر تشغيل آلة الزمن",
  "How often would the trade plan above reach its target before its stop? It replays the next 20 trading days 10,000 times from this stock's own daily moves of the past two years, and checks the same plan on past days that had the same signal. A simulation, not a prediction.": "كم مرة تصل خطة التداول أعلاه إلى الهدف قبل وقف الخسارة؟ تعيد آلة الزمن تشغيل أيام التداول العشرين القادمة 10,000 مرة من حركات السهم اليومية خلال العامين الماضيين، وتختبر نفس الخطة في الأيام السابقة التي ظهرت فيها نفس الإشارة. هذه محاكاة وليست توقعًا.",
  // back-test
  "Back-test": "الاختبار التاريخي", "Run back-test": "تشغيل الاختبار التاريخي", "Running…": "جارٍ التشغيل…",
  "Replays the checklist day by day over the past two years. It buys at the close on a First or Confirm Buy and sells at the close on a First or Confirm Sell. Fees and taxes are not counted. Past results do not predict future results.": "يعيد تطبيق قائمة المؤشرات يومًا بيوم على العامين الماضيين: يشتري عند الإغلاق مع إشارة شراء أولي أو تأكيد شراء، ويبيع عند الإغلاق مع إشارة بيع أولي أو تأكيد بيع. لا تُحسب العمولات والضرائب. نتائج الماضي لا تتنبأ بالمستقبل.",
  "Signal method": "منهج الإشارات", "following the signals": "باتباع الإشارات", "Buy and hold": "الشراء والاحتفاظ", "bought on the first day": "شراء من أول يوم",
  "Trades": "الصفقات", "Winners": "الرابحة", "trades in profit": "صفقات رابحة", "Bought": "تاريخ الشراء", "Sold": "تاريخ البيع", "Price": "السعر", "Result": "النتيجة", "Still open": "ما زالت مفتوحة",
  "The method gave no First or Confirm Buy in this period, so it stayed in cash.": "لم يعطِ المنهج إشارة شراء أولي أو تأكيد شراء في هذه الفترة، فبقي في السيولة.",

  // gold & silver
  "International prices in Egyptian pounds, with the technical analysis applied to each metal.": "الأسعار العالمية بالجنيه المصري، مع تطبيق التحليل الفني على كل معدن.",
  "Gold": "الذهب", "Silver": "الفضة", "Market": "السوق", "24k, per gram": "عيار 24، للجرام", "999, per gram": "999، للجرام", "Per ounce": "للأوقية",
  "Change today (USD)": "تغيّر اليوم (دولار)", "1 year (USD)": "سنة (دولار)", "52-week range (USD/oz)": "نطاق 52 أسبوعًا (دولار/أوقية)",
  "US dollar, official rate": "الدولار الأمريكي، السعر الرسمي", "Gold / silver ratio": "نسبة الذهب إلى الفضة",
  "Add to watchlist": "أضف إلى قائمة المتابعة",
  "How many ounces of silver one ounce of gold buys. Above about 80, silver is cheap compared with gold; below about 50, gold is.": "عدد أوقيات الفضة التي تشتريها أوقية ذهب واحدة. فوق 80 تقريبًا تكون الفضة رخيصة مقارنة بالذهب، وتحت 50 تقريبًا يكون الذهب هو الأرخص.",

  // screener
  "Find strong companies that technical and fundamental analysis say are in a buy zone, across the whole Egyptian Exchange.": "ابحث في كل البورصة المصرية عن شركات قوية يقول التحليل الفني والأساسي إنها في منطقة شراء.",
  "Company quality": "جودة الشركة", "Strong only": "القوية فقط", "Strong or Fair": "القوية أو المتوسطة", "Technical signal": "الإشارة الفنية",
  "First or Confirm Buy": "شراء أولي أو تأكيد شراء", "Any buy, including Alarm Buy": "أي شراء، ومنه تنبيه الشراء", "Any signal": "أي إشارة",
  "Sector": "القطاع", "All sectors": "كل القطاعات", "Run screener": "تشغيل الفرز", "Screening…": "جارٍ الفرز…",
  "Choose your filters and press \"Run screener\". It takes about 20 to 40 seconds.": "اختر الشروط واضغط «تشغيل الفرز». يستغرق من 20 إلى 40 ثانية تقريبًا.",

  // about
  "About Mo'ashir Trade": "عن مؤشر تريد", "The signal ladder": "سلّم الإشارات", "Where the numbers come from": "مصدر الأرقام", "Important": "تنبيه مهم",
  "Mo'ashir Trade applies technical analysis to Egyptian Exchange stocks, the same way every time: technical and fundamental analysis (11 chart indicators, MACD and the company's fundamentals), one signal, and separate advice for a cash holder and a shareholder.": "يطبّق مؤشر تريد التحليل الفني على أسهم البورصة المصرية بالطريقة نفسها في كل مرة: التحليل الفني والأساسي (11 مؤشرًا على الرسم البياني ومؤشر MACD وأساسيات الشركة)، إشارة واحدة، ونصيحة منفصلة لصاحب السيولة ولحامل السهم.",
  "Alarm = an early sign: watch closely. First = the first clear signal: the method starts small (or starts reducing). Confirm = several indicators agree: the method's strongest signal. None of these is an order: size every trade with your own rules. The signal is the score of the ticked indicators: each adds its rung (Confirm +3, First +2, Alarm +1, Hold 0, minus for sells); 9 or more = Confirm, 5 = First, 2 = Alarm.": "التنبيه = إشارة مبكرة: راقب عن قرب. الأولي = أول إشارة واضحة: تبدأ الطريقة بكمية صغيرة (أو تبدأ التخفيف). التأكيد = عدة مؤشرات متفقة: أقوى إشارة في الطريقة. لا شيء من ذلك أمر تداول: حدّد حجم كل صفقة بقواعدك. الإشارة هي مجموع نقاط المؤشرات المحددة: كل مؤشر يضيف درجته (تأكيد +3، أولي +2، تنبيه +1، انتظار 0، وبالسالب للبيع)؛ 9 فأكثر = تأكيد، 5 = أولي، 2 = تنبيه.",
  "This is a learning and decision-support tool. It is": "هذه أداة للتعلّم ودعم القرار. وهي", "not investment advice": "ليست نصيحة استثمارية",
  ", it does not know your full financial situation, and it never places orders. Free data can be delayed: always check the live price and the day's disclosures before trading.": "، ولا تعرف وضعك المالي الكامل، ولا تنفّذ أي أوامر. البيانات المجانية قد تكون متأخرة: راجع دائمًا السعر اللحظي وإفصاحات اليوم قبل التداول.",
  "Prices: daily history from Yahoo Finance (e.g. COMI → COMI.CA), and the last two trading days from TradingView, 15 minutes delayed (during trading hours, today so far). The larger, widely traded EGX stocks are covered; for others, use": "الأسعار: التاريخ اليومي من Yahoo Finance (مثال COMI ← COMI.CA)، وآخر يومي تداول من TradingView متأخرة 15 دقيقة (وأثناء التداول: اليوم حتى الآن). الأسهم الكبيرة الأكثر تداولًا مغطاة؛ ولغيرها استخدم",
  "with date, open, high, low, close and volume columns.": "بأعمدة التاريخ والافتتاح والأعلى والأدنى والإغلاق وحجم التداول.",
  "Indicators: moving averages you choose (default 5 / 9 / 18), MACD 12 / 26 / 9, RSI 14 (Wilder), swing highs and lows, support and resistance, 20-day volume average, reversal candles and gaps.": "المؤشرات: متوسطات متحركة تختارها (الافتراضي 5 / 9 / 18)، وMACD 12 / 26 / 9، وRSI 14 (طريقة وايلدر)، والقمم والقيعان، والدعم والمقاومة، ومتوسط حجم التداول لعشرين يومًا، والشموع الانعكاسية والفجوات.",
  "Chart and pattern indicators 10 and 11 are judged on the chart: the swing points are marked for you.": "المؤشران 10 و11 (النماذج) يُقيَّمان على الرسم البياني: القمم والقيعان محددة لك عليه.",
  "Company fundamentals: TradingView's market data (last 12 months of reported results), rated with standard rules and compared with similar companies. Smaller companies often have too few reported figures to rate.": "بيانات الشركات: من بيانات TradingView (نتائج آخر 12 شهرًا)، تُقيَّم بقواعد قياسية وتُقارن بالشركات المشابهة. كثير من الشركات الصغيرة أرقامها المنشورة لا تكفي لتقييمها.",
  "Charts by": "الرسوم البيانية من", "Lightweight Charts™ (Apache 2.0). Source:": "Lightweight Charts™ (Apache 2.0). الكود المصدري:",

  // 2.2.2: tooltips and labels
  "Switch theme: dark, light or follow Windows / macOS": "تبديل المظهر: داكن أو فاتح أو حسب ويندوز / ماك", "EGX stock code": "رمز السهم في البورصة المصرية",
  "Official US dollar rate (Yahoo Finance)": "سعر الدولار الرسمي (Yahoo Finance)", "Open the Mo'ashir Trade user guide": "فتح دليل مستخدم مؤشر تريد",
  "Open the download page": "فتح صفحة التحميل", "New alerts": "تنبيهات جديدة", "Analyze daily prices from a CSV file": "حلّل الأسعار اليومية من ملف CSV",
  "Print this analysis, or save it as a PDF file": "اطبع هذا التحليل أو احفظه ملف PDF", "Signal ladder": "سلّم الإشارات", "Chart period": "فترة الرسم البياني",
  "Charting by TradingView": "الرسوم البيانية من TradingView", "Add stock": "إضافة سهم", "Remove alert": "حذف التنبيه", "Settings code": "رمز الإعدادات",
  "Total of the ticked indicators: 9 = Confirm, 5 = First, 2 = Alarm": "مجموع نقاط المؤشرات المحددة: 9 = تأكيد، 5 = أولي، 2 = تنبيه",
  "Price / earnings per share (last 12 months)": "السعر ÷ ربحية السهم (آخر 12 شهرًا)", "Price / book value per share": "السعر ÷ القيمة الدفترية للسهم",
  "Price / sales per share": "السعر ÷ مبيعات السهم", "Above 1 = moves more than the market": "أكثر من 1 = يتحرك أكثر من السوق",
  "Current assets / current liabilities: above 1 means short-term bills are covered": "الأصول المتداولة ÷ الخصوم المتداولة: أكثر من 1 يعني أن الالتزامات قصيرة الأجل مغطاة",
  "P/E": "مضاعف الربحية", "P/B": "السعر / القيمة الدفترية", "P/S": "السعر / المبيعات", "EV / EBITDA": "قيمة المنشأة / EBITDA", "RSI 14": "مؤشر RSI 14",
  "Couldn't load company figures": "تعذّر تحميل أرقام الشركة", "Couldn't save": "تعذّر الحفظ", "Couldn't update the signal": "تعذّر تحديث الإشارة",
  "Couldn't load weekly prices": "تعذّر تحميل الأسعار الأسبوعية", "Couldn't load the portfolio": "تعذّر تحميل المحفظة", "Couldn't load prices": "تعذّر تحميل الأسعار",
  "Back-test failed": "تعذّر تشغيل الاختبار التاريخي", "Couldn't check for updates. Check your internet connection.": "تعذّر البحث عن تحديثات. تحقّق من اتصال الإنترنت.",
  "Rating every EGX company, then checking the best ones with technical and fundamental analysis…": "جارٍ تقييم كل شركات البورصة المصرية ثم فحص أفضلها بالتحليل الفني والأساسي…",
  "No company matches right now. Try \"Strong or Fair\" or \"Any buy, including Alarm Buy\".": "لا توجد شركة مطابقة الآن. جرّب «القوية أو المتوسطة» أو «أي شراء، ومنه تنبيه الشراء».",
  "Certificate problem: the app can't verify the secure connection. Update to the latest Mo'ashir Trade version, or reinstall it.": "مشكلة في الشهادة: البرنامج لا يستطيع التحقق من الاتصال الآمن. حدّث إلى أحدث إصدار من مؤشر تريد أو أعد تثبيته.",
  "Yahoo Finance may not carry this stock. Try": "قد لا يغطي Yahoo Finance هذا السهم. جرّب", "with daily prices (date, open, high, low, close, volume).": "بأسعار يومية (التاريخ، الافتتاح، الأعلى، الأدنى، الإغلاق، الحجم).",
  "Check your internet connection, firewall or VPN, then try again.": "تحقّق من اتصال الإنترنت أو الجدار الناري أو الـVPN ثم حاول مرة أخرى.", "Check the code and try again.": "تحقّق من الرمز وحاول مرة أخرى.",
  "40 · gold cheap": "40 · الذهب رخيص", "120 · silver cheap": "120 · الفضة رخيصة",
  "Gold (24k, EGP per gram)": "الذهب (عيار 24، جنيه للجرام)", "Silver (999, EGP per gram)": "الفضة (999، جنيه للجرام)",
  "Yahoo Finance (international price, converted at the official USD/EGP rate). These are international prices: Egyptian shop prices for jewellery and bars add a local premium and workmanship fees. Not investment advice.": "Yahoo Finance (السعر العالمي محوّلًا بسعر الدولار الرسمي). هذه أسعار عالمية: أسعار المحلات في مصر للمشغولات والسبائك تضيف علاوة محلية ومصنعية. ليست نصيحة استثمارية.",

  // checklist readings and notes
  "At resistance: don't buy; wait for breakout and retest": "عند المقاومة: لا تشترِ؛ انتظر الاختراق ثم إعادة الاختبار",
  "At support: best buy zone if a reversal confirms": "عند الدعم: أفضل منطقة شراء إذا تأكد الانعكاس",
  "Below all recent supports (breakdown)": "أسفل كل مستويات الدعم الحديثة (كسر)", "Above all recent resistances (breakout)": "أعلى كل مستويات المقاومة الحديثة (اختراق)",
  "No open gaps in the last 30 days": "لا توجد فجوات مفتوحة في آخر 30 يومًا",
  "Look for head & shoulders, double/triple tops or bottoms on the marked swing points": "ابحث عن الرأس والكتفين والقمم أو القيعان المزدوجة/الثلاثية عند القمم والقيعان المحددة",
  "Look for ascending, descending or symmetrical triangles on the marked swing points": "ابحث عن المثلثات الصاعدة أو الهابطة أو المتماثلة عند القمم والقيعان المحددة",
  "Check the chart: breakaway, continuation or exhaustion depends on where it sits in the trend.": "راجع الرسم البياني: نوع الفجوة (اختراق أو استمرار أو إنهاك) يتوقف على موقعها من الاتجاه.",
  "From the 52-week low and high (TradingView).": "من أدنى وأعلى سعر خلال 52 أسبوعًا (TradingView).", "From TradingView's monthly pivots.": "من نقاط الارتكاز الشهرية في TradingView.",
  "TradingView has no usable pivots for this stock.": "لا توجد في TradingView نقاط ارتكاز صالحة لهذا السهم.",
  "No recent support below the price to place a stop.": "لا يوجد دعم حديث أسفل السعر لوضع وقف الخسارة عنده.",
  "The first resistance is less than 1R away: poor risk-reward. Don't buy near resistance.": "أول مقاومة على مسافة أقل من 1R: العائد ضعيف مقارنة بالمخاطرة. لا تشترِ قرب المقاومة.",
  "Not enough price history to back-test.": "لا توجد أسعار تاريخية كافية للاختبار التاريخي.",
  "overbought >=70": "تشبّع شرائي ≥ 70", "oversold <=30": "تشبّع بيعي ≤ 30", "bullish 50-70": "إيجابية 50-70", "bearish 30-50": "سلبية 30-50", "centerline 50": "عند خط المنتصف 50",
  "Doji (indecision)": "دوجي (تردد)", "Hammer (bullish reversal)": "مطرقة (انعكاس صاعد)", "Hanging Man (bearish reversal)": "الرجل المشنوق (انعكاس هابط)",
  "Hammer-shape (no trend context)": "شكل مطرقة (بلا اتجاه سابق)", "Inverted Hammer (bullish reversal)": "مطرقة مقلوبة (انعكاس صاعد)",
  "Shooting Star (bearish reversal)": "الشهاب (انعكاس هابط)", "Inverted-hammer shape (no trend context)": "شكل مطرقة مقلوبة (بلا اتجاه سابق)",
  "Bullish Engulfing": "ابتلاع شرائي", "Bearish Engulfing": "ابتلاع بيعي", "White/bullish body": "جسم أبيض صاعد", "Black/bearish body": "جسم أسود هابط",
  "mixed (intermingling)": "متداخلة (بلا ترتيب)",

  // company rating reasons
  "No earnings data": "لا توجد بيانات أرباح", "Loss-making over the last 12 months": "خاسرة خلال آخر 12 شهرًا",
  "Cheap for its earnings": "رخيصة مقارنة بأرباحها", "Fairly valued": "مقيّمة بسعر عادل", "Expensive for its earnings": "غالية مقارنة بأرباحها",
  "No book-value data": "لا توجد بيانات للقيمة الدفترية", "Low price for its assets": "سعر منخفض مقارنة بأصولها",
  "Normal price for its assets": "سعر عادي مقارنة بأصولها", "High price for its assets": "سعر مرتفع مقارنة بأصولها",
  "No profitability data": "لا توجد بيانات ربحية", "Earns well on shareholders' money (15%+)": "عائد جيد على أموال المساهمين (15% فأكثر)",
  "Moderate returns (8-15%)": "عائد متوسط (8-15%)", "Weak returns (under 8%)": "عائد ضعيف (أقل من 8%)",
  "No margin data": "لا توجد بيانات هوامش", "Keeps a healthy share of sales as profit": "تحقق ربحًا جيدًا من مبيعاتها",
  "Thin but positive margins": "هوامش ضئيلة لكنها موجبة", "Little or no profit on sales": "ربح ضئيل أو منعدم من المبيعات",
  "No debt data": "لا توجد بيانات ديون", "Low debt (0.5 or less)": "ديون منخفضة (0.5 أو أقل)", "Moderate debt (up to 1.5)": "ديون متوسطة (حتى 1.5)", "High debt (over 1.5)": "ديون مرتفعة (أكثر من 1.5)",
  "No growth data": "لا توجد بيانات نمو", "Strong growth (20%+, above inflation)": "نمو قوي (20% فأكثر، أعلى من التضخم)",
  "Growing, but slower than inflation": "تنمو لكن أبطأ من التضخم", "Earnings are falling": "الأرباح تتراجع",
  "Sales growing strongly (20%+)": "المبيعات تنمو بقوة (20% فأكثر)", "Sales growing slowly": "المبيعات تنمو ببطء", "Sales are shrinking": "المبيعات تتراجع",
  "Pays a solid dividend (4%+)": "توزيعات جيدة (4% فأكثر)", "Pays a small dividend": "توزيعات صغيرة",
  "TradingView has too few reported figures for this company to rate it.": "أرقام هذه الشركة في TradingView قليلة لا تكفي لتقييمها.",
  "TradingView has no company data for this code.": "لا توجد في TradingView بيانات شركة لهذا الرمز.",

  // 2.3: back-test and time machine settings
  "Replays the checklist day by day over the period you choose. The default setting buys at the close on a First or Confirm Buy and sells on a First or Confirm Sell. The fee is paid on each buy and each sell. 0.2% is an estimate of a typical EGX broker commission plus exchange fees: replace it with your own broker's rate. Past results do not predict future results.":
    "يعيد تطبيق قائمة المؤشرات يومًا بيوم على الفترة التي تختارها. الإعداد الافتراضي يشتري عند الإغلاق مع إشارة شراء أولي أو تأكيد شراء، ويبيع مع إشارة بيع أولي أو تأكيد بيع. تُدفع الرسوم عند كل شراء وكل بيع. نسبة 0.2% تقدير لعمولة سمسار معتادة في البورصة المصرية مع رسوم البورصة: استبدلها بنسبة سمسارك. نتائج الماضي لا تتنبأ بالمستقبل.",
  "Period": "الفترة", "1 year": "سنة", "2 years": "سنتان", "5 years": "5 سنوات", "Buy on": "الشراء عند", "Sell on": "البيع عند",
  "Confirm Buy only": "تأكيد الشراء فقط", "Confirm Sell only": "تأكيد البيع فقط", "First or Confirm Sell": "بيع أولي أو تأكيد بيع",
  "Any sell, including Alarm Sell": "أي بيع، ومنه تنبيه البيع", "Fee per buy and per sell (%)": "الرسوم لكل شراء ولكل بيع (%)",
  "Reset to defaults": "العودة للإعدادات الافتراضية", "Your settings differ from the defaults.": "إعداداتك تختلف عن الإعدادات الافتراضية.",
  "The method gave no buy signal at your buy level in this period, so it stayed in cash.": "لم يعطِ المنهج إشارة شراء عند المستوى الذي اخترته في هذه الفترة، فبقي في السيولة.",
  "How often would a buy plan reach its target before its stop? The default setting uses the trade plan above (entry at the last close, stop below support, target 2 times the risk) over the next 20 trading days. It replays those days 10,000 times from this stock's own daily moves of the past two years, and checks the same plan on past days that had the same signal. A simulation, not a prediction.":
    "كم مرة تصل خطة الشراء إلى الهدف قبل وقف الخسارة؟ الإعداد الافتراضي يستخدم خطة الصفقة أعلاه (الدخول عند آخر إغلاق، ووقف الخسارة تحت الدعم، والهدف ضعف المخاطرة) خلال أيام التداول العشرين القادمة. تعيد آلة الزمن تشغيل هذه الأيام 10,000 مرة من حركات السهم اليومية خلال العامين الماضيين، وتختبر نفس الخطة في الأيام السابقة التي ظهرت فيها نفس الإشارة. هذه محاكاة وليست توقعًا.",
  "Days ahead": "عدد الأيام القادمة", "Target (times the risk)": "الهدف (مضاعف المخاطرة)", "Entry (EGP)": "الدخول (جنيه)", "Stop (EGP)": "وقف الخسارة (جنيه)",
  "Last close": "آخر إغلاق", "Below support": "تحت الدعم", "The stop must be below the entry price.": "يجب أن يكون وقف الخسارة أقل من سعر الدخول.",
  "The back-test settings must be numbers.": "إعدادات الاختبار التاريخي يجب أن تكون أرقامًا.", "The time machine settings must be numbers.": "إعدادات آلة الزمن يجب أن تكون أرقامًا.",
  "Back-test settings: 1, 2 or 5 years, a buy and a sell level, and a fee between 0 and 5%.": "إعدادات الاختبار التاريخي: سنة أو سنتان أو 5 سنوات، ومستوى للشراء وآخر للبيع، ورسوم بين 0 و5%.",
  "Time machine settings: 10, 20, 40 or 60 days, and a target of 0.5 to 5 times the risk.": "إعدادات آلة الزمن: 10 أو 20 أو 40 أو 60 يومًا، وهدف من 0.5 إلى 5 أضعاف المخاطرة.",
  "The plan needs a stop below the entry and a target above it.": "الخطة تحتاج وقف خسارة أقل من الدخول وهدفًا أعلى منه.",

  // 2.3: dividends
  "Dividends": "التوزيعات",
  "Cash dividends and bonus shares of the last 5 years, from Yahoo Finance, and the payout to expect next from that history. Expected payouts are a pattern from history, not an announcement: the company's general assembly decides. Past amounts are adjusted for later bonus shares. The months are ex-dividend months: buy before the ex-dividend date to receive the dividend.":
    "التوزيعات النقدية وأسهم المنحة في آخر 5 سنوات من Yahoo Finance، والتوزيع المتوقع التالي بناءً على هذا التاريخ. التوزيع المتوقع نمط من الماضي وليس إعلانًا: الجمعية العامة للشركة هي التي تقرر. المبالغ القديمة معدّلة بأسهم المنحة اللاحقة. الأشهر هي أشهر الاستحقاق (Ex-dividend): اشترِ قبل تاريخ الاستحقاق لتحصل على التوزيع.",
  "Show": "عرض", "All payers": "كل الموزِّعين", "Cash": "نقدي", "Bonus shares": "أسهم منحة", "Both": "كلاهما", "Cash and bonus shares": "نقدي وأسهم منحة",
  "My watchlist and portfolio": "قائمتي ومحفظتي", "Whole EGX": "كل البورصة", "Pays": "يوزّع", "Expected next": "التوزيع المتوقع", "Expected next (ex-dividend)": "التوزيع المتوقع (شهر الاستحقاق)",
  "Last cash (EGP)": "آخر توزيع نقدي (جنيه)", "Cash yield (12 m)": "العائد النقدي (12 شهرًا)", "Last bonus shares": "آخر أسهم منحة", "Years paid (of 5)": "سنوات التوزيع (من 5)",
  "Choose \"My watchlist and portfolio\", or \"Whole EGX\" (about 20 seconds).": "اختر «قائمتي ومحفظتي» أو «كل البورصة» (20 ثانية تقريبًا).",
  "Checking dividend histories…": "جارٍ فحص تاريخ التوزيعات…", "No dividend payers found.": "لا توجد شركات موزِّعة.", "Couldn't load dividends": "تعذّر تحميل التوزيعات",
  "No regular pattern": "لا يوجد نمط منتظم",

  // 2.3: my trading rules and the example plan
  "My trading rules": "قواعد التداول الخاصة بي", "Answer again": "أجب من جديد",
  "This risk profile questionnaire measures two things, as a financial planner would: how much risk you are willing to take, and how much you can afford to take. The more careful of the two sets your rules. The analysis, the trade plan and the example plan then follow your rules. Your answers stay on this device only.":
    "يقيس استبيان تحديد مستوى المخاطرة أمرين، كما يفعل المخطط المالي: مقدار المخاطرة التي ترغب فيها، ومقدار المخاطرة التي تقدر على تحمّلها. والأكثر حذرًا بينهما يحدد قواعدك. ثم يتبع التحليل وخطة الصفقة والخطة المثال قواعدك. تبقى إجاباتك على هذا الجهاز فقط.",
  "Investment objective: what do you want this money to do?": "الهدف الاستثماري: ماذا تريد من هذه الأموال؟", "Preserve my capital": "الحفاظ على رأس المال",
  "Provide regular dividend income": "دخل منتظم من التوزيعات", "Grow steadily over several years": "نمو ثابت على عدة سنوات", "Grow fast, accepting large swings": "نمو سريع مع قبول تقلبات كبيرة",
  "Time horizon: when might you need to withdraw this money?": "الأفق الزمني: متى قد تحتاج إلى سحب هذه الأموال؟", "Within 1 year": "خلال سنة",
  "In 1 to 3 years": "بعد سنة إلى 3 سنوات", "In 3 to 5 years": "بعد 3 إلى 5 سنوات", "In more than 5 years": "بعد أكثر من 5 سنوات",
  "Market decline: if your stocks fell 20% within a month, what would you most likely do?": "هبوط السوق: إذا هبطت أسهمك 20% خلال شهر، ماذا ستفعل على الأرجح؟",
  "Sell everything to stop further losses": "أبيع كل شيء لإيقاف الخسارة", "Sell part to reduce my risk": "أبيع جزءًا لتقليل المخاطرة",
  "Hold and wait for a recovery": "أحتفظ وأنتظر التعافي", "Buy more at the lower prices": "أشتري المزيد بالأسعار المنخفضة",
  "Loss tolerance: what is the largest loss in one year you could accept on this money?": "تحمّل الخسارة: ما أقصى خسارة في سنة واحدة تقبلها على هذه الأموال؟",
  "Experience: how long have you invested in stocks?": "الخبرة: منذ متى تستثمر في الأسهم؟", "No experience yet": "لا خبرة بعد",
  "More than 5 years, always with a stop-loss": "أكثر من 5 سنوات وأستخدم وقف الخسارة دائمًا",
  "Financial capacity: what share of your total savings is this money?": "القدرة المالية: ما نسبة هذه الأموال من إجمالي مدخراتك؟",
  "50% to 75%": "من 50% إلى 75%", "25% to 50%": "من 25% إلى 50%",
  "What is your main goal?": "ما هدفك الأساسي؟", "Protect my money": "الحفاظ على أموالي", "Regular income from dividends": "دخل منتظم من التوزيعات",
  "Grow my money over years": "تنمية أموالي على سنوات", "Fast gains": "أرباح سريعة",
  "When might you need this money?": "متى قد تحتاج هذه الأموال؟", "Within a year": "خلال سنة", "1 to 3 years": "من سنة إلى 3 سنوات", "3 to 5 years": "من 3 إلى 5 سنوات", "More than 5 years": "أكثر من 5 سنوات",
  "Your stocks fall 20% in one month. What do you do?": "هبطت أسهمك 20% في شهر. ماذا تفعل؟", "Sell everything": "أبيع كل شيء", "Sell part": "أبيع جزءًا", "Hold and wait": "أحتفظ وأنتظر", "Buy more": "أشتري المزيد",
  "The largest yearly loss you can accept?": "أقصى خسارة سنوية تقبلها؟", "30% or more": "30% فأكثر",
  "Your trading experience?": "خبرتك في التداول؟", "None": "لا توجد", "Less than 2 years": "أقل من سنتين", "2 to 5 years": "من 2 إلى 5 سنوات", "5+ years, I always use a stop-loss": "أكثر من 5 سنوات وأستخدم وقف الخسارة دائمًا",
  "How much of your savings is this?": "ما نسبة هذا المبلغ من مدخراتك؟", "Most of it (over 75%)": "معظمها (أكثر من 75%)", "Less than 25%": "أقل من 25%",
  "Set my rules": "حدّد قواعدي", "Save my rules": "احفظ قواعدي", "Your rules are saved": "تم حفظ قواعدك", "Your profile:": "ملفك:",
  "Careful": "حذِر", "Balanced": "متوازن", "Bold": "جريء", "Answer all six questions.": "أجب عن الأسئلة الستة كلها.",
  "Because you may need this money soon (or it is most of your savings), your rules are set to Careful.": "لأنك قد تحتاج هذه الأموال قريبًا (أو لأنها معظم مدخراتك)، ضُبطت قواعدك على «حذِر».",
  "Risk per trade (%)": "المخاطرة للصفقة (%)", "Max in one stock (%)": "أقصى نسبة لسهم واحد (%)", "Number of stocks": "عدد الأسهم", "Cash kept aside (%)": "السيولة الاحتياطية (%)",
  "Max per sector (%)": "أقصى نسبة لقطاع (%)", "Buy signals used": "إشارات الشراء المستخدمة", "Any rated company": "أي شركة مقيَّمة",
  "Fill in every rule with a number.": "اكتب رقمًا في كل قاعدة.", "Some rules are outside their allowed range.": "بعض القواعد خارج الحدود المسموحة.",
  "Example plan from your rules": "خطة مثال من قواعدك", "Amount to plan (EGP)": "المبلغ المراد التخطيط له (جنيه)", "Build example plan": "ابنِ الخطة المثال", "Building…": "جارٍ البناء…",
  "This is an example, not a recommendation.": "هذا مثال وليس توصية.",
  "It applies the rules you chose and technical and fundamental analysis to today's data. It does not know your full financial situation and is not investment advice. Check each stock yourself; you decide what to buy.":
    "يطبّق القواعد التي اخترتها والتحليل الفني والأساسي على بيانات اليوم. لا يعرف وضعك المالي الكامل وليس نصيحة استثمارية. راجع كل سهم بنفسك، والقرار لك.",
  "Amount": "المبلغ", "Invested": "المستثمر", "Cash kept aside": "السيولة الاحتياطية", "Entry": "الدخول", "Stop": "وقف الخسارة", "Share of the total": "النسبة من الإجمالي",
  "Answer the questions in My trading rules first.": "أجب أولًا عن أسئلة «قواعد التداول الخاصة بي».", "Enter an amount of at least 1,000 EGP.": "أدخل مبلغًا لا يقل عن 1,000 جنيه.",
  "Couldn't build the plan": "تعذّر بناء الخطة",
  "until": "حتى", "Copy": "نسخ",
  // 2.3.2: willingness and ability, the total-loss limit
  "Willingness:": "الرغبة في المخاطرة:", "Ability:": "القدرة على المخاطرة:",
  "Your ability to take risk (when you need the money and how much of your savings it is) is lower than your willingness, so your rules follow the more careful of the two.":
    "قدرتك على تحمّل المخاطرة (متى تحتاج المال ونسبته من مدخراتك) أقل من رغبتك فيها، لذلك تتبع قواعدك الأكثر حذرًا بين الاثنين.",
  "Max total loss at stops (%)": "أقصى خسارة إجمالية عند وقف الخسارة (%)", "Loss if every stop is hit": "الخسارة إذا نُفّذت كل أوامر الوقف",

  // 3.0: analysis tailored to the risk profile, first-run guide, market health, chart-pattern tips
  "These are the general course actions.": "هذه هي الإجراءات العامة للطريقة.", "Answer the risk profile questionnaire": "أجب عن استبيان مستوى المخاطرة",
  "to tailor them to you.": "لتناسبك أنت.",
  "Based on your answers to the risk profile questionnaire and the rules they set. It applies to you only. It isn't general advice or a recommendation for anyone else.":
    "مبنيّ على إجاباتك في استبيان مستوى المخاطرة والقواعد الناتجة عنها. ينطبق عليك وحدك، وليس نصيحة عامة ولا توصية لأي شخص آخر.",
  "Your rules buy only on Confirm Buy, so don't buy yet. Wait for Confirm Buy.": "قواعدك لا تشتري إلا عند تأكيد الشراء، فلا تشترِ بعد. انتظر تأكيد الشراء.",
  "Your rules buy from First Buy, so don't buy yet. Wait for First Buy.": "قواعدك تشتري ابتداءً من الشراء الأولي، فلا تشترِ بعد. انتظر الشراء الأولي.",
  "Your rules allow buying on Alarm Buy. If you do, start small and keep it within your limits below.": "قواعدك تسمح بالشراء عند تنبيه الشراء. إن فعلت فابدأ بكمية صغيرة والتزم بحدودك أدناه.",
  "Buy the full position. Keep it within your limits below.": "اشترِ الكمية كاملة، والتزم بحدودك أدناه.",
  "Buy part of the position (e.g. half). Add the rest on Confirm Buy. Keep it within your limits below.": "اشترِ جزءًا من الكمية (النصف مثلًا) وأكمل الباقي عند تأكيد الشراء، والتزم بحدودك أدناه.",
  "Tighten your stop now. Careful rules act on early sell signs, so reducing part of the position is reasonable.": "قرّب وقف الخسارة الآن. القواعد الحذِرة تتصرف عند إشارات البيع المبكرة، لذا فتخفيف جزء من الكمية معقول.",
  "Sell most of the position. Careful rules keep losses small.": "بِع معظم الكمية. القواعد الحذِرة تُبقي الخسائر صغيرة.",
  "Healthy: EGX30 is above its 50- and 200-day averages and most stocks are above their 50-day average.": "قوي: مؤشر EGX30 أعلى من متوسطي 50 و200 يوم، ومعظم الأسهم أعلى من متوسط 50 يومًا.",
  "Mixed: the index and most stocks point in different directions over the last 50 and 200 days.": "مختلط: المؤشر ومعظم الأسهم تتجه في اتجاهات مختلفة خلال آخر 50 و200 يوم.",
  "Weak describes the longer trend (the 50- and 200-day averages), so one rising day doesn't change it.": "«ضعيف» يصف الاتجاه الأطول (متوسطا 50 و200 يوم)، لذا لا يغيّره يوم صعود واحد.",
  "How to read Mo'ashir Trade": "كيف تقرأ مؤشر تريد", "The signal": "الإشارة", "The score": "النقاط", "Your risk profile": "مستوى المخاطرة الخاص بك",
  "runs from Confirm Sell to Confirm Buy. Alarm is an early sign, First is the first clear signal, and Confirm means several indicators agree.": "تتدرج من تأكيد بيع إلى تأكيد شراء. التنبيه إشارة مبكرة، والأولي أول إشارة واضحة، والتأكيد يعني اتفاق عدة مؤشرات.",
  "adds up the ticked indicators. 2 or more gives Alarm, 5 gives First and 9 gives Confirm (the same below zero for sells).": "مجموع المؤشرات المحددة. 2 فأكثر = تنبيه، و5 = أولي، و9 = تأكيد (وبالمثل تحت الصفر للبيع).",
  "shows separate actions for someone holding cash and someone who already owns the stock.": "يعرض إجراءات منفصلة لصاحب السيولة ولمن يملك السهم بالفعل.",
  "tailors those actions and the position sizes to you. Answer it once under Portfolio, My trading rules.": "يجعل هذه الإجراءات وأحجام المراكز مناسبة لك. أجب عنه مرة واحدة في المحفظة، قواعد التداول الخاصة بي.",
  "It applies a technical-analysis method to delayed data. It is not investment advice.": "يطبّق طريقة تحليل فني على بيانات متأخرة، وليس نصيحة استثمارية.",
  "Set my risk profile": "حدّد مستوى المخاطرة", "Got it": "فهمت",
  "Judged on the chart; not scored automatically. Beginner tip: two or three swing highs at about the same price, with the price then falling below the low between them, warn of a top; the mirror image warns of a bottom.":
    "تُقيَّم على الرسم البياني ولا تُحسب آليًا. نصيحة للمبتدئ: قمتان أو ثلاث عند سعر متقارب ثم هبوط السعر تحت القاع الذي بينها إنذار بقمة، والعكس إنذار بقاع.",
  "Judged on the chart; not scored automatically. Beginner tip: join the swing highs and the swing lows with two lines. If they narrow into a triangle, wait for a close outside it; the trend usually goes on in that direction.":
    "تُقيَّم على الرسم البياني ولا تُحسب آليًا. نصيحة للمبتدئ: صِل القمم بخط والقيعان بخط آخر. إذا ضاقا على شكل مثلث فانتظر إغلاقًا خارجه، وغالبًا يستمر الاتجاه في هذا الاتجاه.",
  // 3.1: chart patterns found automatically (checklist steps 10 and 11)
  "Found automatically on the swing points; check it on the chart. Not counted in the score.": "اكتُشف آليًا من القمم والقيعان؛ راجعه على الرسم البياني. لا يُحسب في النقاط.",
  "None clear on the recent swing points": "لا يوجد نموذج واضح عند القمم والقيعان الأخيرة",
  "No triangle on the recent swing points": "لا يوجد مثلث عند القمم والقيعان الأخيرة",
  "Checked automatically for head & shoulders and double or triple tops and bottoms. Beginner tip: two or three swing highs at about the same price, with the price then falling below the low between them, warn of a top.":
    "فُحصت آليًا نماذج الرأس والكتفين والقمم والقيعان المزدوجة والثلاثية. نصيحة للمبتدئ: قمتان أو ثلاث عند سعر متقارب ثم هبوط السعر تحت القاع الذي بينها إنذار بقمة.",
  "Checked automatically for ascending, descending and symmetrical triangles. Beginner tip: if the swing highs and lows narrow into a triangle, wait for a close outside it.":
    "فُحصت آليًا المثلثات الصاعدة والهابطة والمتماثلة. نصيحة للمبتدئ: إذا ضاقت القمم والقيعان على شكل مثلث فانتظر إغلاقًا خارجه.",
  "Double top": "قمة مزدوجة", "Double bottom": "قاع مزدوج", "Triple top": "قمة ثلاثية", "Triple bottom": "قاع ثلاثي",
  "Head and shoulders": "الرأس والكتفين", "Inverse head and shoulders": "الرأس والكتفين المقلوب",
  "Ascending triangle": "مثلث صاعد", "Descending triangle": "مثلث هابط", "Symmetrical triangle": "مثلث متماثل",
  "Website": "الموقع",

  // TradingView sectors and industries
  "Commercial Services": "الخدمات التجارية", "Communications": "الاتصالات", "Consumer Durables": "السلع المعمّرة", "Consumer Non-Durables": "السلع الاستهلاكية",
  "Consumer Services": "الخدمات الاستهلاكية", "Distribution Services": "خدمات التوزيع", "Electronic Technology": "التكنولوجيا الإلكترونية", "Energy Minerals": "الطاقة والوقود",
  "Finance": "الخدمات المالية", "Health Services": "الخدمات الصحية", "Health Technology": "التكنولوجيا الصحية", "Industrial Services": "الخدمات الصناعية",
  "Miscellaneous": "متنوعة", "Non-Energy Minerals": "المعادن ومواد البناء", "Process Industries": "الصناعات التحويلية", "Producer Manufacturing": "الصناعات الإنتاجية",
  "Retail Trade": "تجارة التجزئة", "Technology Services": "خدمات التكنولوجيا", "Transportation": "النقل", "Utilities": "المرافق",
  "Medical Distributors": "توزيع المستلزمات الطبية", "Other Transportation": "نقل آخر", "Major Banks": "البنوك الكبرى", "Regional Banks": "البنوك",
  "Food: Specialty/Candy": "أغذية متخصصة وحلويات", "Chemicals: Specialty": "كيماويات متخصصة", "Construction Materials": "مواد البناء",
  "Other Consumer Services": "خدمات استهلاكية أخرى", "Pharmaceuticals: Major": "الأدوية (شركات كبرى)", "Pharmaceuticals: Other": "الأدوية (أخرى)", "Other": "أخرى",
  "Hotels/Resorts/Cruise lines": "الفنادق والمنتجعات والرحلات البحرية", "Investment Managers": "إدارة الاستثمار", "Containers/Packaging": "العبوات والتغليف",
  "Financial Conglomerates": "مجموعات مالية", "Food Retail": "تجزئة الأغذية", "Metal Fabrication": "تشكيل المعادن", "Home Furnishings": "الأثاث المنزلي",
  "Building Products": "منتجات البناء", "Agricultural Commodities/Milling": "السلع الزراعية والمطاحن", "Steel": "الصلب", "Wholesale Distributors": "تجارة الجملة",
  "Investment Banks/Brokers": "بنوك الاستثمار والسمسرة", "Food: Meat/Fish/Dairy": "أغذية: لحوم وأسماك وألبان", "Packaged Software": "البرمجيات",
  "Real Estate Development": "التطوير العقاري", "Chemicals: Agricultural": "الأسمدة والكيماويات الزراعية", "Engineering & Construction": "الهندسة والمقاولات",
  "Hospital/Nursing Management": "إدارة المستشفيات", "Textiles": "المنسوجات", "Finance/Rental/Leasing": "التمويل والتأجير", "Medical/Nursing Services": "الخدمات الطبية والتمريض",
  "Electric Utilities": "الكهرباء", "Homebuilding": "الإسكان", "Miscellaneous Commercial Services": "خدمات تجارية متنوعة", "Broadcasting": "البث الإذاعي والتلفزيوني",
  "Industrial Specialties": "منتجات صناعية متخصصة", "Major Telecommunications": "شركات الاتصالات الكبرى", "Contract Drilling": "الحفر", "Tobacco": "التبغ",
  "Electrical Products": "المنتجات الكهربائية", "Commercial Printing/Forms": "الطباعة التجارية", "Investment Trusts/Mutual Funds": "صناديق الاستثمار",
  "Specialty Telecommunications": "اتصالات متخصصة", "Alternative Power Generation": "الطاقة البديلة", "Oilfield Services/Equipment": "خدمات ومعدات حقول البترول",
  "Movies/Entertainment": "السينما والترفيه", "Life/Health Insurance": "تأمين الحياة والصحة", "Marine Shipping": "الشحن البحري", "Oil Refining/Marketing": "تكرير وتسويق البترول",
  "Multi-Line Insurance": "التأمين", "Pulp & Paper": "الورق", "Apparel/Footwear": "الملابس والأحذية", "Services to the Health Industry": "خدمات للقطاع الصحي",
  "Aluminum": "الألومنيوم", "Wireless Telecommunications": "الاتصالات اللاسلكية", "Household/Personal Care": "المنظفات والعناية الشخصية",
  "Publishing: Books/Magazines": "نشر الكتب والمجلات", "Electronics Distributors": "توزيع الإلكترونيات", "Property/Casualty Insurance": "تأمين الممتلكات",
  "Chemicals: Major Diversified": "الكيماويات", "Gas Distributors": "توزيع الغاز", "Food Distributors": "توزيع الأغذية", "Apparel/Footwear Retail": "تجزئة الملابس والأحذية",
  "Information Technology Services": "خدمات تكنولوجيا المعلومات", "Industrial Machinery": "الآلات الصناعية", "Specialty Stores": "متاجر متخصصة",
  "Electronic Components": "المكونات الإلكترونية", "Internet Software/Services": "برمجيات وخدمات الإنترنت",
  // 3.0: every other TradingView industry, so no sector or activity name is left in English
  "Advertising/Marketing Services": "الدعاية والتسويق", "Aerospace & Defense": "الطيران والدفاع", "Air Freight/Couriers": "الشحن الجوي والبريد السريع",
  "Airlines": "شركات الطيران", "Auto Parts: OEM": "قطع غيار السيارات", "Automotive Aftermarket": "خدمات ما بعد بيع السيارات",
  "Beverages: Alcoholic": "المشروبات الكحولية", "Beverages: Non-Alcoholic": "المشروبات", "Biotechnology": "التكنولوجيا الحيوية",
  "Cable/Satellite TV": "التلفزيون الفضائي والكابلات", "Casinos/Gaming": "الكازينوهات والألعاب", "Catalog/Specialty Distribution": "التوزيع المتخصص",
  "Coal": "الفحم", "Computer Communications": "معدات شبكات الحاسب", "Computer Peripherals": "ملحقات الحاسب", "Computer Processing Hardware": "أجهزة الحاسب",
  "Consumer Sundries": "مستلزمات استهلاكية", "Data Processing Services": "خدمات معالجة البيانات", "Department Stores": "المتاجر الكبرى",
  "Discount Stores": "متاجر الخصم", "Drugstore Chains": "سلاسل الصيدليات", "Electronic Equipment/Instruments": "الأجهزة والمعدات الإلكترونية",
  "Electronic Production Equipment": "معدات الإنتاج الإلكتروني", "Electronics/Appliance Stores": "متاجر الأجهزة والإلكترونيات",
  "Electronics/Appliances": "الأجهزة المنزلية والإلكترونيات", "Environmental Services": "الخدمات البيئية", "Financial Publishing/Services": "خدمات المعلومات المالية",
  "Food: Major Diversified": "الأغذية", "Forest Products": "المنتجات الخشبية", "Home Improvement Chains": "متاجر تجهيز المنازل",
  "Industrial Conglomerates": "مجموعات صناعية", "Insurance Brokers/Services": "وساطة وخدمات التأمين", "Integrated Oil": "شركات البترول المتكاملة",
  "Internet Retail": "التجارة الإلكترونية", "Managed Health Care": "الرعاية الصحية المُدارة", "Media Conglomerates": "مجموعات إعلامية",
  "Medical Specialties": "المستلزمات الطبية", "Miscellaneous Manufacturing": "صناعات متنوعة", "Motor Vehicles": "السيارات",
  "Office Equipment/Supplies": "الأدوات والمعدات المكتبية", "Oil & Gas Pipelines": "خطوط أنابيب البترول والغاز", "Oil & Gas Production": "إنتاج البترول والغاز",
  "Other Consumer Specialties": "منتجات استهلاكية أخرى", "Other Metals/Minerals": "معادن أخرى", "Personnel Services": "خدمات التوظيف",
  "Pharmaceuticals: Generic": "الأدوية (المثيلة)", "Precious Metals": "المعادن النفيسة", "Publishing: Newspapers": "نشر الصحف", "Railroads": "السكك الحديدية",
  "Real Estate Investment Trusts": "صناديق الاستثمار العقاري", "Recreational Products": "منتجات الترفيه", "Restaurants": "المطاعم",
  "Savings Banks": "بنوك الادخار", "Semiconductors": "أشباه الموصلات", "Specialty Insurance": "تأمين متخصص", "Telecommunications Equipment": "معدات الاتصالات",
  "Tools & Hardware": "العدد والأدوات", "Trucking": "النقل بالشاحنات", "Trucks/Construction/Farm Machinery": "الشاحنات ومعدات البناء والزراعة",
  "Water Utilities": "المياه", "Agricultural Commodities/Milling": "السلع الزراعية والمطاحن",

  // 3.0: separate Calendar and News pages, portfolio checks
  "My stocks": "أسهمي", "General news": "أخبار عامة", "Which news": "أي أخبار",
  "Interest-rate decisions and Egypt's debt repayments that move the EGX, the pound and gold.": "قرارات الفائدة ومواعيد سداد ديون مصر التي تحرّك البورصة المصرية والجنيه والذهب.",
  "Headlines about the stocks in your watchlist and portfolio, and general news on the EGX, gold and silver.": "عناوين عن الأسهم في قائمة المتابعة والمحفظة، وأخبار عامة عن البورصة المصرية والذهب والفضة.",
  "Your watchlist and portfolio stocks, searched by company name over the last 14 days.": "أسهم قائمة المتابعة والمحفظة، بالبحث باسم الشركة في آخر 14 يومًا.",
  "Enter the quantity and the price you paid": "أدخل الكمية والسعر الذي اشتريت به",
  // 3.0: Home dashboard by level, budget, Sharia-compliant stocks, gold funds
  "Home": "الرئيسية", "Your dashboard. Pick your level: it changes what Home shows and how much it explains.": "لوحتك. اختر مستواك: يغيّر ما تعرضه الرئيسية ومقدار الشرح.",
  "Your level": "مستواك", "Rookie": "مبتدئ", "Intermediate": "متوسط", "Advanced": "متقدم", "Professional": "محترف",
  "Your level, holdings and budget are saved in a small database on this device only. Not investment advice.": "مستواك وممتلكاتك وميزانيتك محفوظة في قاعدة بيانات صغيرة على هذا الجهاز فقط. ليست نصيحة استثمارية.",
  "Budget and how to invest": "الميزانية وكيف تستثمر",
  "Keep an emergency fund first, then invest part of what is left each month. The split follows your risk profile from My trading rules. Your budget stays on this device only.": "احتفظ بصندوق طوارئ أولًا، ثم استثمر جزءًا من الفائض كل شهر. يتبع التوزيع ملف المخاطرة من قواعد التداول الخاصة بي. ميزانيتك تبقى على هذا الجهاز فقط.",
  "Monthly income (EGP)": "الدخل الشهري (جنيه)", "Monthly spending (EGP)": "المصروف الشهري (جنيه)", "Savings now (EGP)": "المدخرات الحالية (جنيه)",
  "Months of spending to keep aside": "أشهر المصروف التي تحتفظ بها جانبًا", "Work it out": "احسبها",
  "Automatic updates:": "التحديث التلقائي:", "prices update by themselves every 15 minutes while the market is open.": "تتحدث الأسعار وحدها كل 15 دقيقة أثناء فتح السوق.",
  "Gold, silver and the US dollar: Yahoo Finance's international prices, converted at the official USD/EGP rate.": "الذهب والفضة والدولار: الأسعار العالمية من Yahoo Finance، محوّلة بسعر الدولار الرسمي مقابل الجنيه.",
  "Gold funds: each fund's latest unit price from SNDUK's public fund-price page, read at most every 6 hours (fund prices change once a day).": "صناديق الذهب: آخر سعر وثيقة لكل صندوق من صفحة أسعار الصناديق العامة في موقع سندك، تُقرأ مرة كل 6 ساعات على الأكثر (أسعار الصناديق تتغير مرة يوميًا).",
  "Update prices automatically": "حدّث الأسعار تلقائيًا",
  "Every 15 minutes while the EGX is open (Sunday to Thursday, 10:00 to 15:00 Cairo time), on the page you are viewing. Gold and silver also update on weekdays outside these hours.": "كل 15 دقيقة أثناء فتح البورصة المصرية (من الأحد إلى الخميس، من 10:00 إلى 15:00 بتوقيت القاهرة)، في الصفحة التي تعرضها. ويتحدث الذهب والفضة أيضًا في أيام الأسبوع خارج هذه الساعات.",
  "Sharia-compliant only": "المتوافقة مع الشريعة فقط", "Gold funds in Egypt": "صناديق الذهب في مصر",
  "The Egyptian Exchange has no listed gold-mining shares. Egyptians who want gold as an investment use gold funds instead: mutual funds that hold gold and are bought and sold through the fund manager or your bank, not on the EGX. Their price follows the gold price above, so use the Gold analysis to judge the trend. Each fund's latest unit price and its date show below.": "لا توجد في البورصة المصرية أسهم مدرجة لشركات تعدين الذهب. من يريد الذهب استثمارًا يلجأ إلى صناديق الذهب: صناديق استثمار تملك ذهبًا وتُشترى وتُباع عبر مدير الصندوق أو بنكك، لا في البورصة. سعرها يتبع سعر الذهب أعلاه، فاستخدم تحليل الذهب للحكم على الاتجاه. يظهر بالأسفل آخر سعر لوثيقة كل صندوق وتاريخه.",
  "Sharia": "شرعي",
  "What's new in 3.0": "الجديد في الإصدار 3.0", "Added in 3.0": "أُضيف في الإصدار 3.0", "What's new in 3.1": "الجديد في الإصدار 3.1",
  "Chart patterns:": "النماذج الفنية:", "indicators 10 and 11 now find head and shoulders, double and triple tops and bottoms, and triangles for you (shown, not counted in the score).":
    "المؤشران 10 و11 يكتشفان لك الآن الرأس والكتفين والقمم والقيعان المزدوجة والثلاثية والمثلثات (تظهر ولا تُحسب في النقاط).",
  "On the phone:": "على الهاتف:", "Import CSV, Export to Excel and Save as PDF work, and you can pull a page down to refresh it.":
    "استيراد CSV والتصدير إلى Excel والحفظ بصيغة PDF تعمل الآن، ويمكنك سحب الصفحة لأسفل لتحديثها.",
  "Notifications on the computer:": "إشعارات على الكمبيوتر:", "alerts and reminders show as Windows and Mac notifications while the app is open.":
    "تظهر التنبيهات والتذكيرات كإشعارات ويندوز وماك أثناء فتح التطبيق.",
  "Website:": "الموقع:", "the app's website, with the button above.": "موقع التطبيق، من الزر أعلاه.",
  "Chart patterns (indicators 10 and 11) are found on the swing points, which are marked on the chart: check there what the app found.":
    "النماذج الفنية (المؤشران 10 و11) تُكتشف من القمم والقيعان المحددة على الرسم البياني: راجع هناك ما وجده التطبيق.", "Home:": "الرئيسية:", "a dashboard for your level, from Rookie to Professional, with your watchlist.": "لوحة حسب مستواك، من مبتدئ إلى محترف، مع قائمة المتابعة.",
  "Budget and how to invest:": "الميزانية وكيف تستثمر:", "an emergency fund first, then what you can invest and how to split it (Portfolio page).": "صندوق طوارئ أولًا، ثم ما يمكنك استثماره وكيف توزعه (صفحة المحفظة).",
  "Sharia-compliant stocks:": "الأسهم المتوافقة مع الشريعة:", "a badge on stocks in the EGX33 Shariah Index, and a filter in the Screener.": "علامة على أسهم مؤشر EGX33 الشرعي، وفلتر في فرز الأسهم.",
  "Gold funds:": "صناديق الذهب:", "the gold funds sold in Egypt with their latest prices, on the Gold & Silver page.": "صناديق الذهب المتاحة في مصر بآخر أسعارها، في صفحة الذهب والفضة.",
  "No trial:": "بلا نسخة تجريبية:", "the app works fully for everyone, with no unlock code.": "يعمل التطبيق كاملًا للجميع، بلا رمز فتح.",
  "Calendar and News:": "التقويم والأخبار:", "rate decisions and Egypt's debt dates, and headlines on your own stocks.": "قرارات الفائدة ومواعيد ديون مصر، وعناوين أخبار أسهمك.",
  "Tailored to you:": "مفصّل لك:", "What to do follows your risk profile once you answer My trading rules.": "\"ماذا تفعل\" يتبع ملف المخاطرة بعد إجابتك عن قواعد التداول الخاصة بي.",
  "Safer portfolio:": "محفظة أكثر أمانًا:", "codes are checked, the same stock is kept once, and your data stays in a small database on this device.": "الرموز تُراجع، والسهم نفسه يُحفظ مرة واحدة، وبياناتك تبقى في قاعدة بيانات صغيرة على هذا الجهاز.",
  "New look:": "مظهر جديد:", "the graphite and violet theme and icon.": "ألوان وأيقونة بالرمادي الداكن والبنفسجي.",
};
// pieces reused by the rules below
const UPDN = { above: "أعلى", below: "أدنى", up: "صعودًا", down: "هبوطًا", UP: "صعودًا", DOWN: "هبوطًا", rising: "صاعد", falling: "هابط" };
const ALIGN = (a) => a.replace(/ \(uptrend order\)$/, " (ترتيب صاعد)").replace(/ \(downtrend order\)$/, " (ترتيب هابط)").replace(/^mixed \(intermingling\)$/, "متداخلة (بلا ترتيب)");
const GROUP = { industry: "النشاط", sector: "القطاع", market: "السوق" };
const tx = (s) => tr(s) || s;
// Sentences assembled from parts
const AR_RULES = [
  [/^Your stop \((\S+)\) is above the margin-call price \((\S+)\): add margin early or keep the short smaller\.$/, (m) => `وقف الخسارة (${m[1]}) أعلى من سعر طلب الهامش (${m[2]}): أضف هامشًا مبكرًا أو اجعل مركز البيع أصغر.`],
  [/^A dividend is usually paid around (\S+): while you are short you pay it to the lender\.$/, (m) => `تُصرف التوزيعات عادةً نحو ${m[1]}: أثناء البيع على المكشوف تدفعها أنت للمُقرض.`],
  [/^Short (\S+) is up (\S+)% today, close to the exchange's daily limit: check your stop and margin$/, (m) => `مركز البيع على ${m[1]} ارتفع سعره ${m[2]}% اليوم واقترب من الحد اليومي للبورصة: راجع وقف الخسارة والهامش`],
  [/^Short (\S+) jumped (\S+)% today: a possible short squeeze, check your stop$/, (m) => `سعر ${m[1]} قفز ${m[2]}% اليوم: قد يكون ضغطًا على البائعين، راجع وقف الخسارة`],
  // 3.1: chart patterns (steps 10 and 11)
  [/^(.+?) at (.+); neckline (\S+)\. (?:Price closed (below|above) the neckline: the course's First (Sell|Buy) sign; a failed retest of the neckline confirms it|Not broken yet: a close (below|above) (\S+) on good volume would be the signal)$/,
    (m) => `${AR[m[1]] || m[1]} عند ${m[2]}؛ خط العنق ${m[3]}. ` + (m[4]
      ? `أغلق السعر ${m[4] === "below" ? "أسفل" : "أعلى"} خط العنق: إشارة ${m[5] === "Sell" ? "بيع" : "شراء"} أولية حسب المنهج، وفشل إعادة اختبار خط العنق يؤكدها`
      : `لم يُكسر بعد: إغلاق ${m[6] === "below" ? "أسفل" : "أعلى"} ${m[7]} بحجم تداول جيد سيكون الإشارة`)],
  [/^(.+? triangle) \((usually breaks up|usually breaks down|usually continues the trend before it)\)\. (?:Closed above (\S+): breakout up; a retest that holds confirms it|Closed below (\S+): breakdown; a retest that stays below confirms it|Inside it \((\S+) to (\S+)\): Hold, and wait for a close outside on high volume)$/,
    (m) => `${AR[m[1]] || m[1]} (${{ "usually breaks up": "غالبًا يخترق لأعلى", "usually breaks down": "غالبًا يكسر لأسفل", "usually continues the trend before it": "غالبًا يكمل الاتجاه السابق" }[m[2]]}). ` +
      (m[3] ? `أغلق أعلى من ${m[3]}: اختراق لأعلى، وإعادة اختبار ناجحة تؤكده` : m[4] ? `أغلق أدنى من ${m[4]}: كسر لأسفل، وبقاء السعر أسفله عند إعادة الاختبار يؤكده`
        : `داخله (من ${m[5]} إلى ${m[6]}): احتفظ، وانتظر إغلاقًا خارجه بحجم تداول مرتفع`)],
  // 3.0
  [/^Tailored to you as a (Careful|Balanced|Bold) investor$/, (m) => `مخصّص لك كمستثمر ${AR[m[1]]}`],
  [/^Your rules buy from: (.+)$/, (m) => `قواعدك تشتري ابتداءً من: ${AR[m[1]] || m[1]}`],
  [/^Risk per trade: ([\d.]+)%(?: · Max in one stock: (\d+)%)?(?: · Cash kept aside: (\d+)%)?$/,
    (m) => [`المخاطرة للصفقة: ${m[1]}%`, m[2] && `أقصى نسبة لسهم واحد: ${m[2]}%`, m[3] && `السيولة الاحتياطية: ${m[3]}%`].filter(Boolean).join(" · ")],
  [/^Set on (\S+)\. Review your answers once a year, or sooner if your income, savings or plans change\.$/,
    (m) => `حُدّد في ${m[1]}. راجع إجاباتك مرة كل سنة، أو قبل ذلك إذا تغيّر دخلك أو مدخراتك أو خططك.`],
  [/^Capped by your limit of ([\d.]+)% of your cash in one stock\.$/, (m) => `محدود بحدّك وهو ${m[1]}% من سيولتك في سهم واحد.`],
  // 2.3
  [/^(Cash|Bonus shares|Cash and bonus shares) · (regular|often)$/, (m) => `${AR[m[1]]} · ${m[2] === "regular" ? "منتظم" : "متكرر"}`],
  [/^1 for every ([\d.,]+)$/, (m) => `سهم مجاني لكل ${m[1]}`],
  [/^Checked (\d+) companies · (\d+) paid dividends in the last 5 years(?: · (\d+) have no data on Yahoo Finance)?$/,
    (m) => `فُحصت ${m[1]} شركة · ${m[2]} وزّعت أرباحًا في آخر 5 سنوات${m[3] ? ` · ${m[3]} بلا بيانات في Yahoo Finance` : ""}`],
  [/^\(score (\d+) of 24\)$/, (m) => `(النقاط ${m[1]} من 24)`],
  [/^Your profile: (Careful|Balanced|Bold)$/, (m) => `ملفك: ${AR[m[1]]}`],
  [/^(\d+) stocks$/, (m) => `${m[1]} أسهم`],
  [/^Your limit of ([\d.]+)% total loss at the stops was reached, so the rest stays in cash\.$/, (m) => `بلغت حدك للخسارة الإجمالية عند وقف الخسارة (${m[1]}%)، فيبقى الباقي سيولة.`],
  [/^Ex-dividend drop on (\S+) \(([\d.]+) EGP dividend\), not a signal$/, (m) => `هبوط بسبب استحقاق توزيع في ${m[1]} (توزيع ${m[2]} جنيه)، وليس إشارة`],
  [/^Only (\d+) stocks meet your rules today, so the rest stays in cash\. That is normal in a weak market\.$/, (m) => `${m[1]} أسهم فقط تطابق قواعدك اليوم، فيبقى الباقي سيولة. هذا طبيعي في السوق الضعيف.`],
  [/^(\d+)\. (.+)$/, (m) => (AR[m[2]] ? `${m[1]}. ${AR[m[2]]}` : null)],
  [/^(\S+)% of the replays reached neither within (\d+) trading days; the price then decides those\.$/, (m) => `${m[1]}% من عمليات المحاكاة لم تصل إلى أيٍّ منهما خلال ${m[2]} يوم تداول؛ والسعر وقتها هو الذي يحسمها.`],
  // 2.2.2: checklist readings
  [/^support (\S+) \| resistance (\S+)$/, (m) => `الدعم ${m[1]} | المقاومة ${m[2]}`],
  [/^Mid-range: (\S+)% above support, (\S+)% below resistance$/, (m) => `منتصف النطاق: ${m[1]}% فوق الدعم، و${m[2]}% تحت المقاومة`],
  [/^Uptrend: (\d+) higher highs and higher lows$/, (m) => `اتجاه صاعد: ${m[1]} قمم وقيعان أعلى`],
  [/^Downtrend: (\d+) lower highs and lower lows$/, (m) => `اتجاه هابط: ${m[1]} قمم وقيعان أدنى`],
  [/^No clear trend \(HH (\d+), HL (\d+), LH (\d+), LL (\d+)\)$/, (m) => `لا يوجد اتجاه واضح (قمم أعلى ${m[1]}، قيعان أعلى ${m[2]}، قمم أدنى ${m[3]}، قيعان أدنى ${m[4]})`],
  [/^(MA\d+ \S+ \| MA\d+ \S+ \| MA\d+ \S+): (.+?)(?:; last cross (\d+x\d+) (UP|DOWN) on (\S+))?$/,
    (m) => `${m[1]}: ${ALIGN(m[2])}${m[3] ? `؛ آخر تقاطع ${m[3]} ${UPDN[m[4]]} في ${m[5]}` : ""}`],
  [/^(Rising|Falling) price on (above-average|light) volume \(.+\)\. Today (\S+)x the 20-day average\.?$/, (m) =>
    `${{ "Rising above-average": "سعر صاعد بحجم تداول أعلى من المتوسط (المشترون مسيطرون)", "Falling above-average": "سعر هابط بحجم تداول أعلى من المتوسط (البائعون مسيطرون)",
      "Falling light": "سعر هابط بحجم تداول ضعيف (البيع يضعف)", "Rising light": "سعر صاعد بحجم تداول ضعيف (الشراء يضعف)" }[`${m[1]} ${m[2]}`]}. اليوم ${m[3]}× متوسط 20 يومًا.`],
  [/^Latest candle: (.+)$/, (m) => `آخر شمعة: ${tx(m[1])}`],
  [/^(.+) on (\S+), confirmed by a (higher|lower) close$/, (m) => `${tx(m[1])} في ${m[2]}، تأكدت بإغلاق ${m[3] === "higher" ? "أعلى" : "أدنى"}`],
  [/^(.+) today: needs the next candle to confirm$/, (m) => `${tx(m[1])} اليوم: تحتاج الشمعة التالية للتأكيد`],
  [/^RSI (\S+) \((rising|falling) from (\S+)\), zone (.+?)(?:; (negative|positive) divergence)?$/,
    (m) => `RSI ${m[1]} (${m[2] === "rising" ? "صاعد" : "هابط"} من ${m[3]})، المنطقة ${tx(m[4])}${m[5] ? `؛ دايفرجنس ${m[5] === "negative" ? "سلبي" : "إيجابي"}` : ""}`],
  [/^Open gap (up|down) on (\S+) \((\S+) to (\S+)\), volume (\S+)x$/, (m) => `فجوة مفتوحة ${UPDN[m[1]]} في ${m[2]} (من ${m[3]} إلى ${m[4]})، الحجم ${m[5]}×`],
  [/^MACD (\S+) (above|below) its signal (\S+), (above|below) zero; histogram (growing|shrinking)(?:; last cross (up|down) on (\S+))?$/,
    (m) => `MACD ${m[1]} ${UPDN[m[2]]} من خط الإشارة ${m[3]}، و${UPDN[m[4]]} من الصفر؛ الأعمدة ${m[5] === "growing" ? "تكبر" : "تصغر"}${m[6] ? `؛ آخر تقاطع ${UPDN[m[6]]} في ${m[7]}` : ""}`],
  // what would change the signal, trade plan
  [/^MA(\d+) crossing (above|below) MA(\d+) = (.+)$/, (m) => `تقاطع MA${m[1]} ${m[2] === "above" ? "لأعلى" : "لأسفل"} مع MA${m[3]} = ${tx(m[4])}`],
  [/^a close above (\S+) on above-average volume = breakout$/, (m) => `إغلاق أعلى من ${m[1]} بحجم تداول أعلى من المتوسط = اختراق`],
  [/^a close below (\S+) = support broken$/, (m) => `إغلاق أدنى من ${m[1]} = كسر الدعم`],
  [/^Resistance at (\S+) comes before the target: take partial profit there if bearish candles appear\.?$/, (m) => `المقاومة عند ${m[1]} تسبق الهدف: جنِ جزءًا من الربح عندها إذا ظهرت شموع هابطة.`],
  [/^([\d.,]+)% (below|above)$/, (m) => `${m[1]}% ${m[2] === "below" ? "أسفل" : "أعلى"}`],
  // company rating, key figures, amounts
  [/^(Strong|Fair|Weak|Not enough data|Not rated) · (\d+)$/, (m) => `${AR[m[1]]} · ${m[2]}`],
  [/^(Couldn't load fundamentals: )?(\d+) good, (\d+) fair and (\d+) poor out of (\d+) checks( Bank: margin and debt checks don't apply to banks and are skipped\.)?$/,
    (m) => `${m[1] ? "تعذّر تحميل البيانات المالية: " : ""}${m[2]} جيد و${m[3]} متوسط و${m[4]} ضعيف من ${m[5]} معايير${m[6] ? " بنك: معايير الهوامش والديون لا تنطبق على البنوك فلم تُحسب." : ""}`],
  // 3.0: checklist step 13, fundamental analysis
  [/^(Strong|Fair|Weak), (\d+)\/100: (.+)$/, (m) => `${AR[m[1]]}، ${m[2]} من 100: ${tx(m[3])}`],
  [/^(industry|sector|market) median (\S+)$/, (m) => `الوسيط في ${GROUP[m[1]]} ${m[2]}`],
  [/^(.*?)(?:^| · )market cap (\S+) bn EGP$/, (m) => `${m[1] ? m[1].split(" · ").map(tx).join(" · ") + " · " : ""}القيمة السوقية ${m[2]} مليار جنيه`],
  [/^(.+) · (.+)$/, (m) => (AR[m[1]] && AR[m[2]] ? `${AR[m[1]]} · ${AR[m[2]]}` : null)],
  [/^Now (\S+) · (\S+)% of range$/, (m) => `الآن ${m[1]} · ${m[2]}% من النطاق`],
  [/^(-?[\d.,]+) bn EGP$/, (m) => `${m[1]} مليار جنيه`], [/^(-?[\d.,]+) mn EGP$/, (m) => `${m[1]} مليون جنيه`],
  [/^(-?[\d.,]+) bn$/, (m) => `${m[1]} مليار`], [/^(-?[\d.,]+) mn$/, (m) => `${m[1]} مليون`],
  [/^(-?[\d.,]+) EGP$/, (m) => `${m[1]} جنيه`], [/^(-?[\d.,]+) EGP \((\S+)\)$/, (m) => `${m[1]} جنيه (${m[2]})`],
  [/^(\$[\d.,]+) · ([\d.,]+) EGP$/, (m) => `${m[1]} · ${m[2]} جنيه`],
  [/^today · (\S+)$/, (m) => `اليوم · ${m[1]}`],
  // back-test, time machine, screener, watchlist, about
  [/^(\d{4}-\d\d-\d\d) to (\d{4}-\d\d-\d\d)$/, (m) => `من ${m[1]} إلى ${m[2]}`],
  [/^([\d,]+) replays, seed (\d+), daily moves from (\S+) to (\S+)\. A day that touches both the stop and the target counts as the stop\.$/,
    (m) => `${m[1]} محاكاة، البذرة ${m[2]}، من حركات يومية بين ${m[3]} و${m[4]}. اليوم الذي يلمس وقف الخسارة والهدف معًا يُحسب وقف خسارة.`],
  [/^Rated (\d+) companies · (\d+) met the quality filter · checked the top (\d+) with technical and fundamental analysis(?: · (\d+) skipped \(no price history\))? · (\d+) match\. Click a column header to sort\.$/,
    (m) => `قُيّمت ${m[1]} شركة · ${m[2]} اجتازت شرط الجودة · فُحصت أفضل ${m[3]} بالتحليل الفني والأساسي${m[4] ? ` · تُجووزت ${m[4]} (بلا أسعار تاريخية)` : ""} · ${m[5]} مطابقة. اضغط عنوان أي عمود للترتيب.`],
  [/^Checking (\d+) stocks…$/, (m) => `جارٍ فحص ${m[1]} أسهم…`],
  [/^Version (\S+)\. Your settings are saved in (.+)\.$/, (m) => `الإصدار ${m[1]}. إعداداتك محفوظة في ${m[2]}.`],
  [/^Remove (\S+)$/, (m) => `حذف ${m[1]}`],
  [/^Couldn't analyse (.+)$/, (m) => `تعذّر تحليل ${m[1] === "this stock" ? "هذا السهم" : m[1]}`],
  [/^(.*) Indicators that need daily history are marked "Not checked"\. Import a CSV of daily prices for the full checklist\.$/,
    (m) => `${tx(m[1])} المؤشرات التي تحتاج أسعارًا يومية مكتوب عليها «لم تُفحص». استورد ملف CSV بالأسعار اليومية للحصول على القائمة كاملة.`],
  // 2.0: the signal is the score of the ticked indicators
  [/^(.+); capped at Alarm because only a snapshot is available, without daily history\.?$/i, (m) => `${tr(m[1]) || m[1]}؛ الإشارة محدودة عند التنبيه لأنها لقطة فقط بدون أسعار يومية`],
  [/^score ([+-]?\d+) from (\d+) ticked indicators \(.+\)\.?$/i, (m) => `النقاط ${m[1]} من ${m[2]} مؤشرات محددة (تأكيد عند 9 فأكثر، أولي عند 5، تنبيه عند 2؛ وبالمثل تحت الصفر للبيع)`],
  [/^(.+); capped because (.+)$/i, (m) => `${tr(m[1]) || m[1]}؛ الإشارة محدودة لأن ${m[2].split(" and ").map((x) => tr(x) || x).join(" و")}`],
  [/^Update available: (.+)$/, (m) => `يوجد تحديث: ${m[1]}`],
  [/^Version (\S+) is available$/, (m) => `الإصدار ${m[1]} متاح`],
  [/^Version (\S+)$/, (m) => `الإصدار ${m[1]}`],
  [/^(\S+): signal changed from (.+) to (.+)$/, (m) => `${m[1]}: تغيّرت الإشارة من «${AR[m[2]] || m[2]}» إلى «${AR[m[3]] || m[3]}»`],
  [/^(\S+) closed at (\S+): at or (above|below) your alert price (\S+)$/, (m) => `${m[1]} أغلق عند ${m[2]}: عند سعر التنبيه ${m[4]} أو ${m[3] === "above" ? "أعلى" : "أدنى"}`],
  [/^(\d+) closed$/, (m) => `${m[1]} مغلقة`], [/^(\d+) of (\d+)$/, (m) => `${m[1]} من ${m[2]}`],
  [/^(\S+) is on your watchlist$/, (m) => `${m[1]} في قائمة المتابعة`],
  // 1.7: moving averages you choose, market health
  [/^Moving averages (\d+) \/ (\d+) \/ (\d+)$/, (m) => `المتوسطات المتحركة ${m[1]} / ${m[2]} / ${m[3]}`],
  [/^price is still (above|below) MA(\d+)$/, (m) => `السعر ما زال ${m[1] === "above" ? "أعلى" : "أدنى"} من متوسط ${m[2]}`],
  [/^Snapshot only: the signal stops at Alarm$/, () => "لقطة فقط: الإشارة لا تتجاوز مستوى التنبيه"],
  [/^Not checked: needs daily price history$/, () => "لم تُفحص: تحتاج أسعارًا يومية تاريخية"],
  [/^Not checked: no support or resistance levels available$/, () => "لم تُفحص: لا توجد مستويات دعم أو مقاومة"],
  [/^TradingView snapshot \(latest session\)$/, () => "لقطة من TradingView (آخر جلسة)"],
  [/^Indicators not counted: (.+)$/, (m) => `مؤشرات غير محسوبة: ${m[1]}`],
  [/^Signal unchanged: (.+)$/, (m) => `الإشارة لم تتغير: ${AR[m[1]] || m[1]}`],
  [/^Signal: (.+) → (.+)$/, (m) => `الإشارة: ${AR[m[1]] || m[1]} ← ${AR[m[2]] || m[2]}`],
  [/^(Untick|Tick) → (.+)$/, (m) => `${m[1] === "Untick" ? "إلغاء" : "تحديد"} ← ${AR[m[2]] || m[2]}`],
  [/^Count indicator (\d+) in the signal$/, (m) => `احسب المؤشر ${m[1]} في الإشارة`],
  [/^Moving averages (.+) saved$/, (m) => `تم حفظ المتوسطات المتحركة ${m[1]}`],
  [/^Market: (Healthy|Mixed|Weak)$/, (m) => `السوق: ${{ Healthy: "قوي", Mixed: "متذبذب", Weak: "ضعيف" }[m[1]]}`],
  [/^(above|below) its 50-day average, (above|below) its 200-day$/, (m) => `${m[1] === "above" ? "أعلى" : "أدنى"} من متوسط 50 يومًا، و${m[2] === "above" ? "أعلى" : "أدنى"} من متوسط 200 يوم`],
  [/^(\d+)% of (\d+) stocks above their 50-day average \((\d+)% above 200-day\)$/, (m) => `${m[1]}% من ${m[2]} سهمًا أعلى من متوسط 50 يومًا (${m[3]}% أعلى من متوسط 200 يوم)`],
  [/^(\d+) up · (\d+) down today$/, (m) => `${m[1]} صاعد · ${m[2]} هابط اليوم`],
  // 2.2.1: prices at most 15 minutes old
  [/^Last close: (.+?) · (.+)$/, (m) => `آخر إغلاق: \u2066${m[1]}\u2069 · ${m[2]}`],  // 4.0: the date is kept left-to-right
  [/^Today so far \(up to 15 minutes delayed\) · (.+)$/, (m) => `اليوم حتى الآن (متأخر حتى 15 دقيقة) · ${m[1]}`],
  // 2.1
  [/^\(score ([+-]?\d+)\)$/, (m) => `(النقاط ${m[1]})`],
  [/^(\S+): score ([+-]?\d+) \((.+)\) reached your alert score ([+-]?\d+)$/, (m) => `${m[1]}: النقاط ${m[2]} (${AR[m[3]] || m[3]}) بلغت نقاط التنبيه ${m[4]}`],
  [/^No internet: showing (\S+) as saved on (.+)$/, (m) => `لا يوجد اتصال: عرض ${m[1]} كما حُفظ في ${m[2]}`],
  // time machine
  [/^within (\d+) trading days$/, (m) => `خلال ${m[1]} يوم تداول`], [/^(\S+)R plan$/, (m) => `خطة ${m[1]}R`],
  [/^(Close to a coin flip|Close to break-even|Leans toward the target|Leans toward the stop|Strongly toward the target|Strongly toward the stop): the target came first in (\d+)% of the replays that reached one side; a (\S+)R plan needs (\d+)% to break even\.?$/,
    (m) => `${{ "Close to a coin flip": "قريب من رمي العملة", "Close to break-even": "قريب من التعادل", "Leans toward the target": "يميل نحو الهدف", "Leans toward the stop": "يميل نحو وقف الخسارة", "Strongly toward the target": "يميل بقوة نحو الهدف", "Strongly toward the stop": "يميل بقوة نحو وقف الخسارة" }[m[1]]}: وصل السعر إلى الهدف أولًا في ${m[2]}% من عمليات المحاكاة التي بلغت أحد الجانبين، وخطة ${m[3]}R تحتاج ${m[4]}% لتتعادل.`],
  [/^Same signal \((.+)\) on (\d+) past days: target first (\d+), stop first (\d+), neither (\d+)\.?$/, (m) => `نفس الإشارة (${AR[m[1]] || m[1]}) في ${m[2]} يومًا سابقًا: الهدف أولًا ${m[3]}، وقف الخسارة أولًا ${m[4]}، لا هذا ولا ذاك ${m[5]}.`],
  [/^The same signal \((.+)\) appeared on only (\d+) past days: too few to judge\.?$/, (m) => `ظهرت نفس الإشارة (${AR[m[1]] || m[1]}) في ${m[2]} يومًا سابقًا فقط: عدد قليل لا يكفي للحكم.`],
  [/^Price after (\d+) trading days: median (\S+) EGP, 90% of replays between (\S+) and (\S+?)\.?$/, (m) => `السعر بعد ${m[1]} يوم تداول: الوسيط ${m[2]} جنيه، و90% من عمليات المحاكاة بين ${m[3]} و${m[4]}.`],
];
function tr(text) {
  const k = text.trim();
  if (!k || /[؀-ۿ]/.test(k)) return null;  // already Arabic: translating again could loop the observer forever
  const bare = k.replace(/\.$/, "");
  if (!bare) return null;  // a lone "." (e.g. after a bold name) must not stop the whole translation
  const hit = AR[k] || AR[bare] || AR[bare[0].toLowerCase() + bare.slice(1)];
  if (hit) return hit;
  for (const [re, fn] of AR_RULES) { const m = k.match(re); const v = m && fn(m); if (v) return v; }
  return null;
}
// A signed number inside an Arabic sentence keeps its sign on the left (+8, -5)
const signs = (t) => (/[\u0600-\u06FF]/.test(t) ? t.replace(/(^|[\s(:،])([+-]\d(?:[\d.,]*\d)?%?)/g, "$1\u2066$2\u2069") : t);
function trNode(n) {
  if (n.nodeType === 3) {
    const v = tr(n.nodeValue);
    if (v && v !== n.nodeValue.trim()) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), () => signs(/\d.*جنيه$/.test(v) ? `\u2067${v}\u2069` : v));
  } else if (n.nodeType === 1 && !["SCRIPT", "STYLE", "CANVAS"].includes(n.tagName)) {
    for (const a of ["placeholder", "title", "aria-label"]) { const v = n.hasAttribute(a) && tr(n.getAttribute(a)); if (v) n.setAttribute(a, v); }
    n.childNodes.forEach(trNode);
  }
}
function startArabic() {
  document.documentElement.lang = "ar"; document.documentElement.dir = "rtl";
  trNode(document.body);
  // Translated text has no entry of its own, so the observer settles after one pass
  new MutationObserver((ms) => ms.forEach((m) => {
    if (m.type === "characterData") trNode(m.target);
    else if (m.type === "attributes") { const v = tr(m.target.getAttribute(m.attributeName) || ""); if (v) m.target.setAttribute(m.attributeName, v); }
    else m.addedNodes.forEach(trNode);
  })).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
}

/* 4.0: About (what the app does, why Mo'ashir Trade) and the Settings card */
Object.assign(AR, {
  "What the app does": "ماذا يفعل التطبيق", "Why Mo'ashir Trade": "لماذا مؤشر تريد", "Settings": "الإعدادات",
  "Analyze:": "التحليل:", "one clear signal for any EGX stock, with the entry, stop and target, and why.": "إشارة واضحة لأي سهم في البورصة المصرية، مع سعر الدخول ووقف الخسارة والهدف، وسبب الإشارة.",
  "Watchlist and alerts:": "قائمة المتابعة والتنبيهات:", "your stocks in one list, with notifications when a price or signal changes.": "أسهمك في قائمة واحدة، مع إشعار عند تغيّر السعر أو الإشارة.",
  "Screener:": "فرز الأسهم:", "find stocks by signal, company quality, sector, Sharia and short selling.": "ابحث عن الأسهم حسب الإشارة وجودة الشركة والقطاع والتوافق مع الشريعة والبيع على المكشوف.",
  "Portfolio:": "المحفظة:", "your holdings, profit and loss, budget, trade journal and practice trades.": "ما تملكه، والربح والخسارة، والميزانية، وسجل الصفقات، وصفقات التدريب.",
  "Short selling:": "البيع على المكشوف:", "the EGX short list, margin call and forced buy-back prices, and the cost of a short.": "قائمة البورصة للبيع على المكشوف، وسعر طلب تغطية الهامش وسعر إعادة الشراء الإجباري، وتكلفة المركز.",
  "Market context:": "صورة السوق:", "gold and silver, CBE and US Fed rate decisions, dividends and news on your stocks.": "الذهب والفضة، وقرارات الفائدة للبنك المركزي المصري والفيدرالي الأمريكي، والتوزيعات، وأخبار أسهمك.",
  "Free, with no trial or paywall:": "مجاني بلا فترة تجربة أو اشتراك:", "every feature works for everyone.": "كل المزايا متاحة للجميع.",
  "One method, shown in full:": "منهج واحد معروض بالكامل:", "every indicator and its points are on screen, so you can check the signal yourself.": "كل مؤشر ونقاطه أمامك على الشاشة، لتتحقق من الإشارة بنفسك.",
  "Made for you:": "مصمم لك:", "advice follows your level and risk profile, and differs for a cash holder and a shareholder.": "النصيحة تتبع مستواك وملف المخاطرة لديك، وتختلف بين من يملك سيولة ومن يملك السهم.",
  "Built for the EGX:": "مصمم للبورصة المصرية:", "Arabic and English, Sharia badges, the EGX short-selling rules and Egypt's rate calendar.": "عربي وإنجليزي، وشارات التوافق مع الشريعة، وقواعد البيع على المكشوف في البورصة، وتقويم الفائدة في مصر.",
  "Test before you trade:": "اختبر قبل أن تتداول:", "back-test a signal, replay a trade with the Time machine, or practise with pretend money.": "اختبر الإشارة على الماضي، أو أعد تشغيل صفقة بآلة الزمن، أو تدرّب بأموال افتراضية.",
  "Private:": "خصوصية:", "no account and no sign-in; your data stays on your own device.": "بلا حساب ولا تسجيل دخول؛ بياناتك تبقى على جهازك.",
  "Everywhere:": "في كل مكان:", "Windows, Mac and Android, plus a Claude skill and connector.": "ويندوز وماك وأندرويد، إضافة إلى مهارة وموصل في Claude.",
  "Theme": "المظهر", "Language": "اللغة", "Text size": "حجم الخط", "Up and down colours": "ألوان الصعود والهبوط", "Digits": "الأرقام",
  "Follow the device": "مثل الجهاز", "Dark": "داكن", "Light": "فاتح", "Normal": "عادي", "Large": "كبير", "Extra large": "كبير جدًا",
  "Green and red": "أخضر وأحمر", "Blue and orange (easier to tell apart)": "أزرق وبرتقالي (أسهل في التمييز)",
  "Western (123)": "غربية (123)", "Arabic (١٢٣)": "عربية (١٢٣)",
});

/* 4.0: Screener presets and sort */
Object.assign(AR, {
  "Best buys": "أفضل فرص الشراء", "All buys": "كل إشارات الشراء", "Sharia buys": "شراء متوافق مع الشريعة", "Short ideas": "أفكار للبيع على المكشوف",
  "Every signal": "كل الإشارات", "Quick searches": "بحث سريع", "Sort by": "ترتيب حسب", "Score": "النقاط", "Company quality": "جودة الشركة",
  "This year": "منذ بداية العام", "Dividend yield": "عائد التوزيع", "P/E, lowest first": "مكرر الربحية، الأقل أولًا", "Code": "الرمز",
});

/* 4.0: dialogs and Settings buttons */
Object.assign(AR, {
  "Back": "رجوع", "Close": "إغلاق", "Show the welcome tour again": "اعرض جولة الترحيب مرة أخرى", "Answer the risk questions again": "أجب عن أسئلة المخاطرة مرة أخرى",
  "Your profile:": "ملفك:",
});

/* 4.0 stage 4: watchlists */
Object.assign(AR, {
  "List": "القائمة", "New list": "قائمة جديدة", "Rename": "إعادة تسمية", "Delete list": "احذف القائمة", "By signal": "حسب الإشارة",
  "By today's change": "حسب تغير اليوم", "By score": "حسب النقاط", "Buy signals only": "إشارات الشراء فقط",
  "On a phone: swipe a row left to remove it, right to set an alert.": "على الهاتف: اسحب الصف لليسار لإزالته، ولليمين لضبط تنبيه.",
  "Code or name, e.g. COMI": "الرمز أو الاسم، مثل COMI أو التجاري الدولي", "Add a code or name": "أضف رمزًا أو اسمًا",
});

/* 4.0 stage 5: Analyze */
Object.assign(AR, {
  "Plan this trade": "خطط لهذه الصفقة", "Share": "مشاركة", "Live price on EGX": "السعر الحي على موقع البورصة", "Full screen": "ملء الشاشة",
  "Technical details": "التفاصيل الفنية", "Add to my portfolio": "أضف إلى محفظتي", "Add to practice portfolio": "أضف إلى المحفظة التجريبية",
  "Signal track record": "سجل أداء الإشارات", "Show track record": "اعرض سجل الأداء", "What the signal means": "معنى الإشارة",
  "Over about the last year of this stock: each time the signal changed, did the price move its way 20 trading days later? Past results do not predict future results.":
    "خلال العام الأخير تقريبًا لهذا السهم: في كل مرة تغيرت فيها الإشارة، هل تحرك السعر في اتجاهها بعد 20 يوم تداول؟ النتائج السابقة لا تتنبأ بالمستقبل.",
});

/* 4.0 stage 6: alerts and portfolio */
Object.assign(AR, {
  "Notifications": "الإشعارات", "A short summary after the close": "ملخص قصير بعد الإغلاق", "When a signal changes": "عند تغير الإشارة",
  "My price and score alerts": "تنبيهات السعر والنقاط التي أضفتها", "Quiet hours": "ساعات الهدوء", "None": "لا يوجد",
  "10 pm to 8 am": "من 10 مساءً إلى 8 صباحًا", "8 pm to 9 am": "من 8 مساءً إلى 9 صباحًا", "All day (pause notifications)": "طوال اليوم (إيقاف الإشعارات مؤقتًا)",
  "Targets, stops, short-selling warnings and your calendar reminders always notify, except in quiet hours.": "الأهداف ووقف الخسارة وتحذيرات البيع على المكشوف وتذكيرات التقويم تصل دائمًا، إلا في ساعات الهدوء.",
  "Use support and resistance": "استخدم الدعم والمقاومة", "Practice portfolio": "المحفظة التجريبية",
  "Pretend money: try the signals without risk": "أموال افتراضية: جرّب الإشارات بلا مخاطرة",
  "Entry": "الدخول", "Stop": "وقف الخسارة", "Target": "الهدف", "Status": "الحالة",
});

/* 4.0 stage 7 */
Object.assign(AR, {
  "Feedback": "ملاحظاتك", "Send feedback on WhatsApp": "أرسل ملاحظاتك على واتساب",
  "Ideas, problems or questions: send them on WhatsApp to the developer,": "أفكار أو مشاكل أو أسئلة: أرسلها على واتساب إلى المطوّر،",
  "All": "الكل", "Arabic": "العربية", "English": "الإنجليزية", "News language": "لغة الأخبار",
  "Borrow fee for shorts, % a year": "رسوم اقتراض الأسهم للمكشوف، % سنويًا", "Margin interest, % a year": "فائدة الهامش، % سنويًا",
  "The stocks on one chart, as % change over 6 months": "الأسهم على رسم واحد، كنسبة تغير خلال 6 أشهر",
});

/* 4.0: What's new */
Object.assign(AR, {
  "What's new in 4.0": "الجديد في 4.0", "Added in 3.2": "أضيف في 3.2",
  "Easier to start:": "بداية أسهل:", "a short welcome tour, Rookie or Pro, risk questions one at a time, and sample data to try the app.": "جولة ترحيب قصيرة، ومستوى مبتدئ أو محترف، وأسئلة المخاطر سؤالًا سؤالًا، وبيانات تجريبية لتجربة التطبيق.",
  "Find stocks by name:": "ابحث عن الأسهم بالاسم:", "type a code or a company name, in Arabic or English, with your recent searches.": "اكتب الرمز أو اسم الشركة بالعربية أو الإنجليزية، مع آخر ما بحثت عنه.",
  "Several watchlists:": "عدة قوائم متابعة:", "make, rename and sort lists; swipe a row to remove it or set an alert.": "أنشئ القوائم وأعد تسميتها ورتبها؛ واسحب الصف لحذفه أو لضبط تنبيه.",
  "Clearer signals:": "إشارات أوضح:", "a plain-words reason for each signal, a (?) guide, tap a term to learn it, and each signal's track record on the stock.": "سبب بكلمات بسيطة لكل إشارة، ودليل (؟)، واضغط على أي مصطلح لتتعلمه، وسجل أداء كل إشارة على السهم.",
  "Plan this trade:": "خطط لهذه الصفقة:", "add the plan to your portfolio or to a new practice portfolio with pretend money.": "أضف الخطة إلى محفظتك أو إلى محفظة تجريبية جديدة بأموال افتراضية.",
  "Share a picture": "شارك صورة", "of the chart, signal and plan, open the stock's live page on the EGX website, and view the chart full screen.": "للرسم والإشارة والخطة، وافتح صفحة السهم الحية على موقع البورصة، واعرض الرسم بملء الشاشة.",
  "Alerts your way:": "تنبيهات كما تريد:", "choose what notifies you, set quiet hours, get a daily summary, and alerts at support, resistance, targets and stops.": "اختر ما يصلك من إشعارات، وحدد ساعات الهدوء، واحصل على ملخص يومي، وتنبيهات عند الدعم والمقاومة والأهداف ووقف الخسارة.",
  "More for short sellers:": "المزيد للبيع على المكشوف:", "a collateral gauge, a trailing stop, squeeze and daily-limit warnings, the running cost and break-even, and a hedge amount.": "مقياس للضمان، ووقف خسارة متحرك، وتحذيرات من القفزات المفاجئة وحد اليوم، والتكلفة الجارية وسعر التعادل، ومبلغ التحوط.",
  "Also:": "وأيضًا:", "compare stocks on one chart, dividends a year per holding, a news language filter, feedback on WhatsApp, and a small EGX30 widget.": "قارن الأسهم على رسم واحد، والتوزيعات السنوية لكل سهم تملكه، وفلتر لغة الأخبار، وملاحظاتك على واتساب، وأداة صغيرة لمؤشر EGX30.",
  "Since 3.0: your Home dashboard, budget and how to invest, technical and company analysis together, chart patterns, short selling, the trade journal, compare stocks, the sector heatmap, backup files and the Home screen widget.":
    "منذ 3.0: لوحتك الرئيسية، والميزانية وطريقة الاستثمار، والتحليل الفني وتحليل الشركة معًا، والنماذج السعرية، والبيع على المكشوف، وسجل الصفقات، ومقارنة الأسهم، وخريطة القطاعات، وملفات النسخ الاحتياطي، وأداة الشاشة الرئيسية.",
});

/* 4.0: Settings page, Screener tabs, Calendar filter, About */
Object.assign(AR, {
  "Find stocks": "ابحث عن أسهم", "Industries": "القطاعات", "CBE": "البنك المركزي المصري", "Egypt debt": "ديون مصر",
  "Look and language": "المظهر واللغة", "Prices": "الأسعار", "Backup and other devices": "النسخ الاحتياطي والأجهزة الأخرى", "Start again": "البدء من جديد",
  "Or copy a settings code": "أو انسخ رمز الإعدادات", "Data sources": "مصادر البيانات", "How the score works": "كيف تُحسب النقاط",
  "A backup file holds everything, including your trade journal. Load it on any PC or phone to restore it.": "ملف النسخة الاحتياطية يحفظ كل شيء، ومنه سجل صفقاتك. حمّله على أي كمبيوتر أو هاتف لاستعادته.",
  "Prices are 15 minutes delayed during trading hours. Open for the details of each source.": "الأسعار متأخرة 15 دقيقة أثناء التداول. افتح لترى تفاصيل كل مصدر.",
  "Alarm = an early sign: watch closely. First = the first clear signal: the method starts small (or starts reducing). Confirm = several indicators agree: the method's strongest signal. None of these is an order: size every trade with your own rules.":
    "التنبيه = إشارة مبكرة: راقب عن قرب. الأولي = أول إشارة واضحة: تبدأ الطريقة بكمية صغيرة (أو تبدأ التخفيف). التأكيد = عدة مؤشرات متفقة: أقوى إشارة في الطريقة. لا شيء من ذلك أمر تداول: حدّد حجم كل صفقة بقواعدك.",
  "The signal is the score of the ticked indicators: each adds its rung (Confirm +3, First +2, Alarm +1, Hold 0, minus for sells); 9 or more = Confirm, 5 = First, 2 = Alarm.":
    "الإشارة هي مجموع نقاط المؤشرات المحددة: كل مؤشر يضيف درجته (تأكيد +3، أولي +2، تنبيه +1، انتظار 0، وبالسالب للبيع)؛ 9 فأكثر = تأكيد، 5 = أولي، 2 = تنبيه.",
  "Technical and fundamental analysis for Egyptian Exchange stocks, the same way every time: 11 chart indicators, MACD and the company's fundamentals, one signal, and separate advice for a cash holder and a shareholder.":
    "تحليل فني وأساسي لأسهم البورصة المصرية بالطريقة نفسها في كل مرة: 11 مؤشرًا على الرسم و MACD وأساسيات الشركة، وإشارة واحدة، ونصيحة منفصلة لمن معه نقد ولمن يملك السهم.",
  "A new Settings page and tidier pages:": "صفحة إعدادات جديدة وصفحات أكثر ترتيبًا:",
  "all settings in one place, Screener tools in tabs, and the Calendar by CBE, US Fed or Egypt debt.": "كل الإعدادات في مكان واحد، وأدوات الفلتر في تبويبات، والتقويم حسب البنك المركزي المصري أو الفيدرالي الأمريكي أو ديون مصر.",
});
/* 4.1 */
Object.assign(AR, {
  "Notifications are off on this phone.": "الإشعارات متوقفة على هذا الهاتف.",
  "Your alerts are saved, but the phone will not tell you.": "تنبيهاتك محفوظة، لكن الهاتف لن يخبرك بها.",
  "Turn on notifications": "شغّل الإشعارات", "Screener tools": "أدوات فرز الأسهم", "Early sign": "علامة مبكرة", "My list": "قائمتي",
  "Strong company with an early buy sign only: watch it and wait for First or Confirm.": "شركة قوية مع علامة شراء مبكرة فقط: راقبها وانتظر إشارة أولى أو مؤكدة.",
  "Fair company with an early buy sign only: wait for First or Confirm.": "شركة متوسطة مع علامة شراء مبكرة فقط: انتظر إشارة أولى أو مؤكدة.",
});
Object.assign(AR, {
  "What's new in 4.1": "الجديد في 4.1",
  "Portfolio fits your phone:": "المحفظة تناسب هاتفك:",
  "The reason adds up:": "السبب واضح بالأرقام:",
  "Better Arabic:": "عربية أفضل:",
  "Easier to read:": "أسهل في القراءة:",
  "Notifications you can trust:": "إشعارات يمكنك الاعتماد عليها:",
  "each holding, practice trade and journal entry is a card with every number on screen, and you can edit a holding.": "كل سهم وصفقة تجريبية وسجل في بطاقة تظهر كل أرقامها، ويمكنك تعديل ما تملكه.",
  "each signal shows the points of every indicator behind it, and Alarm is called what it is: an early sign.": "كل إشارة تعرض نقاط كل مؤشر وراءها، والتنبيه يوصف كما هو: علامة مبكرة.",
  "a new install opens in your phone's language, company names are in Arabic, and dates and amounts read in the right order.": "التثبيت الجديد يفتح بلغة هاتفك، وأسماء الشركات بالعربية، والتواريخ والمبالغ بالترتيب الصحيح.",
  "large phone text fits, colours are darker on the light theme, and labels are calmer.": "الخط الكبير يناسب الشاشة، والألوان أوضح في المظهر الفاتح، والعناوين أهدأ.",
  "the app asks when you set an alert, and tells you if your phone has them switched off.": "يسألك التطبيق عند ضبط تنبيه، ويخبرك إن كانت الإشعارات متوقفة على هاتفك.",
  "the Back button closes what is open, pages start at the top, news only names your companies, and a removed holding can be undone.": "زر الرجوع يغلق المفتوح أولًا، والصفحات تبدأ من أعلاها، والأخبار عن شركاتك فقط، ويمكن التراجع عن حذف سهم.",
});
Object.assign(AR, {
  "The support below is less than 1R away: poor risk-reward for a short.": "أقرب دعم على مسافة أقل من 1R: العائد ضعيف مقارنة بالمخاطرة في البيع على المكشوف.",
  "Code or name": "الرمز أو الاسم", "e.g. COMI": "مثل COMI", "Return": "العائد", "Cancel": "إلغاء",
});
