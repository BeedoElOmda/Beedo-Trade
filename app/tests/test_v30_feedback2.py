"""3.0 feedback, round 3: readable dates, indicator 13 label, calendar reminders and past rate decisions."""
import datetime as dt
from pathlib import Path

from beedo_app import events

WEB = Path(__file__).resolve().parents[1] / "beedo_app" / "web"
OFFLINE = lambda url: (_ for _ in ()).throw(OSError("offline"))


def _cal():
    events._cache.clear()
    return events.load(fetch=OFFLINE)


def test_dates_read_day_month_year():
    js = (WEB / "app.js").read_text(encoding="utf-8")
    assert "function dt(s)" in js and '"en-GB"' in js
    assert "esc(f.fx_date)" not in js and "esc(m.fx_date)" not in js  # the dollar rate's date goes through dt()


def test_indicator_13_has_quality_on_its_own_line():
    from beedo_app import engine
    src = Path(engine.__file__).read_text(encoding="utf-8")
    assert '_step(13, "Fundamentals"' in src and "Fundamentals (company quality)" not in src
    assert 'class="name-sub">Company quality' in (WEB / "app.js").read_text(encoding="utf-8")


def test_reminders_day_before_and_on_the_day():
    data = _cal()
    assert events.reminders({}, dt.date(2026, 12, 16), data) == []
    hit = events.reminders({"all_rates": True}, dt.date(2026, 12, 16), data)
    assert len(hit) == 1 and hit[0]["text"].startswith("Tomorrow: Central Bank of Egypt") and hit[0]["kind"] == "calendar"
    assert events.reminders({"all_rates": True}, dt.date(2026, 12, 14), data) == []  # 3 days ahead: not yet
    debt = events.reminders({"dates": ["2027-01-31:debt"]}, dt.date(2027, 1, 31), data)
    assert debt and debt[0]["text"].startswith("Today:") and debt[0]["text_ar"].startswith("اليوم")
    assert events.reminders({"all_rates": True}, dt.date(2027, 1, 31), data) == []  # debt dates only when chosen


def test_past_rate_decisions():
    h = events.history(_cal())
    cbe, fed = h["cbe"], h["fed"]
    assert cbe[0]["date"] >= cbe[-1]["date"]  # newest first
    assert {e["decision"] for e in cbe} <= {"cut", "hold", "hike"}
    for rows in (cbe, fed):  # each rate follows from the one before plus the change
        old = sorted(rows, key=lambda e: e["date"])
        for a, b in zip(old, old[1:]):
            assert round(a["low"] + b["change_bp"] / 100, 2) == b["low"], b
    assert h["sources"]["fed"].startswith("https://www.federalreserve.gov/")
    assert h["sources"]["cbe"].startswith("https://www.cbe.org.eg/")


def test_online_history_must_be_valid_and_newer():
    bad = {"history": {"updated": "2099-01-01", "cbe": [{"date": "x"}], "fed": []}}
    assert events.history(bad)["updated"] == events.HISTORY["updated"]
