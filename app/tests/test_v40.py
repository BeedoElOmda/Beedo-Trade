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
