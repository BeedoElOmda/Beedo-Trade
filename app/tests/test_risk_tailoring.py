"""2.3.3: the analysis follows the risk appetite the user gave in the questionnaire."""
import analyze
from beedo_app import engine
from test_engine import bars_from, wave


def test_no_questionnaire_means_general_actions():
    assert engine.tailor(2, None, None) is None
    assert engine.tailor(2, {}, None) is None


def test_careful_waits_for_confirm_buy():
    p = engine.risk_profile([1, 1, 1, 1, 1, 1])
    t = engine.tailor(2, {"label": p["label"]}, p["rules"])
    assert p["label"] == "Careful" and t["label"] == "Careful"
    assert "Wait for Confirm Buy" in t["cash"] and t["buys_from"] == "Confirm Buy"
    assert "within your limits" in engine.tailor(3, {"label": "Careful"}, p["rules"])["cash"]
    assert t["limits"]["risk_pct"] == 1 and t["limits"]["max_stock_pct"] == 10


def test_balanced_buys_from_first_buy_and_names_limits():
    t = engine.tailor(2, {"label": "Balanced"}, engine.RULES["Balanced"])
    assert t["cash"].startswith("Buy part") and "within your limits" in t["cash"]
    assert engine.tailor(1, {"label": "Balanced"}, engine.RULES["Balanced"])["cash"].endswith("Wait for First Buy.")


def test_careful_acts_earlier_on_sell_signs_but_bold_does_not():
    assert "Tighten your stop now" in engine.tailor(-1, {"label": "Careful"}, None)["shareholder"]
    assert engine.tailor(-1, {"label": "Bold"}, None)["shareholder"] == engine.ACTIONS[-1][1]


def test_own_rules_override_the_profile_defaults():
    t = engine.tailor(2, {"label": "Bold"}, {**engine.RULES["Bold"], "min_rung": 3})
    assert "Wait for Confirm Buy" in t["cash"]


def test_trade_plan_keeps_to_the_one_stock_limit():
    r = analyze.report(bars_from(wave(100, 0.4)), "TEST", "Test")
    free = engine.trade_plan(r, cash=50_000, risk_pct=5)
    capped = engine.trade_plan(r, cash=50_000, risk_pct=5, max_stock_pct=10)
    assert capped["cost"] <= 5_000 + 1e-6 and capped["shares"] <= free["shares"]
    if capped["shares"] < free["shares"]:
        assert any("10% of your cash in one stock" in w for w in capped["warnings"])


def test_api_adds_the_personal_block(tmp_path, monkeypatch):
    from beedo_app import main
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    monkeypatch.setattr(main, "SETTINGS", tmp_path / "settings.json")
    api = main.Api()
    assert api._personal(2) is None
    api.save_profile([1, 1, 1, 1, 1, 1])
    assert api._personal(2)["label"] == "Careful"


def test_holiday_detection_for_the_daily_check():
    rows = {"COMI": {"date": "2026-12-10"}, "GOLD": {"date": "2026-12-11"}}
    assert not engine.traded_today(rows, "2026-12-11")  # gold traded, the EGX didn't
    assert engine.traded_today({**rows, "ETEL": {"date": "2026-12-11"}}, "2026-12-11")
    assert engine.traded_today({"GOLD": {"date": "2026-12-10"}}, "2026-12-11")  # metals only: nothing to skip
