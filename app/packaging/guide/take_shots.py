"""Takes the user guide's 20 screenshots (shots/en-NN-*.png, shots/ar-NN-*.png) and the 8 Google Play phone
screenshots (mobile/play/store/[ar-]phone-N-*.png) from the running app, with Playwright and Microsoft Edge.

  1. Start the app with a test profile (watchlist, portfolio, risk profile filled in):
       $env:APPDATA="<test folder>"; uv run python -m beedo_app.main --serve
  2. uv run --no-project --with playwright python packaging/guide/take_shots.py [guide|play|all]

Guide shots: 1280x680 window at 1.5x (1920x1020). Play shots: 360x640 at 3x (1080x1920), dark theme.
Live data, so the numbers change daily."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
GUIDE, PLAY = HERE / "shots", HERE.parents[2] / "mobile" / "play" / "store"
URL = "http://127.0.0.1:8765/index.html"
WHAT = sys.argv[1] if len(sys.argv) > 1 else "all"


def open_(page, hash_, wait=None, extra=2500, timeout=120000):
    page.goto("about:blank")
    page.goto(f"{URL}#{hash_}&noalerts")
    if wait:
        page.wait_for_selector(wait, timeout=timeout)
    page.wait_for_timeout(extra)
    # close the search suggestions (the box has focus at start) so they don't cover the page
    page.evaluate("document.activeElement && document.activeElement.blur(); document.querySelectorAll('.sug, #symbolSug, #addSymSug').forEach(e => e.classList.add('hidden'))")
    page.wait_for_timeout(300)


def to(page, sel, gap=8):
    """Scroll the page (main scrolls, not the window) so sel starts at the top."""
    page.locator(sel).first.evaluate("(e, g) => { const m = document.querySelector('main'); m.scrollTop += e.getBoundingClientRect().top - m.getBoundingClientRect().top - g; }", gap)
    page.wait_for_timeout(600)


def guide(b, lang):
    ctx = b.new_context(viewport={"width": 1280, "height": 680}, device_scale_factor=1.5, color_scheme="dark")
    page = ctx.new_page()
    L = f"theme=dark&lang={lang}"
    shot = lambda name: (page.screenshot(path=str(GUIDE / f"{lang}-{name}.png")), print("saved", lang, name))

    open_(page, f"p=home&{L}", "#page-home.active", extra=7000); shot("01-home")
    open_(page, f"a=COMI&{L}", "#result:not(.hidden)", extra=4000); shot("02-analyze")
    open_(page, f"p=watchlist&scan&{L}", "#wTable tbody tr td .badge", extra=3000); shot("03-watchlist")
    open_(page, f"p=portfolio&{L}", "#pTotals .stat", extra=3000); shot("04-portfolio-budget")
    open_(page, f"p=metals&{L}", "#metalsGrid .metal-big", extra=3000); shot("05-gold-silver")
    open_(page, f"p=calendar&{L}", "#calList .cal-item", extra=2000); shot("06-calendar")
    open_(page, f"p=news&{L}", "#newsList > *", extra=4000); shot("07-news")
    open_(page, f"p=screener&{L}", "#sTabs", extra=1500)
    page.check("#fSharia"); page.click("#runScreener")
    page.wait_for_selector("#sSummary:not(:empty)", timeout=240000); page.wait_for_timeout(1500); shot("08-screener-sharia")
    open_(page, f"p=portfolio&{L}", "#pTotals .stat", extra=1500)
    page.locator("#rulesCard").evaluate("e => e.scrollIntoView({block: 'start'})"); page.wait_for_timeout(800); shot("09-risk-profile")
    open_(page, f"a=EAST&theme=light&lang={lang}", "#result:not(.hidden)", extra=4000); shot("10-light-mode")
    ctx.close()


def play(b, lang):
    ctx = b.new_context(viewport={"width": 360, "height": 640}, device_scale_factor=3, color_scheme="dark", is_mobile=True, has_touch=True)
    page = ctx.new_page()
    L, pre = f"theme=dark&lang={lang}", ("ar-" if lang == "ar" else "")
    shot = lambda name: (page.screenshot(path=str(PLAY / f"{pre}phone-{name}.png")), print("saved", pre + "phone", name))
    open_(page, f"a=COMI&{L}", "#result:not(.hidden)", extra=4000); to(page, ".card.hero"); shot("1-analyze-COMI")
    open_(page, f"a=ETEL&{L}", "#result:not(.hidden)", extra=4000); to(page, ".card.hero"); shot("2-analyze-ETEL")
    open_(page, f"p=watchlist&scan&{L}", "#wTable tbody tr td .badge", extra=3000); to(page, "#wTable"); shot("3-watchlist")
    open_(page, f"p=metals&{L}", "#metalsGrid .metal-big", extra=3000); shot("4-gold-silver")
    ctx.close()


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for lang in ("en", "ar"):
        if WHAT in ("guide", "all"):
            guide(b, lang)
        if WHAT in ("play", "all"):
            play(b, lang)
    b.close()
