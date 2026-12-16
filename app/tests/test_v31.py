"""3.1: chart patterns in steps 10-11, file picking / saving / printing on the phone, and desktop notifications."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "skills" / "beedo-trade" / "scripts"), str(ROOT / "app")]
import analyze
from beedo_app import engine, main, notify
from test_engine import bars_from

walk = lambda pts: [a + (b - a) * t / 10 for a, b in zip(pts, pts[1:]) for t in range(10)]


def steps(closes):
    return {s["n"]: s for s in engine.evaluate(analyze.report(bars_from(closes), "T", "T"))["steps"]}


def test_double_top_broken_shows_in_step_10_but_is_not_scored():
    s = steps(walk([60, 70, 65, 80, 120, 100, 121, 95]))
    assert s[10]["reading"].startswith("Double top at ") and "First Sell" in s[10]["reading"]
    assert s[10]["rung"] == 0 and 10 not in engine.SCORED  # shown only: signals and back-tests stay as in 3.0


def test_no_pattern_on_a_steady_rise():
    s = steps([100 + k * 0.5 for k in range(80)])
    assert s[10]["reading"] == "None clear on the recent swing points"
    assert s[11]["reading"] == "No triangle on the recent swing points"


def test_phone_csv_import_uses_the_picker(monkeypatch, tmp_path):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    rows = "Date,Open,High,Low,Close,Volume\n" + "\n".join(
        f"2026-{1 + k // 28:02d}-{1 + k % 28:02d},{100 + k},{101 + k},{99 + k},{100 + k},1000" for k in range(80))
    monkeypatch.setattr(main, "PICK_FILE", lambda: ("COMI_prices.csv", rows.encode()))
    api = main.Api(); api._window = None
    r = api.analyze_csv()
    assert r.get("symbol") == "COMI" and not r.get("error"), r
    monkeypatch.setattr(main, "PICK_FILE", lambda: None)
    assert api.analyze_csv() == {"cancelled": True}


def test_phone_export_and_print(monkeypatch):
    saved = {}
    monkeypatch.setattr(main, "SAVE_FILE", lambda name, data: saved.update({name: data}) or name)
    api = main.Api(); api._window = None
    assert api.export_csv("Watch list!", [["Code", "Price"], ["COMI", "80"]]) == {"ok": True, "path": "Watchlist.csv"}
    assert saved["Watchlist.csv"].startswith(b"\xef\xbb\xbfCode,Price")  # Excel reads the BOM as UTF-8
    assert api.print_page() == {"ok": False}  # no phone: the page prints itself
    printed = []
    monkeypatch.setattr(main, "PRINT", lambda: printed.append(1))
    assert api.print_page() == {"ok": True} and printed


def test_desktop_notification_passes_text_safely(monkeypatch):
    calls = []
    monkeypatch.setattr(notify.subprocess, "Popen", lambda args, **kw: calls.append((args, kw)))
    monkeypatch.setattr(notify.sys, "platform", "win32")
    notify.notifier(portable=True)({"symbol": "COMI", "text": "<b>\"quote\" & $(rm)</b>"})
    args, kw = calls[0]
    assert kw["env"]["MT_BODY"] == "<b>\"quote\" & $(rm)</b>" and "$(rm)" not in " ".join(args)  # text never in the script
    assert kw["env"]["MT_APP"] == notify.PS_ID
    calls.clear()
    monkeypatch.setattr(notify.sys, "platform", "darwin")
    notify.notifier()({"symbol": "COMI", "text": "hi"})
    assert calls[0][0][0] == "osascript" and calls[0][0][-2:] == ["Mo'ashir Trade: COMI", "hi"]
