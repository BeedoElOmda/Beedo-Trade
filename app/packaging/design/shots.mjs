// Design review screenshots: renders the app's own UI (developer mode) in Chromium at desktop and phone sizes.
// node shots.mjs <base-url> <out-dir> [proposal.css] [proposal.js]
// With a proposal file the same screens are taken again with it applied, for before-and-after pictures.
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const [base, out, css, js] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };
const SHOTS = [
  ["home-dark", "p=home&theme=dark", DESK], ["home-light", "p=home&theme=light", DESK],
  ["analyze-dark", "a=COMI&theme=dark", DESK], ["analyze-light", "a=COMI&theme=light", DESK],
  ["watchlist-dark", "p=watchlist&scan&theme=dark", DESK], ["portfolio-dark", "p=portfolio&theme=dark", DESK],
  ["metals-dark", "p=metals&theme=dark", DESK], ["screener-dark", "p=screener&theme=dark", DESK],
  ["about-dark", "p=about&theme=dark", DESK],
  ["phone-home-dark", "p=home&theme=dark", PHONE], ["phone-analyze-dark", "a=COMI&theme=dark", PHONE],
  ["phone-watchlist-dark", "p=watchlist&scan&theme=dark", PHONE], ["phone-home-light", "p=home&theme=light", PHONE],
  ["phone-more-dark", "p=home&theme=dark&more", PHONE],
];
// layout facts for a check without pictures: printed as GitHub notices, which the API can read
const CHECKS = new Set(["home-dark", "analyze-dark", "phone-home-dark", "phone-analyze-dark", "phone-more-dark", "home-light"]);
const errors = [];
const browser = await chromium.launch();
for (const [name, hash, vp] of SHOTS) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: console ${m.text().slice(0, 160)}`); });
  await page.addInitScript(() => { try { localStorage.setItem("introSeen", "1"); } catch {} });
  await page.goto(`${base}/index.html#${hash}&noalerts`, { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(hash.startsWith("a=") || hash.includes("scan") ? 15000 : 6000);
  if (hash.includes("more")) { await page.click("#navMore").catch((e) => errors.push(`${name}: ${e.message}`)); await page.waitForTimeout(500); }
  if (css) await page.addStyleTag({ content: fs.readFileSync(css, "utf8") });
  if (js) { await page.addScriptTag({ content: fs.readFileSync(js, "utf8") }); await page.waitForTimeout(1500); }
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: vp === PHONE ? false : false });
  if (vp === DESK) await page.screenshot({ path: path.join(out, `${name}-full.png`), fullPage: true });
  if (CHECKS.has(name)) {
    const facts = await page.evaluate(() => {
      const r = (sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null || getComputedStyle(e).position === "fixed")
        .map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; });
      const txt = (sel) => (document.querySelector(sel) || {}).innerText || "";
      return { tiles: r(".today-tile"), tilesText: txt("#todayStrip").replace(/\s+/g, " ").slice(0, 220), pair: r("#homePair > .card"),
        pairRows: document.querySelectorAll("#homePair tbody tr").length, grid: r("#homeGrid > .card"), nav: r("nav .nav-item"), groups: r(".nav-group"),
        pill: txt("#mktPill"), sheet: r(".sheet-item"), keyNums: txt("#keyNums").replace(/\s+/g, " ").slice(0, 200), hero: r(".card.hero"),
        chart: r(".chart-card"), actions: r(".card.actions"), level: (document.querySelector("#levelSel") || {}).value, bg: getComputedStyle(document.body).backgroundColor,
        head: getComputedStyle(document.querySelector(".sidebar")).backgroundImage.slice(0, 40) + " " + getComputedStyle(document.querySelector(".sidebar")).backgroundColor,
        overflowX: document.documentElement.scrollWidth > innerWidth };
    });
    console.log(`::notice title=${name}::${JSON.stringify(facts)}`);
  }
  await page.close();
  console.log("shot", name);
}
await browser.close();
if (errors.length) console.log(`::warning title=page errors::${[...new Set(errors)].slice(0, 30).join(" | ").slice(0, 3000)}`);
else console.log("::notice title=page errors::none");
