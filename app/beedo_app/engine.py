"""Beedo-Trade signal engine: the course rules (skills/beedo-trade/SKILL.md + course-rules.md) as code.

Input is the dict from analyze.report(); output is the checklist (11 course steps, MACD and, for a company, its
fundamentals), the overall signal,
the actions for a cash holder and a shareholder, and what would change the signal.
Rungs are integers: -3 Confirm Sell .. 0 Hold .. +3 Confirm Buy.
"""
import analyze  # shared skill script (on sys.path via main.py / tests): MA periods and min_bars()

RUNGS = {-3: "Confirm Sell", -2: "First Sell", -1: "Alarm Sell", 0: "Hold",
         1: "Alarm Buy", 2: "First Buy", 3: "Confirm Buy"}
NEAR = 1.5  # % distance that counts as "at" a level (course: price testing support/resistance)
SCORED = (1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 13)  # steps 10-11 are judged by eye; 13 (fundamentals) only when the report carries a rating
QUALITY_RUNG = {2: 1, 1: 0, 0: -1}  # 13: a Strong company adds +1 to the score, a Weak one -1
OFF = set()  # steps the user switched off (Settings): still shown, but they don't count

ACTIONS = {  # course: trend tables, RSI table and pricing-zone table
    3: ("Buy the full position.", "Hold, or add on pullbacks."),
    2: ("Buy part of the position (e.g. half). Add the rest on Confirm Buy.", "Hold."),
    1: ("Get ready, but don't buy yet. Wait for First Buy.", "Hold."),
    0: ("Stay in cash and wait for a clear signal.", "Hold. In a sideways market, reduce or step out."),
    -1: ("Stay out.", "Get ready to sell: tighten your stop."),
    -2: ("Stay out.", "Sell part of the position (reduce)."),
    -3: ("Stay out.", "Sell."),
}


def _pct(a, b):
    return abs(a - b) / b * 100


def _step(n, name, reading, rung, note=""):
    return {"n": n, "name": name, "reading": reading, "rung": rung, "label": RUNGS[rung], "note": note}


def evaluate(r, off=None):  # off: switched-off steps for this one rating; None = the user's (OFF)
    close = r["last_bar"]["c"]
    lv, ts, ma, vol, rsi = r["levels"], r["trend_swings"], r["moving_averages"], r["volume"], r["rsi14"]
    steps = []

    # 1-2. Support / resistance: at a support = Alarm Buy, at a resistance = Alarm Sell
    def sr(n, name, block):
        s = (block["supports_nearest_first"] or [None])[0]
        res = (block["resistances_nearest_first"] or [None])[0]
        rung, txt = 0, f"support {s or '-'} | resistance {res or '-'}"
        if s and _pct(close, s) <= NEAR:
            rung = 1
        elif res and _pct(res, close) <= NEAR:
            rung = -1
        return _step(n, name, txt, rung)
    steps.append(sr(1, "Historical support & resistance", lv["historical_1y"]))
    steps.append(sr(2, "Recent support & resistance", lv["recent_90d"]))

    # 3. Price location (course pricing-zone table)
    ds, dr = lv["pct_to_nearest_recent_support"], lv["pct_to_nearest_recent_resistance"]
    if dr is not None and dr <= NEAR:
        zone, rung = "At resistance: don't buy; wait for breakout and retest", -1
    elif ds is not None and ds <= NEAR:
        zone, rung = "At support: best buy zone if a reversal confirms", 1
    elif ds is None:
        zone, rung = "Below all recent supports (breakdown)", -2
    elif dr is None:
        zone, rung = "Above all recent resistances (breakout)", 2
    else:
        zone, rung = f"Mid-range: {ds}% above support, {dr}% below resistance", 0
    steps.append(_step(3, "Price location", zone, rung))

    # 4. Trend: 2 steps identify, 3 confirm (higher highs AND higher lows, or the mirror)
    up = min(ts["higher_high_steps"], ts["higher_low_steps"])
    dn = min(ts["lower_high_steps"], ts["lower_low_steps"])
    if up >= 2:
        rung, txt = (3 if up >= 3 else 2), f"Uptrend: {up} higher highs and higher lows"
    elif dn >= 2:
        rung, txt = (-3 if dn >= 3 else -2), f"Downtrend: {dn} lower highs and lower lows"
    else:
        rung = 0
        txt = (f"No clear trend (HH {ts['higher_high_steps']}, HL {ts['higher_low_steps']}, "
               f"LH {ts['lower_high_steps']}, LL {ts['lower_low_steps']})")
    trend_rung = rung
    confirmed_down = ts["lower_low_steps"] >= 3
    confirmed_up = ts["higher_high_steps"] >= 3
    steps.append(_step(4, "Trend", txt, rung))

    # 5. Moving averages fast/mid/slow (course 5/9/18): fast x mid Alarm, fast x slow First, mid x slow Confirm
    pf, pm, ps = ma["periods"]
    m5, m9, m18 = ma[f"MA{pf}"], ma[f"MA{pm}"], ma[f"MA{ps}"]
    if m5 > m9 > m18: rung = 3
    elif m5 < m9 < m18: rung = -3
    elif m5 > m18 and m5 > m9: rung = 2
    elif m5 < m18 and m5 < m9: rung = -2
    elif m5 > m9: rung = 1
    elif m5 < m9: rung = -1
    else: rung = 0
    ma_rung = rung
    last_cross = max((e + [k] for k, evs in ((f"{pf}x{pm}", ma[f"alarm_crosses_{pf}x{pm}"]), (f"{pf}x{ps}", ma[f"first_crosses_{pf}x{ps}"]),
                                             (f"{pm}x{ps}", ma[f"confirm_crosses_{pm}x{ps}"])) for e in map(list, evs)),
                     default=None, key=lambda e: e[0])
    txt = f"MA{pf} {m5} | MA{pm} {m9} | MA{ps} {m18}: {ma['alignment']}"
    if last_cross:
        txt += f"; last cross {last_cross[2]} {last_cross[1]} on {last_cross[0]}"
    steps.append(_step(5, f"Moving averages {pf} / {pm} / {ps}", txt, rung))

    # 6. Volume confirms the move (price up + volume up = buyers, price down + volume up = sellers)
    ratio = vol["ratio_vs_avg20"] or 0
    move = sum(d for _, d, _ in vol["last5"])
    if ratio >= 1.0 and move > 0: rung, txt = 1, "Rising price on above-average volume (buyers in control)"
    elif ratio >= 1.0 and move < 0: rung, txt = -1, "Falling price on above-average volume (sellers in control)"
    elif move < 0: rung, txt = 0, "Falling price on light volume (selling is fading)"
    else: rung, txt = 0, "Rising price on light volume (buying is fading)"
    steps.append(_step(6, "Volume", f"{txt}. Today {ratio}x the 20-day average.", rung))

    # 7. Reversal candles: one candle = Alarm; confirmed by the next candle = First
    c = r["candles_last3"]
    bull = lambda x: x["engulfing"] == "Bullish Engulfing" or x["shape"].startswith(("Hammer (", "Inverted Hammer ("))
    bear = lambda x: x["engulfing"] == "Bearish Engulfing" or x["shape"].startswith(("Hanging Man", "Shooting Star"))
    closes = [p for _, p in r["closes_last10"]]
    rung, txt = 0, f"Latest candle: {c[-1]['shape']}"
    if bull(c[-2]) and closes[-1] > closes[-2]:
        rung, txt = 2, f"{c[-2]['engulfing'] or c[-2]['shape']} on {c[-2]['date']}, confirmed by a higher close"
    elif bear(c[-2]) and closes[-1] < closes[-2]:
        rung, txt = -2, f"{c[-2]['engulfing'] or c[-2]['shape']} on {c[-2]['date']}, confirmed by a lower close"
    elif bull(c[-1]):
        rung, txt = 1, f"{c[-1]['engulfing'] or c[-1]['shape']} today: needs the next candle to confirm"
    elif bear(c[-1]):
        rung, txt = -1, f"{c[-1]['engulfing'] or c[-1]['shape']} today: needs the next candle to confirm"
    steps.append(_step(7, "Reversal candles", txt, rung))

    # 8. RSI (course RSI table) + divergence
    now, prev = rsi["now"], rsi["prev"]
    lo30, hi30 = rsi["min_max_30d"]
    rising = now > prev
    if now >= 70: rung = -1
    elif now <= 30: rung = 1
    elif now > 50: rung = 3 if rising else (-2 if hi30 >= 70 else 0)
    elif now < 50: rung = (2 if lo30 <= 30 else 0) if rising else -3
    else: rung = 0
    div = [d for d in rsi["divergence"] if d != "none detected"]
    if rung == 0 and div:
        rung = 1 if div[0].startswith("POSITIVE") else -1
    txt = f"RSI {now} ({'rising' if rising else 'falling'} from {prev}), zone {rsi['zone']}"
    if div:
        txt += f"; {div[0].split(':')[0].lower()} divergence"
    rsi_rung = rung
    steps.append(_step(8, "RSI (14)", txt, rung))

    # 9. Gaps: newest real gap still open
    gaps = r["gaps_30d"] if isinstance(r["gaps_30d"], list) else []
    open_gaps = [g for g in gaps if not g["filled_since"] and not g.get("ex_dividend")]
    rung, txt, note = 0, "No open gaps in the last 30 days", ""
    exd = [g for g in gaps if g.get("ex_dividend")]
    if exd and not open_gaps:
        txt = f"Ex-dividend drop on {exd[-1]['date']} ({exd[-1]['ex_dividend']} EGP dividend), not a signal"
    if open_gaps:
        g = open_gaps[-1]
        strong = (g["vol_ratio"] or 0) >= 1.5
        rung = (2 if strong else 1) * (1 if g["dir"] == "UP" else -1)
        txt = f"Open gap {g['dir'].lower()} on {g['date']} ({g['from']} to {g['to']}), volume {g['vol_ratio']}x"
        note = "Check the chart: breakaway, continuation or exhaustion depends on where it sits in the trend."
    steps.append(_step(9, "Price gaps", txt, rung, note))

    # 10-11. Chart patterns (3.1: found automatically on the swing points; shown, not scored, so signals stay as before)
    pat = r.get("patterns") or {}
    seen = "Found automatically on the swing points; check it on the chart. Not counted in the score."
    rv = pat.get("reversal")
    if rv:
        top = rv["bias"] == "bearish"
        where = ", ".join(f"{p} ({d})" for d, p in rv["points"])
        txt = f"{rv['name']} at {where}; neckline {rv['neckline']}. " + (
            (f"Price closed {'below' if top else 'above'} the neckline: the course's First {'Sell' if top else 'Buy'} sign; "
             "a failed retest of the neckline confirms it") if rv["broken"] else
            f"Not broken yet: a close {'below' if top else 'above'} {rv['neckline']} on good volume would be the signal")
        steps.append(_step(10, "Reversal patterns", txt, 0, seen))
    else:
        steps.append(_step(10, "Reversal patterns", "None clear on the recent swing points", 0,
                           "Checked automatically for head & shoulders and double or triple tops and bottoms. Beginner tip: two or "
                           "three swing highs at about the same price, with the price then falling below the low between them, warn of a top."))
    tri = pat.get("continuation")
    if tri:
        brk = {"up": f"Closed above {tri['upper']}: breakout up; a retest that holds confirms it",
               "down": f"Closed below {tri['lower']}: breakdown; a retest that stays below confirms it"}.get(
            tri["breakout"], f"Inside it ({tri['lower']} to {tri['upper']}): Hold, and wait for a close outside on high volume")
        lean = {"bullish": "usually breaks up", "bearish": "usually breaks down", "trend": "usually continues the trend before it"}[tri["bias"]]
        steps.append(_step(11, "Continuation patterns", f"{tri['name']} ({lean}). {brk}", 0, seen))
    else:
        steps.append(_step(11, "Continuation patterns", "No triangle on the recent swing points", 0,
                           "Checked automatically for ascending, descending and symmetrical triangles. Beginner tip: if the swing "
                           "highs and lows narrow into a triangle, wait for a close outside it."))

    # 12. MACD 12/26/9: line above its signal = momentum up; on the positive side of zero = stronger
    m = r["macd"]
    up, pos = m["line"] > m["signal"], m["line"] > 0
    rung = (2 if pos else 1) if up else (-1 if pos else -2)
    txt = (f"MACD {m['line']} {'above' if up else 'below'} its signal {m['signal']}, {'above' if pos else 'below'} zero; "
           f"histogram {'growing' if abs(m['hist']) > abs(m['hist_prev']) else 'shrinking'}")
    if m["crosses_30d"]:
        d, way = m["crosses_30d"][-1]
        txt += f"; last cross {way.lower()} on {d}"
    steps.append(_step(12, "MACD (12 / 26 / 9)", txt, rung))

    # 13. Fundamental analysis: the company's rating from its reported figures (valuation, profitability, debt, growth).
    # Only for a company analysed today: metals and the day-by-day back-test have no rating, so it isn't there.
    unread = set(r.get("not_checked") or [])  # snapshot: steps without data count as Hold
    q = r.get("quality")
    if q is not None:
        if q.get("level") is None:
            unread.add(13)
            steps.append(_step(13, "Fundamentals", "Not rated: too few reported figures for this company", 0,
                               "Not counted. Rely on the technical indicators and keep positions small."))
        else:
            steps.append(_step(13, "Fundamentals", f"{q['label']}, {q['score']}/100: {q.get('why', '')}",
                               QUALITY_RUNG[q["level"]], "From the company's reported figures (P/E, P/B, return on equity, margin, "
                               "debt, growth, dividend). A Strong company adds +1 to the score, a Weak one -1. See Key figures and the scorecard."))

    off = (OFF if off is None else off) & set(SCORED)
    for s in steps:
        if s["n"] in off:
            s["off"] = True
            s["note"] = (s["note"] + " " if s["note"] else "") + "Switched off: not counted in the signal."
    if 4 in off: trend_rung, confirmed_down, confirmed_up = 0, False, False
    if 5 in off: ma_rung = 0
    if 8 in off: rsi_rung = 0
    out = {"steps": steps, **_overall([{**s, "rung": 0} if s.get("off") or s["n"] in unread else s for s in steps], close, ds, dr, trend_rung,
                                      ma_rung, rsi_rung, now, confirmed_down, confirmed_up, lv, ma, off)}
    out.update(_score([s for s in steps if s["n"] in SCORED and not s.get("off") and s["n"] not in unread]))
    if r.get("snapshot"):
        _snapshot_limits(out, r)
    return out


SCORE_CUTS = ((9, 3), (5, 2), (2, 1))  # total of the ticked steps' rungs needed for Confirm, First, Alarm (and minus for sells)


def _score(counted):
    """The signal is the sum of the ticked steps' rungs (each -3 Confirm Sell .. +3 Confirm Buy), so every tick
    box moves it; 10 scored steps make -30 .. +30."""
    total = sum(s["rung"] for s in counted)
    rung = next((r * (1 if total > 0 else -1) for cut, r in SCORE_CUTS if abs(total) >= cut), 0)
    why = (f"score {total:+d} from {len(counted)} ticked indicators "
           f"(Confirm at 9 or more, First at 5, Alarm at 2; the same below zero for sells)")
    cash, share = ACTIONS[rung]
    return {"score": total, "signal": {"rung": rung, "label": RUNGS[rung], "why": why},
            "actions": {"cash": cash, "shareholder": share}}


def _snapshot_limits(out, r):
    """TradingView snapshot only: steps that need daily history are not checked, and the signal stops at Alarm
    (course: never First or Confirm without the trend and moving-average history)."""
    for s in out["steps"]:
        if s["n"] in r["not_checked"]:
            s.update(rung=0, label=RUNGS[0], note="", reading="Not checked: no support or resistance levels available"
                     if s["n"] in (2, 3) else "Not checked: needs daily price history")
    out["steps"][0]["note"] = "From the 52-week low and high (TradingView)."
    out["steps"][1]["note"] = "From TradingView's monthly pivots." if r["levels"]["recent_90d"]["supports_nearest_first"] + \
        r["levels"]["recent_90d"]["resistances_nearest_first"] else "TradingView has no usable pivots for this stock."
    out["steps"][4]["note"] = r.get("ma_note", "")
    out["steps"][5]["reading"] = out["steps"][5]["reading"].replace("20-day average", "10-day average")
    sig = out["signal"]
    if abs(sig["rung"]) > 1:
        rung = 1 if sig["rung"] > 0 else -1
        why = f"{sig['why']}; capped at Alarm because only a snapshot is available, without daily history"
        out["signal"] = {"rung": rung, "label": RUNGS[rung], "why": why}
        out["actions"] = {"cash": ACTIONS[rung][0], "shareholder": ACTIONS[rung][1]}


def impact(r):
    """{step: signal label} for each scored step whose tick would change today's signal:
    for a ticked step, the signal if it were unticked; for an unticked step, the signal if it were ticked again."""
    saved = set(OFF)  # never change OFF here: other threads are rating stocks with it
    base = evaluate(r, saved)["signal"]["label"]
    out = {}
    for n in SCORED:
        label = evaluate(r, saved ^ {n})["signal"]["label"]
        if label != base:
            out[n] = label
    return out


def _overall(steps, close, ds, dr, trend_rung, ma_rung, rsi_rung, rsi_now, confirmed_down, confirmed_up, lv, ma, off=frozenset()):
    by = {s["n"]: s["rung"] for s in steps}
    # MACD (12) supports a side only when it is clearly on it: crossed AND on the same side of zero
    support_buy = [n for n in (1, 2, 3, 6, 7, 9) if by[n] > 0] + ([8] if rsi_rung > 0 else []) + ([12] if by.get(12, 0) >= 2 else [])
    support_sell = [n for n in (1, 2, 3, 6, 7, 9) if by[n] < 0] + ([8] if rsi_rung < 0 else []) + ([12] if by.get(12, 0) <= -2 else [])

    def side(sign):
        sup = support_buy if sign > 0 else support_sell
        vol_ok = by[6] * sign > 0 or 6 in off  # Confirm needs volume behind the move, not just "not against"
        trend_ok = trend_rung * sign >= 0      # and no identified trend in the opposite direction
        rsi_side = ((rsi_now > 50) if sign > 0 else (rsi_now < 50)) or 8 in off
        if ma_rung * sign == 3 and rsi_side and vol_ok and trend_ok:
            return 3
        rsi_turn = rsi_rung * sign >= 2  # RSI turning from the extreme, or crossing 50, in this direction
        if (ma_rung * sign >= 2 or rsi_turn) and len(sup) >= 1:
            return 2
        if ma_rung * sign >= 1 or len(sup) >= 1 or trend_rung * sign >= 2:
            return 1
        return 0

    buy, sell = side(1), side(-1)
    reason = []
    # Trend + MAs set the ceiling: candles/RSI alone can't turn a confirmed downtrend into a buy
    capped = {1: [], -1: []}  # why each side was held back; only the winning side's notes are shown
    if confirmed_down and ma_rung < 0 and buy > 1:
        buy = 1; capped[1].append("trend and moving averages are still down")
    if confirmed_up and ma_rung > 0 and sell > 1:
        sell = 1; capped[-1].append("trend and moving averages are still up")
    if buy == 3 and dr is not None and dr <= NEAR:
        buy = 2; capped[1].append("price is pressing against resistance")
    # Course: sideways market = cash holder waits for a breakout (step 3 shows a break out of the range)
    if 4 not in off and trend_rung == 0 and abs(by[3]) < 2 and abs(ma_rung) < 3 and max(buy, sell) > 1:
        for sd in (1, -1): capped[sd].append("the market is moving sideways: wait for a breakout")
        buy, sell = min(buy, 1), min(sell, 1)
    # Course: price above the MA = no sell recommendation; below it = no buy recommendation
    slow = ma["periods"][2]
    above = close > ma[f"MA{slow}"]
    if 5 in off: pass  # moving averages switched off: no price-vs-slow-MA caps
    elif above and sell > 1:
        sell = 1; capped[-1].append(f"price is still above MA{slow}")
    elif not above and buy > 1:
        buy = 1; capped[1].append(f"price is still below MA{slow}")

    if buy > sell: rung = buy
    elif sell > buy: rung = -sell
    elif buy == 1 and 5 not in off: rung = 1 if above else -1  # equally weak evidence: price's side of the slow MA decides
    else:
        rung = 0
        if buy: reason.append("buy and sell evidence balance out")

    if rung: reason += capped[1 if rung > 0 else -1]
    cash, share = ACTIONS[rung]
    sideways = trend_rung == 0 and abs(ma_rung) <= 1
    if rung == 0 and not sideways:
        share = "Hold."
    nxt = _next_triggers(ma, lv, close)
    why = {3: "trend, moving averages, RSI and volume all agree upward",
           2: "an uptrend is starting but isn't confirmed yet",
           1: "early signs of a turn upward only",
           0: "no clear signal",
           -1: "early signs of a turn downward only",
           -2: "a downtrend is starting",
           -3: "trend, moving averages, RSI and volume all agree downward"}[rung]
    if reason:
        why += "; capped because " + " and ".join(reason)
    return {"signal": {"rung": rung, "label": RUNGS[rung], "why": why},
            "actions": {"cash": cash, "shareholder": share}, "next": nxt}


def _next_triggers(ma, lv, close):
    pf, pm, ps = ma["periods"]
    m5, m9, m18 = ma[f"MA{pf}"], ma[f"MA{pm}"], ma[f"MA{ps}"]
    up, down = [], []
    if not m5 > m9: up.append(f"MA{pf} crossing above MA{pm} = Alarm Buy")
    if not m5 > m18: up.append(f"MA{pf} crossing above MA{ps} = First Buy")
    if not m9 > m18: up.append(f"MA{pm} crossing above MA{ps} = Confirm Buy")
    if not m5 < m9: down.append(f"MA{pf} crossing below MA{pm} = Alarm Sell")
    if not m5 < m18: down.append(f"MA{pf} crossing below MA{ps} = First Sell")
    if not m9 < m18: down.append(f"MA{pm} crossing below MA{ps} = Confirm Sell")
    s = (lv["recent_90d"]["supports_nearest_first"] or [None])[0]
    res = (lv["recent_90d"]["resistances_nearest_first"] or [None])[0]
    if res: up.append(f"a close above {res} on above-average volume = breakout")
    if s: down.append(f"a close below {s} = support broken")
    return {"up": up[:3], "down": down[:3]}


def trade_plan(r, cash=None, risk_pct=2.0, max_stock_pct=None):
    """Entry at the last close, stop just under the nearest recent support, target 2R (course: don't buy into resistance)."""
    close = r["last_bar"]["c"]
    sup = [s for s in r["levels"]["recent_90d"]["supports_nearest_first"] if s < close]
    res = r["levels"]["recent_90d"]["resistances_nearest_first"]
    if not sup:
        return {"error": "No recent support below the price to place a stop."}
    stop = round(sup[0] * 0.99, 2)
    risk = round(close - stop, 2)
    target = round(close + 2 * risk, 2)
    plan = {"entry": close, "stop": stop, "risk_per_share": risk, "risk_pct": round(risk / close * 100, 2),
            "target": target, "first_resistance": res[0] if res else None, "warnings": []}
    if res and res[0] < target:
        plan["warnings"].append(f"Resistance at {res[0]} comes before the target: take partial profit there if bearish candles appear.")
        if (res[0] - close) < risk:
            plan["warnings"].append("The first resistance is less than 1R away: poor risk-reward. Don't buy near resistance.")
    if cash:
        max_loss = cash * risk_pct / 100
        room = cash * max_stock_pct / 100 if max_stock_pct else cash  # your rules: at most this share of your cash in one stock
        shares = int(min(max_loss // risk if risk > 0 else 0, room // close))
        if max_stock_pct and shares == int(room // close) and shares < int(max_loss // risk if risk > 0 else 0):
            plan["warnings"].append(f"Capped by your limit of {max_stock_pct:g}% of your cash in one stock.")
        plan.update(shares=shares, cost=round(shares * close, 2), loss_at_stop=round(shares * risk, 2),
                    loss_pct_of_cash=round(shares * risk / cash * 100, 2))
    return plan


weekly = analyze.weekly_bars  # daily -> weekly candles (shared with the Claude skill)


def rungs(bars, report, start=None):
    """(i, rung) for each day from bar `start` on: the signal using only bars[:i] (the indicators need analyze.min_bars())."""
    return [(i, evaluate(report(bars[:i]))["signal"]["rung"]) for i in range(start or analyze.min_bars(), len(bars) + 1)]


def track_record(bars, report, days=20, last=250):
    """4.0: how each signal did on this stock over about the last year: every time the signal changed to a new
    non-Hold rung, did the price move the signal's way `days` trading days later, and by how much on average."""
    start = max(analyze.min_bars(), len(bars) - last - days)
    if len(bars) <= start + days:
        return {"error": "Not enough price history for a track record."}
    out, prev = {}, None
    for i, r in rungs(bars, report, start):  # the signal at the close of bars[i - 1]
        if r != prev and r != 0 and i - 1 + days < len(bars):
            move = (bars[i - 1 + days]["c"] / bars[i - 1]["c"] - 1) * 100
            o = out.setdefault(r, [0, 0, 0.0])
            o[0] += 1; o[1] += (move > 0) == (r > 0); o[2] += move
        prev = r
    return {"days": days, "rows": [{"rung": r, "times": n, "right_pct": round(ok * 100 / n), "avg_pct": round(s / n, 2)}
                                   for r, (n, ok, s) in sorted(out.items(), reverse=True)]}


BT_DEFAULTS = {"years": 2, "buy_at": 2, "sell_at": -2, "fee_pct": 0.2}  # the course: First or Confirm; 0.2% is an estimate of EGX commission and fees per side


def backtest(bars, report, buy_at=2, sell_at=-2, fee_pct=0.0):
    """Replays the checklist day by day, each day seeing only the bars up to that day.
    Buys at the close when the signal reaches buy_at (2 = First or Confirm Buy), sells when it falls to sell_at
    (-2 = First or Confirm Sell). fee_pct is paid on each buy and each sell (commission and taxes)."""
    START = analyze.min_bars()  # 60 bars, or slow MA + 6
    if len(bars) <= START:
        return {"error": "Not enough price history to back-test."}
    trades, entry, f = [], None, fee_pct / 100

    def close_trade(b, still_open=False):
        trades.append({"buy_date": entry["d"], "buy": entry["c"], "sell_date": b["d"], "sell": b["c"],
                       "pct": round((b["c"] * (1 - f) / (entry["c"] * (1 + f)) - 1) * 100, 2), "open": still_open})

    for i, rung in rungs(bars, report):
        if entry is None and rung >= buy_at:
            entry = bars[i - 1]
        elif entry is not None and rung <= sell_at:
            close_trade(bars[i - 1]); entry = None
    if entry is not None:
        close_trade(bars[-1], still_open=True)
    total = 1.0
    for t in trades:
        total *= 1 + t["pct"] / 100
    return {"from": bars[START - 1]["d"], "to": bars[-1]["d"], "trades": trades,
            "wins": sum(1 for t in trades if t["pct"] > 0),
            "method_pct": round((total - 1) * 100, 1),
            "hold_pct": round((bars[-1]["c"] * (1 - f) / (bars[START - 1]["c"] * (1 + f)) - 1) * 100, 1),
            "settings": {"buy_at": buy_at, "sell_at": sell_at, "fee_pct": fee_pct}}


# ---------- 2.3: my trading rules and the example plan ----------
# Six answers, 1 to 4 points each: goal, when the money is needed, reaction to a 20% fall, largest yearly loss accepted,
# experience, share of savings. They only set rules; the plan builder applies the rules and the course method.
PROFILES = ("Careful", "Balanced", "Bold")
RULES = {  # risk per trade %, max in one stock %, number of stocks, cash kept aside %, max per sector %, quality, lowest buy rung
    "Careful": {"risk_pct": 1, "max_stock_pct": 10, "max_stocks": 10, "cash_pct": 30, "max_sector_pct": 25, "min_quality": 2, "min_rung": 3},
    "Balanced": {"risk_pct": 2, "max_stock_pct": 15, "max_stocks": 8, "cash_pct": 20, "max_sector_pct": 30, "min_quality": 1, "min_rung": 2},
    "Bold": {"risk_pct": 3, "max_stock_pct": 20, "max_stocks": 6, "cash_pct": 10, "max_sector_pct": 40, "min_quality": 1, "min_rung": 2},
}


MAX_LOSS = {1: 5, 2: 10, 3: 20, 4: 30}  # question 4, the largest yearly loss accepted -> total loss allowed at the stops (%)


def _level(answers):
    avg = sum(answers) / len(answers)
    return "Careful" if avg < 2 else "Balanced" if avg <= 3 else "Bold"


def risk_profile(answers):
    """answers: six numbers 1-4. Willingness (goal, reaction to a fall, loss accepted, experience: questions 1, 3, 4, 5)
    and ability (when the money is needed, share of savings: questions 2 and 6) are scored apart, and the more careful
    of the two sets the rules, as portfolio planning does. Either ability answer at its lowest means Careful."""
    a = [int(x) for x in answers]
    if len(a) != 6 or not all(1 <= x <= 4 for x in a):
        return {"error": "Answer all six questions."}
    willingness = _level([a[0], a[2], a[3], a[4]])
    ability = "Careful" if 1 in (a[1], a[5]) else _level([a[1], a[5]])
    label = min(willingness, ability, key=PROFILES.index)
    rules = dict(RULES[label], max_loss_pct=MAX_LOSS[a[3]])
    return {"score": sum(a), "label": label, "willingness": willingness, "ability": ability,
            "capped": PROFILES.index(ability) < PROFILES.index(willingness), "income": a[0] == 2, "rules": rules}


WAIT_FOR = {3: "Your rules buy only on Confirm Buy, so don't buy yet. Wait for Confirm Buy.",
            2: "Your rules buy from First Buy, so don't buy yet. Wait for First Buy."}
CAREFUL_SELL = {-1: "Tighten your stop now. Careful rules act on early sell signs, so reducing part of the position is reasonable.",
                -2: "Sell most of the position. Careful rules keep losses small."}


def tailor(rung, profile, rules):
    """What to do for this user: the course actions adjusted to the profile and rules saved from the risk questionnaire.
    Buys wait for the user's lowest buy rung, a buy names the user's position limits, and a Careful profile acts earlier
    on sell signs. None when the questionnaire hasn't been answered, so the general course actions stay."""
    if not profile or not profile.get("label") or profile["label"] not in RULES:
        return None
    label = profile["label"]
    rules = {**RULES[label], **(rules or {})}
    min_rung = int(rules.get("min_rung", RULES[label]["min_rung"]))
    cash, share = ACTIONS[rung]
    if 0 < rung < min_rung:
        cash = WAIT_FOR[min_rung]
    elif rung == 1:  # the user's rules buy from Alarm Buy
        cash = "Your rules allow buying on Alarm Buy. If you do, start small and keep it within your limits below."
    elif rung > 1:
        cash = f"{cash} Keep it within your limits below."
    if label == "Careful" and rung in CAREFUL_SELL:
        share = CAREFUL_SELL[rung]
    return {"label": label, "cash": cash, "shareholder": share, "buys_from": RUNGS[min_rung],
            "limits": {k: rules.get(k) for k in ("risk_pct", "max_stock_pct", "cash_pct", "max_loss_pct")}}


def build_plan(amount, rules, candidates, income=False):
    """An example split of `amount` from the user's rules. candidates: [{symbol, name, sector, rung, label, quality,
    quality_level, quality_score, entry, stop, dividend_yield}], already from the course checklist. Each position:
    at most risk_pct of the amount lost at its stop, at most max_stock_pct of the amount, sectors capped, cash kept aside,
    and all stops together lose at most max_loss_pct of the amount (the largest yearly loss accepted), when it is set."""
    amount = float(amount)
    invest = amount * (1 - rules["cash_pct"] / 100)
    picks = [c for c in candidates if c["rung"] >= rules["min_rung"] and (c.get("quality_level") or 0) >= rules["min_quality"]
             and c.get("entry") and c.get("stop") and 0 < c["stop"] < c["entry"]]
    picks.sort(key=lambda c: (-(bool(c.get("dividend_yield")) if income else 0), -c["rung"], -(c.get("quality_score") or 0)))
    rows, spent, by_sector, lost = [], 0.0, {}, 0.0
    loss_cap = amount * rules["max_loss_pct"] / 100 if rules.get("max_loss_pct") else None
    loss_capped = False
    for c in picks:
        if len(rows) >= rules["max_stocks"]:
            break
        risk = c["entry"] - c["stop"]
        sector_left = amount * rules["max_sector_pct"] / 100 - by_sector.get(c.get("sector"), 0)
        room = min(amount * rules["max_stock_pct"] / 100, invest - spent, sector_left)
        shares = int(min(amount * rules["risk_pct"] / 100 // risk, room // c["entry"]))
        if loss_cap is not None and shares * risk > loss_cap - lost:
            shares, loss_capped = int((loss_cap - lost) // risk), True
        if shares < 1:
            continue
        cost = round(shares * c["entry"], 2)
        spent += cost
        lost += shares * risk
        by_sector[c.get("sector")] = by_sector.get(c.get("sector"), 0) + cost
        rows.append({k: c.get(k) for k in ("symbol", "name", "sector", "rung", "label", "quality", "quality_level", "quality_score", "entry", "stop")}
                    | {"shares": shares, "cost": cost, "loss_at_stop": round(shares * risk, 2), "pct": round(cost / amount * 100, 1)})
    return {"amount": amount, "rows": rows, "invested": round(spent, 2), "cash": round(amount - spent, 2),
            "cash_pct": round((amount - spent) / amount * 100, 1), "candidates": len(picks),
            "loss_total": round(lost, 2), "loss_pct": round(lost / amount * 100, 1), "loss_capped": loss_capped}


# 3.0 budget: how much of what's left each month goes to investing, and how the invested money is split, by profile.
# A starting point in the spirit of the course's money management, not advice: stocks carry the risk, gold protects
# against a falling pound, deposits or money-market funds keep money safe and ready.
INVEST_SHARE = {"Careful": 30, "Balanced": 50, "Bold": 70}  # % of the monthly surplus once the emergency fund is full
SPLIT = {"Careful": {"stocks": 30, "gold": 20, "deposits": 50},
         "Balanced": {"stocks": 50, "gold": 20, "deposits": 30},
         "Bold": {"stocks": 70, "gold": 15, "deposits": 15}}


def budget_plan(budget, profile=None):
    """budget: {income, expenses, savings, months} (EGP a month; savings now; months of spending to keep aside, 3-12).
    The emergency fund comes first; only savings above it are free to invest now, and once it's full a share of the
    monthly surplus (by profile) is invested. Without a profile the Balanced split is used and flagged."""
    income, expenses, savings = (float(budget[k]) for k in ("income", "expenses", "savings"))
    months = int(budget.get("months") or 6)
    if min(income, expenses, savings) < 0:
        raise ValueError("negative amount")
    if income <= 0:
        return {"error": "Enter your monthly income."}
    months = max(3, min(12, months))
    label = profile if profile in SPLIT else "Balanced"
    surplus = income - expenses
    target = expenses * months
    gap = max(0.0, target - savings)
    free_now = max(0.0, savings - target)
    monthly = round(max(0.0, surplus) * INVEST_SHARE[label] / 100, 2) if not gap else 0.0
    fill_months = None if not gap else (int(-(-gap // surplus)) if surplus > 0 else None)
    split = {k: round(free_now * v / 100, 2) for k, v in SPLIT[label].items()}
    return {"inputs": {"income": income, "expenses": expenses, "savings": savings, "months": months},
            "profile": label, "profile_set": profile in SPLIT, "surplus": round(surplus, 2),
            "save_rate": round(surplus / income * 100, 1), "emergency_target": round(target, 2),
            "emergency_gap": round(gap, 2), "fill_months": fill_months, "free_now": round(free_now, 2),
            "monthly_invest": monthly, "invest_share": INVEST_SHARE[label], "split_pct": SPLIT[label], "split": split}


def traded_today(rows, today, metals=("GOLD", "SILVER")):
    """True when at least one EGX stock has a daily bar dated today (YYYY-MM-DD in Cairo). The daily check after the close
    uses it to skip EGX holidays: the exchange is shut, so no stock has a bar for the day. Metals trade on EGX holidays,
    so they don't count; with no stocks at all there is nothing to skip."""
    stocks = [r for s, r in rows.items() if s not in metals]
    return not stocks or any(r.get("date") == today for r in stocks)


def alerts(rows, price_alerts, last_signals):
    """rows: {symbol: scan row}. Messages for price levels reached and for signals that changed since the last check."""
    out = []
    for a in price_alerts:
        r = rows.get(a.get("symbol"))
        if not r:
            continue
        if a.get("above") and r["close"] >= a["above"]:
            out.append({"symbol": r["symbol"], "kind": "above",
                        "text": f"{r['symbol']} closed at {r['close']}: at or above your alert price {a['above']}"})
        if a.get("below") and r["close"] <= a["below"]:
            out.append({"symbol": r["symbol"], "kind": "below",
                        "text": f"{r['symbol']} closed at {r['close']}: at or below your alert price {a['below']}"})
        sc = a.get("score")  # +5 = tell me at a score of +5 or more; -5 = at -5 or less
        if sc and r.get("score") is not None and (r["score"] >= sc if sc > 0 else r["score"] <= sc):
            out.append({"symbol": r["symbol"], "kind": "score",
                        "text": f"{r['symbol']}: score {r['score']:+d} ({RUNGS[r['rung']]}) reached your alert score {sc:+d}"})
    for sym, r in rows.items():
        old = last_signals.get(sym)
        if old is not None and old != r["rung"]:
            out.append({"symbol": sym, "kind": "signal", "rung": r["rung"],
                        "text": f"{sym}: signal changed from {RUNGS[old]} to {RUNGS[r['rung']]}"})
    return out


PRICE_KINDS = {"above", "below", "score"}


def notify_filter(hits, prefs, hour):
    """4.0: which alerts become phone notifications. prefs (from the welcome tour or Settings):
    {"signals": bool, "prices": bool, "quiet": [from_hour, to_hour] or None}. No prefs (older installs) = all on.
    Quiet hours hold every notification; the alerts still show in the app."""
    if not prefs:
        return hits
    q = prefs.get("quiet")
    if q and q[0] != q[1] and ((q[0] <= hour < q[1]) if q[0] < q[1] else (hour >= q[0] or hour < q[1])):
        return []
    return [h for h in hits if not (h.get("kind") == "signal" and not prefs.get("signals"))
            and not (h.get("kind") in PRICE_KINDS and not prefs.get("prices"))]


def plan_hits(holdings, rows, practice=False):
    """4.0: holdings (real or practice) that carry a stop and a target: did the last close reach one of them?"""
    out, tag = [], "Practice: " if practice else ""
    for h in holdings:
        r = rows.get(h.get("symbol"))
        if not r or not h.get("stop") or not h.get("target"):
            continue
        if r["close"] >= h["target"]:
            out.append({"symbol": r["symbol"], "kind": "target", "text": f"{tag}{r['symbol']} closed at {r['close']}: reached the target {h['target']}"})
        elif r["close"] <= h["stop"]:
            out.append({"symbol": r["symbol"], "kind": "stop", "text": f"{tag}{r['symbol']} closed at {r['close']}: reached the stop {h['stop']}"})
    return out


def daily_summary(symbols, rows):
    """4.0: one line after the close for the watchlist: how many buy and sell signals, and the biggest move."""
    rs = [rows[s] for s in symbols if s in rows]
    if not rs:
        return None
    buy, sell = sum(r["rung"] > 0 for r in rs), sum(r["rung"] < 0 for r in rs)
    big = max((r for r in rs if r.get("chg") is not None), key=lambda r: abs(r["chg"]), default=None)
    move = f" Biggest move: {big['symbol']} {big['chg']:+.1f}%." if big else ""
    return {"symbol": "", "kind": "summary", "text": f"Today on your watchlist: {buy} buy and {sell} sell signals, {len(rs) - buy - sell} hold.{move}"}


def portfolio(holdings, rows):
    """holdings: [{symbol, qty, price}]; rows: {symbol: scan row}. Value and profit at the last close, plus the shareholder action."""
    out, cost_t, value_t, day_t, day_known = [], 0.0, 0.0, 0.0, False
    for i, h in enumerate(holdings):
        r = rows.get(h["symbol"]) or {"error": "No data"}
        cost = h["qty"] * h["price"]
        line = {"i": i, "symbol": h["symbol"], "qty": h["qty"], "price": h["price"], "cost": round(cost, 2)}
        if r.get("error"):
            out.append({**line, "error": r["error"]}); continue
        chg = r.get("chg")
        if h.get("side") == "short":  # 3.2: a short is worth its margin plus its profit (the price fell) or minus its loss
            from beedo_app import shortsell
            pos = shortsell.position(h["price"], h["qty"], r["close"])
            cost = h["qty"] * h["price"] * shortsell.MARGIN
            value = cost + pos["pl"]
            day = round(-(h["qty"] * r["close"] - h["qty"] * r["close"] / (1 + chg / 100)), 2) if chg is not None and chg > -100 else None
            line.update(side="short", cost=round(cost, 2), short=pos)
        else:
            value = h["qty"] * r["close"]
            day = round(value - value / (1 + chg / 100), 2) if chg is not None and chg > -100 else None
        cost_t += cost; value_t += value
        if day is not None:
            day_t += day; day_known = True
        out.append({**line, "name": r["name"], "close": r["close"], "date": r["date"], "value": round(value, 2), "chg": chg, "day_pl": day,
                    "pl": round(value - cost, 2), "pl_pct": round((value / cost - 1) * 100, 2) if cost else None,
                    "rung": r["rung"], "label": r["label"], "action": r["action"]})
    return {"rows": out, "cost": round(cost_t, 2), "value": round(value_t, 2), "pl": round(value_t - cost_t, 2),
            "pl_pct": round((value_t / cost_t - 1) * 100, 2) if cost_t else None,
            "day_pl": round(day_t, 2) if day_known else None,
            "day_pct": round(day_t / (value_t - day_t) * 100, 2) if day_known and value_t - day_t else None}


def journal(trades):
    """3.2 trade journal: each trade's result and the totals for the closed ones: win rate, average gain and loss,
    and how each entry signal worked. trades: [{symbol, side, qty, entry, exit, signal, reason, opened, closed}]."""
    rows, closed = [], []
    for i, t in enumerate(trades or []):
        try:
            entry, qty = float(t["entry"]), float(t.get("qty") or 0)
            exit_ = float(t["exit"]) if t.get("exit") not in (None, "") else None
        except (KeyError, TypeError, ValueError):
            continue
        sign = -1 if t.get("side") == "short" else 1  # a short gains when the price falls
        pct = round((exit_ / entry - 1) * 100 * sign, 2) if exit_ and entry else None
        row = {**t, "i": i, "pl_pct": pct, "pl": round((exit_ - entry) * qty * sign, 2) if pct is not None else None}
        rows.append(row)
        if pct is not None:
            closed.append(row)
    wins, losses = [r for r in closed if r["pl_pct"] > 0], [r for r in closed if r["pl_pct"] <= 0]
    avg = lambda xs: round(sum(xs) / len(xs), 2) if xs else None
    by = {}
    for r in closed:
        by.setdefault(r.get("signal") or "No signal noted", []).append(r["pl_pct"])
    signals = sorted(({"signal": k, "trades": len(v), "win_rate": round(sum(1 for x in v if x > 0) / len(v) * 100), "avg_pct": avg(v)}
                      for k, v in by.items()), key=lambda s: (-(s["avg_pct"] or 0), -s["trades"]))
    return {"rows": rows, "closed": len(closed), "open": len(rows) - len(closed),
            "win_rate": round(len(wins) / len(closed) * 100) if closed else None, "avg_gain_pct": avg([r["pl_pct"] for r in wins]),
            "avg_loss_pct": avg([r["pl_pct"] for r in losses]), "total_pl": round(sum(r["pl"] for r in closed), 2), "signals": signals}

def widget_lines(watchlist, rows, index=None):
    """3.2: the phone widget's text: one watchlist stock a line, CODE|signal|day change|rung|close (strongest buys first;
    4.0 added the close). 4.0: index = (EGX30 value, change %) puts a first line #EGX30|value|change for the 1x1 widget."""
    got = [rows[s] for s in watchlist if s in rows and not rows[s].get("error")]
    got.sort(key=lambda r: -r["rung"])
    chg = lambda c: "" if c is None else f"{c:+.1f}%"
    head = [f"#EGX30|{index[0]:,.0f}|{chg(index[1])}"] if index and index[0] else []
    return "\n".join(head + [f"{r['symbol']}|{RUNGS[r['rung']]}|{chg(r.get('chg'))}|{r['rung']}|{r['close']:g}" for r in got])