# Screenshots for the user guides

Both guides (`make_guide.js` for English, `make_guide_ar.js` for Arabic) look in this folder for these PNG files.
A missing file shows as a dashed box with its name, so a guide still builds without them.

Take them with `take_shots.py` (it also makes the Google Play phone shots in mobile/play/store): start the app in developer mode with a test profile (watchlist, portfolio, risk profile), then `uv run --no-project --with playwright python packaging/guide/take_shots.py guide` (or `play`, or `all`). Window 1280 x 680 at 1.5x, dark theme.

| English | Arabic | What it shows |
|---|---|---|
| en-01-home.png | ar-01-home.png | Home at the Rookie level: next steps, watchlist, budget, portfolio |
| en-02-analyze.png | ar-02-analyze.png | Analyze after a search (for example COMI): signal, What to do, key figures, chart |
| en-03-watchlist.png | ar-03-watchlist.png | Watchlist after Scan all, with the Sharia badges |
| en-04-portfolio-budget.png | ar-04-portfolio-budget.png | Portfolio with a few holdings, and the Budget and how to invest card |
| en-05-gold-silver.png | ar-05-gold-silver.png | Gold & Silver, with the gold funds and their prices |
| en-06-calendar.png | ar-06-calendar.png | Calendar: rate decisions and debt payments with countdowns |
| en-07-news.png | ar-07-news.png | News: My stocks |
| en-08-screener-sharia.png | ar-08-screener-sharia.png | Screener with "Sharia-compliant only" ticked |
| en-09-risk-profile.png | ar-09-risk-profile.png | My trading rules: the six questions and the rules they set |
| en-10-light-mode.png | ar-10-light-mode.png | Any page in the Light theme |

Then rebuild both guides (from this folder):

    node make_guide.js shots "Moashir-Trade User Guide.docx" 4.0.0
    node make_guide_ar.js shots "Moashir-Trade User Guide (Arabic).docx" 4.0.0
    soffice --headless --convert-to pdf "Moashir-Trade User Guide.docx" "Moashir-Trade User Guide (Arabic).docx"
