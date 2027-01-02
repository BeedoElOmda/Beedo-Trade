"""3.0: market calendar and news. No network: every fetch is a fake."""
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
    history = online.pop("history", None)  # rate history rides along so installed apps get new decisions
    assert online == events.BUILTIN, "calendar/events.json must be regenerated from events.BUILTIN"
    assert history in (None, json.loads(json.dumps(events.HISTORY))), "calendar history must match events.HISTORY"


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


# ---------- 3.0.1 feedback: news about my stocks, code checks ----------
def _api():
    import analyze
    from beedo_app.main import Api
    old = analyze.MA
    try:
        return Api()
    finally:
        analyze.MA = old


@pytest.mark.parametrize("raw,short", [
    ("COMMERCIAL INTERNATIONAL BANK (EGYPT) S.A.E.", "Commercial International Bank"),
    ("EASTERN COMPANY S.A.E", "Eastern Company"),
    ("Fawry For Banking Technology And Electronic Payment", "Fawry"),
    ("Abou Kir Fertilizers & Chemicals", "Abou Kir Fertilizers"),
    ("Egyptian Company for Mobile Services", "Egyptian Company for Mobile"),
    ("EFG Holding S.A.E", "EFG Holding"),
])
def test_short_name_is_what_headlines_use(raw, short):
    assert events.short_name(raw) == short


def test_stock_news_tags_the_code_and_adds_english_when_arabic_is_thin():
    calls = []
    named = b"<rss><channel><item><title>CIB profit rises</title><link>https://x.test/1</link></item></channel></rss>"

    def fake(url):
        calls.append(url)
        return named if "ceid=EG%3Aen" in url else b"<rss><channel></channel></rss>"
    items = events.stock_news("COMI", "Commercial International Bank (Egypt) SAE", "ar", fetch=fake)
    assert len(calls) == 2 and items and all(x["symbol"] == "COMI" for x in items)
    assert "%22Commercial+International+Bank%22" in calls[0]
    events.stock_news("COMI", "Commercial International Bank (Egypt) SAE", "ar", fetch=fake)
    assert len(calls) == 2  # cached
    assert events.stock_news("AB", "AB", "en", fetch=fake) == []  # too short a name to search safely


def test_my_news_covers_watchlist_and_portfolio_once(monkeypatch):
    import fundamentals
    api = _api()
    monkeypatch.setattr(api, "get_settings", lambda: {"watchlist": ["COMI", "GOLD"], "portfolio": [{"symbol": "COMI", "qty": 1, "price": 1},
                                                       {"symbol": "SWDY", "qty": 1, "price": 1}], "lang": "en"})
    monkeypatch.setattr(fundamentals, "market", lambda: [{"symbol": "COMI", "name": "Commercial International Bank"},
                                                         {"symbol": "SWDY", "name": "Elsewedy Electric Co"}])
    seen = []
    monkeypatch.setattr(events, "stock_news", lambda sym, name, lang: seen.append((sym, name)) or
                        [{"title": f"{sym} news", "source": "X", "url": "https://x", "time": "2026-12-10T10:00+00:00", "symbol": sym}])
    res = api.my_news()
    assert res["stocks"] == ["COMI", "SWDY"] and sorted(s for s, _ in seen) == ["COMI", "SWDY"]
    assert {x["symbol"] for x in res["items"]} == {"COMI", "SWDY"}
    monkeypatch.setattr(api, "get_settings", lambda: {"watchlist": [], "portfolio": [], "lang": "en"})
    assert api.my_news() == {"items": [], "stocks": []}


def test_check_code_accepts_real_codes_and_suggests_for_typos(monkeypatch):
    import fundamentals
    api = _api()
    monkeypatch.setattr(fundamentals, "market", lambda: [{"symbol": "AMOC", "name": "Alexandria Mineral Oils"},
                                                         {"symbol": "COMI", "name": "CIB"}, {"symbol": "AMER", "name": "Amer Group"}])
    assert api.check_code("amoc") == {"ok": True, "symbol": "AMOC", "name": "Alexandria Mineral Oils"}
    assert api.check_code("GOLD")["ok"]
    bad = api.check_code("AMOX")
    assert not bad["ok"] and bad["suggest"] == ["AMOC"]
    assert not api.check_code("C!")["ok"]
    monkeypatch.setattr(fundamentals, "market", lambda: (_ for _ in ()).throw(OSError("offline")))
    assert api.check_code("ABCD") == {"ok": True, "symbol": "ABCD", "unchecked": True}


def test_stock_news_keeps_only_headlines_that_name_the_company():
    ok = lambda sym, short, title: events.names_it(title, sym, short)
    assert not ok("ETEL", "Telecom Egypt", "Vodafone and Orange launch a banking app")
    assert not ok("EAST", "Eastern Company", "EGX30 ends the year higher as Middle East markets rally")
    assert ok("ETEL", "Telecom Egypt", "أرباح المصرية للاتصالات ترتفع") and ok("ETEL", "Telecom Egypt", "ETEL: new dividend")
    assert ok("SWDY", "Elsewedy Electric", "Elsewedy Electric wins a contract") and ok("EFID", "Edita Food Industries", "ايديتا تعلن نتائجها")
    assert not ok("FWRY", "Fawry", "قرار فوري من البنك المركزي")


def test_stock_news_leaves_out_the_company_football_club():
    def rss(*titles):
        return ("<rss><channel>" + "".join(f"<item><title>{t}</title><link>https://x.test/{i}</link></item>" for i, t in enumerate(titles))
                + "</channel></rss>").encode()
    events._cache.clear()
    items = events.stock_news("EAST", "Eastern Company S.A.E", "en", fetch=lambda url: rss(
        "Zamalek suffer second successive last-16 exit from Egypt Cup", "Zamalek's Chico Banza ruled out of Eastern Company Enppi clash with injury",
        "6th of October SC vs Eastern Company: Scores, Results Lineups, H2H and Odds", "eastern co director Peggy Scott buys $25,162 in stock",
        "Eastern Company profit rises 12%"))
    assert [x["title"] for x in items] == ["Eastern Company profit rises 12%"]
    events._cache.clear()
    ar = events.stock_news("EAST", "Eastern Company S.A.E", "ar", fetch=lambda url: rss(
        "موعد مباراة الشرقية للدخان في كأس مصر", "الإفصاح الدوري للشرقية للدخان", "أرباح الشرقية للدخان ترتفع"))
    assert len(ar) == 2
    events._cache.clear()
