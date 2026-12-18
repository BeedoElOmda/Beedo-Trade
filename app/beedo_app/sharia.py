"""3.0: Sharia-compliant stocks and Egypt's gold funds.

Sharia: the stocks in the EGX33 Shariah Index, the Egyptian Exchange's index of the 33 most active companies that pass
its Sharia screening (business activity, debt and interest income limits). The index is reviewed twice a year, so the
list ships with the app (BUILTIN) and is refreshed from calendar/sharia.json in the GitHub repository; a newer valid
file wins. The app shows where the list came from and the date of the review. Being in the index is a screening
result, not a fatwa: anyone who needs certainty should ask a scholar.

Gold: Egyptians invest in gold through gold mutual funds run by fund managers, not through gold shares listed on the
EGX. The funds can't be analysed like a stock (no daily trading on the exchange), so the app lists them with their
source and analyses gold itself through GOLD."""
import datetime as dt, json, re, threading, time, urllib.request

SHARIA_URL = "https://raw.githubusercontent.com/BeedoElOmda/Beedo-Trade/main/calendar/sharia.json"

BUILTIN = {
    "index": "EGX33 Shariah Index",
    "effective": "2026-09-01",  # semi-annual review that took effect on this date
    "updated": "2026-10-05",    # date the list below was published
    "source": "Snduk, EGX33 Shariah Index constituents",
    "source_url": "https://snduk.com/eg/blogs/egx33-shariah-index",
    "symbols": ["FAIT", "FAITA", "SAUD", "ADIB", "ETEL", "EFIH", "RACC", "ORAS", "ORHD", "TMGH", "MASR", "PHDC",
                "OCDI", "ETRS", "ACGC", "ORWE", "IFAP", "ICFC", "SKPC", "ATQA", "EGAL", "ARCC", "LCSW", "MCQE",
                "AMOC", "MPCO", "EFID", "JUFO", "RMDA", "ISPH", "CLHO", "GOUR", "EGAS", "MTIE"],
}

GOLD_FUNDS = {
    "updated": "2026-06-09",
    "data_date": "2026-03-31",
    "source": "Business Today Egypt, from Financial Regulatory Authority figures",
    "source_url": "https://www.businesstodayegypt.com/amp/7/7587/Gold-funds-expansion-drives-market-growth-in-Egypt",
    "count": 6,
    "funds": [
        {"name": "AZ-Gold Fund", "name_ar": "صندوق إيه زد للذهب", "manager": "Azimut Egypt", "manager_ar": "أزيموت مصر"},
        {"name": "Beltone Gold Fund", "name_ar": "صندوق بلتون للذهب", "manager": "Beltone Holding", "manager_ar": "بلتون القابضة"},
        {"name": "EFG Hermes Gold Fund", "name_ar": "صندوق إي إف جي هيرميس للذهب", "manager": "EFG Holding", "manager_ar": "إي إف جي القابضة"},
        {"name": "CI Gold Fund", "name_ar": "صندوق سي آي للذهب", "manager": "CI Capital", "manager_ar": "سي آي كابيتال"},
        {"name": "Ahli Pharos Gold Fund", "name_ar": "صندوق الأهلي فاروس للذهب", "manager": "Ahli Pharos", "manager_ar": "الأهلي فاروس"},
    ],
}

_cache = {}
_lock = threading.Lock()
_CODE = re.compile(r"^[A-Z0-9]{2,8}$")


def _valid(data):
    """A list file needs ISO dates, an https source and plain EGX codes."""
    try:
        dt.date.fromisoformat(data["effective"]); dt.date.fromisoformat(data["updated"])
        if not str(data["source_url"]).startswith("https://") or not data.get("source") or not data.get("index"):
            return False
        return bool(data["symbols"]) and all(isinstance(s, str) and _CODE.match(s) for s in data["symbols"])
    except (KeyError, TypeError, ValueError):
        return False


def _get(url, timeout=8):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Moashir-Trade)"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


def load(fetch=None, kind="sharia"):
    """The newest valid list: the online file when its review is at least as new as the built-in one. Kept 12 hours.
    kind "short" (3.2) is the short-selling list in shortsell.py, loaded the same way."""
    if kind == "short":
        from beedo_app import shortsell
        builtin, url = shortsell.BUILTIN, shortsell.URL
    else:
        builtin, url = BUILTIN, SHARIA_URL
    with _lock:
        hit = _cache.get(kind)
        if hit and time.time() - hit[0] < 12 * 3600:
            return hit[1]
    data = builtin
    try:
        online = json.loads((fetch or _get)(url))
        if _valid(online) and (online["effective"], online["updated"]) >= (builtin["effective"], builtin["updated"]):
            data = online
    except Exception:  # offline, or the file is missing or broken: the built-in list still shows
        pass
    with _lock:
        _cache[kind] = (time.time(), data)
    return data
