"""TradingView's own view of one EGX stock: a quick quote, its buy/sell rating, indicator values and monthly pivots.

Same data the egx-mcp server gives (TradingView's daily analysis for exchange EGX), read through the scanner endpoint
that fundamentals.py already uses, so no extra package is needed. Prices are TradingView's delayed feed (about 15
minutes in EGX hours). This is TradingView's opinion, not the course method: it never changes a Mo'ashir signal.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # sibling import under python -I
import fundamentals

QUOTE_COLS = ["description", "close", "change", "change_abs", "open", "high", "low", "volume", "update_mode"]

OSCILLATORS = ["RSI", "Stoch.K", "Stoch.D", "CCI20", "ADX", "AO", "Mom", "MACD.macd", "MACD.signal", "W.R", "BBPower", "UO"]
AVERAGES = ["EMA10", "SMA10", "EMA20", "SMA20", "EMA30", "SMA30", "EMA50", "SMA50", "EMA100", "SMA100",
            "EMA200", "SMA200", "Ichimoku.BLine", "VWMA", "HullMA9", "BB.upper", "BB.lower"]
PIVOT_LEVELS = {  # DeMark has only S1, middle and R1
    "Classic": ["S3", "S2", "S1", "Middle", "R1", "R2", "R3"],
    "Fibonacci": ["S3", "S2", "S1", "Middle", "R1", "R2", "R3"],
    "Camarilla": ["S3", "S2", "S1", "Middle", "R1", "R2", "R3"],
    "Woodie": ["S3", "S2", "S1", "Middle", "R1", "R2", "R3"],
    "Demark": ["S1", "Middle", "R1"],
}
PIVOT_COLS = [f"Pivot.M.{kind}.{lvl}" for kind, lvls in PIVOT_LEVELS.items() for lvl in lvls]
RATING_COLS = ["Recommend.All", "Recommend.MA", "Recommend.Other"]


def rating(value):
    """TradingView's -1..+1 recommendation as its own words (same cut-offs as the tradingview_ta library)."""
    if value is None:
        return None
    if value >= 0.5:
        return "Strong buy"
    if value >= 0.1:
        return "Buy"
    if value > -0.1:
        return "Neutral"
    if value > -0.5:
        return "Sell"
    return "Strong sell"


def _row(symbol, cols):
    sym = symbol.strip().upper()
    rows = fundamentals._scan({"symbols": {"tickers": [f"EGX:{sym}"]}, "columns": cols})
    if not rows:
        raise ValueError(f"TradingView has no EGX stock with code {sym}. Use the 4-letter EGX code, e.g. COMI.")
    return sym, dict(zip(cols, rows[0]))


def _round(v, n=2):
    return round(v, n) if isinstance(v, float) else v


def _delay(mode):
    # "delayed_streaming_900" -> 15 minutes; anything else is passed through as TradingView words it.
    if isinstance(mode, str) and mode.startswith("delayed_streaming_"):
        return f"delayed {int(mode.rsplit('_', 1)[1]) // 60} min"
    return mode


def quote(symbol):
    """Latest price of one EGX stock: close, change, day range and volume (EGP)."""
    sym, r = _row(symbol, QUOTE_COLS)
    return {"symbol": sym, "name": r["description"], "currency": "EGP", "price": _round(r["close"]),
            "change": _round(r["change_abs"]), "change_pct": _round(r["change"]), "open": _round(r["open"]),
            "high": _round(r["high"]), "low": _round(r["low"]), "volume": r["volume"],
            "data": _delay(r["update_mode"]), "source": "TradingView"}


def technicals(symbol):
    """TradingView's daily rating (overall, moving averages, oscillators), indicator values and monthly pivots."""
    sym, r = _row(symbol, ["close"] + RATING_COLS + OSCILLATORS + AVERAGES + PIVOT_COLS)
    pivots = {kind: {lvl: _round(r[f"Pivot.M.{kind}.{lvl}"]) for lvl in lvls} for kind, lvls in PIVOT_LEVELS.items()}
    return {
        "symbol": sym, "close": _round(r["close"]), "timeframe": "daily (pivots: monthly)", "source": "TradingView",
        "rating": {"overall": rating(r["Recommend.All"]), "moving_averages": rating(r["Recommend.MA"]),
                   "oscillators": rating(r["Recommend.Other"]),
                   "scores": {k: _round(r[k], 3) for k in RATING_COLS}},
        "oscillators": {k: _round(r[k]) for k in OSCILLATORS},
        "moving_averages": {k: _round(r[k]) for k in AVERAGES},
        "pivots": pivots,
        "note": "TradingView's own rating, not the Mo'ashir course signal. Pivot levels are extra support/resistance.",
    }


if __name__ == "__main__":  # self-check of the rating words, then a live call: python tvdata.py COMI
    import json, sys
    assert [rating(v) for v in (0.8, 0.5, 0.3, 0.1, 0.0, -0.05, -0.1, -0.3, -0.5, -0.9, None)] == [
        "Strong buy", "Strong buy", "Buy", "Buy", "Neutral", "Neutral", "Sell", "Sell", "Strong sell", "Strong sell", None]
    assert _delay("delayed_streaming_900") == "delayed 15 min"
    if len(sys.argv) > 1:
        print(json.dumps(quote(sys.argv[1]), indent=1))
        print(json.dumps(technicals(sys.argv[1]), indent=1))
