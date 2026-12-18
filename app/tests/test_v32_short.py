"""3.2: covered short selling: the list, the plan, shorts in the portfolio and their alerts."""
import datetime as dt
import sqlite3
from beedo_app import engine, main, shortsell, store


def rep(close=100, sup=(90,), res=(105,)):
    return {"last_bar": {"c": close}, "levels": {"recent_90d": {"supports_nearest_first": list(sup), "resistances_nearest_first": list(res)}}}


def test_rules_and_list():
    shortsell.selftest()
    assert {"COMI", "ETEL", "TMGH", "SWDY"} <= set(shortsell.BUILTIN["symbols"])


def test_plan_stop_target_margin_and_prices():
    p = shortsell.plan(rep(), cash=100000, risk_pct=2)
    assert p["stop"] == 106.05 and p["target"] == 90 and p["margin_call"] == 107.14 and p["forced"] == 115.38
    assert p["shares"] == 330 and p["margin"] == 16500 and p["loss_at_stop"] == 1996.5  # 2% of 100,000 / 6.05 risk
    assert "error" in shortsell.plan(rep(res=()))
    far = shortsell.plan(rep(res=(110,)))  # stop above the margin-call price
    assert any("margin-call" in w for w in far["warnings"])


def test_plan_warns_of_a_dividend_soon():
    today = dt.date(2026, 12, 18)
    p = shortsell.plan(rep(), dividend={"expected": {"month": "2027-01"}}, today=today)
    assert any("dividend" in w for w in p["warnings"])
    assert not any("dividend" in w for w in shortsell.plan(rep(), dividend={"expected": {"month": "2027-05"}}, today=today)["warnings"])


def test_short_in_portfolio():
    rows = {"COMI": {"symbol": "COMI", "name": "CIB", "close": 90, "date": "2026-12-17", "chg": -2.0, "rung": -2, "label": "x", "action": "y"}}
    out = engine.portfolio([{"symbol": "COMI", "qty": 10, "price": 100, "side": "short"}], rows)
    r = out["rows"][0]
    assert r["side"] == "short" and r["cost"] == 500 and r["value"] == 600 and r["pl"] == 100 and out["pl"] == 100
    assert r["day_pl"] > 0 and r["short"]["status"] == "ok"


def test_store_keeps_side_and_upgrades_old_database(tmp_path):
    path = tmp_path / "m.db"
    with sqlite3.connect(path) as c:  # a 3.1 database: no side column
        c.execute("CREATE TABLE holdings (symbol TEXT PRIMARY KEY, qty REAL NOT NULL, price REAL NOT NULL, pos INTEGER NOT NULL)")
        c.execute("INSERT INTO holdings VALUES ('ETEL', 3, 40, 0)")
    db = store.Store(path)
    assert db.holdings() == [{"symbol": "ETEL", "qty": 3, "price": 40}]
    db.set_holdings([{"symbol": "COMI", "qty": 5, "price": 80, "side": "short"}, {"symbol": "COMI", "qty": 5, "price": 70},
                     {"symbol": "ETEL", "qty": 1, "price": 40}])
    assert db.holdings() == [{"symbol": "COMI", "qty": 5, "price": 80, "side": "short"}, {"symbol": "ETEL", "qty": 1, "price": 40}]


def test_short_alerts():
    rows = {"COMI": {"close": 108}, "ETEL": {"close": 50}}
    hits = main.Api._short_alerts([{"symbol": "COMI", "qty": 1, "price": 100, "side": "short"},
                                   {"symbol": "ETEL", "qty": 1, "price": 40}], rows)
    assert len(hits) == 1 and hits[0]["kind"] == "short" and "margin-call" in hits[0]["text"]


def test_journal_stats():
    from beedo_app import engine
    j = engine.journal([{"symbol": "COMI", "qty": 10, "entry": 100, "exit": 110, "signal": "Confirm Buy"},
                        {"symbol": "ETEL", "qty": 10, "entry": 50, "exit": 45, "signal": "Alarm Buy"},
                        {"symbol": "TMGH", "qty": 5, "entry": 60, "exit": 51, "side": "short", "signal": "First Sell"},
                        {"symbol": "SWDY", "qty": 1, "entry": 70}, {"symbol": "BAD"}])
    assert j["closed"] == 3 and j["open"] == 1 and j["win_rate"] == 67 and j["total_pl"] == 100 - 50 + 45
    assert j["avg_gain_pct"] == 12.5 and j["avg_loss_pct"] == -10 and j["signals"][0]["signal"] == "First Sell"

def test_widget_lines():
    rows = {"COMI": {"symbol": "COMI", "rung": 0, "chg": 3.1, "close": 126.5}, "ETEL": {"symbol": "ETEL", "rung": 3, "chg": None, "close": 40}, "X": {"error": "no data"}}
    assert engine.widget_lines(["COMI", "ETEL", "X", "NONE"], rows) == "ETEL|" + engine.RUNGS[3] + "||3|40\nCOMI|" + engine.RUNGS[0] + "|+3.1%|0|126.5"
    # 4.0: the EGX30 line for the 1x1 widget comes first
    assert engine.widget_lines(["COMI"], rows, (50029.4, 2.06)).split("\n")[0] == "#EGX30|50,029|+2.1%"