"""3.0: prices of Egypt's gold funds.

Gold funds are mutual funds, not EGX shares, so no exchange feed has them. Each fund manager publishes the fund's unit
price (NAV) once a working day. SNDUK collects those prices on one public page, which the app reads on the device:
first from the data the page carries for its funds table (name in English and Arabic, price, price date, daily change),
then, if that ever changes shape, from the table itself. The last good list is kept on the device, so the prices and
their dates still show offline. Read at most every 6 hours: fund prices change once a day.
"""
import datetime as dt
import html
import json
import re
import threading
import time
import urllib.request

PAGE = "https://snduk.com/eg/page/mutual-funds-prices-today?lang=en"
SOURCE = "SNDUK, Mutual Funds Prices Today (prices as published by the fund managers)"
FUND_URL = "https://snduk.com/eg/funds/{slug}?lang=en"
KEEP = 6 * 3600

_SLUG = re.compile(r"^[A-Za-z0-9-]{1,80}$")
_lock = threading.Lock()
_cache = {}


def _get(url, timeout=10):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Moashir-Trade)", "Accept": "text/html"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def _pick(chunk, key):
    m = re.search(r'"%s":(?:"((?:[^"\\]|\\.)*)"|(-?[\d.]+)|null)' % key, chunk)
    if not m:
        return None
    return m.group(1) if m.group(1) is not None else m.group(2)


def _num(v):
    try:
        x = float(str(v).replace(",", ""))
        return x if x == x else None  # NaN
    except (TypeError, ValueError):
        return None


def _fund(name, name_ar, slug, price, date, change):
    """One checked fund, or None. A fund with no price yet is kept, with price None."""
    name = html.unescape((name or "").strip())
    if not name or not slug or not _SLUG.match(slug):
        return None
    price = _num(price)
    if price is not None and price <= 0:
        price = None
    try:
        date = dt.date.fromisoformat(str(date)[:10]).isoformat() if date else None
    except ValueError:
        date = None
    if price is None:
        date = None
    return {"name": name, "name_ar": html.unescape((name_ar or "").strip()) or name, "url": FUND_URL.format(slug=slug),
            "price": price, "date": date, "change": _num(change) if price is not None else None}


def _from_data(page):
    """The funds data that the page carries for its table (escaped JSON inside the page's scripts)."""
    text = page
    for _ in range(4):  # the data is escaped once or more: \" -> "
        text = re.sub(r'\\+"', '"', text)
    out = {}
    for chunk in text.split('{"id":')[1:]:
        chunk = chunk[:1500]
        if '"typeCode":"gold"' not in chunk:
            continue
        f = _fund(_pick(chunk, "nameEn"), _pick(chunk, "nameAr"), _pick(chunk, "customSlug"),
                  _pick(chunk, "latestPrice"), _pick(chunk, "latestDate"), _pick(chunk, "changePercent"))
        if f:
            out.setdefault(f["url"], f)
    return list(out.values())


_ROW = re.compile(r'href="/eg/funds/([A-Za-z0-9-]+)\?lang=en"[^>]*>([^<]+)</a>(.*?)</tr>', re.S)


def _from_table(page):
    """The funds table itself: name, type Gold, date (Dec 9, 2026) and price (EGP 22.7054)."""
    out = {}
    for slug, name, rest in _ROW.findall(page):
        cells = [html.unescape(re.sub(r"<[^>]+>", " ", c)).split() for c in re.findall(r"<td[^>]*>(.*?)</td>", rest, re.S)]
        cells = [" ".join(c) for c in cells]
        if not cells or cells[0] != "Gold":
            continue
        date = price = None
        for c in cells[1:]:
            try:
                date = dt.datetime.strptime(c, "%b %d, %Y").date().isoformat()
            except ValueError:
                m = re.match(r"EGP\s*([\d,]+(?:\.\d+)?)$", c)
                if m:
                    price = m.group(1)
        f = _fund(name, None, slug, price, date, None)
        if f:
            out.setdefault(f["url"], f)
    return list(out.values())


def parse(page):
    funds = _from_data(page) or _from_table(page)
    # priced funds first, the newest prices first, then by name
    return sorted(funds, key=lambda f: (f["price"] is None, -(dt.date.fromisoformat(f["date"]).toordinal() if f["date"] else 0), f["name"]))


def load(fetch=None, cache_path=None, now=None, force=False):
    """{"funds": [...], "source", "source_url", "checked": ISO time of the last good read, "stale": bool}.
    Online first; the last good list from cache_path when the page can't be read or read right."""
    now = now or time.time()
    with _lock:
        hit = _cache.get("gold")
        if hit and not force and now - hit[0] < KEEP:
            return hit[1]
    data = None
    try:
        funds = parse((fetch or _get)(PAGE))
        if any(f["price"] for f in funds):
            data = {"funds": funds, "checked": dt.datetime.fromtimestamp(now, dt.timezone.utc).isoformat(timespec="minutes"),
                    "stale": False}
            if cache_path:
                try:
                    cache_path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
                except OSError:
                    pass
    except Exception:  # offline, or the page changed: fall back to the last good list
        pass
    if data is None:
        try:
            data = {**json.loads(cache_path.read_text(encoding="utf-8")), "stale": True}
        except Exception:
            data = {"funds": [], "checked": None, "stale": True}
    data.update(source=SOURCE, source_url=PAGE)
    if not data["stale"]:
        with _lock:
            _cache["gold"] = (now, data)
    return data
