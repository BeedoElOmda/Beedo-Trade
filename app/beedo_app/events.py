"""3.0: market calendar and news.

Calendar: interest-rate decisions of the US Federal Reserve (FOMC) and the Central Bank of Egypt (CBE MPC), and the dates
Egypt repays its Eurobonds. They move the EGX, the pound and gold, so a signal close to one carries more risk.
The dates ship with the app (BUILTIN) and are refreshed from calendar/events.json in the GitHub repository, so a new
year's dates can be added without a new app version. A newer file wins; a broken or unreachable one is ignored.

News: headlines only, each linking to its publisher (Google News search feed). The app shows no article text."""
import datetime as dt, json, re, threading, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

CAL_URL = "https://raw.githubusercontent.com/BeedoElOmda/Beedo-Trade/main/calendar/events.json"
FED_SRC = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm"
CBE_SRC = "https://www.cbe.org.eg/en/monetary-policy/monetary-policy-framework"
BOND_SRC = "https://www.africaneurobonds.com/learn/egypt/"
RATE_KINDS = ("fed", "cbe")
KINDS = ("fed", "cbe", "debt")

FED = {"kind": "fed", "en": "US Federal Reserve rate decision", "ar": "قرار الفيدرالي الأمريكي بشأن الفائدة",
       "note_en": "Announced about 9 pm Cairo time, after the EGX close: the market reacts the next session. Moves the dollar and gold.",
       "note_ar": "يُعلن نحو التاسعة مساءً بتوقيت القاهرة بعد إغلاق البورصة، فيظهر أثره في الجلسة التالية. يحرّك الدولار والذهب.",
       "source": FED_SRC}
CBE = {"kind": "cbe", "en": "Central Bank of Egypt rate decision", "ar": "قرار البنك المركزي المصري بشأن الفائدة",
       "note_en": "Announced Thursday evening: the EGX reacts on Sunday. Moves deposit rates, banks and the pound.",
       "note_ar": "يُعلن مساء الخميس، فيظهر أثره في البورصة يوم الأحد. يحرّك عوائد الودائع والبنوك والجنيه.",
       "source": CBE_SRC}


def _bond(date, usd_m, coupon):
    bn = f"{usd_m / 1000:g}"
    return {"date": date, "kind": "debt", "en": f"Egypt repays a US${bn} bn Eurobond", "ar": f"مصر تسدّد سندات دولية بقيمة {bn} مليار دولار",
            "note_en": f"{coupon}% bond reaching maturity. Large repayments draw on dollar reserves and can weigh on the pound.",
            "note_ar": f"سندات بفائدة {coupon}% تستحق. السداد الكبير يسحب من احتياطي الدولار وقد يضغط على الجنيه.",
            "source": BOND_SRC}


BUILTIN = {
    "updated": "2026-12-11",
    "events": [
        {"date": "2026-12-17", **CBE},
        # FOMC 2027 (revised schedule of 12 Nov 2026). The 26-27 Oct meeting discusses strategy only: no rate decision.
        *({"date": d, **FED} for d in ("2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28",
                                        "2027-09-15", "2027-11-17", "2028-01-26")),
        # CBE 2027 dates are added to calendar/events.json when the bank publishes them.
        _bond("2027-01-31", 2000, 7.5), _bond("2027-09-30", 1125, 5.8), _bond("2028-02-21", 1250, 6.588),
        _bond("2029-03-01", 2000, 7.6003),
    ],
}

# 3.0: past rate decisions (newest first in the app). CBE: overnight deposit / lending rate after the decision.
# Fed: federal funds target range after the decision (the Fed's table lists the day after, when it takes effect).
# Checked on 18 Dec 2026 against the Federal Reserve's own list of rate changes and the CBE's MPC press releases.
FED_HIST_SRC = "https://www.federalreserve.gov/monetarypolicy/openmarket.htm"
CBE_HIST_SRC = "https://www.cbe.org.eg/en/monetary-policy"


def _h(date, change_bp, low, high):
    return {"date": date, "change_bp": change_bp, "low": low, "high": high}


HISTORY = {
    "updated": "2026-12-18",
    "cbe": [_h("2025-02-20", 0, 27.25, 28.25), _h("2025-04-17", -225, 25.0, 26.0), _h("2025-05-22", -100, 24.0, 25.0),
            _h("2025-07-10", 0, 24.0, 25.0), _h("2025-08-28", -200, 22.0, 23.0), _h("2025-10-02", -100, 21.0, 22.0),
            _h("2025-11-20", 0, 21.0, 22.0), _h("2025-12-25", -100, 20.0, 21.0), _h("2026-02-12", -100, 19.0, 20.0),
            _h("2026-04-02", 0, 19.0, 20.0), _h("2026-05-21", 0, 19.0, 20.0), _h("2026-07-09", 0, 19.0, 20.0),
            _h("2026-08-20", 0, 19.0, 20.0), _h("2026-09-24", 0, 19.0, 20.0), _h("2026-10-29", 100, 20.0, 21.0),
            _h("2026-12-17", 0, 20.0, 21.0)],
    "fed": [_h("2025-01-29", 0, 4.25, 4.5), _h("2025-03-19", 0, 4.25, 4.5), _h("2025-05-07", 0, 4.25, 4.5),
            _h("2025-06-18", 0, 4.25, 4.5), _h("2025-07-30", 0, 4.25, 4.5), _h("2025-09-17", -25, 4.0, 4.25),
            _h("2025-10-29", -25, 3.75, 4.0), _h("2025-12-10", -25, 3.5, 3.75), _h("2026-01-28", 0, 3.5, 3.75),
            _h("2026-03-18", 0, 3.5, 3.75), _h("2026-04-29", 0, 3.5, 3.75), _h("2026-06-17", 0, 3.5, 3.75),
            _h("2026-07-29", 0, 3.5, 3.75), _h("2026-09-16", 25, 3.75, 4.0), _h("2026-10-28", 0, 3.75, 4.0),
            _h("2026-12-09", 25, 4.0, 4.25)],
}


def _valid_history(h):
    """Each bank: a list of decisions with an ISO date, a whole change in basis points and low <= high rates."""
    try:
        dt.date.fromisoformat(h["updated"])
        for k in RATE_KINDS:
            for e in h[k]:
                dt.date.fromisoformat(e["date"])
                if int(e["change_bp"]) != e["change_bp"] or not 0 <= float(e["low"]) <= float(e["high"]) < 100:
                    return False
        return True
    except (KeyError, TypeError, ValueError):
        return False


def history(data=None):
    """Past CBE and Fed decisions, newest first: the decision (cut, hold or hike), the change and the rate after it.
    The online calendar file can carry a newer "history" block, so new decisions show without a new app version."""
    h = HISTORY
    online = (data or {}).get("history")
    if online and _valid_history(online) and online["updated"] >= HISTORY["updated"]:
        h = online
    out = {"updated": h["updated"], "sources": {"cbe": CBE_HIST_SRC, "fed": FED_HIST_SRC}}
    for k in RATE_KINDS:
        rows = []
        for e in sorted(h[k], key=lambda e: e["date"], reverse=True):
            c = int(e["change_bp"])
            rows.append({**e, "decision": "hike" if c > 0 else "cut" if c < 0 else "hold"})
        out[k] = rows
    return out


AR_DAYS = ("الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد")
AR_MONTHS = ("يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر")


def reminders(prefs, today=None, data=None):
    """Calendar events the user asked to be reminded of, the day before and on the day.
    prefs: {"all_rates": bool, "dates": ["2026-12-17:cbe", ...]}."""
    prefs = prefs or {}
    want = set(prefs.get("dates") or [])
    out = []
    for e in upcoming(today, data, limit=50):
        if e["days_left"] > 1:
            continue
        if f"{e['date']}:{e['kind']}" in want or (prefs.get("all_rates") and e["kind"] in RATE_KINDS):
            d = dt.date.fromisoformat(e["date"])
            day = f"{d.strftime('%a')} {d.day} {d.strftime('%b %Y')}"
            when = "Today" if e["days_left"] == 0 else "Tomorrow"
            day_ar = f"{AR_DAYS[d.weekday()]} {d.day} {AR_MONTHS[d.month - 1]} {d.year}"
            out.append({"symbol": {"fed": "US Fed", "cbe": "CBE", "debt": "Egypt debt"}[e["kind"]], "kind": "calendar",
                        "date": e["date"], "event": e["kind"], "text": f"{when}: {e['en']} ({day})",
                        "text_ar": f"{'اليوم' if e['days_left'] == 0 else 'غدًا'}: {e['ar']} ({day_ar})"})
    return out


_cache = {}
_lock = threading.Lock()


def _valid(data):
    """A calendar file must have an ISO date "updated" and events with a known kind, an ISO date and both titles."""
    try:
        dt.date.fromisoformat(data["updated"])
        for e in data["events"]:
            dt.date.fromisoformat(e["date"])
            if e["kind"] not in KINDS or not e.get("en") or not e.get("ar"):
                return False
            if e.get("source") and not str(e["source"]).startswith("https://"):
                return False
        return True
    except (KeyError, TypeError, ValueError):
        return False


def _get(url, timeout=8):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Moashir-Trade)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def load(fetch=None):
    """The newest valid calendar: the online file when it is at least as new as the built-in one. Kept 6 hours."""
    with _lock:
        hit = _cache.get("cal")
        if hit and time.time() - hit[0] < 6 * 3600:
            return hit[1]
    data = BUILTIN
    try:
        online = json.loads((fetch or _get)(CAL_URL))
        if _valid(online) and online["updated"] >= BUILTIN["updated"]:
            data = online
    except Exception:  # offline, or the file is missing or broken: the built-in dates still show
        pass
    with _lock:
        _cache["cal"] = (time.time(), data)
    return data


def upcoming(today=None, data=None, limit=14):
    """The next events from today, soonest first, each with days_left."""
    today = today or dt.date.today()
    data = data or load()
    out = []
    for e in data["events"]:
        d = dt.date.fromisoformat(e["date"])
        if d >= today:
            out.append({**e, "days_left": (d - today).days, "weekday": d.strftime("%a")})
    out.sort(key=lambda e: e["date"])
    return out[:limit]


def near(today=None, data=None, before=3, after=3):
    """Rate decisions from `after` days ago to `before` days ahead: signals around them carry more risk.
    A CBE decision on Thursday evening first shows on the EGX on Sunday, three days later."""
    today = today or dt.date.today()
    data = data or load()
    hits = []
    for e in data["events"]:
        if e["kind"] not in RATE_KINDS:
            continue
        days = (dt.date.fromisoformat(e["date"]) - today).days
        if -after <= days <= before:
            hits.append({"date": e["date"], "kind": e["kind"], "en": e["en"], "ar": e["ar"], "days": days,
                         "weekday": dt.date.fromisoformat(e["date"]).strftime("%a")})
    hits.sort(key=lambda h: h["date"])
    return hits


# ---------- news ----------
QUERIES = {
    ("egx", "en"): '"Egyptian Exchange" OR EGX30 OR "Egypt stocks" OR "Central Bank of Egypt"',
    ("egx", "ar"): "البورصة المصرية OR EGX30 OR البنك المركزي المصري",
    ("gold", "en"): '"gold price" Egypt OR "gold prices" OR "silver price"',
    ("gold", "ar"): "أسعار الذهب في مصر OR سعر الذهب OR سعر الفضة",
}


def news_url(topic, lang):
    q = QUERIES[(topic, lang)] + " when:7d"
    ceid = "EG:ar" if lang == "ar" else "EG:en"
    return "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q, "hl": "ar" if lang == "ar" else "en-EG", "gl": "EG", "ceid": ceid})


def parse_feed(xml_bytes, limit=25):
    """RSS items -> headline, publisher, link and time (ISO, UTC), newest first. Only https links are kept."""
    root = ET.fromstring(xml_bytes)
    items = []
    for it in root.iter("item"):
        title = (it.findtext("title") or "").strip()
        link = (it.findtext("link") or "").strip()
        src_el = it.find("source")
        source = (src_el.text or "").strip() if src_el is not None else ""
        if source and title.endswith(" - " + source):  # Google adds " - Publisher" to every headline
            title = title[: -len(" - " + source)].rstrip()
        if not title or not link.startswith("https://"):
            continue
        try:
            when = parsedate_to_datetime(it.findtext("pubDate")).astimezone(dt.timezone.utc).isoformat(timespec="minutes")
        except (TypeError, ValueError, IndexError):
            when = None
        items.append({"title": re.sub(r"\s+", " ", title), "source": source, "url": link, "time": when})
    seen, out = set(), []
    for x in sorted(items, key=lambda x: x["time"] or "", reverse=True):
        if x["title"] not in seen:  # the same story from two feeds once
            seen.add(x["title"])
            out.append(x)
    return out[:limit]


def news(topic="egx", lang="en", fetch=None):
    """Latest headlines for the EGX or for gold and silver, in English or Arabic. Kept 15 minutes."""
    topic = topic if topic in ("egx", "gold") else "egx"
    lang = "ar" if lang == "ar" else "en"
    key = ("news", topic, lang)
    with _lock:
        hit = _cache.get(key)
        if hit and time.time() - hit[0] < 15 * 60:
            return hit[1]
    items = parse_feed((fetch or _get)(news_url(topic, lang)))
    res = {"topic": topic, "lang": lang, "items": items, "source": "Google News"}
    with _lock:
        _cache[key] = (time.time(), res)
    return res


# ---------- 3.0: news about the user's own stocks ----------
_SUFFIX = re.compile(r"\b(S\.?\s?A\.?\s?E\.?|SAE|S\.?A\.?|Co\.?|Company|Corp\.?|Corporation|Inc\.?|PLC|Ltd\.?|Limited)(?=\W|$)", re.I)


def short_name(name):
    """'COMMERCIAL INTERNATIONAL BANK (EGYPT) S.A.E.' -> 'Commercial International Bank': what news headlines use."""
    base = re.sub(r"\s+", " ", re.sub(r"\(.*?\)", " ", name or "")).strip()
    n = base
    while True:  # legal endings only at the end: 'Egyptian Company for Mobile Services' keeps its 'Company'
        m = re.search(r"\s+" + _SUFFIX.pattern + r"[\s,.]*$", n, re.I)
        if not m:
            break
        n = n[: m.start()]
    n = n.strip(" -,.")
    if len(n.split()) < 2:  # 'Eastern Company' stays whole: 'Eastern' alone would match any headline
        n = re.sub(r"\s+", " ", re.sub(r"\bS\.?\s?A\.?\s?E\.?(?=\W|$)|\bSAE\b", " ", base, flags=re.I)).strip(" -,.")
    words = n.split()
    cut = next((i for i, w in enumerate(words) if w.lower() == "for"), None)
    if cut and words[0].lower() not in ("egyptian", "egypt", "arab", "the", "al", "el"):
        words = words[:cut]  # 'Fawry For Banking Technology...' -> 'Fawry'
    words = words[:4]
    while words and words[-1].lower() in ("&", "and", "for", "of", "the", "-"):
        words.pop()
    return " ".join(w.capitalize() if w.isupper() and len(w) > 3 else w for w in words)


# What headlines call the main companies besides their registered name; the Arabic name first, used to search the Arabic edition
ALIASES = {"COMI": ("البنك التجاري الدولي", "CIB"), "TMGH": ("طلعت مصطفى", "Talaat Moustafa", "TMG Holding"),
           "SWDY": ("السويدي إليكتريك", "السويدي اليكتريك", "السويدي إلكتريك", "Elsewedy", "El Sewedy"), "ETEL": ("المصرية للاتصالات", "Telecom Egypt"),
           "EAST": ("الشرقية للدخان", "إيسترن كومباني", "ايسترن كومباني", "Eastern Company"), "EGAL": ("مصر للألومنيوم", "مصر للالومنيوم", "Egypt Aluminum", "Egypt Aluminium", "Egyptalum"),
           "FWRY": ("فوري للمدفوعات", "شركة فوري", "سهم فوري", "Fawry"), "ABUK": ("أبوقير للأسمدة", "أبو قير للأسمدة", "Abu Qir"), "HRHO": ("هيرميس", "إي إف جي", "EFG"),
           "ORAS": ("أوراسكوم كونستراكشون", "Orascom Construction"), "PHDC": ("بالم هيلز", "Palm Hills"), "MFPC": ("موبكو", "MOPCO"), "AMOC": ("أموك", "AMOC"),
           "ESRS": ("حديد عز", "Ezz Steel"), "JUFO": ("جهينة", "Juhayna"), "EFID": ("إيديتا", "ايديتا", "Edita"), "ORWE": ("النساجون الشرقيون", "Oriental Weavers"),
           "HELI": ("مصر الجديدة للإسكان",), "MASR": ("مدينة مصر للإسكان", "Madinet Masr"), "EMFD": ("إعمار مصر", "Emaar Misr"), "SKPC": ("سيدي كرير", "Sidi Kerir", "Sidpec"),
           "EFIH": ("إي فاينانس", "e-finance"), "ADIB": ("مصرف أبوظبي الإسلامي", "ADIB"), "CCAP": ("القلعة القابضة", "القلعة للاستشارات", "Qalaa"), "BTFH": ("بلتون", "Beltone"), "TAQA": ("طاقة عربية", "TAQA Arabia")}


def _plain(t):
    """Arabic spelling variants made equal, lower case: 'ايديتا' finds 'إيديتا'."""
    return re.sub(r"[أإآ]", "ا", t).replace("ة", "ه").replace("ى", "ي").lower()


def names_it(title, symbol, short):
    """True when the headline itself names the company (Google also returns stories that only mention it in the text)."""
    t, two = _plain(title), " ".join(short.split()[:2])
    if re.search(r"(?<!\w)" + re.escape(symbol) + r"(?!\w)", title):  # a code counts in capitals only: EAST is not "Middle East"
        return True
    return any(re.search(r"(?<!\w)[وبلف]{0,2}" + re.escape(_plain(n)) + r"(?!\w)", t) for n in (short, two, *ALIASES.get(symbol, ())) if len(n) > 2)


def stock_url(name, lang):
    q = " OR ".join(f'"{n}"' for n in ((name,) if isinstance(name, str) else name)) + " when:14d"
    ceid = "EG:ar" if lang == "ar" else "EG:en"
    return "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q, "hl": "ar" if lang == "ar" else "en-EG", "gl": "EG", "ceid": ceid})


# Some EGX companies own football clubs (Eastern Company, El Gouna, ENPPI), so their names also bring match reports
_SPORT = re.compile(r"\b(football|soccer|basketball|handball|volleyball|premier league|egypt cup|league cup|champions league|"
                    r"last[- ]16|quarter-?finals?|semi-?finals?|goalkeeper|midfielder|striker|"
                    r"vs|h2h|line-?ups?|live scores?|kick-?off|fixtures?|injury|injured|clash|league|derby)\b"
                    r"|كرة القدم|كرة السلة|كرة اليد|كأس مصر|كأس الرابطة|الدوري المصري|الدوري الممتاز|مباراة|المباراة|حارس مرمى|لاعب|اللاعب|المدرب|تشكيل|الدوري|دور الـ ?16", re.I)

_SPORT_SITE = re.compile(r"sport|soccer|football|goal|365 ?scores|sofascore|fotmob|flashscore|kooora|كورة|رياضة|الرياضي|الملاعب|بطولات", re.I)


def stock_news(symbol, name, lang="en", fetch=None, per_stock=5):
    """Headlines naming one company over the last 14 days. Arabic first when the app is in Arabic; if that edition
    has fewer than 2 headlines the English edition is added, since most EGX company names are written in English."""
    lang = "ar" if lang == "ar" else "en"
    short = short_name(name)
    if len(short) < 4:
        return []
    key = ("stock", symbol, lang)
    with _lock:
        hit = _cache.get(key)
        if hit and time.time() - hit[0] < 15 * 60:
            return hit[1]
    get = fetch or _get
    company = lambda edition: [x for x in parse_feed(get(stock_url((short, *ALIASES.get(symbol, ())[:1]) if edition == "ar" else short, edition)))
                               if names_it(x["title"], symbol, short) and not _SPORT.search(x["title"]) and not _SPORT_SITE.search(x.get("source") or "")][:per_stock]
    items = company(lang)
    if lang == "ar" and len(items) < 2:
        try:
            items = company("en") + items
        except Exception:
            pass
    items = [{**x, "symbol": symbol} for x in items][:per_stock]
    with _lock:
        _cache[key] = (time.time(), items)
    return items
