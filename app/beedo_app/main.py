"""Beedo-Trade desktop app: a native window (Edge WebView2 on Windows, WebKit on macOS) around the course engine."""
import csv, datetime as dt, io, json, os, re, sqlite3, subprocess, sys, threading, time, traceback, urllib.request, webbrowser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import certifi
try:
    import webview
except ImportError:  # Android / iOS: no desktop window; the phone app shows serve() in its own web view
    webview = None

# Packaged Python on macOS has no root certificates of its own, so every HTTPS request failed with
# CERTIFICATE_VERIFY_FAILED. Use the certifi bundle shipped inside the app; read on each new connection.
os.environ.setdefault("SSL_CERT_FILE", certifi.where())

if getattr(sys, "frozen", False):  # PyInstaller bundle
    BASE = Path(sys._MEIPASS)
else:
    BASE = Path(__file__).resolve().parent
    for p in (BASE.parents[1] / "skills" / "beedo-trade" / "scripts", BASE.parent):
        if p.is_dir():  # source checkout only; on Android a missing folder on sys.path crashes Python's importer
            sys.path.insert(0, str(p))

import analyze  # noqa: E402  (shared with the Claude skill, so numbers always match)
import dividends, fundamentals, metals, timemachine  # noqa: E402  (also shared with the skill)
from beedo_app import engine, events, funds, sharia, shortsell, store  # noqa: E402

from beedo_app import __version__ as VERSION  # noqa: E402  (single source: beedo_app/__init__.py)
MAC = sys.platform == "darwin"
# Portable build: a portable.txt file beside the program keeps settings in its own "data" folder (USB stick, no install)
PORTABLE_DIR = Path(sys.executable).parent if getattr(sys, "frozen", False) and (Path(sys.executable).parent / "portable.txt").exists() else None
DATA_DIR = PORTABLE_DIR / "data" if PORTABLE_DIR else \
    (Path.home() / "Library" / "Application Support" if MAC else Path(os.environ.get("APPDATA", Path.home()))) / "BeedoTrade"
SETTINGS = DATA_DIR / "settings.json"
# Ratios shown as columns in the Watchlist and Screener tables
TABLE_FIGURES = ("market_cap", "pe", "pb", "roe", "net_margin", "debt_to_equity", "eps_growth", "dividend_yield", "perf_ytd")
CAIRO = dt.timezone(dt.timedelta(hours=2))  # Cairo time, for the date of the EGX session (a summer hour does not change the date at the check time)
DEFAULTS = {"watchlist": ["COMI", "TMGH", "SWDY", "ETEL", "EAST", "EGAL"], "cash": 50000, "risk_pct": 2,
            "theme": "system", "lang": "en", "alerts": [], "portfolio": [], "signals": {}, "ma": [5, 9, 18], "steps_off": []}
REPO = "BeedoElOmda/Beedo-Trade"
NOTIFY = None  # the phone app sets this to show each alert as a phone notification
OPEN_URL = None  # the phone app sets this: Python's webbrowser can't open links on Android
# 3.1, phone only (the web view has no file dialogs and can't print): the phone app sets these
PICK_FILE = None  # () -> (file name, bytes) or None if cancelled
SAVE_FILE = None  # (file name, bytes) -> where it was saved, or None if cancelled
PRINT = None      # () -> opens Android's print screen, where "Save as PDF" is a choice
# 3.2, phone only: Google's ad-consent form again (EEA/UK/Swiss users) and Play's in-app rating box
PRIVACY = None    # (needed: () -> bool, show: () -> None)
NOTIFY_STATE = None  # 4.0.1, phone: (on: () -> bool, ask: () -> None): are notifications allowed, and Android's question
RATE = None       # () -> asks Google Play to show its "Rate this app" box
SHARE = None      # 4.0, phone: (file name, png bytes, text) -> Android's share sheet with the picture
WIDGET = None     # (text) -> the phone writes the Home screen widget's lines (CODE|signal|change|rung) and redraws it
ANDROID = hasattr(sys, "getandroidapilevel") or "ANDROID_ROOT" in os.environ
PLAY_URL = "https://play.google.com/store/apps/details?id=io.github.beedoelomda.beedotrade"
RULE_RANGES = {"risk_pct": (0.25, 5), "max_stock_pct": (5, 50), "max_stocks": (1, 15), "cash_pct": (0, 90),
               "max_sector_pct": (10, 100), "min_quality": (0, 2), "min_rung": (1, 3), "max_loss_pct": (2, 50)}  # my trading rules: allowed values


def _valid_ma(ma):
    """Three whole numbers, fast < mid < slow, 2..250 (Yahoo gives about 500 trading days)."""
    try:
        f, m, s = (int(x) for x in ma)
    except (TypeError, ValueError):
        return None
    return [f, m, s] if 2 <= f < m < s <= 250 else None


def _series(bars):
    closes = [b["c"] for b in bars]
    rsi = analyze.rsi_wilder(closes)
    line = lambda xs: [{"time": b["d"], "value": round(x, 2)} for b, x in zip(bars, xs) if x is not None]
    f, m, s = analyze.MA
    md, sg, hist = analyze.macd(closes)
    return {
        "candles": [{"time": b["d"], "open": b["o"], "high": b["h"], "low": b["l"], "close": b["c"]} for b in bars],
        "volume": [{"time": b["d"], "value": b["v"], "up": b["c"] >= b["o"]} for b in bars],
        # keys ma5/ma9/ma18 are the fast/mid/slow slots of the chart; "periods" says which MAs they are
        "ma5": line(analyze.sma(closes, f)), "ma9": line(analyze.sma(closes, m)), "ma18": line(analyze.sma(closes, s)), "periods": [f, m, s],
        "macd": line(md), "macd_signal": line(sg), "macd_hist": [{"time": b["d"], "value": round(x, 3)} for b, x in zip(bars, hist) if x is not None],
        "rsi": line(rsi),
        "swings": [{"time": bars[i]["d"], "type": t, "price": p} for i, t, p in analyze.swings(bars) if i >= len(bars) - 120],
    }


class Api:
    def __init__(self):
        self._cache = {}
        self._lock = threading.Lock()
        self._save_lock = threading.Lock()  # settings are read-changed-written from several threads
        self._daily = {}  # symbol -> daily bars of the last analysis (weekly view, back-test)
        self._divs = {}  # symbol -> (time, dividend summary); dividends change a few times a year, so keep them 12 hours
        self._window = None  # private: pywebview exposes public attributes to the page and would crawl the whole window object
        new = not SETTINGS.exists()  # a new install starts in the device's language (the page decides, see lang_auto in app.js)
        s = self.get_settings()
        if not s.get("theme_is_system_default"):  # once: older versions saved "dark" as their default, so start everyone on System
            s = self.save_settings({"theme": "system", "theme_is_system_default": True, **({"lang_auto": True} if new else {})})
        analyze.MA = tuple(_valid_ma(s["ma"]) or DEFAULTS["ma"])
        engine.OFF.update(n for n in s["steps_off"] if n in engine.SCORED)

    # ---------- settings ----------
    def get_settings(self):
        try:
            s = {**DEFAULTS, **json.loads(SETTINGS.read_text(encoding="utf-8"))}
        except (OSError, ValueError):
            s = dict(DEFAULTS)
        # 3.0: holdings, level and budget live in the database on the device (moashir.db beside settings.json)
        db = store.Store(DATA_DIR / "moashir.db")
        try:
            if not db.exists():  # first start of 3.0: move what older versions kept in settings.json
                db.set_holdings(s.get("portfolio") or [])
                db.put({k: s[k] for k in store.KV_KEYS if k in s})
            s["portfolio"] = db.holdings()
            s.update(db.values())
        except (sqlite3.Error, OSError):
            pass  # no database: settings.json keeps them, as before
        return s

    def save_settings(self, patch):
        if patch and "ma" in patch:
            ma = _valid_ma(patch["ma"])
            if not ma:
                return {"error": "Moving averages must be three whole numbers, fast < mid < slow, between 2 and 250."}
            patch = {**patch, "ma": ma}
            with self._lock:
                analyze.MA = tuple(ma)
                self._cache.clear()  # old analyses used the old averages
        if patch and "steps_off" in patch:
            off = sorted({int(n) for n in patch["steps_off"] if int(n) in engine.SCORED})
            patch = {**patch, "steps_off": off}
            engine.OFF = set(off)  # one swap: a rating running now never sees a half-made set
        if patch and "level" in patch and patch["level"] not in store.LEVELS:
            patch = {k: v for k, v in patch.items() if k != "level"}
        with self._save_lock:
            s = {**self.get_settings(), **(patch or {})}
            db, in_db = store.Store(DATA_DIR / "moashir.db"), True
            try:
                if patch and "portfolio" in patch:
                    s["portfolio"] = db.set_holdings(patch["portfolio"])  # one row per code, no duplicates
                db.put(patch)
            except (sqlite3.Error, OSError):
                in_db = False  # keep them in settings.json instead
            disk = {k: v for k, v in s.items() if not (in_db and (k == "portfolio" or k in store.KV_KEYS))}
            try:
                DATA_DIR.mkdir(parents=True, exist_ok=True)
                SETTINGS.write_text(json.dumps(disk, indent=1), encoding="utf-8")
            except OSError as e:
                return {"error": f"Could not save settings: {e}"}
            return s

    # ---------- analysis ----------
    @staticmethod
    def _chg(bars):
        """Day change in % from the last two daily closes; None without two bars."""
        try:
            a, b = bars[-2]["c"], bars[-1]["c"]
            return round((b / a - 1) * 100, 2) if a else None
        except (TypeError, IndexError, KeyError):
            return None

    @staticmethod
    def _bars(sym):
        """Daily bars, name and source for an EGX code, or for GOLD / SILVER (EGP per gram)."""
        if sym in metals.METALS:
            b, name = metals.bars(sym)
            return b, name, metals.SOURCE, "metal"
        b, name = analyze.fetch(sym, "2y")  # 2 years: room for a 200-day MA and the 2Y chart
        return b, name, "Yahoo Finance + TradingView", "stock"

    def _build(self, bars, symbol, name, source, kind="stock", rep=None):
        """rep given = TradingView snapshot (no daily bars): no chart, back-test or time machine."""
        rep = rep or analyze.report(bars, symbol, name)
        fund = None if kind == "metal" else self._fundamentals(symbol)
        if fund is not None:  # checklist step 13: fundamental analysis
            rep["quality"] = fund.get("quality") or {"level": None}
        out = {"symbol": symbol.upper(), "name": name, "source": source, "kind": kind, "last_bar": rep["last_bar"],
               "levels": rep["levels"], "rsi": rep["rsi14"], "ma": {f"MA{p}": rep["moving_averages"][f"MA{p}"] for p in rep["moving_averages"]["periods"]},
               "volume_ratio": rep["volume"]["ratio_vs_avg20"], **engine.evaluate(rep), "chart": _series(bars) if bars else None,
               "snapshot": bool(rep.get("snapshot")), "reason": rep.get("reason", ""), "chg": self._chg(bars)}
        if kind == "metal":  # no company behind a metal: no ratios, rating or combined view
            out["fundamentals"], out["verdict"] = None, None
        else:
            out["fundamentals"] = fund
            out["verdict"] = fundamentals.verdict(out["fundamentals"].get("quality", {}).get("level"), out["signal"]["rung"])
        out["impact"] = engine.impact(rep)
        out["personal"] = self._personal(out["signal"]["rung"])
        out["events"] = self._events_near()
        out["weekly"] = self._weekly_signal(bars, symbol) if bars else None
        with self._lock:
            self._cache[symbol.upper()] = rep
            if bars:
                self._daily[symbol.upper()] = bars
            else:
                self._daily.pop(symbol.upper(), None)
        return out

    @staticmethod
    def _weekly_signal(bars, symbol):
        """The same checklist on weekly candles (2 years of days = about 104 weeks); None when there are too few weeks."""
        try:
            ev = engine.evaluate(analyze.report(engine.weekly(bars), symbol, ""))
        except analyze.NoHistory:
            return None
        return {"label": ev["signal"]["label"], "rung": ev["signal"]["rung"], "score": ev["score"]}

    @staticmethod
    def _snapshot(sym, why):
        """Yahoo has no usable history for an EGX stock: fall back to TradingView's latest values (signal capped at Alarm)."""
        try:
            return fundamentals.snapshot_report(sym, why)
        except Exception as e:
            raise analyze.NoHistory(f"{why} TradingView: {e}") from e

    @staticmethod
    def _fundamentals(symbol):
        try:  # fundamentals are a second opinion: if TradingView is unreachable, the technical analysis still shows
            return fundamentals.for_symbol(symbol)
        except Exception as e:
            return {"error": str(e), "quality": {"label": "Not enough data", "level": None, "score": None, "why": str(e)}, "rules": []}

    def analyze(self, symbol):
        sym = (symbol or "").strip().upper()
        if not sym.isalnum() or not 2 <= len(sym) <= 6:
            return {"error": "Enter an EGX code such as COMI, TMGH or SWDY."}
        try:
            try:
                bars, name, source, kind = self._bars(sym)
                analyze.report(bars, sym, name)  # raises NoHistory for short or frozen data
            except analyze.NoHistory as e:
                if sym in metals.METALS:
                    raise
                rep = self._snapshot(sym, str(e))
                return self._build(None, sym, rep["name"], rep["source"], "stock", rep)
            return self._build(bars, sym, name, source, kind)
        except Exception as e:  # shown in the UI, never a crash
            return {"error": str(e), "symbol": sym}

    def analyze_csv(self, symbol=""):
        if self._window:
            paths = self._window.create_file_dialog(webview.OPEN_DIALOG, file_types=("CSV files (*.csv)", "All files (*.*)"))
        elif PICK_FILE:  # phone: Android's file picker; the file is copied into the app's own folder to read it
            picked = PICK_FILE()
            if picked:
                DATA_DIR.mkdir(parents=True, exist_ok=True)
                path = DATA_DIR / re.sub(r"[^\w.-]", "_", Path(picked[0]).name or "import.csv")
                path.write_bytes(picked[1])
            paths = [str(path)] if picked else None
        else:
            return {"error": "Not available in developer mode."}
        if not paths:
            return {"cancelled": True}
        path = paths[0]
        sym = (symbol or Path(path).stem.split("_")[0]).strip().upper()[:12] or "CSV"
        try:
            return self._build(analyze.load_csv(path), sym, f"{sym} (from {Path(path).name})", f"CSV: {Path(path).name}")
        except Exception as e:
            return {"error": f"Could not read the CSV: {e}"}

    def rescore(self, symbol):
        """The checklist and signal again for the last analysis, after steps were switched on or off (no download)."""
        sym = (symbol or "").upper()
        rep = self._cache.get(sym)
        if not rep:
            return {"error": "Analyse the stock first."}
        ev = engine.evaluate(rep)
        fund = self._fundamentals(sym) if sym not in metals.METALS else None
        verdict = fundamentals.verdict(fund.get("quality", {}).get("level"), ev["signal"]["rung"]) if fund else None
        return {**ev, "verdict": verdict, "impact": engine.impact(rep), "personal": self._personal(ev["signal"]["rung"])}

    def _personal(self, rung):
        """The actions tailored to the saved risk profile (None until the questionnaire is answered)."""
        s = self.get_settings()
        return engine.tailor(rung, s.get("profile"), s.get("rules"))

    def plan(self, symbol, cash, risk_pct):
        rep = self._cache.get((symbol or "").upper())
        if not rep:
            return {"error": "Analyse the stock first."}
        try:
            cash = float(cash) if cash not in (None, "") else None
            risk_pct = float(risk_pct or 2)
        except ValueError:
            return {"error": "Cash and risk must be numbers."}
        if cash is not None and cash <= 0 or not 0 < risk_pct <= 20:
            return {"error": "Cash must be positive and risk between 0 and 20%."}
        rules = self.get_settings().get("rules") or {}
        return engine.trade_plan(rep, cash, risk_pct, rules.get("max_stock_pct"))

    def _technical_row(self, sym, fund=None):
        try:
            try:
                bars, name, _, kind = self._bars(sym)
                rep = analyze.report(bars, sym, name)
            except analyze.NoHistory as e:
                if sym in metals.METALS:
                    raise
                bars, kind = None, "stock"
                rep = self._snapshot(sym, str(e))
                name = rep["name"]
            if kind != "metal":  # checklist step 13: fundamental analysis
                fund = fund or self._fundamentals(sym)
                rep["quality"] = fund.get("quality") or {"level": None}
            ev = engine.evaluate(rep)
            with self._lock:
                self._cache[sym] = rep
                if bars:
                    self._daily[sym] = bars
            if kind == "metal":
                return {"symbol": sym, "name": name, "close": rep["last_bar"]["c"], "date": rep["last_bar"]["d"], "chg": self._chg(bars),
                        "rsi": rep["rsi14"]["now"], "ma": rep["moving_averages"]["alignment"], **ev["signal"], "score": ev.get("score"), "action": ev["actions"]["shareholder"],
                        "quality": "Metal", "quality_level": None, "quality_score": None, "verdict": None}
            fund = fund or self._fundamentals(sym)
            q = fund.get("quality", {})
            return {"symbol": sym, "name": name, "close": rep["last_bar"]["c"], "date": rep["last_bar"]["d"], "chg": self._chg(bars),
                    "rsi": rep["rsi14"]["now"], "ma": rep["moving_averages"]["alignment"], **ev["signal"], "score": ev.get("score"), "action": ev["actions"]["shareholder"],
                    "quality": q.get("label"), "quality_level": q.get("level"), "quality_score": q.get("score"),
                    "verdict": fundamentals.verdict(q.get("level"), ev["signal"]["rung"]),
                    **{k: (fund.get("figures") or {}).get(k) for k in TABLE_FIGURES}}
        except Exception as e:
            return {"symbol": sym, "error": str(e)}

    def scan(self, symbols):
        syms = [s.strip().upper() for s in symbols or [] if s.strip()][:40]
        with ThreadPoolExecutor(max_workers=6) as ex:
            return list(ex.map(self._technical_row, syms))

    def market_health(self):
        try:
            return fundamentals.market_health()
        except Exception as e:
            return {"error": str(e)}

    def metals(self):
        try:
            return metals.summary()
        except Exception as e:
            return {"error": f"Could not load gold and silver prices: {e}"}

    # ---------- 3.0: market calendar and news ----------
    @staticmethod
    def _events_near():
        """Fed and CBE rate decisions within 3 days either side of today: signals around them carry more risk."""
        try:
            return events.near(dt.datetime.now(CAIRO).date())
        except Exception:
            return []

    def calendar(self):
        try:
            data = events.load()
            today = dt.datetime.now(CAIRO).date()
            return {"updated": data["updated"], "events": events.upcoming(today, data), "near": events.near(today, data),
                    "history": events.history(data), "reminders": self.get_settings().get("cal_alerts") or {}}
        except Exception as e:
            return {"error": f"Could not load the market calendar: {e}"}

    def news(self, topic="egx"):
        try:
            return events.news(topic, self.get_settings().get("lang", "en"))
        except Exception as e:
            return {"error": f"Could not load the news: {e}"}

    def my_news(self):
        """Headlines for the stocks in the watchlist and portfolio (up to 12), newest first, each tagged with its code."""
        s = self.get_settings()
        syms = [x for x in dict.fromkeys(s["watchlist"] + [h["symbol"] for h in s["portfolio"]]) if x not in metals.METALS][:12]
        if not syms:
            return {"items": [], "stocks": []}
        try:
            names = {r["symbol"]: r.get("name") for r in fundamentals.market()}
        except Exception as e:
            return {"error": f"Could not load the company names: {e}"}
        lang = s.get("lang", "en")

        def one(sym):
            try:
                return events.stock_news(sym, names.get(sym) or "", lang)
            except Exception:
                return []
        with ThreadPoolExecutor(max_workers=6) as ex:
            found = [x for lst in ex.map(one, syms) for x in lst]
        seen, items = set(), []
        for x in sorted(found, key=lambda x: x["time"] or "", reverse=True):
            if x["title"] not in seen:
                seen.add(x["title"]); items.append(x)
        return {"items": items[:40], "stocks": syms, "source": "Google News"}

    def check_code(self, symbol):
        """Is this a real EGX code? Checked against TradingView's list of EGX companies before a stock is saved,
        so a typo doesn't end up in the portfolio or watchlist. Offline the code is accepted and marked unchecked."""
        sym = (symbol or "").strip().upper()
        if not sym.isalnum() or not 2 <= len(sym) <= 6:
            return {"ok": False, "symbol": sym, "error": "Enter an EGX code such as COMI, TMGH or SWDY."}
        if sym in metals.METALS:
            return {"ok": True, "symbol": sym, "name": metals.METALS[sym]["label"]}
        rows = None
        for _ in range(2):  # one retry: a single slow answer on a phone let typos such as MCRR through unchecked
            try:
                rows = fundamentals.market()
                break
            except Exception:
                pass
        if not rows:
            return {"ok": True, "symbol": sym, "unchecked": True}
        hit = next((r for r in rows if r.get("symbol") == sym), None)
        if hit:
            return {"ok": True, "symbol": sym, "name": hit.get("name") or sym}
        near = [r["symbol"] for r in rows if r.get("symbol", "").startswith(sym[:3])] or \
               [r["symbol"] for r in rows if r.get("symbol", "").startswith(sym[:2])]
        return {"ok": False, "symbol": sym, "suggest": sorted(near)[:4]}

    def stock_names(self):
        """4.0: every EGX code with its English name, for the search box (Arabic names for the main stocks ship in app.js)."""
        try:
            return sorted([r["symbol"], r.get("name") or "", r.get("isin") or ""] for r in fundamentals.market() if r.get("symbol"))
        except Exception as e:
            return {"error": str(e)}

    @staticmethod
    def _watched(s):
        """4.0: the codes on all the named watchlists (the active one is settings["watchlist"])."""
        return list(dict.fromkeys(s["watchlist"] + [x for v in (s.get("lists") or {}).values() for x in v]))

    def sectors(self):
        try:
            return sorted({r["sector"] for r in fundamentals.market() if r.get("sector")})
        except Exception as e:
            return {"error": str(e)}

    def screener(self, min_quality=2, min_rung=2, sector="", sharia_only=False, short_only=False):
        """Rates every EGX company, keeps those meeting the quality bar, then runs the course checklist on the best 40.
        sharia_only keeps only the stocks in the EGX33 Shariah Index."""
        try:
            rows = fundamentals.market()
        except Exception as e:
            return {"error": str(e)}
        halal = set(sharia.load()["symbols"]) if sharia_only else None
        if short_only:  # 3.2: only the stocks that can be sold short
            halal = set(shortsell.load()["symbols"]) & (halal if halal is not None else set(shortsell.load()["symbols"]))
        rated = [fundamentals.rate(r, rows) for r in rows if (not sector or r.get("sector") == sector)
                 and (halal is None or r.get("symbol") in halal)]
        keep = [f for f in rated if f["quality"]["level"] is not None and f["quality"]["level"] >= int(min_quality)]
        keep.sort(key=lambda f: -f["quality"]["score"])
        checked = keep[:40]  # each technical check downloads a year of prices, so cap the work
        with ThreadPoolExecutor(max_workers=6) as ex:
            results = list(ex.map(lambda f: self._technical_row(f["symbol"], f), checked))
        hits = [r for r in results if not r.get("error") and r["rung"] >= int(min_rung)]
        hits.sort(key=lambda r: (-r["rung"], -(r["quality_score"] or 0)))
        return {"rated": len(rated), "passed_quality": len(keep), "checked": len(checked),
                "skipped_no_prices": sum(1 for r in results if r.get("error")), "results": hits}

    # ---------- 3.0: Sharia-compliant stocks, gold funds, budget ----------
    def sharia(self):
        """The EGX33 Shariah Index list, with its source and the date of its review."""
        try:
            return sharia.load()
        except Exception as e:
            return {"error": f"Could not load the Sharia-compliant list: {e}"}

    def short_list(self):
        """3.2: the stocks that can be sold short on the EGX, with the source and the rules (margin, call, forced buy-back)."""
        try:
            return {**shortsell.load(), "margin_pct": shortsell.MARGIN * 100, "call_pct": shortsell.CALL * 100,
                    "forced_pct": shortsell.FORCED * 100, "min_days": shortsell.MIN_DAYS}
        except Exception as e:
            return {"error": f"Could not load the short-selling list: {e}"}

    def short_plan(self, symbol, cash, risk_pct):
        """3.2: the plan if you short this stock now (only for stocks on the short-selling list)."""
        sym = (symbol or "").upper()
        rep = self._cache.get(sym)
        if not rep:
            return {"error": "Analyse the stock first."}
        if sym not in shortsell.load()["symbols"]:
            return {"error": "This stock is not on the EGX short-selling list.", "not_listed": True}
        try:
            cash = float(cash) if cash not in (None, "") else None
            risk_pct = float(risk_pct or 2)
        except ValueError:
            return {"error": "Cash and risk must be numbers."}
        return shortsell.plan(rep, cash, risk_pct, self._dividend(sym))

    def gold_funds(self, refresh=False):
        """Egypt's gold funds with each fund's latest unit price and its date (read on the device, last good list kept).
        When no price can be read and none was kept, the plain list of funds still shows (fallback)."""
        try:
            data = funds.load(cache_path=DATA_DIR / "gold_funds.json", force=bool(refresh))
        except Exception as e:
            data = {"funds": [], "stale": True, "checked": None, "error": str(e)}
        if not data.get("funds"):
            data["fallback"] = sharia.GOLD_FUNDS
        return data

    def budget(self):
        """The plan from the saved budget, without saving; {"empty": True} before a budget is entered."""
        s = self.get_settings()
        if not s.get("budget"):
            return {"empty": True}
        try:
            return engine.budget_plan(s["budget"], (s.get("profile") or {}).get("label"))
        except (TypeError, ValueError, KeyError):
            return {"empty": True}

    def save_budget(self, budget):
        """Monthly income and spending, savings and the months of spending to keep aside -> what is free to invest."""
        try:
            b = engine.budget_plan(budget, (self.get_settings().get("profile") or {}).get("label"))
        except (TypeError, ValueError, KeyError):
            return {"error": "Fill in every amount with a number of 0 or more."}
        if b.get("error"):
            return b
        self.save_settings({"budget": {**b["inputs"], "date": dt.date.today().isoformat()}})
        return b

    # ---------- 2.3: my trading rules, example plan ----------
    def save_profile(self, answers):
        """The six answers -> a profile and its rules; the trade plan's risk per trade follows the rules."""
        try:
            p = engine.risk_profile(answers)
        except (TypeError, ValueError):
            return {"error": "Answer all six questions."}
        if p.get("error"):
            return p
        p["date"] = dt.date.today().isoformat()
        self.save_settings({"profile": {"answers": [int(x) for x in answers], **{k: p[k] for k in ("score", "label", "willingness", "ability", "capped", "income", "date")}},
                            "rules": p["rules"], "risk_pct": p["rules"]["risk_pct"]})
        return p

    def save_rules(self, rules):
        """Your own changes to the rules: each value inside its range."""
        try:
            clean = {k: float(rules[k]) for k in RULE_RANGES}
        except (KeyError, TypeError, ValueError):
            return {"error": "Fill in every rule with a number."}
        bad = [k for k, (lo, hi) in RULE_RANGES.items() if not lo <= clean[k] <= hi]
        if bad:
            return {"error": "Some rules are outside their allowed range."}
        for k in ("max_stocks", "min_quality", "min_rung"):
            clean[k] = int(clean[k])
        self.save_settings({"rules": clean, "risk_pct": clean["risk_pct"]})
        return {"rules": clean}

    def plan_builder(self, amount):
        """An example split of the amount from the user's rules and today's course signals. Not a recommendation."""
        s = self.get_settings()
        rules, prof = s.get("rules"), s.get("profile") or {}
        if not rules:
            return {"error": "Answer the questions in My trading rules first."}
        try:
            amount = float(amount)
        except (TypeError, ValueError):
            amount = 0
        if amount < 1000:
            return {"error": "Enter an amount of at least 1,000 EGP."}
        sc = self.screener(rules["min_quality"], rules["min_rung"])
        if sc.get("error"):
            return sc
        try:
            sectors = {r["symbol"]: r.get("sector") for r in fundamentals.market()}
        except Exception:
            sectors = {}
        cands = []
        for r in sc["results"]:
            tp = engine.trade_plan(self._cache[r["symbol"]]) if r["symbol"] in self._cache else {"error": "no data"}
            if not tp.get("error"):
                cands.append({**r, "sector": sectors.get(r["symbol"]), "entry": tp["entry"], "stop": tp["stop"]})
        return {**engine.build_plan(amount, rules, cands, prof.get("income")), "profile": prof.get("label"), "rules": rules}

    # ---------- 2.3: dividends ----------
    def _dividend(self, sym):
        hit = self._divs.get(sym)
        if hit and time.time() - hit[0] < 12 * 3600:
            return hit[1]
        try:
            r = dividends.for_symbol(sym)
        except Exception as e:
            r = {"symbol": sym, "error": str(e)}
        if not r.get("error"):
            self._divs[sym] = (time.time(), r)
        return r

    def dividends(self, scope="watchlist"):
        """Dividend history and the next expected payout. scope: "watchlist" (watchlist + portfolio) or "all" (every EGX company)."""
        try:
            rows = {r["symbol"]: r for r in fundamentals.market()}
        except Exception:
            rows = {}
        s = self.get_settings()
        syms = list(rows) if scope == "all" else list(dict.fromkeys(s["watchlist"] + [h["symbol"] for h in s["portfolio"]]))
        syms = [x for x in syms if x not in metals.METALS]
        with ThreadPoolExecutor(max_workers=8) as ex:
            found = list(ex.map(self._dividend, syms))
        out = [{**r, "name": (rows.get(r["symbol"]) or {}).get("name") or r["symbol"], "sector": (rows.get(r["symbol"]) or {}).get("sector")}
               for r in found if not r.get("error") and r["kind"] != "None"]
        out.sort(key=lambda r: ((r["expected"] or {}).get("month") or "9999", -(r["yield_pct"] or 0)))
        return {"checked": len(syms), "failed": sum(1 for r in found if r.get("error")), "results": out}

    # ---------- weekly view, back-test ----------
    def _history(self, sym, rng):
        """Longer daily history for a stock; metals and CSV imports use the bars of the last analysis."""
        sym = (sym or "").upper()
        cached = self._daily.get(sym)
        if cached is None:
            raise ValueError("Analyse the stock first.")
        if sym in metals.METALS:
            return cached
        try:
            return analyze.fetch(sym, rng)[0]
        except Exception:
            return cached

    def weekly(self, symbol):
        try:
            return _series(engine.weekly(self._history(symbol, "5y")))
        except Exception as e:
            return {"error": str(e)}

    def compare_lines(self, symbols, days=183):
        """4.0: 2 to 4 stocks on one chart: each one's closes as % change from the first common day of the period."""
        syms = [str(x).upper() for x in symbols or []][:4]
        missing = [x for x in syms if x not in self._daily]
        if missing:
            self.scan(missing)
        series = {x: self._daily.get(x) or [] for x in syms}
        cut = (dt.date.today() - dt.timedelta(days=int(days))).isoformat()
        common = set.intersection(*[{b["d"] for b in bs if b["d"] >= cut} for bs in series.values()]) if all(series.values()) else set()
        if not common:
            return {"error": "No common trading days for these stocks."}
        start = min(common)
        return {"start": start, "lines": {x: [{"time": b["d"], "value": round((b["c"] / base - 1) * 100, 2)}
                                              for b in bs if b["d"] >= start]
                                          for x, bs in series.items() for base in [next(b["c"] for b in bs if b["d"] == start)]}}

    def track_record(self, symbol, days=20):
        """4.0: how often each signal on this stock moved the right way `days` trading days later, over the last year."""
        try:
            days = int(days) if int(days) in (5, 10, 20, 40) else 20
            return engine.track_record(self._history(symbol, "2y"), lambda b: analyze.report(b, symbol, ""), days)
        except Exception as e:
            return {"error": str(e)}

    def backtest(self, symbol, years=2, buy_at=2, sell_at=-2, fee_pct=0):
        """years 1, 2 or 5; buy_at 3 (Confirm), 2 (First or Confirm) or 1 (any buy); sell_at the same below zero; fee per buy and sell, %."""
        try:
            years, buy_at, sell_at, fee_pct = int(years or 2), int(buy_at or 2), int(sell_at or -2), float(fee_pct or 0)
        except (TypeError, ValueError):
            return {"error": "The back-test settings must be numbers."}
        if years not in (1, 2, 5) or buy_at not in (1, 2, 3) or sell_at not in (-1, -2, -3) or not 0 <= fee_pct <= 5:
            return {"error": "Back-test settings: 1, 2 or 5 years, a buy and a sell level, and a fee between 0 and 5%."}
        try:
            r = engine.backtest(self._history(symbol, f"{years}y"), lambda b: analyze.report(b, symbol, ""), buy_at, sell_at, fee_pct)
            return {**r, "settings": {**r.get("settings", {}), "years": years}} if not r.get("error") else r
        except Exception as e:
            return {"error": str(e)}

    def timemachine(self, symbol, days=20, rr=2, entry=None, stop=None):
        """Odds that a buy plan reaches its target or its stop first: 10,000 replays, plus the same plan on past days with the same signal.
        By default the trade plan: entry at the last close, stop under support, target 2R. entry / stop: your own prices."""
        sym = (symbol or "").upper()
        try:
            days, rr = int(days or 20), float(rr or 2)
            entry = float(entry) if entry not in (None, "") else None
            stop = float(stop) if stop not in (None, "") else None
        except (TypeError, ValueError):
            return {"error": "The time machine settings must be numbers."}
        if days not in (10, 20, 40, 60) or not 0.5 <= rr <= 5:
            return {"error": "Time machine settings: 10, 20, 40 or 60 days, and a target of 0.5 to 5 times the risk."}
        try:
            p = self.plan(sym, None, 2)
            if p.get("error") and (entry is None or stop is None):
                return p
            entry = entry or p["entry"]
            stop = stop or p["stop"]
            if not 0 < stop < entry:
                return {"error": "The stop must be below the entry price."}
            bars = self._history(sym, "2y")
            rows = engine.rungs(bars, lambda b: analyze.report(b, sym, ""))
            today = rows[-1][1]
            starts = [i - 1 for i, r in rows[:-1] if r == today]  # bars[i - 1] is the day that signal appeared
            target = round(entry + rr * (entry - stop), 2)
            return {**timemachine.run(bars, entry, stop, target, days=days, starts=starts), "signal": engine.RUNGS[today]}
        except Exception as e:
            return {"error": str(e)}

    # ---------- alerts, portfolio ----------
    def _rows(self, symbols):
        return {r["symbol"]: r for r in self.scan(list(dict.fromkeys(symbols)))}

    def check_alerts(self, daily=False):
        """Price alerts reached, and signals that changed since the last check, for the watchlist, alerts and portfolio.
        daily = the phone's check after the close: on an EGX holiday (no stock traded today) it sends nothing."""
        s = self.get_settings()
        paper = s.get("paper") or []
        rows = {k: r for k, r in self._rows(self._watched(s) + [a["symbol"] for a in s["alerts"]] +
                                            [h["symbol"] for h in s["portfolio"] + paper]).items() if not r.get("error")}
        cal = self.calendar_alerts(notify=False)
        if daily and not engine.traded_today(rows, dt.datetime.now(CAIRO).date().isoformat()):
            if NOTIFY:
                self._notify_new(cal)
            return {"hits": cal, "checked": len(rows), "closed": True}
        hits = (engine.alerts(rows, s["alerts"], s["signals"]) + self._short_alerts(s["portfolio"], rows) + cal
                + engine.plan_hits(s["portfolio"], rows) + engine.plan_hits(paper, rows, practice=True))
        if (s.get("level") or "rookie") != "rookie":
            hits += self._short_watch(s, rows)
        prefs = s.get("alert_prefs")
        if daily and prefs and prefs.get("summary"):  # 4.0: one summary notification after the close
            summ = engine.daily_summary(s["watchlist"], rows)
            if summ:
                hits.append(summ)
        if WIDGET:  # 3.2: the phone's Home screen widget shows the watchlist signals of this check
            try:
                try:  # 4.0: EGX30 for the small 1x1 widget
                    mh = fundamentals.market_health()
                    idx = (mh.get("egx30"), mh.get("egx30_change"))
                except Exception:
                    idx = None
                WIDGET(engine.widget_lines(s["watchlist"], rows, idx))
            except Exception:
                traceback.print_exc()
        self.save_settings({"signals": {k: r["rung"] for k, r in rows.items()}})
        if NOTIFY:
            self._notify_new(engine.notify_filter(hits, prefs, dt.datetime.now(CAIRO).hour))
        return {"hits": hits, "checked": len(rows)}

    def _short_watch(self, s, rows):
        """4.0: trailing stops and sharp jumps on open shorts, dividends due while short, new Sell signals on short-list
        stocks you watch, and changes to the exchange's short-selling list."""
        out, port, today = [], s["portfolio"], dt.datetime.now(CAIRO).date()
        months = {today.isoformat()[:7], (today.replace(day=1) + dt.timedelta(days=32)).isoformat()[:7]}
        moved = False
        for h in port:
            r = rows.get(h["symbol"])
            if h.get("side") != "short" or not r:
                continue
            low, stop = shortsell.trail(h, r["close"])
            if low != h.get("low"):
                h["low"], moved = low, True
            if r["close"] >= stop:
                out.append({"symbol": h["symbol"], "kind": "stop", "text": f"Short {h['symbol']} at {r['close']} reached its trailing stop {stop}: consider buying back"})
            out += shortsell.watch(h, r)
            exp = ((self._dividend(h["symbol"]) or {}).get("expected") or {}).get("month")
            if exp in months:
                out.append({"symbol": h["symbol"], "kind": "short", "text": f"Short {h['symbol']}: a dividend is usually paid around {exp}; while short you pay it to the lender"})
        try:
            syms = set(shortsell.load()["symbols"])
        except Exception:
            syms = set()
        known, save = s.get("short_known"), {}
        if syms and known is not None and set(known) != syms:
            add, rem = sorted(syms - set(known)), sorted(set(known) - syms)
            out.append({"symbol": "", "kind": "short", "text": "The EGX short-selling list changed." + (f" Added: {', '.join(add)}." if add else "")
                        + (f" Removed: {', '.join(rem)}." if rem else "")})
        if syms and (known is None or set(known) != syms):
            save["short_known"] = sorted(syms)
        shorted = {h["symbol"] for h in port if h.get("side") == "short"}
        for sym, r in rows.items():
            old = s["signals"].get(sym)
            if sym in syms and sym not in shorted and r["rung"] <= -2 and old is not None and old > -2:
                out.append({"symbol": sym, "kind": "signal", "text": f"{sym}: {engine.RUNGS[r['rung']]} on a stock that can be sold short"})
        if moved:
            save["portfolio"] = port
        if save:
            self.save_settings(save)
        return out

    @staticmethod
    def _short_alerts(holdings, rows):
        """3.2: a short near the margin call, at it, or at the forced buy-back price."""
        out, say = [], {"near": "is close to the margin-call price", "call": "reached the margin-call price: add margin within 2 working days",
                        "forced": "reached the forced buy-back price"}
        for h in holdings:
            r = rows.get(h["symbol"])
            if h.get("side") != "short" or not r:
                continue
            p = shortsell.position(h["price"], h["qty"], r["close"])
            if p["status"] in say:
                out.append({"symbol": h["symbol"], "kind": "short", "text": f"Short {h['symbol']} at {r['close']} {say[p['status']]} ({p['margin_call']})"})
        return out

    def calendar_alerts(self, notify=True):
        """3.0: reminders the user set on the Calendar page (a rate decision tomorrow or today), as alerts."""
        try:
            s = self.get_settings()
            hits = events.reminders(s.get("cal_alerts"), dt.datetime.now(CAIRO).date())
            if s.get("lang") == "ar":  # the phone notification in the app's language
                hits = [{**h, "text": h["text_ar"]} for h in hits]
        except Exception:
            return []
        if notify and NOTIFY:
            self._notify_new(hits)
        return hits

    def _notify_new(self, hits):
        """Each alert becomes a notification once a day: the check repeats every 15 minutes, and a price alert stays reached."""
        today = time.strftime("%Y-%m-%d")
        seen = self.get_settings().get("notified") or {}
        sent = seen.get("texts", []) if seen.get("day") == today else []
        new = [h for h in hits if h["text"] not in sent]
        for h in new:
            NOTIFY(h)
        if new:
            self.save_settings({"notified": {"day": today, "texts": sent + [h["text"] for h in new]}})

    def journal(self):
        """3.2: the trade journal with its results (win rate, average gain and loss, results by entry signal)."""
        return engine.journal(self.get_settings().get("journal") or [])

    def backup_save(self, text):
        """3.2: saves the settings backup (JSON text made by the page) as a file the user picks."""
        name, data = "Moashir-Trade-backup.json", str(text).encode("utf-8")
        if not self._window and SAVE_FILE:  # phone: Android's "save to" screen
            try:
                where = SAVE_FILE(name, data)
            except Exception as e:
                return {"error": f"Could not save the file: {e}"}
            return {"ok": True, "path": where} if where else {"cancelled": True}
        if not self._window:
            return {"error": "Not available in developer mode."}
        path = self._window.create_file_dialog(webview.SAVE_DIALOG, save_filename=name, file_types=("Backup files (*.json)",))
        if not path:
            return {"cancelled": True}
        path = path if isinstance(path, str) else path[0]
        try:
            Path(path).write_bytes(data)
        except OSError as e:
            return {"error": f"Could not save the file: {e}"}
        return {"ok": True, "path": path}

    def share_image(self, data_url, name="Moashir-Trade.png", text=""):
        """4.0: the chart picture made by the page. Phone: Android's share sheet (WhatsApp, Telegram, ...); computer: save it."""
        import base64
        try:
            data = base64.b64decode(str(data_url).split(",", 1)[-1], validate=True)
        except ValueError:
            return {"error": "Could not make the picture."}
        name = re.sub(r"[^\w.-]", "", str(name)) or "Moashir-Trade.png"
        if not self._window and SHARE:
            try:
                return {"ok": True, "path": SHARE(name, data, str(text)[:500])}
            except Exception as e:
                return {"error": f"Could not share the picture: {e}"}
        if not self._window:
            return {"error": "Not available in developer mode."}
        path = self._window.create_file_dialog(webview.SAVE_DIALOG, save_filename=name, file_types=("PNG pictures (*.png)",))
        if not path:
            return {"cancelled": True}
        path = path if isinstance(path, str) else path[0]
        try:
            Path(path).write_bytes(data)
        except OSError as e:
            return {"error": f"Could not save the picture: {e}"}
        return {"ok": True, "path": path}

    def backup_load(self):
        """3.2: reads a backup file the user picks and returns its text (the page checks it and applies it)."""
        if not self._window and PICK_FILE:
            picked = PICK_FILE()
            return {"text": picked[1][:2_000_000].decode("utf-8", "replace")} if picked else {"cancelled": True}
        if not self._window:
            return {"error": "Not available in developer mode."}
        paths = self._window.create_file_dialog(webview.OPEN_DIALOG, file_types=("Backup files (*.json)", "All files (*.*)"))
        if not paths:
            return {"cancelled": True}
        try:
            return {"text": Path(paths[0]).read_text(encoding="utf-8")[:2_000_000]}
        except (OSError, UnicodeDecodeError) as e:
            return {"error": f"Could not read the file: {e}"}

    def portfolio(self, practice=False):
        """practice (4.0) = the practice portfolio filled from "Plan this trade"; it keeps each trade's stop and target."""
        s = self.get_settings()
        hold = (s.get("paper") or []) if practice else s["portfolio"]
        p = engine.portfolio(hold, self._rows([h["symbol"] for h in hold]))
        try:  # 4.0: dividends a year per holding, estimated from the current yield
            dy = {r["symbol"]: r.get("dividend_yield") for r in fundamentals.market()}
        except Exception:
            dy = {}
        for r in p.get("rows", []):
            h = hold[r["i"]] if r.get("i") is not None and r["i"] < len(hold) else {}
            r.update({k: h[k] for k in ("stop", "target", "date") if h.get(k)})
            y = dy.get(r["symbol"])
            if y and r.get("value") and not r.get("short"):
                r["div_year"] = round(r["value"] * y / 100)
            if r.get("short") and r.get("close"):  # 4.0: trailing stop and what the short has cost so far
                r["trail_stop"] = shortsell.trail(h, r["close"])[1]
                r["running"] = shortsell.running_cost(h, r["close"], dt.datetime.now(CAIRO).date(),
                                                      float(s.get("short_fee") or 0), float(s.get("short_interest") or 0))
        p["div_year"] = sum(r.get("div_year", 0) for r in p.get("rows", []))
        longs = sum(r.get("value") or 0 for r in p.get("rows", []) if not r.get("short") and r["symbol"] not in metals.METALS)
        if not practice and longs:
            p["hedge"] = shortsell.hedge(longs)
        return p

    # ---------- export, updates ----------
    def export_csv(self, name, rows):
        """Saves a table as a CSV file that Excel opens directly (UTF-8 with a byte-order mark)."""
        if not self._window and SAVE_FILE:  # phone: Android's "save to" screen (Downloads, Drive, ...)
            buf = io.StringIO()
            csv.writer(buf).writerows(rows)
            try:
                where = SAVE_FILE(re.sub(r"[^\w-]", "", str(name)) + ".csv", buf.getvalue().encode("utf-8-sig"))
            except Exception as e:
                return {"error": f"Could not save the file: {e}"}
            return {"ok": True, "path": where} if where else {"cancelled": True}
        if not self._window:
            return {"error": "Not available in developer mode."}
        path = self._window.create_file_dialog(webview.SAVE_DIALOG, save_filename=re.sub(r"[^\w-]", "", str(name)) + ".csv",
                                               file_types=("CSV files (*.csv)",))
        if not path:
            return {"cancelled": True}
        path = path if isinstance(path, str) else path[0]
        try:
            with open(path, "w", newline="", encoding="utf-8-sig") as f:
                csv.writer(f).writerows(rows)
        except OSError as e:
            return {"error": f"Could not save the file: {e}"}
        return {"ok": True, "path": path}

    def print_page(self):
        """Phone: Android's print screen for this page ("Save as PDF"). Elsewhere the page prints itself."""
        if not PRINT:
            return {"ok": False}
        PRINT()
        return {"ok": True}

    def privacy(self, show=False):
        """Phone: whether the "Privacy choices" button must show (ad consent in the EEA, UK, Switzerland); show=True opens the form."""
        if not PRIVACY:
            return {"needed": False}
        if show:
            PRIVACY[1]()
        return {"needed": bool(PRIVACY[0]())}

    def notifications(self, ask=False):
        """Phone: whether Android lets the app notify; ask=True shows Android's question (or its settings page after a refusal)."""
        if not NOTIFY_STATE:
            return {"phone": False, "on": True}
        on = bool(NOTIFY_STATE[0]())
        if ask and not on:
            NOTIFY_STATE[1]()
        return {"phone": True, "on": on}

    def ask_rating(self):
        """Phone: Google Play's own rating box (Play decides if it shows). Elsewhere nothing happens."""
        if RATE:
            RATE()
        return {"ok": bool(RATE)}

    def check_update(self):
        try:
            req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases/latest", headers={"User-Agent": "Moashir-Trade"})
            with urllib.request.urlopen(req, timeout=8) as r:
                latest = json.load(r)["tag_name"].lstrip("v")
            num = lambda v: tuple(int(x) for x in re.findall(r"\d+", v))
            # phones update from Google Play; Windows and Mac have no store, so they download from GitHub
            return {"latest": latest, "newer": num(latest) > num(VERSION), "url": PLAY_URL if ANDROID else f"https://github.com/{REPO}/releases/latest"}
        except Exception as e:  # offline or rate-limited: say nothing
            return {"error": str(e)}

    def open_url(self, url):
        if str(url).startswith("https://"):
            OPEN_URL(url) if OPEN_URL else webbrowser.open(url)

    def open_guide(self, lang="en"):
        # Windows install: <app>\docs (installer). macOS: inside the app bundle. Developer checkout: app/packaging/guide
        # The Arabic guide opens when the app is in Arabic; the English one otherwise.
        here = Path(sys.executable).parent if getattr(sys, "frozen", False) else BASE.parent / "packaging" / "guide"
        arabic = lang == "ar"
        for d in (here / "docs", here, BASE / "docs"):
            found = [p for p in d.glob("*User Guide*.pdf") if ("(Arabic)" in p.name) == arabic] if d.is_dir() else []
            for p in sorted(found, key=lambda f: f.stat().st_mtime, reverse=True)[:1]:  # newest guide
                subprocess.run(["open", str(p)]) if MAC else os.startfile(p)
                return {"ok": True}
        # 3.2: no local copy (the phone, or a bare install): the PDF in the same language, from GitHub
        name = "Moashir-Trade User Guide (Arabic).pdf" if arabic else "Moashir-Trade User Guide.pdf"
        self.open_url(f"https://github.com/{REPO}/raw/main/app/packaging/guide/" + urllib.request.quote(name))
        return {"ok": True, "online": True}

    def fx(self):
        try:
            return metals.rate()
        except Exception as e:
            return {"error": str(e)}

    def info(self):
        return {"version": VERSION, "data_dir": str(DATA_DIR)}


def serve(port=8765):
    """Developer mode: the same UI in a normal browser at http://127.0.0.1:<port> (no file dialog)."""
    from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
    api = Api()
    api._window = None

    class H(SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(BASE / "web"), **kw)

        def send_head(self):
            # On the phone every unpacked file is dated 1980, so "not modified since" kept 2.x pages after the 3.0 update
            del self.headers["If-Modified-Since"]
            return super().send_head()

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")  # the web view must never keep an older version's pages
            super().end_headers()

        def do_POST(self):
            name = self.path.removeprefix("/api/")
            fn = getattr(api, name, None) if not name.startswith("_") else None
            args = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or "[]")
            try:
                body = fn(*args) if fn else {"error": "Not available in developer mode."}
            except Exception as e:
                body = {"error": str(e)}
            data = json.dumps(body, default=str).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)

    print(f"Beedo-Trade developer mode: http://127.0.0.1:{port}")
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()


def main():
    global NOTIFY
    if "--serve" in sys.argv:
        return serve()
    from beedo_app import notify  # 3.1: alerts as Windows / Mac system notifications
    NOTIFY = notify.notifier(portable=bool(PORTABLE_DIR))
    api = Api()
    api._window = webview.create_window(f"Mo'ashir Trade {VERSION}", str(BASE / "web" / "index.html"), js_api=api,
                                       width=1360, height=880, min_size=(1024, 680), background_color="#0B0C0E")
    try:  # the launcher's splash screen (packaged build only) stays up until the window is ready
        import pyi_splash
        close = lambda *_: pyi_splash.is_alive() and pyi_splash.close()
        api._window.events.shown += close
        threading.Timer(30, close).start()  # never leave the splash up if the window event is missed
    except ImportError:
        pass
    webview.start(debug="--debug" in sys.argv)


if __name__ == "__main__":
    main()
