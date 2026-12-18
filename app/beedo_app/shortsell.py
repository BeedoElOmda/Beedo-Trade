"""3.2: covered short selling on the Egyptian Exchange (live since 17 Dec 2026).

You borrow shares through a licensed broker (lending runs through MCDR, the central depository), sell them now and buy
them back later. You keep a cash margin of 50% of the value, so your collateral starts at 150% (the sale money plus
the margin). If the price rises until collateral is only 140% of the value, the broker asks for more margin (two
working days); at 130% the broker buys the shares back for you (forced buy-back). The lender sets the period
(at least 3 days); you pay a lending fee, and any dividend or bonus shares paid while you hold the short.

Only the stocks on the exchange's list can be borrowed (80 stocks from the EGX100 plus the EGX30 ETF). The list ships
with the app (BUILTIN) and is refreshed from calendar/shortsell.json in the GitHub repository, like the Sharia list."""
import datetime as dt

from beedo_app import sharia

URL = "https://raw.githubusercontent.com/BeedoElOmda/Beedo-Trade/main/calendar/shortsell.json"
MARGIN, CALL, FORCED, MIN_DAYS = 0.50, 1.40, 1.30, 3  # initial margin, margin call, forced buy-back, minimum lending days

BUILTIN = {
    "index": "EGX short selling (covered)",
    "effective": "2026-12-17",
    "updated": "2026-12-16",
    "source": "Egyptian Exchange list of 80 stocks, as published by CFI",
    "source_url": "https://cfi.com.eg/ar/blog/trading/egypt-short-selling-launch-80-stocks-rules",
    # codes matched to the published Arabic names from TradingView's EGX list; ACTF ("إيه كيه فاينانشال للاستشارات") is the closest match
    "symbols": ["ABUK", "ISPH", "ASPI", "SCEM", "ALCN", "AMOC", "ISMA", "ACTF", "EMFD", "MTIE", "EFID", "EFIH", "OFH",
                "OIH", "ORHD", "ORAS", "COMI", "EXPA", "ISMQ", "ICFC", "OCDI", "SWDY", "EAST", "UEGC", "EGCH", "ENGC",
                "RMDA", "ARCC", "PHAR", "ETEL", "EGTS", "MPRC", "ARAB", "AMIA", "EHDR", "ORWE", "NIPH", "ATLC", "ELKA",
                "POUL", "CCAP", "CSAG", "HRHO", "PRDC", "PHDC", "BTFH", "HDBK", "CIEB", "BONY", "GDWA", "SVCE", "JUFO",
                "GOUR", "GPIM", "GBCO", "DSCW", "RAYA", "ZMID", "SKPC", "SDTI", "CLHO", "TAQA", "TMGH", "AMER", "VLMR",
                "VLMRA", "FWRY", "CNFN", "LCSW", "MCRO", "MASR", "HELI", "MCQE", "MFPC", "ATQA", "EGAL", "ADIB", "MPCI",
                "VALU", "UNIP"],
}


def load(fetch=None):
    return sharia.load(fetch, kind="short")


def plan(r, cash=None, risk_pct=2.0, dividend=None, today=None):
    """If you short at the last close: stop just above the nearest recent resistance, target at the nearest support
    below (2R when there is none), the margin you need, and the prices of the margin call and the forced buy-back."""
    close = r["last_bar"]["c"]
    res = [x for x in r["levels"]["recent_90d"]["resistances_nearest_first"] if x > close]
    sup = [x for x in r["levels"]["recent_90d"]["supports_nearest_first"] if x < close]
    if not res:
        return {"error": "No recent resistance above the price to place a stop for a short."}
    stop = round(res[0] * 1.01, 2)
    risk = round(stop - close, 2)
    target = round(sup[0], 2) if sup else round(close - 2 * risk, 2)
    out = {"entry": close, "stop": stop, "risk_per_share": risk, "risk_pct": round(risk / close * 100, 2), "target": target,
           "margin_pct": MARGIN * 100, "margin_call": round(close * (1 + MARGIN) / CALL, 2),
           "forced": round(close * (1 + MARGIN) / FORCED, 2), "min_days": MIN_DAYS, "warnings": []}
    if stop >= out["margin_call"]:
        out["warnings"].append(f"Your stop ({stop}) is above the margin-call price ({out['margin_call']}): "
                               "add margin early or keep the short smaller.")
    if close - target < risk:
        out["warnings"].append("The support below is less than 1R away: poor risk-reward for a short.")
    exp = (dividend or {}).get("expected") or {}
    today = today or dt.date.today()
    soon = {today.isoformat()[:7], (today.replace(day=1) + dt.timedelta(days=32)).isoformat()[:7]}
    if exp.get("month") in soon:
        out["warnings"].append(f"A dividend is usually paid around {exp['month']}: while you are short you pay it to the lender.")
    if cash:
        shares = int(min(cash * risk_pct / 100 // risk if risk > 0 else 0, cash // (close * MARGIN)))
        out.update(shares=shares, margin=round(shares * close * MARGIN, 2), loss_at_stop=round(shares * risk, 2),
                   loss_pct_of_cash=round(shares * risk / cash * 100, 2))
    return out


def position(entry, qty, price):
    """An open short: profit (the price fell) and how close the collateral is to the margin call and forced buy-back."""
    collateral = entry * qty * (1 + MARGIN)
    ratio = collateral / (price * qty) if price and qty else None
    call, forced = round(entry * (1 + MARGIN) / CALL, 2), round(entry * (1 + MARGIN) / FORCED, 2)
    return {"pl": round((entry - price) * qty, 2), "pl_pct": round((entry / price - 1) * 100, 2) if price else None,
            "collateral_pct": round(ratio * 100, 1) if ratio else None, "margin_call": call, "forced": forced,
            "to_call_pct": round((call / price - 1) * 100, 1) if price else None,
            "status": "forced" if price >= forced else "call" if price >= call else "near" if price >= call * 0.97 else "ok"}


TRAIL_PCT, SQUEEZE_PCT, LIMIT_NEAR_PCT = 5.0, 5.0, 8.0  # 4.0: trailing stop distance, a sharp jump, near the daily limit


def trail(h, close):
    """4.0: trailing stop for an open short: it follows the lowest close since the short was opened, TRAIL_PCT above it."""
    low = min(h.get("low") or h["price"], close)
    return low, round(low * (1 + (h.get("trail_pct") or TRAIL_PCT) / 100), 2)


def watch(h, row):
    """4.0: warnings for an open short from today's move: a sharp jump (squeeze) or close to the exchange's daily limit."""
    chg, sym = row.get("chg"), h["symbol"]
    if chg is None or chg < SQUEEZE_PCT:
        return []
    if chg >= LIMIT_NEAR_PCT:
        return [{"symbol": sym, "kind": "short", "text": f"Short {sym} is up {chg:+.1f}% today, close to the exchange's daily limit: check your stop and margin"}]
    return [{"symbol": sym, "kind": "short", "text": f"Short {sym} jumped {chg:+.1f}% today: a possible short squeeze, check your stop"}]


def running_cost(h, price, today, fee_pct=0.0, interest_pct=0.0):
    """4.0: what an open short has cost so far: the lending fee on the shares' value plus interest on the margin,
    both yearly rates the user enters, and the break-even buy-back price after those costs."""
    try:
        days = max(0, (today - dt.date.fromisoformat(h["date"])).days)
    except (KeyError, TypeError, ValueError):
        days = 0
    cost = h["qty"] * price * fee_pct / 100 * days / 365 + h["qty"] * h["price"] * MARGIN * interest_pct / 100 * days / 365
    return {"days": days, "cost": round(cost, 2), "break_even": round(h["price"] - cost / h["qty"], 2) if h["qty"] else None}


def hedge(long_value):
    """4.0: shorting about the same value of the EGX30 ETF offsets a market-wide fall in the stocks you own."""
    return {"value": round(long_value), "margin": round(long_value * MARGIN)}


def selftest():
    p = position(100, 10, 100)
    assert p["collateral_pct"] == 150.0 and p["margin_call"] == 107.14 and p["forced"] == 115.38 and p["status"] == "ok"
    assert position(100, 10, 108)["status"] == "call" and position(100, 10, 116)["status"] == "forced"
    assert position(100, 10, 105)["status"] == "near" and position(100, 10, 90)["pl"] == 100
    assert len(BUILTIN["symbols"]) == 80 == len(set(BUILTIN["symbols"]))
    assert trail({"price": 100}, 90) == (90, 94.5) and trail({"price": 100, "low": 80}, 90) == (80, 84.0)
    assert watch({"symbol": "X"}, {"chg": 2}) == [] and "squeeze" in watch({"symbol": "X"}, {"chg": 6})[0]["text"]
    assert "daily limit" in watch({"symbol": "X"}, {"chg": 9})[0]["text"]
    c = running_cost({"qty": 10, "price": 100, "date": "2026-01-01"}, 100, dt.date(2027, 1, 1), fee_pct=3.65, interest_pct=0)
    assert c == {"days": 365, "cost": 36.5, "break_even": 96.35}
