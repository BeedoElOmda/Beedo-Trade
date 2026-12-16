"""3.1: alerts as Windows and Mac system notifications (main.NOTIFY on the desktop; the phone has its own).
No extra libraries: Windows uses its toast notifications through PowerShell, the Mac uses osascript. The text goes in
through an environment variable or an argument, never pasted into the script, so a stock name can't break it."""
import ctypes, os, subprocess, sys

APP_ID = "BeedoElOmda.MoashirTrade"  # the installer gives the Start menu shortcut this ID (packaging/installer.iss)
PS_ID = "{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\\WindowsPowerShell\\v1.0\\powershell.exe"  # portable copy: no shortcut
TOAST = r"""
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime]
$e = [Security.SecurityElement]
$x = New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml("<toast><visual><binding template='ToastGeneric'><text>$($e::Escape($env:MT_TITLE))</text><text>$($e::Escape($env:MT_BODY))</text></binding></visual></toast>")
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($env:MT_APP).Show([Windows.UI.Notifications.ToastNotification]::new($x))
"""


def windows_app_id(portable):
    """Ties this process to the installed shortcut, so its notifications carry the app's name and icon."""
    if portable:
        return PS_ID
    try:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_ID)
    except Exception:
        return PS_ID
    return APP_ID


def notifier(portable=False):
    """main.NOTIFY for Windows or macOS: one system notification per alert. Never raises: an alert must not crash the app."""
    app = windows_app_id(portable) if sys.platform == "win32" else None

    def notify(hit):
        title, body = f"Mo'ashir Trade: {hit.get('symbol', '')}".rstrip(": "), str(hit.get("text", ""))
        try:
            if sys.platform == "win32":
                subprocess.Popen(["powershell", "-NoProfile", "-NonInteractive", "-Command", TOAST],
                                 env={**os.environ, "MT_TITLE": title, "MT_BODY": body, "MT_APP": app},
                                 creationflags=0x08000000)  # CREATE_NO_WINDOW: no console flashes up
            elif sys.platform == "darwin":
                subprocess.Popen(["osascript", "-e", "on run argv", "-e", "display notification (item 2 of argv) with title (item 1 of argv)",
                                  "-e", "end run", title, body])
        except Exception:
            pass
    return notify
