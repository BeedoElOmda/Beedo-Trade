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
    Rows without a code, or with a quantity of 0 or less or a negative price, are dropped."""
    out = {}
    for h in items or []:
        try:
            sym, qty, price = str(h["symbol"]).strip().upper(), float(h["qty"]), float(h["price"])
        except (KeyError, TypeError, ValueError):
            continue
        if not sym or qty <= 0 or price < 0:
            continue
        if sym in out:
            o = out[sym]
            total = o["qty"] + qty
            o["price"] = round((o["qty"] * o["price"] + qty * price) / total, 2)
            o["qty"] = total
        else:
            out[sym] = {"symbol": sym, "qty": qty, "price": price}
    return list(out.values())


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
        return c

    def holdings(self):
        with _lock, closing(self._db()) as c:
            return [{"symbol": s, "qty": q, "price": p}
                    for s, q, p in c.execute("SELECT symbol, qty, price FROM holdings ORDER BY pos")]

    def set_holdings(self, items):
        rows = merge(items)
        with _lock, closing(self._db()) as c, c:  # the inner "c" commits, or rolls back on error
            c.execute("DELETE FROM holdings")
            c.executemany("INSERT INTO holdings (symbol, qty, price, pos) VALUES (?, ?, ?, ?)",
                          [(h["symbol"], h["qty"], h["price"], i) for i, h in enumerate(rows)])
        return rows

    def values(self):
        with _lock, closing(self._db()) as c:
            return {k: json.loads(v) for k, v in c.execute("SELECT key, value FROM kv") if k in KV_KEYS}

    def put(self, patch):
        items = [(k, json.dumps(v)) for k, v in (patch or {}).items() if k in KV_KEYS]
        with _lock, closing(self._db()) as c, c:
            c.executemany("INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", items)
