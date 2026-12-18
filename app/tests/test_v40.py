"""4.0: signal track record, named watchlists in the alert check, and the shared chart picture."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "skills" / "beedo-trade" / "scripts"), str(ROOT / "app")]
from beedo_app import engine, main


def test_track_record_counts_each_new_signal_and_its_move(monkeypatch):
    bars = [{"c": 100 + i} for i in range(80)]  # a steady rise
    monkeypatch.setattr(engine.analyze, "min_bars", lambda: 10)
    # Hold, then First Buy from bar 20, Alarm Sell from bar 40, then Hold: two new signals
    monkeypatch.setattr(engine, "rungs", lambda b, rep, start: [(i, 2 if 20 <= i < 40 else -1 if 40 <= i < 50 else 0) for i in range(start, len(b) + 1)])
    r = engine.track_record(bars, None, days=5, last=200)
    rows = {x["rung"]: x for x in r["rows"]}
    assert rows[2]["times"] == 1 and rows[2]["right_pct"] == 100 and rows[2]["avg_pct"] > 0
    assert rows[-1]["times"] == 1 and rows[-1]["right_pct"] == 0  # a sell signal while the price rose: wrong
    assert 0 not in rows


def test_alerts_cover_every_named_watchlist():
    s = {"watchlist": ["COMI"], "lists": {"My list": ["COMI"], "Banks": ["CIEB", "COMI"]}}
    assert main.Api._watched(s) == ["COMI", "CIEB"]
    assert main.Api._watched({"watchlist": ["ETEL"]}) == ["ETEL"]


def test_share_image_rejects_bad_data_and_needs_a_window():
    api = main.Api()
    assert "error" in api.share_image("data:image/png;base64,@@@")
    assert api.share_image("data:image/png;base64,iVBORw0KGgo=") == {"error": "Not available in developer mode."}


def test_notification_choices_and_quiet_hours():
    hits = [{"kind": "signal", "text": "a"}, {"kind": "above", "text": "b"}, {"kind": "target", "text": "c"}, {"kind": "summary", "text": "d"}]
    assert engine.notify_filter(hits, None, 12) == hits  # older installs: everything as before
    quiet = {"signals": False, "prices": False}
    assert [h["text"] for h in engine.notify_filter(hits, quiet, 12)] == ["c", "d"]
    assert engine.notify_filter(hits, {**quiet, "quiet": [22, 8]}, 23) == []  # over midnight
    assert engine.notify_filter(hits, {**quiet, "quiet": [22, 8]}, 7) == []
    assert len(engine.notify_filter(hits, {"signals": True, "prices": True, "quiet": [22, 8]}, 15)) == 4


def test_target_and_stop_hits_and_daily_summary():
    rows = {"COMI": {"symbol": "COMI", "close": 110, "rung": 2, "chg": 1.5}, "ETEL": {"symbol": "ETEL", "close": 40, "rung": -1, "chg": -3.0}}
    hold = [{"symbol": "COMI", "stop": 95, "target": 108}, {"symbol": "ETEL", "stop": 41, "target": 50}, {"symbol": "COMI"}]
    hits = engine.plan_hits(hold, rows, practice=True)
    assert [h["kind"] for h in hits] == ["target", "stop"] and hits[0]["text"].startswith("Practice: COMI")
    s = engine.daily_summary(["COMI", "ETEL", "XXXX"], rows)
    assert "1 buy and 1 sell" in s["text"] and "ETEL -3.0%" in s["text"]
    assert engine.daily_summary(["XXXX"], rows) is None


def test_holdings_keep_their_date_stop_and_target(tmp_path):
    from beedo_app import store
    db = store.Store(tmp_path / "m.db")
    db.set_holdings([{"symbol": "comi", "qty": 10, "price": 100, "side": "short", "date": "2026-12-01", "low": 95.5},
                     {"symbol": "ETEL", "qty": 5, "price": 40, "stop": 36, "target": 48, "junk": 1}])
    assert db.holdings() == [{"symbol": "COMI", "qty": 10, "price": 100, "side": "short", "date": "2026-12-01", "low": 95.5},
                             {"symbol": "ETEL", "qty": 5, "price": 40, "stop": 36, "target": 48}]