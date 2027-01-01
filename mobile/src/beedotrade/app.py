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


def _engine(app, ctx):
    """Runs the desktop app's server; any start-up error goes to the log (logcat: python.stderr)."""
    try:
        from beedo_app import main  # after APPDATA is set: main reads it when it loads
        try:
            from beedotrade import alerts
            main.NOTIFY = alerts.notifier(ctx)  # the app's 15-minute alert check also shows phone notifications
            main.WIDGET = alerts.widget(ctx)  # 3.2: and fills the Home screen widget
        except Exception:
            traceback.print_exc()
        main.OPEN_URL = lambda url: _open_url(ctx, url)
        main.PICK_FILE = lambda: _pick_file(app, ctx)  # 3.1: Import CSV, Save to Excel and Save as PDF on the phone
        main.SAVE_FILE = lambda name, data: _save_file(app, ctx, name, data)
        main.PRINT = lambda: _on_ui(lambda: _print(app))
        main.SHARE = lambda name, data, text: _share_image(app, ctx, name, data, text)  # 4.0: share a chart picture
        from java import jclass  # 3.2: ad-consent "Privacy choices" and Play's rating box (mobile/android/*.java)
        ads, review = jclass("io.github.beedoelomda.beedotrade.AdBanner"), jclass("io.github.beedoelomda.beedotrade.Review")
        main.PRIVACY = (lambda: ads.privacyNeeded(app._impl.native), lambda: ads.showPrivacy(app._impl.native))
        shell = jclass("io.github.beedoelomda.beedotrade.Shell")  # 4.0.1: asked when an alert is set, not at the first start
        main.NOTIFY_STATE = (lambda: shell.notificationsOn(ctx), lambda: shell.askNotifications(app._impl.native))
        main.RATE = lambda: review.ask(app._impl.native)
        main.serve(port=PORT)
    except Exception:
        traceback.print_exc()


def _on_ui(fn):
    """Runs fn on Android's main thread (only it may open screens) and waits for its result. Called from the server thread."""
    from java import dynamic_proxy, jclass
    done, box = threading.Event(), {}

    class Run(dynamic_proxy(jclass("java.lang.Runnable"))):
        def run(self):
            try:
                box["v"] = fn()
            except Exception as e:
                traceback.print_exc()
                box["e"] = e
            finally:
                done.set()
    jclass("android.os.Handler")(jclass("android.os.Looper").getMainLooper()).post(Run())
    done.wait(60)
    if "e" in box:
        raise box["e"]
    return box.get("v")


def _ask(app, intent):
    """Opens an Android screen (file picker, "save to") and waits until the user picks or cancels. Returns the chosen
    file's address, or None. Toga's intent_result does the asking; it runs on the app's main loop."""
    done, box = threading.Event(), {}

    def start():
        task = app.loop.create_task(app._impl.intent_result(intent))
        task.add_done_callback(lambda t: (box.update(r=None if t.exception() else t.result()), done.set()))
    _on_ui(start)
    done.wait(600)  # the user may browse folders for a while
    r = box.get("r") or {}
    data = r.get("resultData")
    return data.getData() if r.get("resultCode") == -1 and data is not None else None  # -1 = Activity.RESULT_OK


def _pick_file(app, ctx):
    """main.PICK_FILE: Android's file picker. Returns (file name, bytes) or None."""
    from java import jarray, jbyte, jclass
    Intent = jclass("android.content.Intent")
    i = Intent(Intent.ACTION_OPEN_DOCUMENT)
    i.addCategory(Intent.CATEGORY_OPENABLE)
    i.setType("*/*")  # a CSV's type differs from phone to phone (text/csv, text/comma-separated-values, ...)
    uri = _ask(app, i)
    if uri is None:
        return None
    res, name = ctx.getContentResolver(), "import.csv"
    c = res.query(uri, None, None, None, None)
    if c is not None:
        try:
            k = c.getColumnIndex("_display_name")  # OpenableColumns.DISPLAY_NAME
            if c.moveToFirst() and k >= 0:
                name = c.getString(k) or name
        finally:
            c.close()
    stream, buf, out = res.openInputStream(uri), jarray(jbyte)(65536), bytearray()
    try:
        while len(out) < 20_000_000:  # a price history is far smaller; never fill the phone's memory
            n = stream.read(buf)
            if n < 0:
                break
            out += bytes(buf)[:n]
    finally:
        stream.close()
    return name, bytes(out)


def _save_file(app, ctx, name, data):
    """main.SAVE_FILE: Android's "save to" screen (Downloads, Drive, ...). Returns the file name, or None if cancelled."""
    from java import jclass
    Intent = jclass("android.content.Intent")
    i = Intent(Intent.ACTION_CREATE_DOCUMENT)
    i.addCategory(Intent.CATEGORY_OPENABLE)
    i.setType("application/json" if name.endswith(".json") else "image/png" if name.endswith(".png") else "text/csv")  # 3.2: backup JSON; 4.0: chart picture
    i.putExtra(Intent.EXTRA_TITLE, name)
    uri = _ask(app, i)
    if uri is None:
        return None
    out = ctx.getContentResolver().openOutputStream(uri)
    try:
        out.write(data)
    finally:
        out.close()
    return name


def _share_image(app, ctx, name, data, text):
    """main.SHARE (4.0): puts the picture in Pictures/Moashir Trade (Android 10+, no permission needed) and opens the
    share sheet. Older phones get the "save to" screen instead."""
    from java import cast, jclass
    if jclass("android.os.Build$VERSION").SDK_INT < 29:
        return _save_file(app, ctx, name, data)
    Intent, Media = jclass("android.content.Intent"), jclass("android.provider.MediaStore$Images$Media")
    v = jclass("android.content.ContentValues")()
    v.put("_display_name", name)
    v.put("mime_type", "image/png")
    v.put("relative_path", "Pictures/Moashir Trade")
    res = ctx.getContentResolver()
    uri = res.insert(Media.EXTERNAL_CONTENT_URI, v)
    out = res.openOutputStream(uri)
    try:
        out.write(data)
    finally:
        out.close()
    i = Intent(Intent.ACTION_SEND)
    i.setType("image/png")
    i.putExtra(Intent.EXTRA_STREAM, cast(jclass("android.os.Parcelable"), uri))  # pick putExtra's Parcelable overload
    i.putExtra(Intent.EXTRA_TEXT, text)
    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    chooser = Intent.createChooser(i, "Share")
    chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    ctx.startActivity(chooser)
    return name


def _print(app):
    """main.PRINT: Android's print screen for the page on show; "Save as PDF" is one of its printers."""
    from java import jclass
    pm = app._impl.native.getSystemService(jclass("android.content.Context").PRINT_SERVICE)
    pm.print("Mo'ashir Trade", app.web._impl.native.createPrintDocumentAdapter("Mo'ashir Trade"), None)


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
        threading.Thread(target=_engine, args=(self, ctx), daemon=True).start()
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
        try:  # 4.0.1: Android's Back button and the status bar colour (mobile/android/Shell.java)
            from java import jclass
            jclass("io.github.beedoelomda.beedotrade.Shell").install(self._impl.native, self.web._impl.native)
        except Exception:
            traceback.print_exc()
        try:  # alerts: the daily check after the close
            from java import jclass
            worker = jclass("io.github.beedoelomda.beedotrade.AlertWorker")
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
