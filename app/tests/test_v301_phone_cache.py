"""3.0.0 on Android: the update installed, but the web view kept showing 2.x pages. Files unpacked on the phone all
date from 1980, so the server answered "304 not modified" to the cached copy."""
import socket, sys, threading, time, urllib.request
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "skills" / "beedo-trade" / "scripts"), str(ROOT / "app")]
from beedo_app import main


def test_pages_are_never_served_from_an_old_cache():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]
    threading.Thread(target=main.serve, kwargs={"port": port}, daemon=True).start()
    for _ in range(50):
        try:
            socket.create_connection(("127.0.0.1", port), timeout=0.2).close(); break
        except OSError:
            time.sleep(0.1)
    req = urllib.request.Request(f"http://127.0.0.1:{port}/index.html",
                                 headers={"If-Modified-Since": "Fri, 01 Feb 2030 00:00:00 GMT"})
    with urllib.request.urlopen(req) as r:  # a 304 would raise here
        assert r.status == 200 and r.headers["Cache-Control"] == "no-store" and b"<html" in r.read().lower()
