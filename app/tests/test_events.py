"""2.3.3: market calendar and news. No network: every fetch is a fake."""
import datetime as dt, json
from pathlib import Path
import pytest
from beedo_app import events

ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture(autouse=True)
def fresh_cache():
    events._cache.clear()
    yield
    events._cache.clear()


def test_builtin_is_valid_and_matches_the_online_file():
    assert events._valid(events.BUILTIN)
    online = json.loads((ROOT / "calendar" / "events.json").read_text(encoding="utf-8"))
    assert online == events.BUILTIN, "calendar/events.json must be regenerated from events.BUILTIN"


def test_every_event_has_both_languages_and_an_https_source():
    for e in events.BUILTIN["events"]:
        assert e["kind"] in events.KINDS and e["en"] and e["ar"] and e["source"].startswith("https://")
        dt.date.fromisoformat(e["date"])


def test_upcoming_is_soonest_first_with_countdown():
    up = events.upcoming(dt.date(2026, 12, 11), events.BUILTIN)
    assert up[0]["date"] == "2026-12-17" and up[0]["kind"] == "cbe" and up[0]["days_left"] == 6
    assert [e["date"] for e in up] == sorted(e["date"] for e in up)
    assert all(e["days_left"] >= 0 for e in up)


def test_near_flags_only_rate_decisions_within_three_days():
    assert events.near(dt.date(2026, 12, 11), events.BUILTIN) == []
    hit = events.near(dt.date(2026, 12, 15), events.BUILTIN)
    assert [(h["kind"], h["days"]) for h in hit] == [("cbe", 2)]
    # the Thursday-evening decision first shows on the EGX on Sunday
    assert events.near(dt.date(2026, 12, 20), events.BUILTIN)[0]["days"] == -3
    assert events.near(dt.date(2026, 12, 21), events.BUILTIN) == []
    # a Eurobond repayment is on the calendar but doesn't flag signals
    assert events.near(dt.date(2027, 1, 31), events.BUILTIN) == []


def _online(updated, extra_date="2027-02-05"):
    d = json.loads(json.dumps(events.BUILTIN))
    d["updated"] = updated
    d["events"].append({**events.CBE, "date": extra_date})
    return json.dumps(d).encode()


def test_newer_online_calendar_wins():
    data = events.load(fetch=lambda url: _online("2027-01-02"))
    assert data["updated"] == "2027-01-02" and any(e["date"] == "2027-02-05" for e in data["events"])


def test_older_broken_or_unreachable_online_calendar_is_ignored():
    assert events.load(fetch=lambda url: _online("2026-01-01")) is events.BUILTIN
    events._cache.clear()
    assert events.load(fetch=lambda url: b"{not json") is events.BUILTIN
    events._cache.clear()
    bad = json.loads(_online("2027-01-02"))
    bad["events"][0]["source"] = "javascript:alert(1)"
    assert events.load(fetch=lambda url: json.dumps(bad).encode()) is events.BUILTIN
    events._cache.clear()

    def offline(url):
        raise OSError("no internet")
    assert events.load(fetch=offline) is events.BUILTIN


RSS = """<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
<item><title>EGX30 closes higher - Ahram Online</title><link>https://news.google.com/rss/articles/a1</link>
<pubDate>Thu, 10 Dec 2026 12:00:00 GMT</pubDate><source url="https://english.ahram.org.eg">Ahram Online</source></item>
<item><title>البورصة المصرية تربح 5 مليارات جنيه - اليوم السابع</title><link>https://news.google.com/rss/articles/a2</link>
<pubDate>Fri, 11 Dec 2026 08:30:00 GMT</pubDate><source url="https://www.youm7.com">اليوم السابع</source></item>
<item><title>EGX30 closes higher - Daily News Egypt</title><link>https://news.google.com/rss/articles/a3</link>
<pubDate>Thu, 10 Dec 2026 11:00:00 GMT</pubDate><source url="https://www.dailynewsegypt.com">Daily News Egypt</source></item>
<item><title>Unsafe link</title><link>javascript:alert(1)</link><pubDate>Fri, 11 Dec 2026 09:00:00 GMT</pubDate></item>
<item><title>No date story - Reuters</title><link>https://news.google.com/rss/articles/a4</link><source url="https://reuters.com">Reuters</source></item>
</channel></rss>""".encode()


def test_parse_feed_cleans_titles_keeps_https_and_sorts_newest_first():
    items = events.parse_feed(RSS)
    assert [x["title"] for x in items] == ["البورصة المصرية تربح 5 مليارات جنيه", "EGX30 closes higher", "No date story"]
    assert items[0]["source"] == "اليوم السابع" and items[0]["time"] == "2026-12-11T08:30+00:00"
    assert all(x["url"].startswith("https://") for x in items)
    assert items[1]["source"] == "Ahram Online"  # the duplicate headline from a second publisher is dropped
    assert items[2]["time"] is None


def test_news_url_is_arabic_for_arabic_users():
    assert "ceid=EG%3Aar" in events.news_url("egx", "ar")
    assert "ceid=EG%3Aen" in events.news_url("gold", "en")


def test_news_falls_back_to_egx_and_caches():
    calls = []

    def fake(url):
        calls.append(url)
        return RSS
    res = events.news("anything", "fr", fetch=fake)
    assert res["topic"] == "egx" and res["lang"] == "en" and res["source"] == "Google News" and len(res["items"]) == 3
    events.news("egx", "en", fetch=fake)
    assert len(calls) == 1


def test_api_calendar_and_news_never_raise(monkeypatch):
    import analyze
    from beedo_app.main import Api
    old = analyze.MA
    try:
        api = Api()
    finally:
        analyze.MA = old
    monkeypatch.setattr(events, "_get", lambda url, timeout=8: (_ for _ in ()).throw(OSError("offline")))
    cal = api.calendar()
    assert cal["updated"] == events.BUILTIN["updated"] and isinstance(cal["events"], list)
    assert "error" in api.news("gold")
    assert isinstance(api._events_near(), list)
