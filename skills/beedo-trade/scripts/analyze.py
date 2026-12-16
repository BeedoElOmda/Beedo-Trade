"""Beedo-Trade: compute the mechanical parts of the course checklist for one EGX stock.

Usage:  python analyze.py COMI                 (EGX code; ".CA" is added for Yahoo)
        python analyze.py --csv prices.csv [SYMBOL]   (daily prices you supply)
        python analyze.py --ma 8,13,200 COMI   (fast,mid,slow moving averages; default 5,9,18)
        python analyze.py --selftest
Stdlib only. Daily bars come from Yahoo Finance (COMI -> COMI.CA).
"""
import csv, json, sys, urllib.error, urllib.request, datetime as dt


def _use_root_certificates():
    """Python on macOS often has no root certificates, so HTTPS fails with CERTIFICATE_VERIFY_FAILED.
    Use certifi's bundle when installed (the MCP server and the app have it), else the Mac system bundle."""
    import os
    if os.environ.get("SSL_CERT_FILE"):
        return
    try:
        import certifi
        os.environ["SSL_CERT_FILE"] = certifi.where()
    except ImportError:
        if sys.platform == "darwin" and os.path.isfile("/etc/ssl/cert.pem"):
            os.environ["SSL_CERT_FILE"] = "/etc/ssl/cert.pem"


_use_root_certificates()

class NoHistory(Exception):
    """Yahoo has no daily prices for this symbol (common for smaller EGX stocks)."""

# ---------- data ----------
def fetch(symbol, rng="2y"):  # 2 years: a 200-day MA needs 206 trading days
    ysym = symbol.upper() if ("." in symbol or "=" in symbol) else symbol.upper() + ".CA"  # GC=F, EGP=X etc. are passed as-is
    data, err = None, None
    for host in ("query1", "query2"):  # query2 sometimes answers when query1 is blocked
        url = f"https://{host}.finance.yahoo.com/v8/finance/chart/{ysym}?range={rng}&interval=1d&events=div"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                data = json.load(r)
            break
        except urllib.error.HTTPError as e:
            err = e
            if e.code == 404:
                break
        except urllib.error.URLError as e:
            err = e
    if data is None:
        if isinstance(err, urllib.error.HTTPError) and err.code == 404:
            raise NoHistory(f"Yahoo Finance has no price history for {ysym}. Smaller EGX stocks are often "
                            "missing there. Use a CSV of daily prices, or a snapshot-only report (Alarm at most).")
        raise ConnectionError(f"Could not reach Yahoo Finance for {ysym}: {err}. This happens with no internet, "
                              "a firewall or VPN, or a sandbox that blocks the web.")
    res = (data.get("chart") or {}).get("result")
    if not res or not res[0].get("timestamp"):
        raise NoHistory(f"Yahoo Finance returned no daily prices for {ysym}.")
    res = res[0]
    q = res["indicators"]["quote"][0]
    bars = []
    for i, t in enumerate(res.get("timestamp") or []):
        o, h, l, c, v = q["open"][i], q["high"][i], q["low"][i], q["close"][i], q["volume"][i]
        if None in (o, h, l, c):
            continue  # Yahoo leaves holes on non-trading days
        h, l = max(o, h, l, c), min(o, h, l, c)  # Yahoo sometimes reports a low above the open
        bars.append(dict(d=dt.datetime.fromtimestamp(t, dt.timezone.utc).date().isoformat(),
                         o=round(o, 2), h=round(h, 2), l=round(l, 2), c=round(c, 2), v=v or 0))
    # ex-dividend days: the price drops by about the dividend, which is not a market gap (see the gap step)
    exdiv = {dt.datetime.fromtimestamp(v["date"], dt.timezone.utc).date().isoformat(): v["amount"]
             for v in ((res.get("events") or {}).get("dividends") or {}).values() if v.get("amount")}
    for b in bars:
        if b["d"] in exdiv:
            b["div"] = round(exdiv[b["d"]], 4)
    name = res["meta"].get("longName") or ysym
    if ysym.endswith(".CA"):  # EGX: the latest sessions from TradingView, 15 minutes delayed
        bars = with_latest(bars, ysym[:-3])
    return bars, name

# ---------- the latest sessions: TradingView, 15 minutes delayed ----------
EGX_DAYS = (6, 0, 1, 2, 3)  # Sunday to Thursday (Python: Monday = 0)


def cairo_now():
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo("Africa/Cairo")).replace(tzinfo=None)
    except Exception:  # shortcut: no time-zone database (Windows without tzdata): summer time taken as May-October
        utc = dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
        return utc + dt.timedelta(hours=3 if 5 <= utc.month <= 10 else 2)


def _trading_day_before(d):
    d -= dt.timedelta(days=1)
    while d.weekday() not in EGX_DAYS:
        d -= dt.timedelta(days=1)
    return d


def session_days(now):
    """(latest session, the one before) that TradingView's values belong to: today from the 10:00 open on a trading day."""
    d = now.date() if now.weekday() in EGX_DAYS and now.hour >= 10 else _trading_day_before(now.date())
    return d, _trading_day_before(d)


def with_latest(bars, symbol, now=None):
    """Yahoo's EGX history runs about a day late. Replace its last two sessions with TradingView's (15 minutes delayed,
    so today's candle during trading hours). Only when the two sources line up: TradingView's close two sessions back
    must match Yahoo's; otherwise (a holiday, a frozen Yahoo feed) Yahoo's history is kept as it is."""
    try:
        import fundamentals
        row = fundamentals._scan({"symbols": {"tickers": [f"EGX:{symbol.upper()}"]},
                                  "columns": ["open", "high", "low", "close", "volume",
                                              "open[1]", "high[1]", "low[1]", "close[1]", "volume[1]", "close[2]"]})
        o, h, l, c, v, o1, h1, l1, c1, v1, c2 = row[0]
    except Exception:
        return bars  # TradingView unreachable or no such stock: Yahoo's history as it is
    if None in (o, h, l, c, o1, h1, l1, c1, c2) or not bars:
        return bars
    now = now or cairo_now()
    day0, day1 = session_days(now)
    keep = [b for b in bars if b["d"][:10] < day1.isoformat()]
    if not keep or abs(keep[-1]["c"] - c2) > 0.005 * c2:
        return bars
    bar = lambda d, o, h, l, c, v: dict(d=d.isoformat(), o=round(o, 2), h=round(max(o, h, l, c), 2), l=round(min(o, h, l, c), 2),
                                        c=round(c, 2), v=int(v or 0))
    latest = bar(day0, o, h, l, c, v)
    if day0 == now.date() and (now.hour, now.minute) < (14, 45):
        latest["partial"] = True  # today's session isn't over: "so far", not the close
    return keep + [bar(day1, o1, h1, l1, c1, v1), latest]


def load_csv(path):
    """Daily bars from a CSV with columns date, open, high, low, close, volume (any order, any case).
    Accepts the usual exports (e.g. 'Date,Open,High,Low,Close,Volume', 'Price' for close, '1,234' numbers)."""
    alias = {"date": "d", "open": "o", "high": "h", "low": "l", "close": "c", "price": "c", "last": "c",
             "volume": "v", "vol": "v", "vol.": "v"}
    def num(s):
        s = (s or "").strip().replace(",", "")
        if s in ("", "-"): return 0.0
        mult = {"K": 1e3, "M": 1e6, "B": 1e9}.get(s[-1:].upper(), 1)  # "1.2M" style volumes
        return float(s[:-1] if mult != 1 else s or 0) * mult
    with open(path, newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    if not rows:
        raise ValueError("The CSV has no rows.")
    cols = {k: alias[k.strip().lower()] for k in rows[0] if k and k.strip().lower() in alias}
    missing = {"d", "o", "h", "l", "c"} - set(cols.values())
    if missing:
        raise ValueError(f"The CSV needs date, open, high, low and close columns; found {list(rows[0])}.")
    bars = []
    for r in rows:
        b = {cols[k]: r[k] for k in cols}
        o, h, l, c = (num(b[x]) for x in "ohlc")
        bars.append(dict(d=b["d"].strip(), o=round(o, 2), h=round(max(o, h, l, c), 2),
                         l=round(min(o, h, l, c), 2), c=round(c, 2), v=int(num(b.get("v", "0")))))
    # One format for the whole file, the first that parses every row, so 01/02 can't flip meaning mid-file.
    # shortcut: a file whose every date fits both d/m and m/d (all days <= 12) is read as day-first.
    def parses(fmt):
        try: return [dt.datetime.strptime(b["d"], fmt) for b in bars]
        except ValueError: return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%m/%d/%Y", "%d-%m-%Y", "%b %d, %Y", "%d/%m/%y", "%m/%d/%y"):
        ds = parses(fmt)
        if ds: break
    else:
        raise ValueError(f"Unrecognised date format, e.g. {bars[0]['d']!r}. Use YYYY-MM-DD.")
    for b, d in zip(bars, ds): b["d"] = d.date().isoformat()
    return sorted(bars, key=lambda b: b["d"])

# ---------- indicators ----------
def sma(xs, n):
    return [None if i + 1 < n else sum(xs[i + 1 - n:i + 1]) / n for i in range(len(xs))]

def rsi_wilder(closes, n=14):
    out = [None] * len(closes)
    if len(closes) <= n:
        return out
    ch = [closes[i] - closes[i - 1] for i in range(1, len(closes))]
    ag = sum(max(x, 0) for x in ch[:n]) / n
    al = sum(max(-x, 0) for x in ch[:n]) / n
    def val(g, l): return 100.0 if l == 0 else 100 - 100 / (1 + g / l)
    out[n] = val(ag, al)
    for i in range(n, len(ch)):
        ag = (ag * (n - 1) + max(ch[i], 0)) / n
        al = (al * (n - 1) + max(-ch[i], 0)) / n
        out[i + 1] = val(ag, al)
    return out

def ema(xs, n):
    out, e = [], None
    for i, x in enumerate(xs):
        e = (sum(xs[:n]) / n if i == n - 1 else None) if e is None else e + (x - e) * 2 / (n + 1)
        out.append(e)
    return out

def macd(closes, fast=12, slow=26, sig=9):
    """MACD 12/26/9: line = EMA12 - EMA26, signal = EMA9 of the line, histogram = line - signal."""
    line = [a - b if None not in (a, b) else None for a, b in zip(ema(closes, fast), ema(closes, slow))]
    start = slow - 1
    signal = [None] * start + ema(line[start:], sig) if len(closes) > start else [None] * len(closes)
    hist = [a - b if None not in (a, b) else None for a, b in zip(line, signal)]
    return line, signal, hist

def crosses(fast, slow, bars, lookback=40):
    ev = []
    for i in range(max(1, len(bars) - lookback), len(bars)):
        if None in (fast[i], slow[i], fast[i - 1], slow[i - 1]):
            continue
        if fast[i - 1] <= slow[i - 1] and fast[i] > slow[i]:
            ev.append((bars[i]["d"], "UP"))
        elif fast[i - 1] >= slow[i - 1] and fast[i] < slow[i]:
            ev.append((bars[i]["d"], "DOWN"))
    return ev

def swings(bars, k=3):
    """Fractal swing points: a high/low that is the extreme of k bars on each side."""
    pts = []
    def add(i, t, p):  # a flat top/bottom (same price on nearby days) is one swing, not several
        if not any(t == t2 and p == p2 and i - j <= k for j, t2, p2 in pts[-4:]):
            pts.append((i, t, p))
    for i in range(k, len(bars) - k):
        win = bars[i - k:i + k + 1]
        if bars[i]["h"] == max(b["h"] for b in win):
            add(i, "H", bars[i]["h"])
        if bars[i]["l"] == min(b["l"] for b in win):
            add(i, "L", bars[i]["l"])
    return pts

def candle(b, prev_trend):
    body = abs(b["c"] - b["o"]); rng = b["h"] - b["l"] or 1e-9
    up = b["h"] - max(b["o"], b["c"]); lo = min(b["o"], b["c"]) - b["l"]
    if body <= 0.1 * rng:
        return "Doji (indecision)"
    if lo >= 2 * body and up <= body:
        return "Hammer (bullish reversal)" if prev_trend == "down" else "Hanging Man (bearish reversal)" if prev_trend == "up" else "Hammer-shape (no trend context)"
    if up >= 2 * body and lo <= body:
        return "Inverted Hammer (bullish reversal)" if prev_trend == "down" else "Shooting Star (bearish reversal)" if prev_trend == "up" else "Inverted-hammer shape (no trend context)"
    return ("White/bullish" if b["c"] > b["o"] else "Black/bearish") + " body"

def engulf(p, b):
    if b["c"] > b["o"] and p["c"] < p["o"] and b["c"] >= p["o"] and b["o"] <= p["c"]:
        return "Bullish Engulfing"
    if b["c"] < b["o"] and p["c"] > p["o"] and b["o"] >= p["c"] and b["c"] <= p["o"]:
        return "Bearish Engulfing"
    return None

def patterns(bars, sw, lookback=120, fresh=60):
    """Steps 10-11 (3.1): chart patterns found on the swing points. A pattern counts only if its last point is in the
    last `fresh` bars. Reversal: double/triple top or bottom, head & shoulders (and inverse), with the neckline and
    whether the latest close has broken it. Continuation: ascending, descending or symmetrical triangle."""
    n, c = len(bars), bars[-1]["c"]
    rec = [p for p in sw if p[0] >= n - lookback]
    H = [(i, p) for i, t, p in rec if t == "H"]
    L = [(i, p) for i, t, p in rec if t == "L"]
    near = lambda a, b, tol: abs(a - b) <= tol * max(a, b)
    pts = lambda xs: [(bars[i]["d"], round(p, 2)) for i, p in xs]
    rev = []
    for top, ext, other in ((True, H, L), (False, L, H)):
        found = None
        if len(ext) >= 3 and ext[-1][0] >= n - fresh:
            (i1, a), (_, b), (i3, e) = ext[-3:]
            mids = [p for k, p in other if i1 < k < i3]
            if mids:
                neck = min(mids) if top else max(mids)
                if near(a, b, .03) and near(b, e, .03) and near(a, e, .03):
                    found = ("Triple top" if top else "Triple bottom", ext[-3:], neck)
                elif top and b > max(a, e) * 1.02 and near(a, e, .05):
                    found = ("Head and shoulders", ext[-3:], neck)
                elif not top and b < min(a, e) * 0.98 and near(a, e, .05):
                    found = ("Inverse head and shoulders", ext[-3:], neck)
        if not found and len(ext) >= 2 and ext[-1][0] >= n - fresh:
            (i1, a), (i2, b) = ext[-2:]
            mids = [p for k, p in other if i1 < k < i2]
            if mids and near(a, b, .03):
                found = ("Double top" if top else "Double bottom", ext[-2:], min(mids) if top else max(mids))
        if found:
            name, xs, neck = found
            peaks = [p for _, p in xs]
            if (min(peaks) >= neck * 1.03) if top else (max(peaks) <= neck * 0.97):  # too shallow is just noise
                rev.append({"name": name, "bias": "bearish" if top else "bullish", "points": pts(xs),
                            "neckline": round(neck, 2), "broken": c < neck if top else c > neck, "last_i": xs[-1][0]})
    tri = None
    h, l = H[-3:], L[-3:]
    if len(h) >= 2 and len(l) >= 2 and len(h) + len(l) >= 5 and min(h[0][0], l[0][0]) >= n - fresh:
        hs, ls = [p for _, p in h], [p for _, p in l]
        flat = lambda xs: max(xs) - min(xs) <= 0.02 * max(xs)
        rising = lambda xs: all(y > x for x, y in zip(xs, xs[1:]))
        falling = lambda xs: all(y < x for x, y in zip(xs, xs[1:]))
        kind = "Ascending triangle" if flat(hs) and rising(ls) else "Descending triangle" if flat(ls) and falling(hs) else \
               "Symmetrical triangle" if falling(hs) and rising(ls) else None
        if kind:
            upper, lower = (max(hs) if kind.startswith("Asc") else hs[-1]), (min(ls) if kind.startswith("Desc") else ls[-1])
            tri = {"name": kind, "bias": {"A": "bullish", "D": "bearish", "S": "trend"}[kind[0]], "upper": round(upper, 2),
                   "lower": round(lower, 2), "highs": pts(h), "lows": pts(l),
                   "breakout": "up" if c > upper else "down" if c < lower else None}
    rev.sort(key=lambda x: x.pop("last_i"))
    return {"reversal": rev[-1] if rev else None, "continuation": tri}

# ---------- report ----------
MA = (5, 9, 18)  # fast / mid / slow moving averages of the course; --ma or the app's Settings change them

def analyze(bars):
    C = [b["c"] for b in bars]; V = [b["v"] for b in bars]
    f, m, s = MA
    ma5, ma9, ma18 = sma(C, f), sma(C, m), sma(C, s)  # names kept from the course: fast, mid, slow
    rsi = rsi_wilder(C)
    last = bars[-1]; i = len(bars) - 1
    r = {"last_bar": last}

    # Step 1-3: support / resistance from swing points
    sw = swings(bars)
    def cluster(xs):  # merge levels within 1.5% so each zone is reported once
        out = []
        for x in sorted(xs):
            if out and x <= out[-1][-1] * 1.015: out[-1].append(x)
            else: out.append([x])
        return [round(sum(g) / len(g), 2) for g in out]
    def levels(points):
        sup = [x for x in cluster(p for _, t, p in points if t == "L") if x < last["c"]]
        res = [x for x in cluster(p for _, t, p in points if t == "H") if x > last["c"]]
        return {"supports_nearest_first": sup[::-1][:3], "resistances_nearest_first": res[:3]}
    rec = levels([p for p in sw if p[0] >= len(bars) - 90])
    def pct(x): return None if x is None else round(abs(last["c"] - x) / last["c"] * 100, 2)
    s1 = rec["supports_nearest_first"][0] if rec["supports_nearest_first"] else None
    r1 = rec["resistances_nearest_first"][0] if rec["resistances_nearest_first"] else None
    r["levels"] = {
        "recent_90d": rec, "historical_1y": levels(sw),
        "pct_to_nearest_recent_support": pct(s1), "pct_to_nearest_recent_resistance": pct(r1),
        "period_high": round(max(b["h"] for b in bars), 2), "period_low": round(min(b["l"] for b in bars), 2),
    }

    # Step 4: trend from the last swing highs/lows
    recent = [p for p in sw if p[0] >= len(bars) - 90]
    hs = [p for _, t, p in recent if t == "H"][-4:]
    ls = [p for _, t, p in recent if t == "L"][-4:]
    def run(xs, rising):  # consecutive steps (not points) ending at the latest swing
        n = 0
        for a, b in zip(xs[::-1][1:], xs[::-1]):
            if (b > a) if rising else (b < a): n += 1  # equal swings are neither higher nor lower
            else: break
        return n
    r["trend_swings"] = {
        "last_swing_highs_oldest_first": hs, "last_swing_lows_oldest_first": ls,
        "higher_high_steps": run(hs, True), "higher_low_steps": run(ls, True),
        "lower_high_steps": run(hs, False), "lower_low_steps": run(ls, False),
        "swing_points_last_90d": [(bars[j]["d"], t, round(p, 2), bars[j]["v"]) for j, t, p in recent[-10:]],
    }

    # Step 5: moving averages fast / mid / slow (course: 5 / 9 / 18)
    slope = None if ma18[i - 5] is None else round((ma18[i] - ma18[i - 5]) / ma18[i - 5] * 100, 2)
    order = f"{f}>{m}>{s} (uptrend order)" if ma5[i] > ma9[i] > ma18[i] else \
            f"{f}<{m}<{s} (downtrend order)" if ma5[i] < ma9[i] < ma18[i] else "mixed (intermingling)"
    r["moving_averages"] = {
        "periods": [f, m, s],
        f"MA{f}": round(ma5[i], 2), f"MA{m}": round(ma9[i], 2), f"MA{s}": round(ma18[i], 2),
        f"price_vs_MA{s}": "above" if last["c"] > ma18[i] else "below",
        "alignment": order, f"MA{s}_slope_5d_pct": slope,
        f"alarm_crosses_{f}x{m}": crosses(ma5, ma9, bars),
        f"first_crosses_{f}x{s}": crosses(ma5, ma18, bars),
        f"confirm_crosses_{m}x{s}": crosses(ma9, ma18, bars),
    }

    # Step 6: volume
    avg20 = sum(V[-21:-1]) / 20
    r["volume"] = {
        "today": V[-1], "avg20": round(avg20), "ratio_vs_avg20": round(V[-1] / avg20, 2) if avg20 else None,
        "last5": [(b["d"], round(b["c"] - p["c"], 2), b["v"]) for p, b in zip(bars[-6:-1], bars[-5:])],
    }

    # Step 7: reversal candles (trend context = 10-day close direction before the candle)
    cs = []
    for j in range(len(bars) - 3, len(bars)):
        ref = C[j - 10]
        tr = "up" if C[j - 1] > ref * 1.02 else "down" if C[j - 1] < ref * 0.98 else "flat"
        cs.append({"date": bars[j]["d"], "prior_trend": tr, "shape": candle(bars[j], tr),
                   "engulfing": engulf(bars[j - 1], bars[j])})
    r["candles_last3"] = cs

    # Step 8: RSI
    rv = [x for x in rsi[-30:] if x is not None]
    def zone(x):
        return "overbought >=70" if x >= 70 else "oversold <=30" if x <= 30 else "bullish 50-70" if x > 50 else "bearish 30-50" if x < 50 else "centerline 50"
    rx = []
    for j in range(len(bars) - 30, len(bars)):
        a, b = rsi[j - 1], rsi[j]
        for lvl in (30, 50, 70):
            if a is not None and b is not None and (a - lvl) * (b - lvl) < 0:
                rx.append((bars[j]["d"], f"{'up' if b > a else 'down'} through {lvl}"))
    div = []
    for kind in ("H", "L"):
        pts = [(j, p) for j, t, p in sw if t == kind and j >= len(bars) - 60][-2:]
        if len(pts) == 2 and None not in (rsi[pts[0][0]], rsi[pts[1][0]]):
            (j1, p1), (j2, p2) = pts
            if kind == "H" and p2 > p1 and rsi[j2] < rsi[j1]:
                div.append(f"NEGATIVE (bearish): price higher high {p1:.2f}->{p2:.2f}, RSI lower {rsi[j1]:.1f}->{rsi[j2]:.1f}")
            if kind == "L" and p2 < p1 and rsi[j2] > rsi[j1]:
                div.append(f"POSITIVE (bullish): price lower low {p1:.2f}->{p2:.2f}, RSI higher {rsi[j1]:.1f}->{rsi[j2]:.1f}")
    r["rsi14"] = {"now": round(rsi[i], 1), "prev": round(rsi[i - 1], 1), "zone": zone(rsi[i]),
                  "min_max_30d": (round(min(rv), 1), round(max(rv), 1)),
                  "level_crosses_30d": rx, "divergence": div or ["none detected"]}

    # Step 9: gaps in the last 30 bars
    gaps = []
    for j in range(len(bars) - 30, len(bars)):
        p, b = bars[j - 1], bars[j]
        if max(b["l"] - p["h"], p["l"] - b["h"]) < 0.003 * p["c"]:
            continue  # ignore gaps under 0.3% of price: tick noise, not a real gap
        if b["l"] > p["h"]:
            filled = any(x["l"] <= p["h"] for x in bars[j + 1:])
            gaps.append({"date": b["d"], "dir": "UP", "from": p["h"], "to": b["l"],
                         "vol_ratio": round(b["v"] / avg20, 2) if avg20 else None, "filled_since": filled})
        elif b["h"] < p["l"]:
            filled = any(x["h"] >= p["l"] for x in bars[j + 1:])
            g = {"date": b["d"], "dir": "DOWN", "from": p["l"], "to": b["h"],
                 "vol_ratio": round(b["v"] / avg20, 2) if avg20 else None, "filled_since": filled}
            if b.get("div") and p["l"] - b["h"] <= 1.2 * b["div"]:
                g["ex_dividend"] = b["div"]  # the dividend came off the price: not a selling gap
            gaps.append(g)
    r["gaps_30d"] = gaps or "none"
    r["closes_last10"] = [(b["d"], round(b["c"], 2)) for b in bars[-10:]]

    # Steps 10-11 (3.1): chart patterns on the swing points
    r["patterns"] = patterns(bars, sw)

    # Step 12 (desktop app): MACD 12 / 26 / 9
    ml, ms, mh = macd(C)
    r["macd"] = {"line": round(ml[i], 3), "signal": round(ms[i], 3), "hist": round(mh[i], 3), "hist_prev": round(mh[i - 1], 3),
                 "crosses_30d": crosses(ml, ms, bars, lookback=30)}
    return r

def selftest():
    global MA
    MA = (5, 9, 18)  # the checks below use short histories
    up = [100 + k for k in range(60)]
    assert rsi_wilder(up)[-1] == 100.0
    assert abs(rsi_wilder([100 - k for k in range(60)])[-1]) < 1e-9
    assert sma([1, 2, 3, 4], 2)[-1] == 3.5
    zig = [10, 12, 11, 13, 12, 14, 13, 12, 11, 10] * 3  # just checks run() counts steps
    zb = [dict(d=str(k), o=c, h=c, l=c, c=c, v=1) for k, c in enumerate([10 + k * 0.1 for k in range(60)] + zig)]
    ts = analyze(zb)["trend_swings"]
    hs = ts["last_swing_highs_oldest_first"]
    assert ts["higher_high_steps"] + ts["lower_high_steps"] <= max(len(hs) - 1, 0)
    bars = [dict(d=str(k), o=c, h=c + 1, l=c - 1, c=c, v=1000) for k, c in enumerate(up)]
    r = analyze(bars)
    assert r["moving_averages"]["alignment"].startswith("5>9>18")
    v = [10] * 30 + [10 - k * 0.5 for k in range(10)] + [5 + k for k in range(20)]
    bars = [dict(d=str(k), o=c, h=c + .2, l=c - .2, c=c, v=1) for k, c in enumerate(v)]
    assert any(e[1] == "UP" for e in analyze(bars)["moving_averages"]["confirm_crosses_9x18"])
    assert candle(dict(o=10, c=10.2, h=10.25, l=9), "down").startswith("Hammer")
    assert candle(dict(o=10, c=9.8, h=11, l=9.78), "up").startswith("Shooting")
    # Patterns (3.1): a double top at 120 broken below its 100 neckline; an ascending triangle under a flat 50
    mk = lambda cs: [dict(d=str(k), o=c, h=c, l=c, c=c, v=1) for k, c in enumerate(cs)]
    walk = lambda pts: [a + (b - a) * t / 10 for a, b in zip(pts, pts[1:]) for t in range(10)]
    p = patterns(mk(walk([80, 120, 100, 121, 95])), swings(mk(walk([80, 120, 100, 121, 95]))))
    assert p["reversal"]["name"] == "Double top" and p["reversal"]["neckline"] == 100 and p["reversal"]["broken"]
    cs = walk([40, 50, 42, 50, 45, 50.3, 47, 49])
    t = patterns(mk(cs), swings(mk(cs)))["continuation"]
    assert t["name"] == "Ascending triangle" and t["breakout"] is None, t
    import tempfile, os  # CSV loader: Investing.com-style export, newest first, K/M volumes, a "-"
    rows = ["Date,Price,Open,High,Low,Vol.,Change %"] + \
           [f'"{(dt.date(2026, 1, 1) + dt.timedelta(k)).strftime("%m/%d/%Y")}",{100 + k},{100 + k},{101 + k},{99 + k},{"1.2M" if k else "-"},0%'
            for k in range(70)][::-1]
    with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False) as f:
        f.write("\n".join(rows))
    cb = load_csv(f.name); os.unlink(f.name)
    assert len(cb) == 70 and cb[0]["d"] == "2026-01-01" and cb[-1]["c"] == 169 and cb[1]["v"] == 1200000 and cb[0]["v"] == 0
    assert analyze(cb)["moving_averages"]["alignment"].startswith("5>9>18")
    print("selftest ok")

def min_bars():
    return max(60, MA[2] + 6)  # the slow MA and its 5-day slope need slow + 6 bars

def weekly_bars(bars):
    """Daily bars -> weekly bars (Monday to Sunday), dated by the first trading day of each week."""
    import datetime as dt
    out, key = [], None
    for b in bars:
        k = dt.date.fromisoformat(b["d"][:10]).isocalendar()[:2]
        if k != key:
            key = k
            out.append(dict(b))
        else:
            w = out[-1]
            w["h"], w["l"], w["c"], w["v"] = max(w["h"], b["h"]), min(w["l"], b["l"]), b["c"], w["v"] + b["v"]
    return out

def weekly_view(bars):
    """The longer trend: the course readings on weekly candles (2 years of days = about 104 weeks), for a weekly check
    of the daily signal. Kept out of report() because the app replays report() day by day."""
    w = weekly_bars(bars)
    if len(w) < min_bars():
        return {"note": f"only {len(w)} weeks of prices; the weekly check needs {min_bars()}"}
    a = analyze(w)
    ma, f, m, s = a["moving_averages"], *a["moving_averages"]["periods"]
    t = a["trend_swings"]
    return {"weeks": len(w), "close": a["last_bar"]["c"],
            "trend_steps": {k: t[k] for k in ("higher_high_steps", "higher_low_steps", "lower_high_steps", "lower_low_steps")},
            "moving_averages": {"periods": ma["periods"], "alignment": ma["alignment"], f"price_vs_MA{s}": ma[f"price_vs_MA{s}"],
                                f"alarm_crosses_{f}x{m}": ma[f"alarm_crosses_{f}x{m}"], f"first_crosses_{f}x{s}": ma[f"first_crosses_{f}x{s}"],
                                f"confirm_crosses_{m}x{s}": ma[f"confirm_crosses_{m}x{s}"]},
            "rsi14": {k: a["rsi14"][k] for k in ("now", "zone", "divergence")},
            "macd": {k: a["macd"][k] for k in ("line", "signal", "hist")},
            "volume_ratio_vs_avg20": a["volume"]["ratio_vs_avg20"]}

def report(bars, symbol, name):
    if len(bars) < min_bars():
        raise NoHistory(f"Only {len(bars)} daily bars for {symbol}; the indicators need {min_bars()}+ (slow MA {MA[2]}).")
    # A dead feed (Yahoo's ORAS.CA: one price, no trading range, for months) would give false signals
    last20 = bars[-20:]
    if len({(b["o"], b["h"], b["l"], b["c"]) for b in last20}) == 1 and last20[0]["h"] == last20[0]["l"]:
        raise NoHistory(f"The price data for {symbol} is frozen: the same price ({last20[-1]['c']}) with no trading range for "
                        "the last 20 days or more, so the source isn't updating this stock. Use a CSV of daily prices instead.")
    return {"symbol": symbol.upper(), "name": name, "bars": len(bars), **analyze(bars)}

if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--ma"] and len(args) >= 2:
        try:
            MA = tuple(int(x) for x in args[1].split(","))
            assert len(MA) == 3 and 2 <= MA[0] < MA[1] < MA[2] <= 250
        except (ValueError, AssertionError):
            sys.exit("ERROR: --ma needs three whole numbers, fast < mid < slow, 2 to 250, e.g. --ma 8,13,200")
        args = args[2:]
    if args == ["--selftest"]:
        selftest(); sys.exit()
    try:
        if not args:
            sys.exit(__doc__)
        if args[:1] == ["--csv"] and len(args) >= 2:
            sym = args[2] if len(args) > 2 else "CSV"
            bars = load_csv(args[1])
            out = report(bars, sym, f"{sym} (from {args[1]})")
        elif args[0].upper() in ("GOLD", "SILVER"):  # EGP per gram, see metals.py
            import os
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # sibling import under python -I
            import metals
            bars, name = metals.bars(args[0].upper())
            out = report(bars, args[0], name)
        elif args:
            bars, name = fetch(args[0])
            out = report(bars, args[0], name)
        else:
            sys.exit(__doc__)
    except NoHistory as e:
        sym = args[-1].upper() if args and not args[0].startswith("--csv") else ""
        if not sym or sym in ("GOLD", "SILVER"):
            sys.exit(f"ERROR: {e}")
        import os
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import fundamentals  # TradingView snapshot: "snapshot": true, signal capped at Alarm
        try:
            out = fundamentals.snapshot_report(sym, str(e))
        except Exception as e2:
            sys.exit(f"ERROR: {e} TradingView: {e2}")
    except (ConnectionError, ValueError, OSError) as e:
        sys.exit(f"ERROR: {e}")
    if not out.get("snapshot"):
        out["weekly"] = weekly_view(bars)
    print(json.dumps(out, indent=1, default=str))
