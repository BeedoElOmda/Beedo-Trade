"""3.0.0 tester feedback: typos such as MCRR got into the portfolio when the EGX list didn't load the first time."""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "skills" / "beedo-trade" / "scripts"), str(ROOT / "app")]
import fundamentals
from beedo_app.main import Api


def test_code_check_retries_before_accepting_unchecked(monkeypatch):
    calls = []
    def flaky():
        calls.append(1)
        if len(calls) == 1:
            raise TimeoutError("slow phone network")
        return [{"symbol": "MCRO", "name": "Macro Group"}, {"symbol": "COMI", "name": "CIB"}]
    monkeypatch.setattr(fundamentals, "market", flaky)
    r = Api.check_code(None, "MCRR")
    assert r["ok"] is False and r["suggest"] == ["MCRO"] and len(calls) == 2


def test_code_check_still_works_offline(monkeypatch):
    def down():
        raise OSError("offline")
    monkeypatch.setattr(fundamentals, "market", down)
    assert Api.check_code(None, "COMI") == {"ok": True, "symbol": "COMI", "unchecked": True}
