// Builds "Moashir-Trade User Guide.docx" (English). Usage: node make_guide.js <shots-dir> <out.docx> <version>
// The Arabic guide is make_guide_ar.js. Screenshots: shots/en-NN-<page>.png and shots/ar-NN-<page>.png (see shots/README.md).
const fs = require('fs'), path = require('path');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, HeadingLevel, LevelFormat,
  BorderStyle, AlignmentType, PageBreak, Footer, PageNumber, VerticalAlign, ImageRun, TableOfContents } = require('docx');

const [SHOTS, OUT, VERSION] = process.argv.slice(2);
const FONT = 'Arial', MONO = 'Consolas', NAVY = '1F3A5F', TEAL = '117A8B', GREEN = '1E8449', AMBER = 'B9770E', RED = 'C0392B', GREY = '595959';
const W = 9026;

const run = (text, o = {}) => new TextRun({ text, ...o });
const P = (c, o = {}) => new Paragraph({ spacing: { after: 120 }, ...o, children: typeof c === 'string' ? [run(c)] : c });
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [run(t)] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(t)] });
const bullet = (c) => new Paragraph({ numbering: { reference: 'bul', level: 0 }, spacing: { after: 60 }, children: typeof c === 'string' ? [run(c)] : c });
const num = (c, ref = 'num') => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 80 }, children: typeof c === 'string' ? [run(c)] : c });
const numR = (ref, c) => num(c, ref);
const b = (t) => run(t, { bold: true });
const ui = (t) => run(t, { bold: true, color: TEAL });
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const noB = { top: none, bottom: none, left: none, right: none };
const line = (c = 'D0D7DE') => ({ style: BorderStyle.SINGLE, size: 4, color: c });
const box = (c) => ({ top: line(c), bottom: line(c), left: line(c), right: line(c) });
const gap = (n = 160) => new Paragraph({ spacing: { after: n }, children: [] });

function cell(children, w, o = {}) {
  return new TableCell({ width: { size: w, type: WidthType.DXA }, borders: o.borders || box('D0D7DE'),
    shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined,
    margins: o.margins || { top: 100, bottom: 100, left: 140, right: 140 }, verticalAlign: o.valign || VerticalAlign.TOP,
    children: Array.isArray(children) ? children : [children] });
}
const table = (widths, rows) => new Table({ width: { size: widths.reduce((a, c) => a + c, 0), type: WidthType.DXA }, columnWidths: widths,
  rows: rows.map((r, i) => new TableRow({ children: r, tableHeader: i === 0 })) });
function dataTable(widths, header, rows, rowFill) {
  const hdr = header.map((h, i) => cell(P([run(h, { bold: true, color: 'FFFFFF', size: 20 })], { spacing: { after: 0 } }), widths[i], { fill: NAVY }));
  return table(widths, [hdr, ...rows.map((r, ri) => r.map((c, i) => cell(typeof c === 'string' ? P([run(c, { size: 20 })], { spacing: { after: 0 } }) : c,
    widths[i], { fill: (rowFill && rowFill(ri)) || (ri % 2 ? 'F6F8FA' : undefined) })))]);
}
function callout(kind, title, text) {
  const k = { tip: [GREEN, 'E9F7EF', 'TIP'], note: [TEAL, 'E8F6F8', 'NOTE'], warn: [AMBER, 'FEF5E7', 'IMPORTANT'] }[kind];
  return table([W], [[cell([P([run(`${k[2]}  `, { bold: true, color: k[0], size: 18 }), run(title, { bold: true, size: 21 })], { spacing: { after: 60 } }),
    P(typeof text === 'string' ? [run(text, { size: 20 })] : text, { spacing: { after: 0 } })], W,
    { fill: k[1], borders: { top: none, bottom: none, right: none, left: { style: BorderStyle.SINGLE, size: 24, color: k[0] } } })]]);
}
// Screenshots are named <lang>-NN-<page>.png (for example en-01-home.png) and taken from the installed app.
// A missing one leaves a marked box with its file name, so the guide still builds and shows what goes where.
function shot(name, caption, widthPx = 600) {
  const file = path.join(SHOTS, `${name}.png`);
  if (!fs.existsSync(file)) {
    return [table([W], [[cell([P([run(`Screenshot: ${name}.png`, { bold: true, color: GREY, size: 22 })], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }),
      P([run(caption, { italics: true, size: 18, color: GREY })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })], W,
      { fill: 'F6F8FA', borders: { top: { style: BorderStyle.DASHED, size: 8, color: 'A0A8B0' }, bottom: { style: BorderStyle.DASHED, size: 8, color: 'A0A8B0' },
        left: { style: BorderStyle.DASHED, size: 8, color: 'A0A8B0' }, right: { style: BorderStyle.DASHED, size: 8, color: 'A0A8B0' } }, margins: { top: 900, bottom: 900, left: 300, right: 300 } })]]), gap(200)];
  }
  const buf = fs.readFileSync(file);
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20); // PNG header
  const width = w < 700 ? Math.min(320, widthPx) : widthPx, height = Math.round(width * h / w);  // a phone shot is drawn narrower
  const scale = height > 760 ? 760 / height : 1;  // keep a tall phone shot on one page
  return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 60 }, children: [new ImageRun({ type: 'png', data: buf,
      transformation: { width: Math.round(width * scale), height: Math.round(height * scale) }, altText: { title: caption, description: caption, name } })] }),
    P([run(caption, { italics: true, size: 18, color: GREY })], { alignment: AlignmentType.CENTER, spacing: { after: 200 } })];
}
function stepCard(n, title, body) {
  return table([800, W - 800], [[
    cell(P([run(String(n), { bold: true, size: 36, color: 'FFFFFF' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }), 800, { fill: TEAL, borders: noB, valign: VerticalAlign.CENTER }),
    cell([P([run(title, { bold: true, size: 23, color: NAVY })], { spacing: { after: 40 } }), ...(Array.isArray(body) ? body : [P(body, { spacing: { after: 0 } })])],
      W - 800, { fill: 'F6F8FA', borders: noB })]]);
}
const steps = (...cards) => cards.flatMap((c, i) => [stepCard(i + 1, c[0], c[1]), gap(80)]);

// ---------- content ----------
const cover = [
  gap(1500),
  table([W], [[cell([
    P([run("MO'ASHIR TRADE", { bold: true, size: 64, color: 'FFFFFF' })], { alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
    P([run('for Windows and Mac', { size: 32, color: 'D6EAF8' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })],
    W, { fill: NAVY, borders: noB, margins: { top: 560, bottom: 560, left: 300, right: 300 } })]]),
  table([W], [[cell(P([run('User Guide', { bold: true, size: 26, color: 'FFFFFF' })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } }),
    W, { fill: TEAL, borders: noB, margins: { top: 160, bottom: 160, left: 200, right: 200 } })]]),
  gap(500),
  P([run('Analyse Egyptian Exchange stocks with technical and fundamental analysis: one signal, clear actions, and the evidence behind them.', { size: 24, color: GREY })], { alignment: AlignmentType.CENTER }),
  gap(1300),
  P([run(`Version ${VERSION}  \u2022  December 2026`, { size: 20, color: GREY })], { alignment: AlignmentType.CENTER }),
  new Paragraph({ children: [new PageBreak()] }),
  P([run('Contents', { bold: true, size: 32, color: NAVY })]),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
];

const welcome = [
  h1('1. Welcome'),
  P('Mo\'ashir Trade is a Windows program that applies technical analysis to Egyptian Exchange (EGX) stocks. You type a stock code, and it shows:'),
  bullet([b('One signal'), run(' on the method ladder, from Confirm Sell to Confirm Buy')]),
  bullet([b('What to do'), run(' if you hold cash, and if you already own the stock')]),
  bullet([b('An interactive chart'), run(' with the moving averages, support and resistance lines, swing points, volume and RSI')]),
  bullet([b('Technical and fundamental analysis'), run(': 11 chart indicators, MACD and the company\u2019s fundamentals, with the evidence for every indicator')]),
  bullet([b('A trade plan'), run(' sized to your cash and risk')]),
  bullet([b('A watchlist'), run(' that scans all your stocks at once')]),
  bullet([b('A time machine'), run(' that shows how often the trade plan would reach its target before its stop')]),
  bullet([b('My trading rules and an example plan'), run(': six questions set your position sizes, and the app shows how an amount could be split under those rules')]),
  bullet([b('A dividends list'), run(' with the cash dividends and bonus shares of the last five years, and when the next payout usually comes')]),
  bullet([b('Your own moving averages, MACD and market health'), run(': choose the three averages behind the chart and the signals, add MACD, zoom from 5 days to 2 years, and see at a glance whether the whole market is healthy')]),
  bullet([b('A Home dashboard for your level'), run(' (Rookie, Intermediate, Advanced or Professional) with your watchlist, a budget planner with a how-to-invest guide, Sharia-compliant badges, gold funds with their prices, a market calendar and news on your own stocks')]),
  h2('What you need'),
  dataTable([3000, 6026], ['Requirement', 'Details'], [
    ['Windows 10 or 11 (64-bit)', 'Any recent Windows PC.'],
    ['Internet connection', 'To download daily prices. Each analysis takes a few seconds.'],
    ['Microsoft Edge WebView2', 'Built into Windows 11 and most Windows 10 PCs. Setup tells you if it is missing.'],
  ]),
  gap(),
  callout('warn', 'Not investment advice', 'Mo\'ashir Trade is a learning and decision-support tool. It never places orders, and free price data can be delayed. Always check the live price and the day\u2019s EGX disclosures before trading.'),
  h2('What\u2019s new in 4.0'),
  bullet([b('Easier to start: '), run('a new install opens a short welcome tour: what a signal is, Rookie or Pro, which alerts you want, and your first stocks. The risk questions come one at a time, and '), ui('Try sample data'), run(' on an empty Portfolio lets you try everything first (one tap clears it). A bar shows how fresh the prices are, or that you are offline.')]),
  bullet([b('A Settings page: '), run('theme, language, text size, colour-blind colours, digits, notifications, automatic price updates and backup are on one Settings page (side menu, or More > Settings on the phone). About now shows only what\u2019s new in this version.')]),
  bullet([b('Tidier pages: '), run('the Screener\u2019s tools sit in tabs (Find stocks, Compare, Industries, Dividends), and the Calendar shows All, CBE, US Fed or Egypt debt.')]),
  bullet([b('Find stocks by name: '), run('type a code or a company name, in Arabic or English, with your recent searches.')]),
  bullet([b('Several watchlists: '), run('make, rename and delete lists and sort them by signal, change or score. On the phone, swipe a row to remove it (with Undo) or to set an alert.')]),
  bullet([b('Clearer signals on Analyze: '), run('a plain-words reason for the signal, a (?) guide to the signal ladder, tap a term such as RSI or support to learn it, and the signal\u2019s track record on that stock over the last year (Back-test card). The technical numbers are folded under More details.')]),
  bullet([b('Plan this trade: '), run('under the trade plan, add the trade to your Portfolio or to a practice portfolio with pretend money. The practice portfolio follows its stop and target.')]),
  bullet([b('Share, live page and full screen: '), ui('Share'), run(' makes a picture of the chart, signal and plan; '), ui('Live price'), run(' opens the stock on the EGX website; the chart shows the price under your pointer and has a full-screen button.')]),
  bullet([b('Alerts your way: '), run('in Settings choose what notifies you (daily summary after the close, signals, prices) and quiet hours. In the alert form, '), ui('Support / resistance'), run(' fills the prices for you. A target or stop that is reached becomes an alert.')]),
  bullet([b('Short selling tools: '), run('a collateral gauge, a trailing stop, warnings for sharp jumps and the daily limit, dividends due while short, the cost so far with the break-even price (enter your broker\u2019s fee and margin interest under the Portfolio form), and how much EGX30 ETF to short to hedge what you own. Not at the Rookie level.')]),
  bullet([b('Also: '), run('compare stocks on one chart (Screener), estimated dividends a year per holding, a news language filter (All, Arabic, English), and '), ui('Send feedback on WhatsApp'), run(' in Settings. On the phone: a price and arrow in the Watchlist widget and a small EGX30 widget.')]),
  h2('Added in 3.2'),
  bullet([b('Short selling: '), run('a Short badge on the stocks the EGX allows to be sold short, a Screener filter, an "If you short" plan with the margin-call and forced buy-back prices, and shorts in your Portfolio. A short\u2019s loss has no ceiling, and short selling is generally not Sharia-compliant.')]),
  bullet([b('Trade journal: '), run('write down each trade and why; the Portfolio page shows your win rate, average gain and loss, and which signals worked best.')]),
  bullet([b('Compare and sector heatmap: '), run('2 to 4 stocks side by side, and every industry coloured by today\u2019s move (Screener page).')]),
  bullet([b('Backup file: '), run('save your settings and journal as a file and load it on another PC or phone (About page).')]),
  h2('Added in 3.0'),
  bullet([b('Technical and fundamental analysis: '), run('the company\u2019s fundamentals are now indicator 13 of the checklist. A Strong company adds +1 to the score and a Weak one -1 (section 4.4).')]),
  bullet([b('Automatic updates: '), run('prices update by themselves every 15 minutes while the EGX is open (Sunday to Thursday, 10:00 to 15:00 Cairo time), on the page you are viewing. Gold and silver also update on weekdays outside these hours. The side menu shows when prices were last updated, and you can switch this off on the About page.')]),
  bullet([b('Calendar reminders: '), run('press the bell on any date in the Calendar, or switch on reminders for every CBE and US Fed rate decision. The reminder comes the day before and on the day: a notification on the phone, an alert in the app on the computer.')]),
  bullet([b('Past rate decisions: '), run('the Calendar shows every CBE and US Fed decision of 2025 and 2026 (cut, hold or hike) and the rate after it, with a step chart and the source.')]),
  bullet([b('Readable dates: '), run('dates read 11 Dec 2026 instead of 2026-12-11. Indicator 13 shows Company quality on its own line under Fundamentals.')]),
  bullet([b('Design: '), run('a Today strip and Portfolio and Watchlist side by side on Home; on Analyze the signal comes first with the key numbers (score, stop, target, weekly trend, your position) and the chart sits beside What to do; up and down carry arrows as well as colours; the menu is grouped into Markets, My money and Info with the EGX open or closed status; on the phone five tabs sit at the bottom and More opens the rest.')]),
  bullet([b('New look: '), run('the graphite and violet theme and icon. Buttons, ticks, links, the selected menu item and switches are violet, links are easy to read on the dark theme, gold fund names are gold, and the light theme now covers the side menu too.')]),
  bullet([b('Home: '), run('a dashboard that changes with your level, with a Watchlist card beside Portfolio. See "Home: your dashboard and level" below.')]),
  bullet([b('Budget and how to invest: '), run('enter your income, spending and savings to see your emergency fund, what is free to invest and a split by your risk profile (section 8.10).')]),
  bullet([b('Sharia-compliant stocks: '), run('a Sharia badge on every stock in the EGX33 Shariah Index, and a filter in the Screener (section 6.5).')]),
  bullet([b('Gold funds with prices: '), run('the gold funds sold in Egypt, each with its latest unit price, the date of that price and the daily change, on the Gold & Silver page (section 7.4).')]),
  bullet([b('Calendar and News: '), run('two pages: countdowns to rate decisions and Egypt\u2019s debt repayments, and headlines on your own stocks or the market (section 7.3).')]),
  bullet([b('Analysis tailored to you: '), run('once you answer My trading rules, What to do follows your Careful, Balanced or Bold profile (section 8.6).')]),
  bullet([b('Safer portfolio: '), run('each code is checked against the EGX list, the same stock added twice becomes one holding, and holdings, level and budget are kept in a small database on your device (section 8.1).')]),
  bullet([b('Arabic: '), run('every sector and industry name, and all the new pages, show in Arabic.')]),
  bullet([b('No trial: '), run('the trial and its unlock code are gone. Mo\u2019ashir Trade works fully for everyone, on Windows, Mac and Android.')]),
  bullet([b('Phones: '), run('the Google Play app shows one small ad banner at the top, never over the charts. Windows and Mac have no ads.')]),
  h2('Home: your dashboard and level'),
  P([run('Mo\u2019ashir Trade opens on '), ui('Home'), run('. A Today strip at the top shows your portfolio\u2019s change today, the EGX30, market health and your alerts. Pick your level in the box at the top right; it changes which cards Home shows and how much they explain. Your choice is saved on the device.')]),
  ...shot('en-01-home', 'Home for a Rookie: the next steps, your watchlist, your budget and your portfolio.'),
  dataTable([2400, 6626], ['Level', 'What Home shows'], [
    ['Rookie', 'How to invest: your next steps (budget, risk questions, watchlist, first analysis, what you own), each explained, with your watchlist, your budget, your portfolio and three short lessons.'],
    ['Intermediate', 'Your portfolio, your watchlist and your budget first, then market health and the steps you have left.'],
    ['Advanced', 'Market health, your portfolio, your watchlist, the next rate decisions and your budget.'],
    ['Professional', 'Everything at a glance, plus shortcuts to the Screener, the example plan, the watchlist check and News.'],
  ]),
  gap(80),
  P([run('Every level shows a '), b('Watchlist'), run(' card beside Portfolio. Both use one table: the code, the price, today\u2019s change with an up or down arrow, and the signal. Watchlist adds how many stocks have a buy or a sell signal; Portfolio adds the value and the profit or loss. Click a stock to analyse it, and any card\u2019s button to open its page.')]),
  P([run('In '), b('How to invest'), run(', a finished step stays active and says what to do next time, such as '), ui('Rebuild watchlist'), run(' or '), ui('Update your budget'), run('.')]),
];

const install = [
  h1('2. Installing Mo\'ashir Trade'),
  ...steps(
    ['Download the installer', [P([run('Download '), b(`Moashir-Trade-Setup-${VERSION}.exe`), run(' from the Releases page of github.com/BeedoElOmda/Beedo-Trade, or use the copy you were given.')], { spacing: { after: 0 } })]],
    ['Open it', [P([run('Double-click the file. If Windows shows '), b('"Windows protected your PC"'), run(', click '), ui('More info'), run(', then '), ui('Run anyway'), run('. This appears because the app isn\u2019t code-signed; it is normal for small independent programs.')], { spacing: { after: 0 } })]],
    ['Choose who to install for', [P([run('Pick '), ui('Install for me only (recommended)'), run('. It needs no administrator password and installs into your user folder. Choose '), ui('Install for all users'), run(' only if several people use this PC: Windows will ask for administrator approval, and it installs into Program Files.')], { spacing: { after: 0 } })]],
    ['Accept the notice', [P([run('Read the notice (not investment advice, plus the MIT license), select '), ui('I accept the agreement'), run(', then '), ui('Next'), run('.')], { spacing: { after: 0 } })]],
    ['Keep the suggested folder', [P([run('Click '), ui('Next'), run('. The suggested folder already matches your choice in step 3.')], { spacing: { after: 0 } })]],
    ['Shortcuts and install', [P([run('Tick '), ui('Create a desktop shortcut'), run(' if you want one, then click '), ui('Install'), run('.')], { spacing: { after: 0 } })]],
    ['Finish', [P([run('Leave '), ui('Start Mo\'ashir Trade now'), run(' ticked and click '), ui('Finish'), run('. You can also open this guide from here.')], { spacing: { after: 0 } })]],
  ),
  callout('note', 'Error "Access is denied" (Error 5) during setup', [run('This happens when '), b('Install for me only'), run(' is combined with a folder inside C:\\Program Files, which only an administrator can write to. Setup now warns you before this can happen. Either keep the suggested folder, or start again and choose '), b('Install for all users'), run('.')]),
  gap(),
  P([run('After installing you will find '), b('Mo\'ashir Trade'), run(', '), b('Mo\'ashir Trade User Guide'), run(' and '), b('Uninstall Mo\'ashir Trade'), run(' in the Start menu. The first launch can take 10 to 20 seconds while Windows checks the new program; later launches are faster.')]),
  h2('2.1  Installing on a Mac'),
  numR('num7', [run('Download the '), b('.dmg'), run(' file for your Mac from the Releases page: '), b('arm64'), run(' for Apple Silicon Macs (M1 and later), '), b('x86_64'), run(' for Intel Macs. To check, open the Apple menu and choose About This Mac.')]),
  numR('num7', [run('Open the .dmg and drag '), b('Mo\'ashir Trade'), run(' onto the '), b('Applications'), run(' folder.')]),
  numR('num7', [run('Open Moashir Trade from Applications. The first time, macOS shows '), b('"Moashir Trade" Not Opened: Apple could not verify "Moashir Trade" is free of malware'), run('. Click '), ui('Done'), run('.')]),
  numR('num7', [run('Open '), ui('System Settings → Privacy & Security'), run(', scroll down to '), b('Security'), run(', and next to '), b('"Moashir Trade" was blocked to protect your Mac'), run(' click '), ui('Open Anyway'), run('. Enter your Mac password or use Touch ID.')]),
  numR('num7', [run('Open Moashir Trade again and click '), ui('Open Anyway'), run(' once more. From now on it opens normally. On older macOS versions, right-click the app and choose '), ui('Open'), run(' instead.')]),
  callout('note', 'Why the Mac warns about Mo\'ashir Trade', [run('macOS shows this warning for every app that Apple has not checked (notarized), which needs a paid Apple developer account. It does not mean malware was found. If '), ui('Open Anyway'), run(' does not appear, open '), b('Terminal'), run(' and run: '), b('xattr -dr com.apple.quarantine /Applications/Moashir Trade.app')]),
  gap(),
  numR('num7', [run('To uninstall, drag Moashir Trade from Applications to the Trash. Your settings are in '), b('~/Library/Application Support/BeedoTrade'), run('.')]),
];

const first = [
  h1('3. Your first analysis'),
  P([run('The left menu also shows the app’s version next to its name, and the official '), b('USD / EGP'), run(' rate with its change from the previous day.')]),
  num([run('Type an EGX code in the search box, for example '), b('COMI'), run('. Suggestions appear as you type.')]),
  num([run('Press '), ui('Enter'), run(' or click '), ui('Analyze'), run('.')]),
  num([run('Read the result. '), b('What to do'), run(' always shows the advice for both a '), ui('Cash holder'), run(' (you don’t own the stock) and a '), ui('Shareholder'), run(' (you do).')]),
  gap(),
  P([b('First start: '), run('a short card under the search box, '), ui('How to read Mo\'ashir Trade'), run(', explains the signal, the score, What to do and the risk profile in four lines. Click '), ui('Set my risk profile'), run(' to answer the questionnaire straight away (section 8.6), or '), ui('Got it'), run(' to close it. It does not come back.')]),
  callout('tip', 'Use the 4-letter EGX code', 'For example COMI (CIB), TMGH (Talaat Moustafa), SWDY (Elsewedy), ETEL (Telecom Egypt), EAST (Eastern Company), EGAL (Egypt Aluminum).'),
];

const reading = [
  h1('4. Reading the result'),
  h2('4.1  The signal and what to do'),
  ...shot('en-02-analyze', 'The Analyze page: the signal, What to do for a cash holder and a shareholder, the key numbers and the chart.'),
  P('The coloured badge is the overall signal. The bar under it is the method\u2019s signal ladder, with your stock\u2019s position lit up:'),
  dataTable([2000, 3700, 3326], ['Signal', 'Meaning', 'Typical action'], [
    ['Confirm Buy', 'Several indicators agree upward: the method\u2019s strongest signal', 'Cash holder: a full position, within your limits'],
    ['First Buy', 'The first clear signal: an uptrend is starting but isn\u2019t confirmed', 'Cash holder: start small (e.g. half)'],
    ['Alarm Buy', 'An early sign of a turn upward: watch closely', 'Get ready, don\u2019t buy yet'],
    ['Hold', 'No clear signal, or a sideways market', 'Stay as you are'],
    ['Alarm Sell', 'Early signs of a turn downward', 'Shareholder: tighten your stop'],
    ['First Sell', 'A downtrend is starting', 'Shareholder: reduce'],
    ['Confirm Sell', 'Everything agrees downward', 'Shareholder: sell'],
  ], (ri) => ['D5F5E3', 'E9F7EF', 'E8F8F5', 'F2F3F4', 'FEF5E7', 'FDEBD0', 'FADBD8'][ri]),
  gap(),
  P([run('The signal is a score: each ticked indicator adds its rung (Confirm Buy +3, First Buy +2, Alarm Buy +1, Hold 0, and the same below zero for sells), and the total sets the signal: 9 or more = Confirm Buy, 5 or more = First Buy, 2 or more = Alarm Buy, \u22121 to +1 = Hold, and the mirror for sells. The sentence next to the badge gives the score and how many indicators were counted. The four boxes show '), b('RSI'), run(', today\u2019s '), b('volume'), run(' against its 20-day average, and the nearest '), b('support'), run(' and '), b('resistance'), run('. The '), b('Combined view'), run(' at the bottom joins this signal with the company’s fundamentals rating (section 6).')]),
  P('None of these is an order. The actions describe the method; how much you buy or sell is set by your own rules (section 8.6).'),
  P([b('Tailored to you. '), run('Once you have answered the risk profile questionnaire (section 8.6), a box at the top of '), b('What to do'), run(' reads '), ui('Tailored to you as a Careful investor'), run(' (or Balanced, or Bold), and the two actions follow your rules:')]),
  bullet([run('A buy signal below the lowest one your rules use says '), b('don\u2019t buy yet'), run('. With Careful rules, a First Buy says to wait for Confirm Buy.')]),
  bullet([run('A buy you can act on adds '), b('keep it within your limits'), run(', and the box lists them: risk per trade, the most in one stock and the cash you keep aside.')]),
  bullet([run('With Careful rules, an Alarm Sell or First Sell asks the shareholder to act earlier: tighten the stop and reduce, or sell most of the position.')]),
  bullet([run('The trade plan uses your risk per trade and stops at your limit for one stock.')]),
  P('The box says plainly that the advice applies to you only and is not general advice or a recommendation for anyone else. Until you answer the questionnaire, What to do shows the general course actions, with a link to the questionnaire.'),
  h2('4.2  Key figures'),
  P('The Key figures panel shows the company’s main financial ratios from its last 12 months of reported results:'),
  dataTable([2400, 6626], ['Group', 'What it shows'], [
    ['Valuation', 'Market cap, P/E, P/B, price/sales, EV/EBITDA, earnings per share (EPS) and dividend yield'],
    ['Profitability', 'Return on equity and on assets, and gross, operating and net margins'],
    ['Financial health', 'Debt to equity, current ratio (short-term bills covered if above 1), total debt and free cash flow'],
    ['Growth & size', 'Revenue and net income over 12 months, and their yearly growth'],
    ['Price & risk', 'Performance over 1 month, 3 months, year to date and 1 year, beta, monthly volatility and average volume'],
  ]),
  gap(80),
  P([run('The bar underneath shows where today’s price sits between the 52-week low (left) and high (right). Hover over a figure for a short explanation. A dash (–) means the company hasn’t reported that figure.')]),
  h2('4.3  The chart'),
  bullet([b('Moving averages: '), run('fast (pink), mid (yellow) and slow (blue), by default MA5, MA9 and MA18, the method\u2019s own. Their crossovers give the signals: fast\u00D7mid = Alarm, fast\u00D7slow = First, mid\u00D7slow = Confirm. See 4.5 to change them.')]),
  bullet([b('Period buttons: '), ui('5D'), run(', '), ui('1M'), run(', '), ui('3M'), run(', '), ui('6M'), run(' (the default), '), ui('1Y'), run(' and '), ui('2Y'), run(' zoom the chart to that much history. Prices are daily, so 5D shows five candles.')]),
  bullet([b('S1 / S2 and R1 / R2: '), run('the nearest recent support (green) and resistance (red) levels.')]),
  bullet([b('Arrows: '), run('swing highs (red, pointing down) and swing lows (green, pointing up). The app looks for patterns such as head and shoulders, double tops or triangles on them (checklist indicators 10 and 11); use the arrows to check what it found.')]),
  bullet([b('RSI panel: '), run('with the 30, 50 and 70 lines.')]),
  bullet([b('MACD panel: '), run('MACD 12 / 26 / 9. The blue line is the 12-day average minus the 26-day average, the yellow line is its 9-day signal, and the bars show the gap between them (green above zero, red below). The blue line crossing above the yellow one is a sign of rising momentum; crossing below, of falling momentum. MACD is also indicator 12 of the checklist (see 4.4).')]),
  bullet([b('Controls: '), run('scroll the mouse wheel over the chart to zoom, drag to move back in time, and use the tick boxes above the chart to show or hide each layer.')]),
  h2('4.4  Checklist, triggers and trade plan'),
  P([b('Technical and fundamental analysis: '), run('each indicator with its reading and its rung on the ladder. Indicators 10 and 11 name any chart pattern the app found, with its neckline or triangle lines and whether the price has broken out. They are shown, not counted in the score: check them on the chart.')]),
  P([b('Choosing the indicators: '), run('each scored indicator has a tick box beside its number. Untick an indicator you don\u2019t want to use: it stays on the list with its reading, greyed out, but no longer counts in the signal, the back-test, the time machine, the Watchlist, the Screener or the alerts. Tick it again to bring it back. Because the signal is the total of the ticked indicators\u2019 rungs (see 4.1), unticking a buy indicator lowers the score and unticking a sell indicator raises it; an indicator at Hold adds nothing either way. An indicator that would change today\u2019s signal shows it on the right, for example \u201cUntick \u2192 Alarm Buy\u201d. Each tick or untick shows the signal before and after. Your choice is kept for every stock.')]),
  P([b('Indicator 13, fundamentals: '), run('the company\u2019s rating from its reported figures (section 6.1). A Strong company adds +1 to the score, a Fair one 0 and a Weak one -1; a company with too few figures is shown as not rated and doesn\u2019t count. It applies to companies only, not to gold or silver, and the back-test and time machine use the technical indicators alone, because past ratings aren\u2019t available.')]),
  P([b('Indicator 12, MACD: '), run('MACD above its signal line is a buy reading, below it a sell reading. On the same side of zero it counts as First (MACD above its signal and above zero = First Buy; below its signal and below zero = First Sell); on the other side of zero it is only an Alarm. Like every indicator, it adds its rung to the score.')]),
  P([b('What would change the signal: '), run('the next events up and down, such as "MA9 crossing above MA18 = Confirm Buy" or "a close below 126.81 = support broken".')]),
  P([b('Trade plan: '), run('enter your cash and the most you are willing to lose per trade (default 2%). It shows the entry (last close), a stop just below support, a 2R target, the number of shares, the cost and the loss if the stop is hit. Yellow notes warn when resistance is in the way. On weaker signals the plan is labelled as one to have ready, not a trade for today.')]),
  h2('4.5  Choosing your moving averages'),
  P([run('Under the MACD panel are three boxes: the fast, mid and slow moving averages. Type new numbers (whole numbers from 2 to 250, fast smaller than mid, mid smaller than slow) and click '), ui('Apply'), run('. The stock is analysed again straight away, and your choice is kept for every stock until you change it. '), ui('Default 5 / 9 / 18'), run(' puts the method\u2019s averages back. For a longer-term view, try 8, 13 and 200.')]),
  P('The three averages drive the chart lines, checklist indicator 5, the signal, the back-test and the time machine. A slow average of 200 needs at least 206 trading days of prices, so very new stocks show a message instead of a signal. The Claude skill also uses 5 / 9 / 18 unless you ask for other periods.'),
  callout('warn', 'Longer averages, fewer signals', 'With a 200-day slow average, First and Confirm signals come months apart, and the back-test and time machine cover fewer days. Short averages react faster but give more false alarms.'),
  h2('4.6  Market health'),
  P([run('The line above the analysis shows the whole Egyptian market at a glance, from TradingView\u2019s end-of-day data. It is '), b('Healthy'), run(' when the EGX30 index is above its 50- and 200-day averages and at least 60% of EGX stocks are above their own 50-day average, '), b('Weak'), run(' when the opposite holds, and '), b('Mixed'), run(' in between. It also shows the EGX30 and its change today, the share of stocks above their 50- and 200-day averages, and how many stocks rose and fell today. A short line under it explains the label: Weak describes the longer trend, so one rising day doesn\u2019t change it.')]),
  P('A buy signal in a weak market carries more risk: most stocks are falling with the index. The market line uses fixed 50- and 200-day averages, whatever averages you choose for the chart.'),
];

const watch = [
  h1('5. Watchlist'),
  ...shot('en-03-watchlist', 'The watchlist after "Scan all", strongest buy first, with Sharia badges.'),
  numR('num2', [run('Open '), ui('Watchlist'), run(' in the left menu.')]),
  numR('num2', [run('Type a code in '), ui('Add EGX code'), run(' and click '), ui('Add'), run('. Remove a stock with the \u2715 on its chip.')]),
  numR('num2', [run('Click '), ui('Scan all'), run('. Every stock is analysed and sorted by its score, from the strongest buy to the strongest sell, with the signal, the score (see 4.1), each company’s rating, its main ratios (P/E, P/B, ROE, net margin, debt/equity, EPS growth, dividend yield, market cap, year-to-date performance) and the combined view.')]),
  numR('num2', 'Click a column header to sort by it (click again to reverse). Click any row to open its full analysis.'),
  P('Your watchlist is saved automatically and shown as quick-pick buttons on the start screen.'),
];

const fund = [
  h1('6. Company fundamentals and the Screener'),
  P('The technical indicators tell you when to buy or sell. Fundamentals tell you whether the company is worth owning at all. Mo\'ashir Trade rates every company with standard rules, counts that rating as indicator 13 of the checklist, and combines it with the technical signal.'),
  h2('6.1  The company rating card'),
  P('Each figure is rated Good, Fair or Poor, and shown next to the median of similar companies (same industry where possible, otherwise the same sector or the whole market):'),
  dataTable([2500, 3300, 3226], ['Check', 'Good', 'Poor'], [
    ['P/E (valuation)', '10 or less, or well below peers', 'Over 30, far above peers, or loss-making'],
    ['P/B (price vs book)', '1.5 or less (banks: 1.0)', 'Over 5 (banks: 2.5) and above peers'],
    ['Return on equity', '15% or more', 'Under 8%'],
    ['Net profit margin', '10% or more', 'Under 3%'],
    ['Debt to equity', '0.5 or less', 'Over 1.5'],
    ['Earnings / revenue growth', '20% or more a year', 'Falling'],
    ['Dividend yield (bonus)', '4% or more', 'No penalty for paying no dividend'],
  ]),
  gap(80),
  P([b('Overall rating: '), run('Strong (70 or more out of 100), Fair (45 to 69) or Weak (under 45). Banks skip the margin and debt checks, which don’t fit how banks work. If fewer than three key figures are reported, the rating is '), b('Not enough data'), run('. This is common for smaller companies.')]),
  callout('note', 'Why growth needs 20% to count as good', 'Egypt’s high inflation lifts every company’s sales and profits in pounds. Growth below inflation means the business is shrinking in real terms, so 20% a year is the bar for "Good".'),
  gap(),
  h2('6.2  The combined view'),
  dataTable([2200, 2200, 4626], ['Company', 'Technical signal', 'Combined view'], [
    ['Strong', 'First / Confirm Buy', 'Best setup: a strong company with a buy signal'],
    ['Strong', 'Alarm Buy or Hold', 'Put it on your watchlist and wait for a buy signal'],
    ['Strong', 'Any sell', 'Wait for the chart to turn before buying'],
    ['Fair', 'First / Confirm Buy', 'Acceptable: consider a smaller position'],
    ['Weak', 'First / Confirm Buy', 'Speculative: small size, or skip it'],
    ['Weak', 'No buy signal', 'Avoid'],
  ], (ri) => ['D5F5E3', 'E8F6F8', 'FEF5E7', 'E8F6F8', 'FEF5E7', 'FADBD8'][ri]),
  h2('6.3  The Screener'),
  ...shot('en-08-screener-sharia', 'The Screener with "Sharia-compliant only" ticked, and the source of the Sharia list under the filters.'),
  numR('num5', [run('Open '), ui('Screener'), run(' in the left menu.')]),
  numR('num5', [run('Choose the '), ui('Company quality'), run(' (Strong only, or Strong or Fair), the '), ui('Technical signal'), run(' you want, and optionally a '), ui('Sector'), run('. Tick '), ui('Sharia-compliant only'), run(' to screen only the stocks in the EGX33 Shariah Index.')]),
  numR('num5', [run('Click '), ui('Run screener'), run('. It rates every EGX company, then runs the technical and fundamental analysis on the best 40. This takes 10 to 40 seconds.')]),
  numR('num5', 'The results show the same ratio columns as the Watchlist. Click a column header to sort, for example by P/E or dividend yield. Hover over a row to read its full combined view, and click it to open the full analysis.'),
  gap(80),
  P([b('Industry health: '), run('under the results, a second table rates every EGX industry from TradingView\u2019s end-of-day data: how many of its stocks are above their 50-day and 200-day averages, how many rose and fell today, and the average change. '), b('Healthy'), run(' means at least 60% are above both averages, '), b('Weak'), run(' 40% or fewer, '), b('Mixed'), run(' in between. Industries with fewer than 3 stocks get no label. The healthiest industries are at the top; it is a good place to look for stocks that the whole sector is carrying.')]),
  callout('tip', 'Use the Screener to find ideas, then check them', 'The Screener narrows about 300 stocks to a short list. Open each result, read its chart and checklist, and confirm the live price and the day’s news before acting.'),
  h2('6.4  Dividends'),
  P([run('At the bottom of the '), ui('Screener'), run(' page, click '), ui('My watchlist and portfolio'), run(', or '), ui('Whole EGX'), run(' to check every company (about 20 seconds). Use '), ui('Show'), run(' to list only cash payers, bonus-share payers, or companies that pay both.')]),
  bullet([b('Pays'), run(': cash, bonus shares, or both, over the last five calendar years.')]),
  bullet([b('Expected next (ex-dividend)'), run(': the month of the next ex-dividend date the company usually has, from its own history, and whether it pays regularly or only sometimes. To receive a dividend you must buy before the ex-dividend date: buy on or after it and the dividend goes to the seller.')]),
  bullet([b('Last cash'), run(' and '), b('Cash yield (12 m)'), run(': the last cash dividend per share and the cash paid in the past 12 months as a percentage of today\u2019s price.')]),
  bullet([b('Last bonus shares'), run(': for example 1 for every 10 means one free share for each ten you own. Past cash amounts are adjusted for later bonus shares.')]),
  P([b('Ex-dividend drop: '), run('on the ex-dividend date the price falls by about the dividend, which can open a gap down on the chart. The checklist knows the dividend dates: a gap down on an ex-dividend day that is no bigger than the dividend is shown as '), b('Ex-dividend drop, not a signal'), run(' and is not counted as a sell gap.')]),
  callout('warn', 'A pattern, not an announcement', 'Expected payouts come from history. The company\u2019s general assembly decides each dividend, and it can change or skip it. Check the EGX disclosures before you count on a payout.'),
  h2('6.5  Sharia-compliant stocks'),
  P([run('Stocks in the '), b('EGX33 Shariah Index'), run(' carry a small green '), b('Sharia'), run(' badge next to their code in the analysis, the Watchlist, the Screener, the Portfolio and Home. The Egyptian Exchange builds this index from the most active companies that pass its Sharia screening of business activity, debt and interest income. The Screener page shows where the list comes from and the date of the review in effect.')]),
  P('The index is reviewed twice a year. The list ships with the app and is refreshed online when a newer review is published, so it can change without a new version.'),
  callout('warn', 'A screening result, not a fatwa', 'Being in the index means a stock passed the index\u2019s screening on the review date. If Sharia compliance matters to you, check with a scholar or your bank\u2019s Sharia board, and check the latest review.'),
];


const metalsSec = [
  h1('7. Gold & Silver'),
  P('The Gold & Silver page shows today’s international prices in Egyptian pounds, and lets you run the technical analysis on each metal, exactly as for a stock (a metal has no company fundamentals).'),
  ...shot('en-05-gold-silver', 'The Gold & Silver page: gold and silver per gram in EGP, the dollar rate, and the gold funds with their latest prices.'),
  dataTable([2600, 6426], ['Card', 'What it shows'], [
    ['Gold', 'Price per gram for 24k, 21k and 18k in EGP, per ounce in USD and EGP, today’s change, 1-year performance and 52-week range'],
    ['Silver', 'Price per gram (999 silver) in EGP, per ounce, today’s change, 1-year performance and 52-week range'],
    ['Market', 'The official US dollar rate in EGP, and the gold/silver ratio'],
  ]),
  gap(80),
  callout('warn', 'International price, not the shop price', 'Prices come from the international gold and silver markets (Yahoo Finance), converted at the official dollar rate. Egyptian shops add a local premium and workmanship fees, so the 21k price at a jeweller is usually higher.'),
  gap(),
  h2('7.1  Analyse gold or silver'),
  numR('num6', [run('Click '), ui('Analyze'), run(' on the Gold or Silver card, or type '), b('GOLD'), run(' or '), b('SILVER'), run(' in the search box.')]),
  numR('num6', 'You get the same signal, chart, checklist and trade plan as for a stock, on the price in EGP per gram (24k gold, 999 silver).'),
  numR('num6', [run('The trade plan counts '), b('grams'), run(' instead of shares. Key figures, the company rating and the combined view are hidden, because there is no company behind a metal.')]),
  numR('num6', [run('Click '), ui('Add to watchlist'), run(' to scan gold and silver together with your stocks.')]),
  h2('7.2  The gold/silver ratio'),
  P('The ratio is how many ounces of silver one ounce of gold buys. Historically it moves roughly between 40 and 120. Above about 80, silver is cheap compared with gold; below about 50, gold is cheap compared with silver. It is a context indicator, not a buy or sell signal.'),
  h2('7.3  Calendar and News'),
  P([run('Open '), ui('Calendar'), run(' in the menu. It lists the dates that move the EGX, the pound and gold, soonest first, each with a countdown:')]),
  dataTable([2600, 6426], ['Event', 'Why it matters'], [
    ['US Fed rate decision', 'Announced about 9 pm Cairo time, after the EGX close, so the market reacts the next session. Moves the dollar and gold.'],
    ['CBE rate decision', 'The Central Bank of Egypt announces on Thursday evening, so the EGX reacts on Sunday. Moves deposit rates, banks and the pound.'],
    ['Egypt debt', 'Dates when Egypt repays a listed Eurobond. Large repayments draw on dollar reserves and can weigh on the pound.'],
  ]),
  gap(80),
  ...shot('en-06-calendar', 'The Calendar page: rate decisions and debt dates, soonest first, each with a countdown.'),
  P([b('Higher risk near a decision: '), run('when you analyse a stock, gold or silver within 3 days before or after a Fed or CBE decision, a note above the signal says so. Prices can swing sharply around a decision, so consider a smaller position or waiting until it is out.')]),
  P([b('News: '), run('open '), ui('News'), run(' in the menu. '), ui('My stocks'), run(' shows headlines about the companies in your watchlist and portfolio from the last 14 days, each marked with its code. '), ui('General news'), run(' shows the latest headlines for the '), ui('EGX'), run(' or for '), ui('Gold & Silver'), run('. Headlines come from Google News, in Arabic when the app is in Arabic. Click one to read it on the publisher\u2019s site. Mo\u2019ashir Trade doesn\u2019t check or endorse the news.')]),
  ...shot('en-07-news', 'The News page: headlines about your own stocks, each marked with its code.'),
  callout('tip', 'Dates update without a new version', 'The dates come from the Federal Reserve and the Central Bank of Egypt and are refreshed online, so new meetings appear as soon as they are announced. Debt dates are Egypt\u2019s listed Eurobonds and can change if a bond is bought back early.'),
  h2('7.4  Gold funds in Egypt'),
  P('No gold-mining company is listed on the Egyptian Exchange. Egyptians who want gold as an investment use gold funds: mutual funds that hold gold and are bought and sold through the fund manager or a bank, not on the EGX. The Gold & Silver page lists them with their prices.'),
  bullet([b('Price: '), run('each fund\u2019s latest unit price (the price of one unit, its NAV) in EGP, with the daily change.')]),
  bullet([b('Date: '), run('the day of that price. Fund managers publish one price each working day, so a price can be a day or two old.')]),
  bullet([b('Source: '), run('the prices the fund managers publish, collected on SNDUK\u2019s public Mutual Funds Prices Today page. The note under the list names the source and the time Mo\u2019ashir Trade read it.')]),
  bullet([b('Kept up to date: '), run('the app reads the prices every 6 hours, and when you click '), ui('Refresh'), run('. Without internet it shows the last prices it read and says so.')]),
  bullet([run('A fund that has not published a price yet shows '), b('No price published yet'), run('. Click a fund\u2019s name to open its page at the source.')]),
  P([run('A gold fund\u2019s price follows the gold price, so use '), b('GOLD'), run(' in the analysis to judge the trend. Each fund\u2019s own documents give its fees, minimum amount and how to buy it.')]),
];

const csv = [
  h1('8. Portfolio, alerts and more tools'),
  P('Versions 1.5 to 2.3 add tools for following what you own and for checking the method itself.'),
  h2('8.1  Portfolio'),
  ...shot('en-04-portfolio-budget', 'The Portfolio page: your holdings with their profit or loss and signal, and the Budget and how to invest card.'),
  numR('num8', [run('Open '), ui('Portfolio'), run(' in the left menu.')]),
  numR('num8', [run('Type the stock code, the quantity you own and the average price you paid, then click '), ui('Add holding'), run('. For gold or silver, use GOLD or SILVER and enter the quantity in grams.')]),
  numR('num8', [run('The table shows each holding at the last daily close: cost, value, profit or loss, the signal, and what the signal says a shareholder should do. The boxes above the table show the totals.')]),
  numR('num8', [run('Click a row to open the full analysis. Click the ✕ at the end of a row to remove that holding.')]),
  P([b('Checked and merged (3.0): '), run('when you click '), ui('Add holding'), run(', the code is checked against the EGX list first; a wrong code keeps what you typed and suggests close codes. If you add a stock you already own, the quantities are added and the average price is recalculated, so each stock appears once.')]),
  P('Your holdings are saved only on your device, in a small database of their own. Mo\'ashir Trade never connects to a broker and never places orders.'),
  h2('8.2  Alerts'),
  P([run('At the bottom of the '), ui('Watchlist'), run(' page, enter a stock code and a price, then click '), ui('Add alert'), run('. Fill '), b('at or above'), run(' to be told when the price rises to a level (a breakout or a target), '), b('at or below'), run(' for a fall to a level (a stop), or both. Fill '), b('Alert at score'), run(' to be told when the score reaches a level: 5 tells you at +5 or more (First Buy), -5 at -5 or less (First Sell).')]),
  bullet([run('Mo\'ashir Trade checks when it starts and every 15 minutes while it is open. A reached alert appears in the Alerts box and an orange dot shows next to '), ui('Watchlist'), run(' in the menu.')]),
  bullet([run('You are also told when the '), b('signal changes'), run(' for any stock on your watchlist or in your portfolio, for example from Alarm Buy to First Buy.')]),
  bullet('Alerts use the latest daily close, not live prices. On Windows and Mac they work while the app is open.'),
  bullet([b('On Android, '), run('alerts also arrive as phone notifications, each one once a day. The phone checks by itself every trading day at about 3 p.m. Cairo time, after the EGX closes, even when the app is closed. Allow notifications when the app asks. On Samsung and some other phones, set the app\u2019s battery use to '), b('Unrestricted'), run(' (Settings \u203a Apps \u203a Mo\'ashir Trade \u203a Battery) so the daily check isn\u2019t delayed or skipped.')]),
  h2('8.3  Weekly chart'),
  P([run('Above the chart, click '), ui('Weekly'), run(' to see one candle per week over about five years, with the same moving averages, swing points and RSI. It makes the long-term trend and the historical support and resistance easier to see. Click '), ui('Daily'), run(' to go back. The signal and the checklist always use daily prices.')]),
  P([b('Weekly signal: '), run('under the signal on the Analyze page, a line gives the same checklist on weekly candles, for example “Weekly candles: First Sell (score −5)”. When the daily and weekly signals point in opposite directions it says so in red: the short-term move is going against the longer trend, so be careful. It needs about 60 weeks of prices and is left out for shorter histories.')]),
  h2('8.4  Back-test'),
  P([run('At the bottom of an analysis, click '), ui('Run back-test'), run('. Mo\'ashir Trade replays the checklist day by day over the period you choose, each day using only the prices known on that day. By default it buys at the close on a First or Confirm Buy and sells at the close on a First or Confirm Sell.')]),
  P([b('Settings: '), run('above the button, choose the '), ui('Period'), run(' (1, 2 or 5 years), which signals to '), ui('Buy on'), run(' and '), ui('Sell on'), run(' (Confirm only, First or Confirm, or any signal including Alarm), and a '), ui('Fee per buy and per sell'), run(', in %. The fee is paid on each buy and each sell. It starts at 0.2%, an estimate of a typical EGX broker commission plus exchange fees: replace it with your own broker\u2019s rate. '), ui('Reset to defaults'), run(' puts back 2 years, First or Confirm, and 0.2%. Your settings are remembered.')]),
  bullet([b('Signal method'), run(': the total result of following those signals.')]),
  bullet([b('Buy and hold'), run(': the result of buying on the first day and doing nothing.')]),
  bullet('The table lists every trade with its dates, prices and result.'),
  P('In the example above the method made less than buy and hold, because the stock rose strongly and the method was out of it part of the time. (That picture was taken with no fee, before 3.0.) A back-test shows how the method behaved on one stock in one period, after the fee you enter. It does not predict future results.'),
  h2('8.5  Time machine'),
  P([run('Under the back-test, click '), ui('Run time machine'), run('. It answers one question about the trade plan on this page (entry, stop and 2R target): how often would the price reach the target before the stop?')]),
  P([b('Settings: '), run('choose the '), ui('Days ahead'), run(' (10, 20, 40 or 60 trading days) and the '), ui('Target'), run(' (1.5, 2 or 3 times the risk). Leave '), ui('Entry'), run(' and '), ui('Stop'), run(' empty to use the trade plan above, or type your own prices to test your plan. '), ui('Reset to defaults'), run(' puts back 20 days, 2R and the trade plan. The examples below use the defaults.')]),
  bullet([b('10,000 replays'), run(': Mo\'ashir Trade builds the next 20 trading days 10,000 times, each day drawn at random from this stock’s real daily moves of the past two years. The four boxes show how often the target came first, the stop came first, or neither within 20 days, and the average result in R (1R = the amount you risk, from entry to stop).')]),
  bullet([b('The verdict'), run(': one line that weighs the target’s size. A 2R plan wins twice what it risks, so it breaks even if the target comes first only 1 time in 3. That is why 41% target first can still lean toward the target.')]),
  bullet([b('Same signal'), run(': the same plan tested on every past day that showed today’s signal, using only real prices. If the signal appeared fewer than 10 times, the card says there are too few cases to judge.')]),
  bullet([b('Price after 20 trading days'), run(': the middle result and the range that 90% of the replays ended in.')]),
  P('The replays use a fixed starting number (seed 19), so the same plan on the same day always gives the same numbers. A day that touches both the stop and the target counts as the stop, and a price that opens below the stop counts as a normal stop, although a real sale could be lower.'),
  callout('warn', 'Odds, not a forecast', 'The time machine assumes the next weeks behave like the past two years. News, results, a devaluation or a market shock can do things those two years never did. If the replays and the past cases disagree, trust neither too much.'),
  gap(),
  h2('8.6  My trading rules'),
  ...shot('en-09-risk-profile', 'The risk profile questionnaire and the rules it sets: each rule can be changed.'),
  P([run('At the bottom of the '), ui('Portfolio'), run(' page, answer the risk profile questionnaire, then click '), ui('Set my rules'), run('. Its six questions are the ones a financial planner asks to judge how much risk suits you:')]),
  dataTable([2600, 6426], ['Question', 'What it asks'], [
    ['Investment objective', 'What you want this money to do: preserve capital, give dividend income, grow steadily, or grow fast'],
    ['Time horizon', 'When you might need to withdraw it'],
    ['Market decline', 'What you would most likely do if your stocks fell 20% in a month'],
    ['Loss tolerance', 'The largest loss in one year you could accept'],
    ['Experience', 'How long you have invested in stocks'],
    ['Financial capacity', 'What share of your total savings this money is'],
  ]),
  gap(80),
  P('Your answers are scored on two sides, as in portfolio planning:'),
  bullet([b('Willingness'), run(' to take risk (your goal, what you do after a fall, the loss you accept, your experience).')]),
  bullet([b('Ability'), run(' to take risk (when you may need the money, and how much of your savings it is).')]),
  P('Each side gives a profile, and your rules follow the more careful of the two. Someone who would buy more after a 20% fall, but needs the money in two years, gets Balanced rules, not Bold. The three profiles:'),
  gap(80),
  dataTable([1900, 1300, 1400, 1250, 1350, 1826], ['Profile', 'Risk per trade', 'Max in one stock', 'Stocks', 'Cash aside', 'Buy signals'], [
    ['Careful', '1%', '10%', '10', '30%', 'Confirm Buy, Strong companies'],
    ['Balanced', '2%', '15%', '8', '20%', 'First or Confirm Buy'],
    ['Bold', '3%', '20%', '6', '10%', 'First or Confirm Buy'],
  ]),
  gap(80),
  P('If you may need the money within a year, or it is most of your savings, the rules are set to Careful whatever your other answers. Your answer to the largest yearly loss becomes the rule Max total loss at stops: 5%, 10%, 20% or 30% of the amount. You can change any rule and click Save my rules, or click Answer again. The page shows the date you set your profile; review your answers once a year, or sooner if your income, savings or plans change.'),
  P('From then on the analysis is tailored to your profile (section 4.1): What to do follows your rules, and every trade plan uses your risk per trade and your limit for one stock. Your answers stay on this device.'),
  h2('8.7  Example plan from your rules'),
  P([run('Under your rules, type an amount and click '), ui('Build example plan'), run('. The app rates every EGX company, keeps those that meet your quality and signal rules, and sizes each one so a fall to its stop loses no more than your risk per trade, within your limits per stock and per sector. It stops adding stocks once the loss if every stop is hit reaches your Max total loss at stops. The table shows the shares, entry, stop and cost of each stock. When few stocks qualify, or the loss limit is reached, the rest stays in cash.')]),
  callout('warn', 'An example, not a recommendation', 'The plan applies your rules and the checklist to today\u2019s data. It does not know your full financial situation. Open and check each stock yourself; you decide what to buy.'),
  gap(),
  h2('8.8  Save as PDF and export to Excel'),
  bullet([run('On the Analyze page, click '), ui('Save as PDF'), run(' to print the analysis or save it as a PDF file: in the print window, choose '), b('Save as PDF'), run(' or '), b('Microsoft Print to PDF'), run(' as the printer.')]),
  bullet([run('On the Watchlist, Screener and Portfolio pages, click '), ui('Export to Excel'), run(' to save the table as a file that Excel opens directly.')]),
  h2('8.9  Arabic interface'),
  P([run('Click '), ui('العربية'), run(' at the bottom of the left menu to switch the app to Arabic, and '), ui('English'), run(' to switch back. Menus, signals, actions and key figures are translated. Detailed readings that are built from live numbers, such as the checklist readings, stay in English.')]),
  P([run('This guide is also available in Arabic: '), b('Moashir-Trade User Guide (Arabic)'), run(', with screenshots of the Arabic interface.')]),
  h2('8.10  Budget and how to invest'),
  P([run('On the '), ui('Portfolio'), run(' page, the '), ui('Budget and how to invest'), run(' card works out how much you can invest without risking money you need.')]),
  bullet([run('Enter your '), b('monthly income'), run(', '), b('monthly spending'), run(', '), b('savings now'), run(' and how many '), b('months of spending to keep aside'), run(' (3 to 12; 6 is common). Click '), ui('Work it out'), run('.')]),
  bullet([b('Emergency fund first: '), run('your spending times the months you chose. Until your savings cover it, nothing is counted as free to invest, and the card says how many months your monthly surplus takes to fill it.')]),
  bullet([b('Free to invest now: '), run('savings above the emergency fund. '), b('Invest each month: '), run('once the fund is full, a share of what is left each month (30% for a Careful profile, 50% Balanced, 70% Bold).')]),
  bullet([b('The split: '), run('stocks, gold and deposits or money-market funds, by your risk profile from My trading rules (Careful 30/20/50, Balanced 50/20/30, Bold 70/15/15). Without a profile, the Balanced split is used and the card says so.')]),
  bullet([b('How to invest it: '), run('a short list of steps, and a button that puts the stock part into the example plan below.')]),
  callout('warn', 'A starting point, not advice', 'The budget is a planning aid. It does not know your debts, family needs or goals, and is not investment advice. Your budget stays on your device.'),
  h1('9. Stocks without price history (Import CSV)'),
  P('Daily price history comes from Yahoo Finance, and the last two trading days from TradingView, 15 minutes delayed: during trading hours the latest candle is today\u2019s so far, marked \u201cToday so far\u201d. Yahoo covers the larger, widely traded EGX stocks but not every company. Sometimes Yahoo has the stock but its prices stopped updating (the same price, with no trading, for weeks, as with ORAS).'),
  P([b('Snapshot from TradingView. '), run('In both cases Mo\'ashir Trade switches by itself to TradingView\u2019s latest values and shows a yellow note: '), b('Snapshot only: the signal stops at Alarm'), run('. The moving averages (TradingView has no MA18, so MA20 is used), RSI, MACD, volume against its 10-day average, support and resistance from the monthly pivots and the 52-week range are all checked. Trend, candles, gaps and patterns need daily history and are marked '), b('Not checked'), run('. There is no chart, back-test or time machine. The method never gives a First or Confirm signal without the trend and moving-average history, so the signal stops at Alarm.')]),
  P('For the full checklist, analyse the stock from a file of daily prices:'),
  numR('num3', [run('Export daily prices from your broker or a charting website as a '), b('CSV'), run(' file, with at least 60 trading days (a year is best).')]),
  numR('num3', [run('Type the stock code in the search box (optional, used as the name), then click '), ui('Import CSV'), run(' and choose the file.')]),
  gap(80),
  dataTable([3000, 6026], ['The file needs', 'Accepted forms'], [
    ['Date', '2026-11-05, 05/11/2026 or 11/05/2026 (one style for the whole file)'],
    ['Open, High, Low', 'Plain numbers; thousands separators like 1,234.5 are fine'],
    ['Close', 'A column named Close, Price or Last'],
    ['Volume (optional)', 'Volume or Vol.; values like 1.2M or 850K are understood'],
  ]),
  gap(),
  callout('tip', 'Getting a CSV from Investing.com', [run('On investing.com, open the stock, choose '), b('Historical Data'), run(', set the period to about one year and the time frame to '), b('Daily'), run(', then click '), b('Download'), run('. Mo\'ashir Trade reads that file as it is: its Price and Vol. columns, volumes like 1.2M and its month/day dates. Investing.com doesn’t allow programs to fetch its data automatically, so this download is the way to use it.')]),
];

const settings = [
  h1('10. Settings, updates and data'),
  h2('10.1  Theme: dark, light or system'),
  P([run('Click the '), ui('Theme'), run(' button at the bottom of the left menu to switch between '), b('Dark'), run(', '), b('Light'), run(' and '), b('System'), run('. System follows the light or dark setting of Windows or macOS and changes with it.')]),
  ...shot('en-10-light-mode', 'The light theme, which now covers the side menu too.'),
  P('System is the default for a new installation.'),
  h2('10.2  What Mo\'ashir Trade remembers'),
  P('Your watchlist, portfolio, alerts, cash, risk %, language and theme are saved automatically in your user profile, in the folder %APPDATA%\\BeedoTrade. From 3.0, your holdings, your level and your budget are kept in a small database there (moashir.db), which allows each stock only once; holdings saved by an older version move into it on the first start. The About page shows the exact folder. The last gold fund prices it read and your last eight analyses are also kept on the device: without internet, Mo\'ashir Trade shows a stock as it was saved, with the date and time.'),
  P([b('The same settings on your PC and phone: '), run('each device keeps its own settings, so the same stock can show a different signal if you ticked different indicators. On the '), ui('About'), run(' page, click '), ui('Show my code'), run(' and copy the code. On the other device, paste it into the same box and click '), ui('Apply pasted code'), run('. It copies your watchlist, alerts, portfolio, moving averages, ticked indicators, cash and risk %.')]),
  h2('10.3  Updating to a new version'),
  numR('num4', [run('When a newer version is published, a blue '), ui('Update available'), run(' button appears at the bottom of the left menu. Click it to open the download page. You can also click '), ui('Check for updates'), run(' on the '), ui('About'), run(' page at any time.')]),
  numR('num4', 'Download the newer Moashir-Trade-Setup file and run it. It replaces the old version in place and closes Mo\'ashir Trade first if it is open.'),
  numR('num4', 'Your watchlist and settings are kept.'),
  P([b('On Android, '), run('the app comes only from Google Play, which updates it by itself. The '), ui('Update available'), run(' button opens the app\u2019s page on Google Play. The Android app is free and shows one small ad banner at the top of the screen, from Google AdMob, never over the charts or the analysis. The Windows and Mac apps have no ads. The privacy policy explains what Google\u2019s ad library collects.')]),
];

const uninstall = [
  h1('11. Uninstalling'),
  P('Use either of the standard Windows ways:'),
  stepCard('A', 'From Windows Settings', [P([run('Open '), ui('Settings \u2192 Apps \u2192 Installed apps'), run(', find '), b('Mo\'ashir Trade'), run(', click the '), ui('\u22EF'), run(' button and choose '), ui('Uninstall'), run('.')], { spacing: { after: 0 } })]),
  gap(80),
  stepCard('B', 'From the Start menu', [P([run('Open the Start menu, find '), b('Uninstall Mo\'ashir Trade'), run(' and click it.')], { spacing: { after: 0 } })]),
  gap(),
  P([run('At the end, Mo\'ashir Trade asks whether to '), b('also delete your settings and watchlist'), run('. Choose '), ui('No'), run(' to keep them for a future install, or '), ui('Yes'), run(' to remove everything. The program, its shortcuts and this guide are always removed.')]),
];

const trouble = [
  h1('12. Troubleshooting'),
  dataTable([3300, 5726], ['Problem', 'What to do'], [
    ['Setup: "Access is denied" (Error 5)', 'Choose "Install for me only" and keep the suggested folder, or choose "Install for all users" to install into Program Files (needs administrator approval).'],
    ['"Windows protected your PC"', 'Click More info, then Run anyway. The app isn\u2019t code-signed.'],
    ['Mac: "Moashir Trade" Not Opened (Apple could not verify…)', 'Click Done, then System Settings → Privacy & Security → Open Anyway, and open the app again (section 2.1).'],
    ['The app window stays blank', 'Install Microsoft Edge WebView2 (free from Microsoft), then start Mo\'ashir Trade again.'],
    ['"Yahoo Finance has no price history"', 'Yahoo doesn\u2019t carry that stock. Use Import CSV (section 9).'],
    ['"Could not reach Yahoo Finance"', 'Check your internet connection, firewall or VPN, then try again.'],
    ['Prices look a day old', 'Free data can lag, and on Friday and Saturday the latest price is Thursday\u2019s close. Check the live price in your broker app.'],
    ['Company rating says "Not enough data"', 'TradingView has too few reported figures for that company (common for smaller firms). Use the technical signal and keep positions small.'],
    ['The first start is slow', 'Normal: Windows checks a new program the first time. Later starts are faster.'],
  ]),
  gap(),
  P([run('Still stuck? On the About page, click '), ui('Report a problem'), run(' to open an issue on GitHub, and describe what you did and what you saw.')]),
  gap(),
  callout('warn', 'Not investment advice', 'Mo\'ashir Trade applies a technical-analysis method for learning and decision support. It does not know your full financial situation and does not place orders. You make every decision.'),
];

const doc = new Document({
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 36, bold: true, color: NAVY },
        paragraph: { spacing: { before: 0, after: 200 }, keepNext: true, outlineLevel: 0, border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: TEAL, space: 6 } } } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: 26, bold: true, color: TEAL },
        paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '\u2022', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
    ...['num', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8'].map((reference) => ({ reference, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] })),
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1200, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [P([run(`Mo\'ashir Trade ${VERSION}  \u2022  page `, { size: 16, color: GREY }),
      new TextRun({ children: [PageNumber.CURRENT], size: 16, color: GREY })], { alignment: AlignmentType.CENTER, spacing: { after: 0 } })] }) },
    children: [...cover, ...welcome, ...install, ...first, ...reading, ...watch, ...fund, ...metalsSec, ...csv, ...settings, ...uninstall, ...trouble],
  }],
});
Packer.toBuffer(doc).then((buf) => fs.writeFileSync(OUT, buf));
