"""Beedo-Trade on Android (and later iOS): the desktop app's own server (beedo_app.main.serve) runs in a background
thread and its pages show in a web view, so the engine, the checklist and the screens are exactly the desktop ones."""
import asyncio, os, socket, sys, threading, traceback
from pathlib import Path

import toga

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "engine"))  # analyze.py, fundamentals.py, metals.py, timemachine.py (copied at build time)
PORT = 8765
STARTING = """<html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;height:100vh;display:grid;place-items:center;background:linear-gradient(160deg,#22262B,#0E1013 60%,#2A1F45);color:#fff;font:16px sans-serif">
<div>{msg}</div></body></html>"""


def _engine(ctx):
    """Runs the desktop app's server; any start-up error goes to the log (logcat: python.stderr)."""
    try:
        from beedo_app import main  # after APPDATA is set: main reads it when it loads
        try:
            from beedotrade import alerts
            main.NOTIFY = alerts.notifier(ctx)  # the app's 15-minute alert check also shows phone notifications
        except Exception:
            traceback.print_exc()
        main.OPEN_URL = lambda url: _open_url(ctx, url)
        main.serve(port=PORT)
    except Exception:
        traceback.print_exc()


def _open_url(ctx, url):
    """Links open outside the app: Google Play links in the Play Store app, the rest in the phone's browser."""
    from java import jclass
    Intent, Uri = jclass("android.content.Intent"), jclass("android.net.Uri")
    store = "market://details?" + url.split("?", 1)[1] if url.startswith("https://play.google.com/store/apps/details?") else None
    for u in filter(None, (store, url)):  # no Play Store app (rare): fall back to the web page
        try:
            i = Intent(Intent.ACTION_VIEW, Uri.parse(u))
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            ctx.startActivity(i)
            return
        except Exception:
            traceback.print_exc()


def _listening():
    try:
        socket.create_connection(("127.0.0.1", PORT), timeout=0.3).close()
        return True
    except OSError:
        return False


class BeedoTrade(toga.App):
    def startup(self):
        os.environ["APPDATA"] = str(self.paths.data)  # settings.json lives in the app's private storage
        ctx = self._impl.native.getApplicationContext()
        threading.Thread(target=_engine, args=(ctx,), daemon=True).start()
        self.web = toga.WebView()
        try:  # the page keeps the last results in localStorage to show them offline
            self.web._impl.native.getSettings().setDomStorageEnabled(True)
        except Exception:
            traceback.print_exc()
        self.web.set_content("http://127.0.0.1/", STARTING.replace("{msg}", "Starting Mo'ashir Trade…"))
        self.main_window = toga.MainWindow(title=self.formal_name)
        self.main_window.content = self.web
        self.main_window.show()
        try:  # the page draws its own top bar in the icon's gradient
            self._impl.native.getSupportActionBar().hide()
        except Exception:
            traceback.print_exc()
        self.loop.create_task(self._open())  # never block the screen while the engine starts
        try:  # alerts: notification permission (Android 13+) and the daily check after the close
            from java import jclass
            worker = jclass("io.github.beedoelomda.beedotrade.AlertWorker")
            worker.askPermission(self._impl.native)
            worker.schedule(ctx)
            flag = Path(ctx.getFilesDir().getPath()) / "beedo_test_alerts"  # put there by the emulator test
            if flag.exists():
                flag.unlink()
                os.environ["BEEDO_TEST_NOTIFY"] = "1"
                worker.runNow(ctx)
        except Exception:
            traceback.print_exc()
        try:  # one small ad banner above the app's header, never over the charts (mobile/android/AdBanner.java)
            from java import jclass
            jclass("io.github.beedoelomda.beedotrade.AdBanner").show(self._impl.native)
        except Exception:
            traceback.print_exc()

    async def _open(self):
        for _ in range(150):  # up to 30 s
            if _listening():
                self.web.url = f"http://127.0.0.1:{PORT}/index.html"
                return
            await asyncio.sleep(0.2)
        self.web.set_content("http://127.0.0.1/", STARTING.replace("{msg}", "Mo'ashir Trade could not start its engine. Close the app and open it again."))


def main():
    return BeedoTrade()
