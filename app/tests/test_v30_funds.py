"""3.0: gold fund prices (no network), and no trial or unlock code on any platform."""
import json
from pathlib import Path

from beedo_app import funds, main

AZ = ('{\\"id\\":6,\\"nameAr\\":\\"صندوق متوازن\\",\\"nameEn\\":\\"Balanced\\",\\"customSlug\\":\\"bal\\",\\"typeCode\\":\\"balanced\\",'
      '\\"latestPrice\\":\\"27.0487\\",\\"latestDate\\":\\"2026-12-02T00:00:00.000Z\\",\\"changePercent\\":\\"-0.1550\\"},'
      '{\\"id\\":7,\\"nameAr\\":\\"صندوق ازيموت جولد المتوافق مع الشريعة \\",\\"nameEn\\":\\"Azimut Gold Fund - AZ Gold Islamic Shariah compliant\\",'
      '\\"customSlug\\":\\"az-gold-fund\\",\\"publicId\\":\\"fund_1\\",\\"typeCode\\":\\"gold\\",\\"currency\\":\\"EGP\\",'
      '\\"latestPrice\\":\\"22.7054\\",\\"latestDate\\":\\"2026-12-09T00:00:00.000Z\\",\\"changePercent\\":\\"-0.1043\\"},'
      '{\\"id\\":8,\\"nameAr\\":\\"ثاندر\\",\\"nameEn\\":\\"Thndr Gold Shariah\\",\\"customSlug\\":\\"thndr-gold\\",\\"typeCode\\":\\"gold\\",'
      '\\"latestPrice\\":null,\\"latestDate\\":null,\\"changePercent\\":null},'
      '{\\"id\\":9,\\"nameAr\\":\\"بلتون\\",\\"nameEn\\":\\"Beltone Sabayek Gold Fund\\",\\"customSlug\\":\\"sabayek-fund-beltone-gold\\",'
      '\\"typeCode\\":\\"gold\\",\\"latestPrice\\":\\"1.5923\\",\\"latestDate\\":\\"2026-12-10T00:00:00.000Z\\",\\"changePercent\\":\\"-0.1568\\"}')
PAGE = f'<html><script>self.__next_f.push([1,"{AZ}"])</script></html>'
TABLE = ('<tr class="x"><td class="y"><div><div>13</div><div><a class="z" href="/eg/funds/az-gold-fund?lang=en">Azimut Gold Fund - AZ Gold'
         '</a></div></div></td><td class="w"><span>Gold</span></td><td class="v">Dec 9, 2026</td><td><span>EGP 22.7054</span></td></tr>'
         '<tr><td><a href="/eg/funds/bal?lang=en">Balanced</a></td><td><span>Balanced</span></td><td>Dec 2, 2026</td><td>EGP 27.0487</td></tr>')


def test_prices_from_the_page_data():
    f = funds.parse(PAGE)
    assert [x["name"] for x in f] == ["Beltone Sabayek Gold Fund", "Azimut Gold Fund - AZ Gold Islamic Shariah compliant", "Thndr Gold Shariah"]
    az = f[1]
    assert az["price"] == 22.7054 and az["date"] == "2026-12-09" and az["change"] == -0.1043
    assert az["name_ar"].startswith("صندوق ازيموت") and az["url"] == "https://snduk.com/eg/funds/az-gold-fund?lang=en"
    assert f[2]["price"] is None and f[2]["date"] is None  # no price published yet: listed, never a made-up price


def test_prices_from_the_table_when_the_data_changes():
    f = funds.parse(TABLE)
    assert len(f) == 1 and f[0]["price"] == 22.7054 and f[0]["date"] == "2026-12-09"


def test_last_prices_kept_offline(tmp_path):
    cache = tmp_path / "gold_funds.json"
    funds._cache.clear()
    good = funds.load(fetch=lambda url: PAGE, cache_path=cache, force=True)
    assert not good["stale"] and good["checked"] and json.loads(cache.read_text(encoding="utf-8"))["funds"]

    def offline(url):
        raise OSError("no network")
    old = funds.load(fetch=offline, cache_path=cache, force=True)
    assert old["stale"] and old["funds"][0]["price"] == 1.5923 and old["source_url"] == funds.PAGE
    funds._cache.clear()
    none = funds.load(fetch=lambda url: "<html>changed</html>", cache_path=tmp_path / "missing.json", force=True)
    assert none["stale"] and none["funds"] == []


def test_api_falls_back_to_the_plain_list(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    monkeypatch.setattr(funds, "load", lambda **k: {"funds": [], "stale": True, "checked": None})
    g = main.Api().gold_funds()
    assert g["fallback"]["funds"] and g["fallback"]["source_url"].startswith("https://")


def test_no_trial_or_unlock_code_anywhere():
    api = main.Api()
    assert not hasattr(api, "trial") and not hasattr(api, "unlock") and not hasattr(api, "_locked")
    web = (main.WEB_DIR if hasattr(main, "WEB_DIR") else main.Path(main.__file__).parent / "web")
    for name in ("index.html", "app.js"):
        text = (web / name).read_text(encoding="utf-8").lower()
        for gone in ('id="triallock"', 'id="trialcard"', 'id="lockcode"', 'api("trial"', 'api("unlock"', "checktrial"):
            assert gone not in text


def test_guide_follows_language(tmp_path, monkeypatch):
    from beedo_app import main
    docs = tmp_path / "docs"; docs.mkdir()
    (docs / "Moashir-Trade User Guide 3.0.0.pdf").write_bytes(b"%PDF")
    (docs / "Moashir-Trade User Guide (Arabic) 3.0.0.pdf").write_bytes(b"%PDF")
    opened = []
    monkeypatch.setattr(main, "BASE", tmp_path / "pkg")
    monkeypatch.setattr(main, "MAC", False)
    monkeypatch.setattr(main.os, "startfile", lambda p: opened.append(Path(p).name), raising=False)
    monkeypatch.setattr(main.sys, "frozen", True, raising=False)
    monkeypatch.setattr(main.sys, "executable", str(tmp_path / "MoashirTrade.exe"))
    assert main.Api().open_guide("ar") == {"ok": True}
    assert main.Api().open_guide("en") == {"ok": True}
    assert opened == ["Moashir-Trade User Guide (Arabic) 3.0.0.pdf", "Moashir-Trade User Guide 3.0.0.pdf"]


def test_guide_online_follows_language(tmp_path, monkeypatch):
    # 3.2: the phone has no local guide, so the PDF in the app's language opens from GitHub
    from beedo_app import main
    urls = []
    monkeypatch.setattr(main, "BASE", tmp_path / "pkg")
    monkeypatch.setattr(main, "OPEN_URL", urls.append)
    assert main.Api().open_guide("ar") == {"ok": True, "online": True}
    assert main.Api().open_guide("en") == {"ok": True, "online": True}
    assert urls[0].endswith("Moashir-Trade%20User%20Guide%20%28Arabic%29.pdf") and urls[1].endswith("Moashir-Trade%20User%20Guide.pdf")


def test_fundamentals_are_step_13():
    from beedo_app import engine
    import analyze
    from test_engine import wave
    from test_ma_macd_health import bars_from
    rep = analyze.report(bars_from(wave(100, 0.4), vol_last=3000), "T", "T")
    base = engine.evaluate(rep)
    for level, add in ((2, 1), (1, 0), (0, -1)):
        rep["quality"] = {"label": ["Weak", "Fair", "Strong"][level], "level": level, "score": 50, "why": "x"}
        ev = engine.evaluate(rep)
        s13 = ev["steps"][-1]
        assert s13["n"] == 13 and s13["rung"] == add and ev["score"] == base["score"] + add
    engine.OFF.clear(); engine.OFF.add(13)
    assert engine.evaluate(rep)["score"] == base["score"]
    engine.OFF.clear()
    rep["quality"] = {"label": "Not enough data", "level": None, "score": None}
    ev = engine.evaluate(rep)
    assert ev["steps"][-1]["reading"].startswith("Not rated") and ev["score"] == base["score"]


def test_prices_update_automatically():
    web = Path(__file__).resolve().parents[1] / "beedo_app" / "web"
    js, html, ar = [(web / n).read_text(encoding="utf-8") for n in ("app.js", "index.html", "i18n.js")]
    assert 'id="autoUpdate"' in html and 'id="autoStamp"' in html
    assert "setInterval(autoRefresh" in js and "AUTO_MS = 15 * 60 * 1000" in js
    assert '"Update prices automatically"' in ar
