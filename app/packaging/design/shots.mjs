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
];
const browser = await chromium.launch();
for (const [name, hash, vp] of SHOTS) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  await page.addInitScript(() => { try { localStorage.setItem("introSeen", "1"); } catch {} });
  await page.goto(`${base}/index.html#${hash}&noalerts`, { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(hash.startsWith("a=") || hash.includes("scan") ? 15000 : 6000);
  if (css) await page.addStyleTag({ content: fs.readFileSync(css, "utf8") });
  if (js) { await page.addScriptTag({ content: fs.readFileSync(js, "utf8") }); await page.waitForTimeout(1500); }
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: vp === PHONE ? false : false });
  if (vp === DESK) await page.screenshot({ path: path.join(out, `${name}-full.png`), fullPage: true });
  await page.close();
  console.log("shot", name);
}
await browser.close();
