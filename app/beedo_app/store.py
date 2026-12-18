"""3.0: a small database on the device (SQLite, built into Python on Windows, Mac and Android).

It keeps what you own (one row per stock code, so the same stock can't be saved twice), your investor
level (the dashboard you see) and your budget. Nothing in it leaves the device.
"""
import json, sqlite3, threading
from contextlib import closing
from pathlib import Path

KV_KEYS = ("level", "budget")  # settings kept in the database rather than settings.json
LEVELS = ("rookie", "intermediate", "advanced", "professional")
_lock = threading.Lock()


def merge(items):
    """One holding per code: quantities added, the price becomes the weighted average (2 decimals).
    Rows without a code, or with a quantity of 0 or less or a negative price, are dropped.
    3.2: side "short" marks a short sale (price = the price sold at); a code is either owned or sold short, so a row
    whose side differs from the code's first row is dropped."""
    out = {}
    for h in items or []:
        try:
            sym, qty, price = str(h["symbol"]).strip().upper(), float(h["qty"]), float(h["price"])
            side = "short" if h.get("side") == "short" else "long"
        except (KeyError, TypeError, ValueError):
            continue
        if not sym or qty <= 0 or price < 0:
            continue
        if sym in out:
            o = out[sym]
            if o.get("side", "long") != side:
                continue
            total = o["qty"] + qty
            o["price"] = round((o["qty"] * o["price"] + qty * price) / total, 2)
            o["qty"] = total
        else:
            out[sym] = {"symbol": sym, "qty": qty, "price": price, **({"side": "short"} if side == "short" else {}),
                        **{k: h[k] for k in EXTRA if h.get(k) is not None}}
    return list(out.values())


EXTRA = ("date", "low", "stop", "target", "trail_pct")  # 4.0: kept per holding (short date, trailing low, plan levels)


class Store:
    def __init__(self, path):
        self.path = Path(path)

    def exists(self):
        return self.path.exists()

    def _db(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        c = sqlite3.connect(self.path, timeout=10)
        c.execute("CREATE TABLE IF NOT EXISTS holdings (symbol TEXT PRIMARY KEY, qty REAL NOT NULL CHECK (qty > 0),"
                  " price REAL NOT NULL CHECK (price >= 0), pos INTEGER NOT NULL)")
        c.execute("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)")
        if "side" not in [r[1] for r in c.execute("PRAGMA table_info(holdings)")]:  # 3.2: databases from 3.0 and 3.1
            c.execute("ALTER TABLE holdings ADD COLUMN side TEXT NOT NULL DEFAULT 'long'")
        if "extra" not in [r[1] for r in c.execute("PRAGMA table_info(holdings)")]:  # 4.0: databases from 3.x
            c.execute("ALTER TABLE holdings ADD COLUMN extra TEXT NOT NULL DEFAULT '{}'")
        return c

    def holdings(self):
        with _lock, closing(self._db()) as c:
            return [{"symbol": s, "qty": q, "price": p, **({"side": "short"} if d == "short" else {}), **json.loads(x or "{}")}
                    for s, q, p, d, x in c.execute("SELECT symbol, qty, price, side, extra FROM holdings ORDER BY pos")]

    def set_holdings(self, items):
        rows = merge(items)
        with _lock, closing(self._db()) as c, c:  # the inner "c" commits, or rolls back on error
            c.execute("DELETE FROM holdings")
            c.executemany("INSERT INTO holdings (symbol, qty, price, pos, side, extra) VALUES (?, ?, ?, ?, ?, ?)",
                          [(h["symbol"], h["qty"], h["price"], i, h.get("side", "long"), json.dumps({k: h[k] for k in EXTRA if k in h}))
                           for i, h in enumerate(rows)])
        return rows

    def values(self):
        with _lock, closing(self._db()) as c:
            return {k: json.loads(v) for k, v in c.execute("SELECT key, value FROM kv") if k in KV_KEYS}

    def put(self, patch):
        items = [(k, json.dumps(v)) for k, v in (patch or {}).items() if k in KV_KEYS]
        with _lock, closing(self._db()) as c, c:
            c.executemany("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", items)
