"""3.0: the database on the device, the Sharia list, gold funds and the budget plan."""
import json
import pytest
from beedo_app import engine, main, sharia, store


def test_merge_keeps_one_row_per_code():
    rows = store.merge([{"symbol": "amoc", "qty": 1000, "price": 12}, {"symbol": "AMOC", "qty": 1000, "price": 13},
                        {"symbol": "COMI", "qty": 5, "price": 80}, {"symbol": "", "qty": 1, "price": 1},
                        {"symbol": "X", "qty": 0, "price": 1}, {"qty": 3}])
    assert rows == [{"symbol": "AMOC", "qty": 2000, "price": 12.5}, {"symbol": "COMI", "qty": 5, "price": 80}]


def test_store_round_trip_and_unique(tmp_path):
    db = store.Store(tmp_path / "m.db")
    assert not db.exists()
    db.set_holdings([{"symbol": "COMI", "qty": 5, "price": 80}, {"symbol": "COMI", "qty": 5, "price": 100}])
    assert db.holdings() == [{"symbol": "COMI", "qty": 10, "price": 90}]
    db.put({"level": "advanced", "budget": {"income": 1}, "other": 1})
    assert db.values() == {"level": "advanced", "budget": {"income": 1}}


@pytest.fixture
def api(monkeypatch, tmp_path):
    monkeypatch.setattr(main, "DATA_DIR", tmp_path)
    monkeypatch.setattr(main, "SETTINGS", tmp_path / "settings.json")
    return tmp_path


def test_settings_move_into_the_database(api):
    (api / "settings.json").write_text(json.dumps({"portfolio": [{"symbol": "ETEL", "qty": 3, "price": 40},
                                                                 {"symbol": "ETEL", "qty": 1, "price": 44}], "level": "rookie"}))
    a = main.Api()
    s = a.get_settings()
    assert s["portfolio"] == [{"symbol": "ETEL", "qty": 4, "price": 41}] and s["level"] == "rookie"
    assert (api / "moashir.db").exists()
    disk = json.loads((api / "settings.json").read_text())
    assert "portfolio" not in disk and "level" not in disk  # the database is now the only copy
    a.save_settings({"portfolio": [{"symbol": "COMI", "qty": 2, "price": 80}, {"symbol": "COMI", "qty": 2, "price": 90}],
                     "level": "professional"})
    s = main.Api().get_settings()
    assert s["portfolio"] == [{"symbol": "COMI", "qty": 4, "price": 85}] and s["level"] == "professional"
    a.save_settings({"level": "wizard"})  # unknown levels are ignored
    assert a.get_settings()["level"] == "professional"


def test_sharia_list_and_online_refresh():
    sharia._cache.clear()
    d = sharia.load(fetch=lambda u: (_ for _ in ()).throw(OSError("offline")))
    assert d is sharia.BUILTIN and "AMOC" in d["symbols"] and d["source_url"].startswith("https://")
    sharia._cache.clear()
    newer = {**sharia.BUILTIN, "effective": "2027-03-01", "updated": "2027-03-05", "symbols": ["COMI", "ETEL"]}
    assert sharia.load(fetch=lambda u: json.dumps(newer))["symbols"] == ["COMI", "ETEL"]
    sharia._cache.clear()
    bad = {**newer, "symbols": ["<script>"]}
    assert sharia.load(fetch=lambda u: json.dumps(bad)) is sharia.BUILTIN
    sharia._cache.clear()


def test_sharia_file_in_repo_matches_builtin():
    from pathlib import Path
    f = Path(__file__).resolve().parents[2] / "calendar" / "sharia.json"
    assert json.loads(f.read_text(encoding="utf-8")) == sharia.BUILTIN


def test_gold_funds_have_a_source():
    g = sharia.GOLD_FUNDS
    assert g["source_url"].startswith("https://") and len(g["funds"]) == 5 and all(f["name_ar"] for f in g["funds"])


def test_budget_fills_the_emergency_fund_first():
    b = engine.budget_plan({"income": 20000, "expenses": 15000, "savings": 30000, "months": 6}, "Careful")
    assert b["emergency_target"] == 90000 and b["emergency_gap"] == 60000 and b["fill_months"] == 12
    assert b["monthly_invest"] == 0 and b["free_now"] == 0


def test_budget_splits_what_is_free():
    b = engine.budget_plan({"income": 30000, "expenses": 10000, "savings": 100000, "months": 6}, None)
    assert b["profile"] == "Balanced" and not b["profile_set"]
    assert b["free_now"] == 40000 and b["split"] == {"stocks": 20000, "gold": 8000, "deposits": 12000}
    assert b["monthly_invest"] == 10000 and b["save_rate"] == 66.7


def test_budget_rejects_bad_input():
    assert engine.budget_plan({"income": 0, "expenses": 0, "savings": 0})["error"]
    with pytest.raises(ValueError):
        engine.budget_plan({"income": 10, "expenses": -1, "savings": 0})
    b = engine.budget_plan({"income": 5000, "expenses": 8000, "savings": 0, "months": 99}, "Bold")
    assert b["inputs"]["months"] == 12 and b["fill_months"] is None and b["surplus"] == -3000


def test_save_budget_and_screener_sharia_filter(api, monkeypatch):
    a = main.Api()
    r = a.save_budget({"income": 30000, "expenses": 10000, "savings": 100000, "months": 6})
    assert r["free_now"] == 40000 and a.get_settings()["budget"]["income"] == 30000
    assert a.save_budget({"income": "x"})["error"]
    rows = [{"symbol": "AMOC", "sector": "Energy"}, {"symbol": "COMI", "sector": "Finance"}]
    monkeypatch.setattr(main.fundamentals, "market", lambda: rows)
    monkeypatch.setattr(main.fundamentals, "rate", lambda r, rows: {"symbol": r["symbol"], "quality": {"level": 2, "score": 1}})
    monkeypatch.setattr(main.Api, "_technical_row", lambda self, s, f=None: {"symbol": s, "rung": 3, "quality_score": 1})
    assert [x["symbol"] for x in a.screener(2, 2, "", True)["results"]] == ["AMOC"]
    assert len(a.screener(2, 2, "", False)["results"]) == 2


def test_budget_reads_back_without_saving(api):
    a = main.Api()
    assert a.budget() == {"empty": True}
    a.save_budget({"income": 30000, "expenses": 10000, "savings": 100000, "months": 6})
    assert a.budget()["free_now"] == 40000
