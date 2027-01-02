/* Mo'ashir Trade UI. Talks to Python through pywebview (desktop) or /api (dev server). */
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* 3.0: dates read the natural way: "11 Dec 2026" in English, "11 ديسمبر 2026" in Arabic, never "2026-12-11" */
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?Z?)?/;
function dt(s) {
  const t = s == null ? "" : String(s), m = ISO_DAY.exec(t);
  if (!m) return t;
  let ar = false; try { ar = settings.lang === "ar"; } catch (e) { /* settings not ready */ }
  let out = new Intl.DateTimeFormat(ar ? LOC() : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)));
  if (m[4]) out += ` ${m[4]}:${m[5]}`;
  out += t.slice(m[0].length);
  return ar ? `\u2067${out}\u2069` : out;  // kept right-to-left even inside a left-to-right number cell
}
// Arabic words with the digits chosen in Settings
const LOC = () => (settings.lang === "ar" ? (settings.digits === "ar" ? "ar-EG" : "ar-EG-u-nu-latn") : "en-GB");
const plus = (v) => { const t = v > 0 ? `+${v}` : `${v}`; return settings.lang === "ar" ? `\u2066${t}\u2069` : t; };  // the sign stays on the left in Arabic too
// 4.0: Western or Arabic digits, chosen in Settings (the "-" sign and the "." stay so numbers still read left to right)
const fmt = (n, d = 2) => (n == null || isNaN(n) ? "–" : Number(n).toLocaleString(settings.digits === "ar" ? "ar-EG" : "en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const RUNGS = { 3: "Confirm Buy", 2: "First Buy", 1: "Alarm Buy", 0: "Hold", "-1": "Alarm Sell", "-2": "First Sell", "-3": "Confirm Sell" };
const rcls = (r) => (r >= 0 ? `r${r}` : `rm${-r}`);
const SUGGEST = [["GOLD", "Gold, EGP per gram (24k)"], ["SILVER", "Silver, EGP per gram"], ["COMI", "Commercial International Bank"], ["TMGH", "Talaat Moustafa Group"], ["SWDY", "Elsewedy Electric"],
  ["ETEL", "Telecom Egypt"], ["EAST", "Eastern Company"], ["EGAL", "Egypt Aluminum"], ["FWRY", "Fawry"], ["ABUK", "Abu Qir Fertilizers"],
  ["HRHO", "EFG Holding"], ["ORAS", "Orascom Construction"], ["PHDC", "Palm Hills"], ["MFPC", "Misr Fertilizers (MOPCO)"],
  ["AMOC", "Alexandria Mineral Oils"], ["ESRS", "Ezz Steel"], ["JUFO", "Juhayna"], ["EFID", "Edita"], ["ORWE", "Oriental Weavers"],
  ["HELI", "Heliopolis Housing"], ["MASR", "Madinet Masr"], ["EMFD", "Emaar Misr"], ["CIEB", "Credit Agricole Egypt"], ["SKPC", "Sidi Kerir Petrochemicals"]];

/* ---------- backend bridge ---------- */
const ready = new Promise((res) => {
  if (window.pywebview?.api) return res();
  window.addEventListener("pywebviewready", res);
  setTimeout(() => { if (!window.pywebview) res(); }, 400); // dev server mode
});
async function api(name, ...args) {
  await ready;
  if (window.pywebview?.api) return window.pywebview.api[name](...args);
  const r = await fetch(`/api/${name}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
  return r.json();
}

/* ---------- state ---------- */
let settings = { watchlist: [], cash: 50000, risk_pct: 2, theme: "system", lang: "en", alerts: [], portfolio: [] };
let current = null, charts = null;
/* 3.0: stocks in the EGX33 Shariah Index get a small "Sharia" badge wherever a code is shown */
let SHARIA = new Set(), shariaInfo = null;
function halal(sym) {
  return sharBadge(sym) + shortBadge(sym);
}
function sharBadge(sym) {
  if (!SHARIA.has(sym)) return "";
  const t = L(`In the ${shariaInfo.index} (review from ${dt(shariaInfo.effective)}). A screening result, not a fatwa.`,
    `ضمن مؤشر ${shariaInfo.index} (مراجعة ${dt(shariaInfo.effective)}). نتيجة فحص وليست فتوى.`);
  return ` <span class="halal" title="${esc(t)}">${L("Sharia", "شرعي")}</span>`;
}
/* 3.2: stocks that can be sold short on the EGX get a "Short" badge (hidden at the Rookie level) */
let SHORTS = new Set(), shortInfo = null;
const rookie = () => (settings.level || "rookie") === "rookie";
const applyLevel = () => { document.body.classList.toggle("no-short", rookie()); document.body.classList.toggle("rookie", rookie()); $("#levelSel").value = settings.level || "rookie"; };
function shortBadge(sym) {
  if (!SHORTS.has(sym) || rookie()) return "";
  return ` <span class="halal short-badge" title="${esc(L("Can be sold short on the EGX (covered short selling)", "يمكن بيعه على المكشوف في البورصة المصرية"))}">${L("Short", "مكشوف")}</span>`;
}
async function loadShorts() {
  const s = await api("short_list");
  if (!s || s.error || !Array.isArray(s.symbols)) return;
  SHORTS = new Set(s.symbols); shortInfo = s;
  for (const id of Object.keys(tableRows)) fillTable(id, tableRows[id]);
  if (current) { $("#rSym").innerHTML = esc(current.symbol) + halal(current.symbol); updatePlan(); }
}
async function loadSharia() {
  const s = await api("sharia");
  if (!s || s.error || !Array.isArray(s.symbols)) return;
  SHARIA = new Set(s.symbols); shariaInfo = s;
  $("#shariaSrc").innerHTML = L(`Sharia-compliant: the ${esc(s.index)}, review in effect from ${esc(dt(s.effective))}, as listed by <a href="#" data-url="${esc(s.source_url)}">${esc(s.source)}</a> on ${esc(dt(s.updated))}. Being in the index is a screening result, not a fatwa.`,
    `المتوافقة مع الشريعة: مؤشر ${esc(s.index)}، المراجعة السارية من ${esc(dt(s.effective))}، كما نشرها <a href="#" data-url="${esc(s.source_url)}">${esc(s.source)}</a> في ${esc(s.updated)}. وجود السهم في المؤشر نتيجة فحص وليس فتوى.`);
  for (const id of Object.keys(tableRows)) fillTable(id, tableRows[id]);
  if (current) $("#rSym").innerHTML = esc(current.symbol) + halal(current.symbol);
}
const save = (patch) => { Object.assign(settings, patch); return api("save_settings", patch); };  // await it before reading back from the engine
const toast = (msg) => { const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add("hidden"), Math.max(2600, msg.length * 55)); };

/* ---------- navigation ---------- */
function go(page) {
  if (!$(`#page-${page}`).classList.contains("active")) $("main").scrollTop = 0;  // a newly opened page starts at its top
  $$(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  $$(".sheet-item").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
  const inMore = !!$(`.nav-item.more-only[data-page="${page}"]`);
  $("#navMore").classList.toggle("active", inMore);
  closeMore();
  $$(".page").forEach((p) => p.classList.toggle("active", p.id === `page-${page}`));
  if (page === "analyze" && charts) requestAnimationFrame(() => charts.fit());
  if (page === "metals" && !metalsLoaded) { loadMetals(); loadGoldFunds(); }
  if (page === "calendar" && !calLoaded) loadCalendar();
  if (page === "news") loadNews();
  if (page === "portfolio") {
    loadPortfolio(); fillBudget(); loadJournal(); loadPaper();
    $("#sFee").value = settings.short_fee || ""; $("#sInt").value = settings.short_interest || "";
  }
  if (page === "home") renderHome();
  if (page === "settings") drawNotify();
  if (page === "screener") sTabApply();
  if (page === "watchlist") $("#alertDot").classList.add("hidden");
}
$$(".nav-item[data-page], .sheet-item").forEach((b) => b.addEventListener("click", () => {
  go(b.dataset.page);
  if (b.dataset.anchor) setTimeout(() => { const el = $(b.dataset.anchor); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 60);
}));
/* phone: five tabs, the other pages in a sheet opened by More */
function closeMore() { const m = $("#moreSheet"); if (m && !m.classList.contains("hidden")) { m.classList.add("hidden"); $("#navMore").setAttribute("aria-expanded", "false"); } }
$("#navMore").addEventListener("click", () => {
  const m = $("#moreSheet"), open = m.classList.contains("hidden");
  m.classList.toggle("hidden", !open); $("#navMore").setAttribute("aria-expanded", String(open));
  if (open) (m.querySelector(".sheet-item.active") || m.querySelector(".sheet-item")).focus();
});
$("#moreSheet").addEventListener("click", (e) => { if (e.target.id === "moreSheet") closeMore(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMore(); });

/* ---------- theme ---------- */
const sysDark = window.matchMedia("(prefers-color-scheme: dark)");
let themeMode = "system";  // dark | light | system
function applyTheme(theme) {
  themeMode = ["dark", "light", "system"].includes(theme) ? theme : "system";
  document.documentElement.dataset.theme = themeMode === "system" ? (sysDark.matches ? "dark" : "light") : themeMode;
  $("#themeBtn").textContent = `Theme: ${themeMode[0].toUpperCase()}${themeMode.slice(1)}`;
  if (charts) charts.restyle();
}
["#guideBtn", "#guideBtn2"].forEach((id) => $(id).addEventListener("click", async () => {
  const r = await api("open_guide", AR_UI() ? "ar" : "en");
  toast(r && r.online ? "Opening the online guide…" : "Opening the user guide…");
}));
// 3.2, phone only: "Privacy choices" (change the ad consent) shows only where Google requires it (EEA, UK, Switzerland)
api("privacy").then((r) => $("#privacyBtn").classList.toggle("hidden", !(r && r.needed))).catch(() => {});
$("#privacyBtn").addEventListener("click", () => api("privacy", true));
// 4.0, phone only: ask Google Play once for its "Rate this app" box at a happy moment: a target was reached
const rateAtTarget = (hits) => {
  if (localStorage.getItem("rateAsked") || !hits.some((h) => h.kind === "target")) return;
  setTimeout(() => api("ask_rating").then((r) => { if (r && r.ok) localStorage.setItem("rateAsked", new Date().toISOString().slice(0, 10)); }), 3000);
};
$("#themeBtn").addEventListener("click", () => { const t = { dark: "light", light: "system", system: "dark" }[themeMode]; save({ theme: t }); applyTheme(t); $("#themeSel").value = t; });
/* 4.0: the Settings card (About, or More → Settings on the phone): theme, language, text size, up/down colours, digits */
function applyLook() {
  const de = document.documentElement;
  de.classList.toggle("txt-l", settings.text === "l"); de.classList.toggle("txt-xl", settings.text === "xl");
  document.body.classList.toggle("cb", settings.colors === "cb");
  $("#themeSel").value = themeMode; $("#langSel").value = settings.lang === "ar" ? "ar" : "en";
  $("#txtSel").value = settings.text || "m"; $("#colSel").value = settings.colors || "std"; $("#digSel").value = settings.digits || "en";
}
$("#themeSel").addEventListener("change", (e) => { save({ theme: e.target.value }); applyTheme(e.target.value); });
$("#langSel").addEventListener("change", async (e) => { await api("save_settings", { lang: e.target.value }); location.reload(); });
$("#txtSel").addEventListener("change", (e) => { settings.text = e.target.value; save({ text: settings.text }); applyLook(); if (charts) charts.fit(); });
$("#colSel").addEventListener("change", (e) => { settings.colors = e.target.value; save({ colors: settings.colors }); applyLook(); if (charts) charts.restyle(); });
$("#digSel").addEventListener("change", async (e) => { await api("save_settings", { digits: e.target.value }); location.reload(); });
// System: follow the computer or phone. The "change" event isn't always delivered (some web views, a switch made while
// the app was in the background), so check again whenever the window comes back into view or gets focus.
const followSystem = () => { if (themeMode === "system" && document.documentElement.dataset.theme !== (sysDark.matches ? "dark" : "light")) applyTheme("system"); };
sysDark.addEventListener("change", followSystem);
["focus", "visibilitychange", "pageshow"].forEach((ev) => window.addEventListener(ev, followSystem));

/* ---------- number formats ---------- */
const pct = (v, d = 1) => (v == null ? "–" : `${fmt(v, d)}%`);
// up and down carry an arrow and a sign as well as the colour, so they read without colour too
const signed = (v) => { if (v == null) return "–"; if (Math.abs(v) < 0.05) return `<span class="flat">● 0.0%</span>`; return `<span class="${v > 0 ? "pos" : "neg"}">${v > 0 ? "▲ +" : "▼ "}${fmt(v, 1)}%</span>`; };
function big(v) {  // EGP amounts: 443.8 bn, 61.6 bn, 950 mn
  if (v == null) return "–";
  const a = Math.abs(v);
  return a >= 1e9 ? `${fmt(v / 1e9, 1)} bn` : a >= 1e6 ? `${fmt(v / 1e6, 0)} mn` : fmt(v, 0);
}
const vol = (v) => (v == null ? "–" : v >= 1e6 ? `${fmt(v / 1e6, 2)} M` : `${fmt(v / 1e3, 0)} K`);

/* ---------- ladder ---------- */
function ladder(el, active, labels = true) {
  el.innerHTML = [-3, -2, -1, 0, 1, 2, 3].map((r) =>
    `<div><div class="seg ${rcls(r)} ${r === active ? "on" : ""}"></div>${labels ? `<div class="lab">${RUNGS[r]}</div>` : ""}</div>`).join("");
}
const qcls = (lvl) => (lvl == null ? "qn" : `q${lvl}`);
const qbadge = (label, lvl, score) => `<span class="badge ${qcls(lvl)}">${esc(label || "Not rated")}${score != null ? ` · ${score}` : ""}</span>`;
const verdictChip = (v) => (v ? `<span class="vchip tone-${esc(v.tone)}" title="${esc(v.text)}">${esc(v.short)}</span>` : "");
const badge = (r, big = false) => `<span class="badge ${big ? "big" : ""} ${rcls(r)}">${esc(RUNGS[r])}</span>`;

/* ---------- analyse ---------- */
function show(id) { ["empty", "loading", "result"].forEach((x) => $(`#${x}`).classList.toggle("hidden", x !== id)); $("#printBtn").classList.toggle("hidden", id !== "result"); }
function showError(e, symbol) {
  const box = $("#error");
  const tips = /CERTIFICATE_VERIFY_FAILED|certificate verify/i.test(e) ? "Certificate problem: the app can't verify the secure connection. Update to the latest Mo'ashir Trade version, or reinstall it."
    : /no price history|daily bars/i.test(e) ? "Yahoo Finance may not carry this stock. Try <b>Import CSV</b> with daily prices (date, open, high, low, close, volume)."
    : /reach Yahoo|urlopen|connection/i.test(e) ? "Check your internet connection, firewall or VPN, then try again." : "Check the code and try again.";
  box.innerHTML = `<b>Couldn't analyse ${esc(symbol || "this stock")}</b>${esc(e)}<div class="tiny" style="margin-top:6px">${tips}</div>`;
  box.classList.remove("hidden");
}
async function analyse(symbol, quiet = false) {
  symbol = findCode(symbol);
  if (!symbol) return;
  if (!quiet) addRecent(symbol);
  if (quiet) {  // automatic update: keep the result on screen and swap it only for good new data
    const d = await api("analyze", symbol);
    if (d && !d.error && !d.cancelled && current && current.symbol === symbol && $("#page-analyze").classList.contains("active")) { keepOffline(d); render(d); }
    return;
  }
  go("analyze");
  $("#symbol").value = symbol;
  $("#error").classList.add("hidden");
  show("loading");
  const btn = $("#searchForm button"); btn.disabled = true;
  try {
    const d = await api("analyze", symbol);
    if (d && !d.error && !d.cancelled) keepOffline(d);
    if (!(d && d.error && fromOffline(symbol, d.error))) render(d);
    // 4.1: on a phone the market summary sits above the result, so bring the result into view
    if (innerWidth <= 760 && current && current.symbol === symbol && $("#page-analyze").classList.contains("active")) $("#result").scrollIntoView({ block: "start" });
  } catch (e) { if (!fromOffline(symbol, String(e))) { show(current ? "result" : "empty"); showError(String(e), symbol); } }
  finally { btn.disabled = false; }
}
// The last results are kept on this device, so a stock still shows (marked as saved) when there is no internet
function keepOffline(d) {
  try {
    const all = JSON.parse(localStorage.getItem("lastResults") || "{}");
    all[d.symbol] = { at: new Date().toISOString().slice(0, 16).replace("T", " "), d };
    Object.keys(all).sort((a, b) => (all[a].at < all[b].at ? 1 : -1)).slice(8).forEach((k) => delete all[k]);
    localStorage.setItem("lastResults", JSON.stringify(all));
  } catch { /* storage full or switched off: just don't keep it */ }
}
function fromOffline(symbol, err) {
  if (!/reach|urlopen|connection|timed out|getaddrinfo|network|Failed to fetch/i.test(err)) return false;
  try {
    const hit = JSON.parse(localStorage.getItem("lastResults") || "{}")[symbol];
    if (!hit) return false;
    render(hit.d); toast(`No internet: showing ${symbol} as saved on ${dt(hit.at)}`);
    return true;
  } catch { return false; }
}
// What to do: tailored to the user's risk profile once the questionnaire is answered, the general course actions before
function drawActions(d) {
  const p = d.personal, box = $("#personal");
  $("#aCash").textContent = p ? p.cash : d.actions.cash;
  $("#aShare").textContent = p ? p.shareholder : d.actions.shareholder;
  if (!p) {
    box.innerHTML = `<p class="muted tiny">These are the general course actions. <a href="#" data-go-page="portfolio">Answer the risk profile questionnaire</a> to tailor them to you.</p>`;
    return;
  }
  const l = p.limits, lim = [];
  if (l.risk_pct != null) lim.push(`Risk per trade: ${+l.risk_pct}%`);
  if (l.max_stock_pct != null) lim.push(`Max in one stock: ${fmt(l.max_stock_pct, 0)}%`);
  if (l.cash_pct != null) lim.push(`Cash kept aside: ${fmt(l.cash_pct, 0)}%`);
  box.innerHTML = `<div class="personal-head"><span class="badge neutral">${esc(p.label)}</span><b>Tailored to you as a ${esc(p.label)} investor</b></div>
    <p class="tiny">Based on your answers to the risk profile questionnaire and the rules they set. It applies to you only. It isn't general advice or a recommendation for anyone else.</p>
    <p class="tiny muted">Your rules buy from: ${esc(p.buys_from)}</p>
    <p class="tiny muted">${lim.map(esc).join(" · ")}</p>`;
}
// first run: a short guide to the signal, the score and the risk profile, shown until it is closed
function closeIntro() { $("#intro").classList.add("hidden"); try { localStorage.setItem("introSeen", "1"); } catch { /* storage off */ } }
try { if (!localStorage.getItem("introSeen")) $("#intro").classList.remove("hidden"); } catch { /* storage off */ }
$("#introOk").addEventListener("click", closeIntro);
$("#introProfile").addEventListener("click", () => { closeIntro(); riskWizard(); });
$("#personal").addEventListener("click", (e) => {
  const a = e.target.closest("[data-go-page]");
  if (!a) return;
  e.preventDefault(); go(a.dataset.goPage); setTimeout(() => $("#rulesCard").scrollIntoView({ behavior: "smooth" }), 50);
});
function render(d) {
  if (!d || d.cancelled) { show(current ? "result" : "empty"); return; }
  if (d.error) { show(current ? "result" : "empty"); showError(d.error, d.symbol); return; }
  const before = current && current.symbol === d.symbol ? current.last_bar.c : null;
  current = d;
  show("result");
  if (before != null && before !== d.last_bar.c) {  // 4.0: the price flashes green or red when an update changes it
    const el = $("#rClose"); el.classList.remove("flash-up", "flash-down"); void el.offsetWidth;
    el.classList.add(d.last_bar.c > before ? "flash-up" : "flash-down");
  }
  const s = d.signal;
  $("#rSym").innerHTML = esc(d.symbol) + halal(d.symbol);
  $("#rName").textContent = nm(d.symbol, d.name);
  $("#symbolSug").classList.add("hidden");
  $("#rClose").textContent = `${fmt(d.last_bar.c)} EGP`;
  $("#rChg").innerHTML = d.chg == null ? "" : signed(d.chg);
  $("#rDate").textContent = d.snapshot ? d.source : `${d.last_bar.partial ? "Today so far (up to 15 minutes delayed)" : `${L("Last close:", "آخر إغلاق:")} ${dt(d.last_bar.d)}`} · ${d.source}`;
  $("#rBadge").outerHTML = `<div class="badge big ${rcls(s.rung)}" id="rBadge">${esc(s.label)}</div>`;
  $("#rWhy").textContent = s.why.charAt(0).toUpperCase() + s.why.slice(1) + ".";
  ladder($("#ladder"), s.rung);
  // 4.0: explain this signal in plain words: which counted indicators point up, which down
  const on = d.steps.filter((st) => !st.off && st.rung != null && ![10, 11].includes(st.n)), ups = on.filter((st) => st.rung > 0), downs = on.filter((st) => st.rung < 0);
  const names = (xs) => xs.map((st) => `<span>${esc(st.name)}</span> <b class="ltr">${plus(st.rung)}</b>`).join(L(", ", "، "));
  const pts = (xs) => plus(xs.reduce((a, st) => a + st.rung, 0));
  const plain = { 0: L("No clear signal now: nothing to do yet.", "لا توجد إشارة واضحة الآن: لا شيء مطلوب بعد."),
    1: L("Alarm is only an early sign: wait for First or Confirm.", "التنبيه علامة مبكرة فقط: انتظر إشارة أولى أو مؤكدة."),
    2: s.rung > 0 ? L("The first clear buy sign. Check the stop and target before you decide.", "أول علامة شراء واضحة. راجع وقف الخسارة والهدف قبل أن تقرر.") : L("The first clear sell sign. If you own it, check your stop.", "أول علامة بيع واضحة. إن كنت تملك السهم فراجع وقف الخسارة."),
    3: s.rung > 0 ? L("Several indicators agree on buy. Check the stop and target before you decide.", "عدة مؤشرات تتفق على الشراء. راجع وقف الخسارة والهدف قبل أن تقرر.") : L("Several indicators agree on sell. If you own it, check your stop.", "عدة مؤشرات تتفق على البيع. إن كنت تملك السهم فراجع وقف الخسارة.") }[Math.abs(s.rung)];
  // the plain sentence first; the points behind it open with one tap for a Rookie and are open for a Pro
  $("#rExplain").innerHTML = !on.length ? "" : `<b>${plain}</b><details ${settings.level === "professional" ? "open" : ""}><summary>${L("Why this signal", "سبب هذه الإشارة")}</summary>` +
    (ups.length ? `${L("up", "صعود")} ${pts(ups)}: ${names(ups)}. ` : "") +
    (downs.length ? `${L("Down", "هبوط")} ${pts(downs)}: ${names(downs)}. ` : "") +
    L("Each indicator gives 1 to 3 points, so a few strong ones can outweigh several weak ones.", "كل مؤشر يعطي من 1 إلى 3 نقاط، لذلك قد يغلب عدد قليل قوي عددًا أكبر ضعيفًا.") + "</details>";
  $("#liveBtn").classList.toggle("hidden", !isinOf(d.symbol));
  const w = d.weekly, sc = plus;
  $("#rWeekly").innerHTML = w ? `<span>Weekly candles:</span> <b>${esc(w.label)}</b> <span>(${L("score", "النقاط")} ${sc(w.score)})</span>${w.rung * s.rung < 0
    ? ` <span class="disagree">The daily and weekly signals disagree: be careful.</span>` : ""}` : "";
  const lv = d.levels, sup = lv.recent_90d.supports_nearest_first[0], res = lv.recent_90d.resistances_nearest_first[0];
  const stat = (k, v, sub) => `<div class="stat"><div class="k">${termWrap(k)}</div><div class="v">${v}</div><div class="s">${sub}</div></div>`;
  const held = (settings.portfolio || []).filter((h) => h.symbol === d.symbol), qty = held.reduce((a, h) => a + h.qty, 0),
    cost = held.reduce((a, h) => a + h.qty * h.price, 0);
  $("#keyNums").innerHTML =
    stat(L("Score", "النقاط"), d.score == null ? "–" : sc(d.score), esc(s.label)) +
    stat(L("Stop", "وقف الخسارة"), `<span id="knStop">…</span>`, L("below support", "تحت الدعم")) +
    stat(L("Target", "الهدف"), `<span id="knTarget">…</span>`, L("2 times the risk", "ضعف المخاطرة")) +
    stat(L("Weekly trend", "الاتجاه الأسبوعي"), w ? esc(w.label) : "–", w ? L(`score ${sc(w.score)}`, `النقاط ${sc(w.score)}`) : L("not enough weeks", "أسابيع غير كافية")) +
    stat(L("Your position", "مركزك"), qty ? `${fmt(qty, 0)}` : L("Not held", "لا تملكه"),
      qty ? `${L("shares", "سهم")} · ${signed((qty * d.last_bar.c / cost - 1) * 100)}` : L("add it under Portfolio", "أضفه في المحفظة"));
  $("#stats").innerHTML =
    stat("RSI 14", fmt(d.rsi.now, 1), esc(d.rsi.zone)) +
    stat("Volume", `${fmt(d.volume_ratio, 2)}×`, "vs 20-day average") +
    stat("Support", sup ? fmt(sup) : "–", sup ? `${fmt(lv.pct_to_nearest_recent_support, 1)}% below` : "none below") +
    stat("Resistance", res ? fmt(res) : "–", res ? `${fmt(lv.pct_to_nearest_recent_resistance, 1)}% above` : "none above");
  drawActions(d);
  // tick box: count this step in the signal (steps 10-11 are judged by eye, so they have none)
  $("#checklist").innerHTML = d.steps.map((st) => `<li class="${st.off ? "off" : ""}">
      <span class="num">${[10, 11].includes(st.n) ? "" : `<input type="checkbox" class="step-on" data-n="${st.n}" ${st.off ? "" : "checked"} title="Count this indicator in the signal" aria-label="Count indicator ${st.n} in the signal">`}${st.n}</span><span class="name">${termWrap(esc(st.name))}${st.n === 13 ? `<span class="name-sub">Company quality</span>` : ""}</span>
      <span class="reading">${esc(st.reading)}${st.note ? `<span class="note">${esc(st.note)}</span>` : ""}</span>
      ${badge(st.rung)}${(d.impact || {})[st.n] ? `<span class="impact" title="What the signal would become">${st.off ? "Tick" : "Untick"} → ${esc(d.impact[st.n])}</span>` : ""}</li>`).join("");
  $("#nUp").innerHTML = d.next.up.map((x) => `<li>${esc(x)}</li>`).join("") || "<li class='muted'>Already fully bullish</li>";
  $("#nDown").innerHTML = d.next.down.map((x) => `<li>${esc(x)}</li>`).join("") || "<li class='muted'>Already fully bearish</li>";
  const metal = d.kind === "metal";  // no company behind a metal: hide ratios, rating and combined view
  $("#keyFigures").closest(".card").classList.toggle("hidden", metal);
  $("#fundGrid").closest(".card").classList.toggle("hidden", metal);
  $("#verdict").classList.toggle("hidden", metal);
  if (!metal) renderFundamentals(d);
  $$("#tf button").forEach((x) => x.setAttribute("aria-checked", String(x.dataset.tf === "d")));
  $("#btOut").innerHTML = ""; $("#tmOut").innerHTML = "";
  // TradingView snapshot (no daily history): no chart, back-test or time machine
  const snap = !!d.snapshot;
  $("#snapNote").classList.toggle("hidden", !snap);
  if (snap) $("#snapNote").innerHTML = `<b>Snapshot only: the signal stops at Alarm</b>${esc((d.reason || "").split(". ")[0].replace(/\.?$/, "."))} Indicators that need daily history are marked "Not checked". Import a CSV of daily prices for the full checklist.`;
  renderEventNote(d.events);
  [$("#priceChart").closest(".card"), $("#btBtn").closest(".card"), $("#tmBtn").closest(".card")].forEach((c) => c.classList.toggle("hidden", snap));
  if (snap) { if (charts) { charts.destroy(); charts = null; } } else drawCharts(d);
  updatePlan();
}

function renderKeyFigures(d) {
  const f = (d.fundamentals || {}).figures || {}, close = d.last_bar.c;
  const row = (k, v, hint = "") => `<div class="kf-row"${hint ? ` title="${esc(hint)}"` : ""}><span>${k}</span><b>${v}</b></div>`;
  const lo = f.low_52w, hi = f.high_52w;
  const pos = lo != null && hi > lo ? Math.max(0, Math.min(100, ((close - lo) / (hi - lo)) * 100)) : null;
  const groups = [
    ["Valuation", [row("Market cap", `${big(f.market_cap)} EGP`), row("P/E", ratio(f.pe), "Price / earnings per share (last 12 months)"),
      row("P/B", ratio(f.pb), "Price / book value per share"), row("P/S", ratio(f.ps), "Price / sales per share"),
      row("EV / EBITDA", ratio(f.ev_ebitda)), row("EPS (12 m)", f.eps == null ? "–" : `${fmt(f.eps, 2)} EGP`), row("Dividend yield", pct(f.dividend_yield))]],
    ["Profitability", [row("Return on equity", pct(f.roe)), row("Return on assets", pct(f.roa)), row("Gross margin", pct(f.gross_margin)),
      row("Operating margin", pct(f.operating_margin)), row("Net margin", pct(f.net_margin))]],
    ["Financial health", [row("Debt / equity", ratio(f.debt_to_equity)), row("Current ratio", ratio(f.current_ratio), "Current assets / current liabilities: above 1 means short-term bills are covered"),
      row("Total debt", `${big(f.total_debt)} EGP`), row("Free cash flow", `${big(f.free_cash_flow)} EGP`)]],
    ["Growth & size", [row("Revenue (12 m)", `${big(f.revenue)} EGP`), row("Net income", `${big(f.net_income)} EGP`),
      row("Revenue growth", signed(f.revenue_growth)), row("EPS growth", signed(f.eps_growth))]],
    ["Price & risk", [row("Performance 1 M", signed(f.perf_1m)), row("Performance 3 M", signed(f.perf_3m)), row("Year to date", signed(f.perf_ytd)),
      row("Performance 1 Y", signed(f.perf_1y)), row("Beta (1 Y)", ratio(f.beta), "Above 1 = moves more than the market"),
      row("Volatility (month)", pct(f.volatility_1m)), row("Avg volume (30 d)", vol(f.avg_volume))]],
  ];
  $("#keyFigures").innerHTML = groups.map(([t, rows]) => `<div class="kf-group"><div class="kf-title">${t}</div>${rows.join("")}</div>`).join("") +
    (pos == null ? "" : `<div class="range"><div class="kf-title">52-week range</div><div class="range-bar"><span style="left:${pos}%"></span></div>
      <div class="range-ends"><span>${fmt(lo)}</span><span>Now ${fmt(close)} · ${fmt(pos, 0)}% of range</span><span>${fmt(hi)}</span></div></div>`);
  $("#kfMeta").textContent = (d.fundamentals || {}).error ? "Couldn't load company figures" : "Last 12 months of reported results · TradingView";
}

function renderFundamentals(d) {
  renderKeyFigures(d);
  const f = d.fundamentals || {}, q = f.quality || {};
  const v = $("#verdict");
  v.className = `verdict tone-${d.verdict ? d.verdict.tone : "neutral"}`;
  v.innerHTML = `<span class="k">Combined view: company + chart</span>${esc(d.verdict ? d.verdict.text : "")}`;
  $("#fundBadge").innerHTML = qbadge(q.label, q.level, q.score);
  const trName = (x) => (x && AR_UI() && typeof tr === "function" ? tr(x) || x : x);  // sector names in Arabic too
  $("#fundMeta").textContent = [trName(f.sector), f.industry !== f.sector ? trName(f.industry) : "",
    f.market_cap ? L(`market cap ${fmt(f.market_cap / 1e9, 1)} bn EGP`, `القيمة السوقية ${fmt(f.market_cap / 1e9, 1)} مليار جنيه`) : ""].filter(Boolean).join(" · ");
  $("#fundWhy").textContent = (f.error ? "Couldn't load fundamentals: " : "") + (q.why || "") + (f.bank ? " Bank: margin and debt checks don't apply to banks and are skipped." : "");
  const unit = (r) => (r.value == null ? "–" : `${fmt(r.value, r.unit === "%" ? 1 : 2)}${r.unit}`);
  const peer = (r) => { const p = (f.peers || {})[r.key]; return p ? `${p.group} median ${fmt(p.median, r.unit === "%" ? 1 : 2)}${r.unit}` : ""; };
  $("#fundGrid").innerHTML = (f.rules || []).map((r) => `<div class="metric ${r.score == null ? "qn" : `q${r.score}`}">
      <div class="t"><span>${esc(r.title)}</span><span class="chip-s">${esc(r.label)}</span></div>
      <div class="v">${unit(r)}</div><div class="w">${esc(r.why)}</div>${peer(r) ? `<div class="w">${esc(peer(r))}</div>` : ""}</div>`).join("")
    || `<div class="muted">No company data for ${esc(d.symbol)}.</div>`;
}
$("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); analyse($("#symbol").value); });
$("#csvBtn").addEventListener("click", async () => {
  $("#error").classList.add("hidden");
  const d = await api("analyze_csv", $("#symbol").value.trim());
  render(d);
  if (d && !d.error && !d.cancelled) toast(`Analysed ${d.symbol} from your CSV`);
});

/* ---------- charts ---------- */
const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim();  // body: the colour-blind colours are set there
function chartOpts() {
  return { autoSize: true, handleScroll: { vertTouchDrag: false }, localization: { locale: LOC() }, layout: { background: { type: "solid", color: "transparent" }, textColor: css("--muted"), fontFamily: "Segoe UI, sans-serif" },
    grid: { vertLines: { color: css("--line") }, horzLines: { color: css("--line") } },
    rightPriceScale: { borderColor: css("--line") }, timeScale: { borderColor: css("--line"), rightOffset: 4 }, crosshair: { mode: 0 } };
}
function drawCharts(d, chart = d.chart) {
  const LC = window.LightweightCharts;
  if (!LC) { $("#priceChart").textContent = "Chart library failed to load."; return; }
  if (charts) charts.destroy();
  const pc = LC.createChart($("#priceChart"), chartOpts());
  const rc = LC.createChart($("#rsiChart"), { ...chartOpts(), timeScale: { ...chartOpts().timeScale, visible: false } });
  const mc = LC.createChart($("#macdChart"), { ...chartOpts(), timeScale: { ...chartOpts().timeScale, visible: false } });
  (chart.periods || []).forEach((p, i) => { $$(".ma-lbl")[i].textContent = `MA${p}`; });
  const candles = pc.addCandlestickSeries({ upColor: css("--up"), downColor: css("--down"), wickUpColor: css("--up"), wickDownColor: css("--down"), borderVisible: false });
  candles.setData(chart.candles);
  // 4.0: the date and prices of the bar under the finger or mouse (the last bar otherwise)
  const readout = (c, t) => { $("#readout").innerHTML = c ? `<span class="ltr">${esc(typeof t === "object" ? `${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}` : String(t))}</span> · ${L("Open", "فتح")} ${fmt(c.open)} · ${L("High", "أعلى")} ${fmt(c.high)} · ${L("Low", "أدنى")} ${fmt(c.low)} · ${L("Close", "إغلاق")} <b>${fmt(c.close)}</b>` : ""; };
  const lastC = chart.candles[chart.candles.length - 1];
  readout(lastC, lastC && lastC.time);
  pc.subscribeCrosshairMove((p) => { const c = p && p.time && p.seriesData.get(candles); readout(c || lastC, c ? p.time : lastC && lastC.time); });
  candles.priceScale().applyOptions({ scaleMargins: { top: 0.06, bottom: 0.24 } });
  const vol = pc.addHistogramSeries({ priceScaleId: "", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
  vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
  const volData = () => chart.volume.map((v) => ({ time: v.time, value: v.value, color: v.up ? css("--up") + "55" : css("--down") + "55" }));
  vol.setData(volData());
  const line = (key, color) => { const s = pc.addLineSeries({ color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }); s.setData(chart[key]); return s; };
  const mas = { ma5: line("ma5", css("--ma5")), ma9: line("ma9", css("--ma9")), ma18: line("ma18", css("--ma18")) };

  const lv = d.levels.recent_90d;
  let lines = [];
  const drawLevels = (on) => {
    lines.forEach((l) => candles.removePriceLine(l)); lines = [];
    if (!on) return;
    lv.supports_nearest_first.slice(0, 2).forEach((p, i) => lines.push(candles.createPriceLine({ price: p, color: css("--sup"), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: `S${i + 1}` })));
    lv.resistances_nearest_first.slice(0, 2).forEach((p, i) => lines.push(candles.createPriceLine({ price: p, color: css("--res"), lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: `R${i + 1}` })));
  };
  const markers = chart.swings.map((s) => ({ time: s.time, position: s.type === "H" ? "aboveBar" : "belowBar",
    color: s.type === "H" ? css("--res") : css("--sup"), shape: s.type === "H" ? "arrowDown" : "arrowUp", size: 0.7 }))
    .sort((a, b) => (a.time < b.time ? -1 : 1));
  const drawSwings = (on) => candles.setMarkers(on ? markers : []);

  // RSI: pad with blank points so both charts share bar indexes and scroll together
  const rsiMap = new Map(chart.rsi.map((p) => [p.time, p.value]));
  const rsi = rc.addLineSeries({ color: css("--accent-2"), lineWidth: 2, priceLineVisible: false });
  rsi.setData(chart.candles.map((c) => (rsiMap.has(c.time) ? { time: c.time, value: rsiMap.get(c.time) } : { time: c.time })));
  [[70, css("--rm3")], [50, css("--muted")], [30, css("--r2")]].forEach(([p, c]) => rsi.createPriceLine({ price: p, color: c, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "" }));
  rsi.priceScale().applyOptions({ autoScale: false, scaleMargins: { top: 0.1, bottom: 0.1 } });
  rsi.applyOptions({ autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });

  // MACD 12/26/9, padded like RSI so all three charts share bar indexes
  const pad = (pts) => { const m = new Map(pts.map((p) => [p.time, p.value])); return chart.candles.map((c) => (m.has(c.time) ? { time: c.time, value: m.get(c.time) } : { time: c.time })); };
  const histData = () => pad(chart.macd_hist).map((p) => (p.value == null ? p : { ...p, color: (p.value >= 0 ? css("--up") : css("--down")) + "88" }));
  const mHist = mc.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
  mHist.setData(histData());
  const mLine = mc.addLineSeries({ color: css("--ma18"), lineWidth: 2, priceLineVisible: false, crosshairMarkerVisible: false });
  mLine.setData(pad(chart.macd));
  const mSig = mc.addLineSeries({ color: css("--ma9"), lineWidth: 2, priceLineVisible: false, crosshairMarkerVisible: false });
  mSig.setData(pad(chart.macd_signal));

  let syncing = false;
  const all = [pc, rc, mc];
  all.forEach((from) => from.timeScale().subscribeVisibleLogicalRangeChange((r) => {
    if (syncing || !r) return; syncing = true; all.forEach((to) => to !== from && to.timeScale().setVisibleLogicalRange(r)); syncing = false;
  }));

  const state = { ma5: true, ma9: true, ma18: true, levels: true, swings: true };
  $$("#toggles input").forEach((cb) => { cb.checked = state[cb.dataset.layer]; });
  const apply = () => {
    Object.entries(mas).forEach(([k, s]) => s.applyOptions({ visible: state[k] }));
    drawLevels(state.levels); drawSwings(state.swings);
  };
  apply();
  // Period buttons: show the candles of the last N calendar days (5D .. 2Y); works for daily and weekly candles
  const fit = () => {
    const c = chart.candles, n = c.length, last = new Date(c[n - 1].time);
    const cut = new Date(last - rangeDays * 864e5).toISOString().slice(0, 10);
    const shown = c.filter((x) => x.time > cut).length;
    // room on the right, so the S1/R1 labels don't cover the newest candles (about 44 px on any screen)
    const wide = Math.max(200, $("#priceChart").clientWidth - 70), gap = Math.max(1, Math.max(shown, 2) * 44 / (wide - 44));
    pc.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - Math.max(shown, 2)) - 0.5, to: n + gap });
  };
  fit(); requestAnimationFrame(fit);  // again after the RSI and MACD panes settle, or their first layout resets the range
  charts = {
    fit,
    toggle: (k, v) => { state[k] = v; apply(); },
    restyle: () => {
      all.forEach((c) => c.applyOptions(chartOpts())); rc.applyOptions({ timeScale: { visible: false } }); mc.applyOptions({ timeScale: { visible: false } });
      mHist.setData(histData()); mLine.applyOptions({ color: css("--ma18") }); mSig.applyOptions({ color: css("--ma9") });
      candles.applyOptions({ upColor: css("--up"), downColor: css("--down"), wickUpColor: css("--up"), wickDownColor: css("--down") });
      mas.ma5.applyOptions({ color: css("--ma5") }); mas.ma9.applyOptions({ color: css("--ma9") }); mas.ma18.applyOptions({ color: css("--ma18") });
      vol.setData(volData()); apply();
    },
    destroy: () => all.forEach((c) => c.remove()),
    shot: () => pc.takeScreenshot(),
  };
}
$$("#toggles input").forEach((cb) => cb.addEventListener("change", () => charts && charts.toggle(cb.dataset.layer, cb.checked)));
let rangeDays = 183;
$$("#rng button").forEach((b) => b.addEventListener("click", () => {
  rangeDays = Number(b.dataset.days);
  $$("#rng button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  if (charts) charts.fit();
}));
// Moving averages: fast / mid / slow, saved in settings; they drive the chart and the signals (Alarm, First, Confirm)
$("#maForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const ma = $$("#maForm input").map((x) => Number(x.value));
  const r = await api("save_settings", { ma });
  if (!r || r.error) return toast(r ? r.error : "Couldn't save");
  settings.ma = r.ma;
  toast(`Moving averages ${r.ma.join(" / ")} saved`);
  if (current && !current.source.startsWith("CSV")) analyse(current.symbol);
});
$("#maReset").addEventListener("click", () => { [5, 9, 18].forEach((v, i) => { $$("#maForm input")[i].value = v; }); $("#maForm").requestSubmit(); });

$("#checklist").addEventListener("change", async (e) => {
  const cb = e.target.closest(".step-on");
  if (!cb || !current) return;
  const off = $$("#checklist .step-on").filter((x) => !x.checked).map((x) => Number(x.dataset.n));
  const s = await api("save_settings", { steps_off: off });
  if (!s || s.error) return toast(s ? s.error : "Couldn't save");
  settings.steps_off = s.steps_off;
  const before = current.signal.label;
  const r = await api("rescore", current.symbol);
  if (!r || r.error) return toast(r ? r.error : "Couldn't update the signal");
  render({ ...current, ...r });
  toast(r.signal.label === before ? `Signal unchanged: ${before}` : `Signal: ${before} → ${r.signal.label}`);
});

/* ---------- market health ---------- */
// One plain line under the market label, so "Weak" on a rising day doesn't look like a mistake
const HEALTH_WHY = {
  Healthy: "Healthy: EGX30 is above its 50- and 200-day averages and most stocks are above their 50-day average.",
  Mixed: "Mixed: the index and most stocks point in different directions over the last 50 and 200 days.",
  Weak: "Weak describes the longer trend (the 50- and 200-day averages), so one rising day doesn't change it.",
};
async function loadHealth() {
  const h = await api("market_health"), box = $("#health");
  if (!h || h.error) { box.classList.add("hidden"); return; }
  const tone = { Healthy: "r2", Mixed: "r0", Weak: "rm3" }[h.label];
  const side = (avg) => (h.egx30 > avg ? "above" : "below");
  box.innerHTML = `<span class="badge ${tone}">Market: ${esc(h.label)}</span>
    <span><b>EGX30 ${fmt(h.egx30, 0)}</b> ${signed(h.egx30_change)}</span>
    <span>${side(h.egx30_sma50)} its 50-day average, ${side(h.egx30_sma200)} its 200-day</span>
    <span>${h.above_sma50_pct}% of ${h.stocks} stocks above their 50-day average (${h.above_sma200_pct}% above 200-day)</span>
    <span>${h.advancers} up · ${h.decliners} down today</span>
    <span class="muted tiny health-why">${esc(HEALTH_WHY[h.label] || "")}</span>`;
  box.title = "Healthy: EGX30 above its 50- and 200-day averages and most stocks above their 50-day average. Weak: the opposite. TradingView, end of day.";
  box.classList.remove("hidden");
  drawIndustries(h.industries || []);
}
function drawIndustries(rows) {
  const tone = { Healthy: "r2", Mixed: "r0", Weak: "rm3" };
  // 3.2 heatmap: green for up, red for down, stronger for bigger moves (3% or more = full colour)
  $("#heatmap").innerHTML = [...rows].sort((a, b) => (b.avg_change ?? 0) - (a.avg_change ?? 0)).map((r) => {
    const c = r.avg_change ?? 0, k = Math.min(Math.abs(c) / 3, 1) * 55 + 8;
    return `<div class="heat" style="background:color-mix(in srgb, var(${c >= 0 ? "--r2" : "--rm3"}) ${k.toFixed(0)}%, var(--panel))" title="${esc(r.sector)}: ${r.advancers} up, ${r.decliners} down">
      <b>${esc(r.industry)}</b>${signed(c)} · ${r.stocks}</div>`;
  }).join("");
  $("#iTable tbody").innerHTML = rows.map((r) => `<tr>
      <td><b>${esc(r.industry)}</b><div class="muted tiny">${esc(r.sector)}</div></td>
      <td class="num">${r.stocks}</td><td class="num">${r.above_sma50_pct ?? "–"}%</td><td class="num">${r.above_sma200_pct ?? "–"}%</td>
      <td class="num">${r.advancers} / ${r.decliners}</td><td class="num">${signed(r.avg_change)}</td>
      <td>${tone[r.label] ? `<span class="badge ${tone[r.label]}">${esc(r.label)}</span>` : `<span class="muted tiny">${esc(r.label)}</span>`}</td></tr>`).join("")
    || `<tr><td colspan="7" class="muted center">No industry data.</td></tr>`;
}

/* ---------- trade plan ---------- */
let planTimer;
async function updatePlan() {
  if (!current) return;
  const cash = $("#cash").value, risk = $("#risk").value;
  const [p, sp] = await Promise.all([api("plan", current.symbol, cash, risk), api("short_plan", current.symbol, cash, risk)]);
  drawShort(sp);
  lastPlan = p && !p.error ? p : null;  // 4.0: the share picture and "Add to portfolio" use it
  const box = $("#plan");
  const kn = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  if (p.error) { box.innerHTML = `<div class="warn">${esc(p.error)}</div>`; kn("#knStop", "–"); kn("#knTarget", "–"); return; }
  kn("#knStop", fmt(p.stop)); kn("#knTarget", fmt(p.target));
  const rows = [["Entry (last close)", `${fmt(p.entry)} EGP`], ["Stop (below support)", `${fmt(p.stop)} EGP`],
    [current.kind === "metal" ? "Risk per gram" : "Risk per share", `${fmt(p.risk_per_share)} (${fmt(p.risk_pct, 1)}%)`], ["Target (2R)", `${fmt(p.target)} EGP`]];
  if (p.first_resistance) rows.push(["First resistance", `${fmt(p.first_resistance)} EGP`]);
  if (p.shares != null) rows.push([current.kind === "metal" ? "Grams" : "Shares", fmt(p.shares, 0)], ["Cost", `${fmt(p.cost, 0)} EGP`], ["Loss if stopped", `${fmt(p.loss_at_stop, 0)} EGP (${fmt(p.loss_pct_of_cash, 1)}%)`]);
  const note = current.signal.rung < 2 ? "<div class='warn'>The signal isn't a First or Confirm Buy: treat this as a plan to have ready, not a trade for today.</div>" : "";
  box.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>${(p.warnings || []).map((w) => `<div class="warn">${esc(w)}</div>`).join("")}${note}`;
}
["#cash", "#risk"].forEach((id) => $(id).addEventListener("input", () => {
  clearTimeout(planTimer);
  planTimer = setTimeout(() => { save({ cash: Number($("#cash").value) || 0, risk_pct: Number($("#risk").value) || 2 }); updatePlan(); }, 300);
}));

/* 3.2: "If you short": only for stocks on the short-selling list, and never at the Rookie level */
function drawShort(p) {
  const box = $("#aShortBox");
  box.classList.toggle("hidden", !p || !!p.not_listed || !current);
  if (!p || p.not_listed || !current) return;
  if (p.error) { $("#aShort").innerHTML = `<div class="why">${esc(p.error)}</div>`; return; }
  const sell = current.signal.rung <= -2;
  const head = sell ? L("A sell signal: a short can be considered, with the stop set before you sell.", "إشارة بيع: يمكن التفكير في البيع على المكشوف، مع تحديد وقف الخسارة قبل البيع.")
    : L("No sell signal: don't short now. Keep this plan ready in case the signal turns.", "لا توجد إشارة بيع: لا تبع على المكشوف الآن. احتفظ بهذه الخطة جاهزة إن تغيرت الإشارة.");
  const rows = [[L("Sell at (last close)", "البيع عند (آخر إغلاق)"), `${fmt(p.entry)} EGP`], [L("Stop (above resistance)", "وقف الخسارة (فوق المقاومة)"), `${fmt(p.stop)} EGP`],
    [L("Target (support)", "الهدف (الدعم)"), `${fmt(p.target)} EGP`], [L("Margin call at", "طلب تغطية الهامش عند"), `${fmt(p.margin_call)} EGP`],
    [L("Forced buy-back at", "إعادة الشراء الإجبارية عند"), `${fmt(p.forced)} EGP`]];
  if (p.shares != null) rows.push([L("Shares", "الأسهم"), fmt(p.shares, 0)], [L("Margin needed (50%)", "الهامش المطلوب (50%)"), `${fmt(p.margin, 0)} EGP`],
    [L("Loss if stopped", "الخسارة عند الوقف"), `${fmt(p.loss_at_stop, 0)} EGP (${fmt(p.loss_pct_of_cash, 1)}%)`]);
  $("#aShort").innerHTML = `<p>${head}</p><div class="plan"><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl></div>`
    + (p.warnings || []).map((w) => `<div class="warn">${esc(w)}</div>`).join("")
    + `<p class="muted tiny">${L("A short loses when the price rises, and the rise has no ceiling. You pay a lending fee and any dividend paid while you are short, and the lender sets the period (at least 3 days). Short selling is generally not Sharia-compliant.",
      "البيع على المكشوف يخسر عندما يرتفع السعر، ولا سقف للارتفاع. تدفع رسوم الاقتراض وأي توزيعات تُصرف أثناء البيع، والمُقرض يحدد المدة (3 أيام على الأقل). البيع على المكشوف غير متوافق مع الشريعة عمومًا.")}</p>`;
}

/* ---------- watchlist ---------- */
function drawChips() {
  $("#wChips").innerHTML = settings.watchlist.map((s) => `<span class="chip">${esc(s)}${arName(s)}<button class="x" data-del="${esc(s)}" aria-label="Remove ${esc(s)}">✕</button></span>`).join("");
  $("#quick").innerHTML = settings.watchlist.map((s) => `<button class="chip" data-go="${esc(s)}">${esc(s)}${arName(s)}</button>`).join("");
  drawLists();
}
document.addEventListener("click", (e) => {
  // 4.0 phone list cards: ▾ opens the row's numbers instead of going to Analyze
  const more = e.target.closest("[data-more]");
  if (more) { const tr = more.closest("tr"), open = tr.classList.toggle("open"); more.setAttribute("aria-expanded", String(open)); more.textContent = open ? "▴" : "▾"; return; }
  const del = e.target.closest("[data-del]"), gotoBtn = e.target.closest("[data-go]"), link = e.target.closest("[data-url]");
  if (del) { saveWatch(settings.watchlist.filter((s) => s !== del.dataset.del)); drawChips(); }
  if (gotoBtn) analyse(gotoBtn.dataset.go);
  if (link) { e.preventDefault(); api("open_url", link.dataset.url); }
});
$("#addForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const s = findCode($("#addSym").value);
  if (!s) return;
  if (settings.watchlist.includes(s)) { $("#addSym").value = ""; return toast(L(`${s} is already in your watchlist`, `${s} موجود في قائمة المتابعة بالفعل`)); }
  busy(e.target.querySelector('button[type="submit"]'), L("Checking…", "جارٍ التحقق…"), async () => {
    const c = await api("check_code", s);
    if (!c || !c.ok) return notEgx(c, s);
    saveWatch([...settings.watchlist, s]);
    $("#addSym").value = ""; drawChips();
  });
});
$("#scanBtn").addEventListener("click", async () => {
  const btn = $("#scanBtn"), body = $("#wTable tbody");
  if (!settings.watchlist.length) return toast("Add a stock first");
  btn.disabled = true; btn.textContent = "Scanning…";
  body.innerHTML = `<tr><td colspan="15" class="muted center">Checking ${settings.watchlist.length} stocks…</td></tr>`;
  try {
    const rows = await api("scan", settings.watchlist);
    rows.sort((a, b) => (b.score ?? -99) - (a.score ?? -99) || (b.quality_score ?? -1) - (a.quality_score ?? -1));
    fillTable("#wTable", rows); scanAt = Date.now();
    if (innerWidth <= 760 && $("#page-watchlist").classList.contains("active")) $("#wTable").scrollIntoView({ block: "start" });  // the results sit below the chips on a phone
  } finally { btn.disabled = false; btn.textContent = "Scan all"; }
});
const ratio = (v) => (v == null ? "–" : fmt(v, 2));
function resultRow(r) {
  if (r.error) return `<tr><td><b>${esc(r.symbol)}</b></td><td colspan="14" class="why">${esc(r.error)}</td></tr>`;
  return `<tr class="click" data-go="${esc(r.symbol)}" tabindex="0" title="${esc(r.verdict ? r.verdict.text : "")}">
    <td><b class="code">${esc(r.symbol)}</b>${halal(r.symbol)}<button class="more-btn" data-more aria-expanded="false" aria-label="${L("Show details", "عرض التفاصيل")}">▾</button><div class="muted tiny ellipsis" dir="auto">${esc(nm(r.symbol, r.name))}</div></td>
    <td class="num">${fmt(r.close)}<div class="muted tiny">${esc(dt(r.date))}</div></td><td>${badge(r.rung)}</td><td class="num">${r.score == null ? "–" : plus(r.score)}</td>
    <td>${qbadge(r.quality, r.quality_level, r.quality_score)}</td>
    <td class="num" data-label="P/E">${ratio(r.pe)}</td><td class="num" data-label="P/B">${ratio(r.pb)}</td><td class="num" data-label="ROE">${pct(r.roe)}</td><td class="num" data-label="${L("Net margin", "هامش صافي")}">${pct(r.net_margin)}</td>
    <td class="num" data-label="${L("Debt/Eq.", "الدين/الملكية")}">${ratio(r.debt_to_equity)}</td><td class="num" data-label="${L("EPS growth", "نمو الربحية")}">${signed(r.eps_growth)}</td><td class="num" data-label="${L("Div. yield", "عائد التوزيع")}">${pct(r.dividend_yield)}</td>
    <td class="num" data-label="${L("Mkt cap", "القيمة السوقية")}">${big(r.market_cap)}</td><td class="num" data-label="${L("This year", "منذ بداية العام")}">${signed(r.perf_ytd)}</td><td>${verdictChip(r.verdict)}</td></tr>`;
}
// Tables keep their rows so a header click can re-sort them; missing values always sort last
const tableRows = {};
let scanAt = 0;  // when the watchlist was last scanned (Home reuses a scan for 15 minutes)
const ROW_FN = {};  // tables with their own columns (2.3: dividends, plan)
function fillTable(id, rows) { tableRows[id] = rows; $(`${id} tbody`).innerHTML = rows.map(ROW_FN[id] || resultRow).join(""); }
$$("th[data-sort]").forEach((th) => th.addEventListener("click", () => {
  const table = th.closest("table"), id = `#${table.id}`, key = th.dataset.sort, rows = tableRows[id];
  if (!rows || !rows.length) return;
  const dir = th.dataset.dir === "desc" ? "asc" : "desc";
  $$("th", table).forEach((h) => { delete h.dataset.dir; }); th.dataset.dir = dir;
  const val = (r) => (key === "verdict" ? r.verdict && r.verdict.short : r[key]);
  fillTable(id, [...rows].sort((a, b) => {
    const x = val(a), y = val(b);
    if (x == null || y == null) return (x == null) - (y == null);
    return (typeof x === "string" ? x.localeCompare(y) : x - y) * (dir === "asc" ? 1 : -1);
  }));
}));

/* ---------- screener ---------- */
async function loadSectors() {
  const s = await api("sectors");
  if (Array.isArray(s)) $("#fSector").innerHTML = `<option value="">All sectors</option>` + s.map((x) => `<option>${esc(x)}</option>`).join("");
  restoreScreener();
}
/* 4.0: quick presets, the last filters remembered, a result count, a sort menu for phones, clearer empty and loading states */
const PRESETS = { best: [2, 2, false, false], buys: [1, 1, false, false], sharia: [1, 1, true, false], short: [1, -3, false, true], all: [1, -3, false, false] };
$("#sPresets").addEventListener("click", (e) => {
  const b = e.target.closest("[data-preset]"); if (!b) return;
  const [q, s, sh, sht] = PRESETS[b.dataset.preset];
  $("#fQuality").value = q; $("#fSignal").value = s; $("#fSharia").checked = sh; $("#fShort").checked = sht; $("#fSector").value = "";
  $$("#sPresets .chip").forEach((c) => c.classList.toggle("on", c === b));
  $("#runScreener").click();
});
function restoreScreener() {
  const f = settings.screener; if (!f) return;
  $("#fQuality").value = f.q; $("#fSignal").value = f.s; $("#fSector").value = f.sec || ""; $("#fSharia").checked = !!f.sh; $("#fShort").checked = !!f.sht;
}
function sortScreener() {
  const key = $("#sSort").value, rows = tableRows["#sTable"]; if (!rows || !rows.length) return;
  const asc = key === "pe" || key === "symbol";
  fillTable("#sTable", [...rows].sort((a, b) => {
    const x = a[key], y = b[key];
    if (x == null || y == null) return (x == null) - (y == null);
    return (typeof x === "string" ? x.localeCompare(y) : x - y) * (asc ? 1 : -1);
  }));
}
$("#sSort").addEventListener("change", sortScreener);
$("#sTable").addEventListener("click", (e) => {
  const w = e.target.closest("[data-widen]"); if (!w) return;
  if (w.dataset.widen === "q") $("#fQuality").value = 1; else $("#fSignal").value = 1;
  $("#runScreener").click();
});
$("#runScreener").addEventListener("click", async () => {
  const btn = $("#runScreener"), body = $("#sTable tbody");
  btn.disabled = true; btn.textContent = L("Screening…", "جارٍ الفرز…");
  body.innerHTML = `<tr><td colspan="15" class="muted center">${L("Rating every EGX company, then checking the best ones. This takes about 20 to 40 seconds.", "تقييم كل شركات البورصة ثم فحص أفضلها. يستغرق ذلك من 20 إلى 40 ثانية تقريبًا.")}</td></tr>` +
    `<tr class="skel-row"><td colspan="15"><div class="skeleton h40"></div></td></tr>`.repeat(4);
  $("#sSummary").textContent = ""; $("#sCount").textContent = "";
  const f = { q: Number($("#fQuality").value), s: Number($("#fSignal").value), sec: $("#fSector").value, sh: $("#fSharia").checked, sht: !rookie() && $("#fShort").checked };
  save({ screener: f });
  try {
    const r = await api("screener", f.q, f.s, f.sec, f.sh, f.sht);
    if (r.error) { body.innerHTML = `<tr><td colspan="15" class="why">${esc(r.error)}</td></tr>`; return; }
    $("#sCount").textContent = L(`${r.results.length} ${r.results.length === 1 ? "match" : "matches"}`, `${r.results.length} نتيجة`);
    $("#sSummary").textContent = `Rated ${r.rated} companies · ${r.passed_quality} met the quality filter · checked the top ${r.checked} with technical and fundamental analysis` +
      (r.skipped_no_prices ? ` · ${r.skipped_no_prices} skipped (no price history)` : "") + ` · ${r.results.length} match. Click a column header to sort.`;
    fillTable("#sTable", r.results); sortScreener();
    if (!r.results.length) body.innerHTML = `<tr><td colspan="15" class="muted center">${L("No company matches right now.", "لا توجد شركة مطابقة الآن.")}<div class="btn-row center-row">` +
      (f.q === 2 ? `<button class="ghost small" data-widen="q">${L("Include Fair companies", "أضف الشركات المتوسطة")}</button>` : "") +
      (f.s === 2 ? `<button class="ghost small" data-widen="s">${L("Include Alarm Buy", "أضف تنبيه الشراء")}</button>` : "") + `</div></td></tr>`;
  } finally { btn.disabled = false; btn.textContent = L("Run screener", "شغّل الفرز"); }
});
$("#sTable").addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-go]"); if (tr && e.key === "Enter") analyse(tr.dataset.go); });
$("#homePair").addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-go]"); if (tr && e.key === "Enter") analyse(tr.dataset.go); });
$("#wTable").addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-go]"); if (tr && e.key === "Enter") analyse(tr.dataset.go); });

/* ---------- 3.0: Home dashboard by level, budget and how to invest ---------- */
const LEVELS = {
  rookie: { cards: ["steps", "budget", "portfolio", "watchlist", "learn"],
    en: "Rookie: the first steps, explained one at a time, with your watchlist, your budget and what you own.",
    ar: "مبتدئ: الخطوات الأولى مشروحة خطوة بخطوة، مع قائمة المتابعة وميزانيتك وما تملكه." },
  intermediate: { cards: ["portfolio", "watchlist", "budget", "market", "steps"],
    en: "Intermediate: your portfolio, watchlist and budget first, then the market.",
    ar: "متوسط: محفظتك وقائمة المتابعة وميزانيتك أولًا، ثم حالة السوق." },
  advanced: { cards: ["market", "portfolio", "watchlist", "calendar", "budget"],
    en: "Advanced: the market, your watchlist and the next rate decisions, with your portfolio.",
    ar: "متقدم: السوق وقائمة المتابعة وقرارات الفائدة القادمة، مع محفظتك." },
  professional: { cards: ["market", "portfolio", "watchlist", "calendar", "tools", "budget"],
    en: "Professional: everything at a glance, with shortcuts to the screener, the plan and the exports.",
    ar: "محترف: كل شيء في نظرة واحدة، مع اختصارات لفرز الأسهم والخطة والتصدير." },
};
const homeCard = (title, body, wide = false, action = "") => `<div class="card home-card${wide ? " wide" : ""}"><div class="card-head"><h3>${title}</h3>${action}</div>${body}</div>`;  // 3.2: the card's main button sits on the heading line
const kv = (k, v, cls = "") => `<div class="kf-row"><span>${k}</span><b class="${cls}">${v}</b></div>`;
const goBtn = (page, label, extra = "") => `<button class="ghost small" data-home-go="${page}"${extra}>${label}</button>`;

function homeSteps(rookie) {
  const analysed = Object.keys(JSON.parse(localStorage.getItem("lastResults") || "{}")).length > 0;
  const steps = [
    [!!settings.budget, L("Set your budget", "حدّد ميزانيتك"), "portfolio", "#budgetCard",
      L("Keep 3 to 12 months of spending aside before you invest, so you never have to sell at a bad time.", "احتفظ بمصروف 3 إلى 12 شهرًا جانبًا قبل أن تستثمر، حتى لا تضطر للبيع في وقت سيئ.")],
    [!!settings.profile, L("Answer the risk questions", "أجب عن أسئلة المخاطرة"), "wizard", "",
      L("Six questions set how much you risk per trade and how many stocks you hold.", "ستة أسئلة تحدد ما تخاطر به في كل صفقة وعدد الأسهم التي تملكها.")],
    [(settings.watchlist || []).length > 0, L("Build a watchlist", "أنشئ قائمة متابعة"), "watchlist", "",
      L("Follow a few companies you understand. Start with strong ones, and Sharia-compliant ones if that matters to you.", "تابع شركات قليلة تفهمها. ابدأ بالقوية منها، والمتوافقة مع الشريعة إن كان ذلك يهمك.")],
    [analysed, L("Analyze a stock and read its signal", "حلّل سهمًا واقرأ إشارته"), "analyze", "",
      L("Buy only on a buy signal from your rules, and set the stop before you buy.", "اشترِ فقط عند إشارة شراء تسمح بها قواعدك، وحدّد وقف الخسارة قبل الشراء.")],
    [(settings.portfolio || []).length > 0, L("Add what you own", "أضف ما تملكه"), "portfolio", "",
      L("The app then tells you, each day, what a shareholder should do.", "سيخبرك التطبيق يوميًا بما يجب أن يفعله حامل السهم.")],
  ];
  // a finished step stays active: its name says what to do next time (e.g. "Rebuild watchlist")
  const again = [L("Update your budget", "حدّث ميزانيتك"), L("Review your risk answers", "راجع إجابات المخاطرة"), L("Rebuild watchlist", "أعد بناء قائمة المتابعة"),
    L("Analyze another stock", "حلّل سهمًا آخر"), L("Update what you own", "حدّث ما تملكه")];
  steps.forEach((s, i) => { if (s[0]) s[1] = again[i]; });
  const done = steps.filter((s) => s[0]).length;
  return homeCard(L("How to invest: your next steps", "كيف تستثمر: خطواتك التالية"),
    `<p class="muted tiny">${L(`${done} of ${steps.length} done`, `أنجزت ${done} من ${steps.length}`)}</p><ol class="home-steps">` +
    steps.map(([ok, title, page, anchor, why]) => `<li class="${ok ? "done" : ""}"><span class="tick">${ok ? "✓" : ""}</span><div>
      <a href="#" data-home-go="${page}" data-anchor="${anchor}">${title}</a>${rookie ? `<div class="muted tiny">${why}</div>` : ""}</div></li>`).join("") + `</ol>`, rookie);
}

async function homeBudget() {
  const b = await api("budget");
  if (!b || b.empty || b.error) return homeCard(L("Budget", "الميزانية"),
    `<p class="muted">${L("Enter your income, spending and savings to see how much you can invest.", "أدخل دخلك ومصروفك ومدخراتك لترى المبلغ الذي يمكنك استثماره.")}</p>${goBtn("portfolio", L("Set your budget", "حدّد ميزانيتك"), ' data-anchor="#budgetCard"')}`);
  const fund = b.emergency_gap ? L(`${fmt(b.emergency_gap, 0)} EGP still to save`, `باقٍ ${fmt(b.emergency_gap, 0)} جنيه للادخار`) : L("Full", "مكتمل");
  return homeCard(L("Budget", "الميزانية"), kv(L("Free to invest now", "متاح للاستثمار الآن"), `${fmt(b.free_now, 0)} EGP`) +
    kv(L("Invest each month", "استثمر شهريًا"), `${fmt(b.monthly_invest, 0)} EGP`) + kv(L("Emergency fund", "صندوق الطوارئ"), fund, b.emergency_gap ? "neg" : "pos") +
    kv(L("You save", "تدّخر"), `${fmt(b.save_rate, 1)}%`) + goBtn("portfolio", L("Open budget", "افتح الميزانية"), ' data-anchor="#budgetCard"'));
}

/* one table style for Portfolio and Watchlist on Home: code, price, day change, signal */
function homeTable(rows, extra) {
  if (!rows.length) return "";
  return `<div class="table-wrap home-table${extra ? " has-extra" : ""}"><table class="table"><thead><tr><th>${L("Code", "الرمز")}</th><th class="num">${L("Price", "السعر")}</th>`
    + `<th class="num">${L("Today", "اليوم")}</th>${extra ? `<th class="num">${extra.head}</th>` : ""}<th>${L("Signal", "الإشارة")}</th></tr></thead><tbody>`
    + rows.map((r) => `<tr data-go="${esc(r.symbol)}" tabindex="0"><td><b>${esc(r.symbol)}</b>${halal(r.symbol)}</td><td class="num">${r.close == null ? "–" : fmt(r.close)}</td>`
      + `<td class="num">${signed(r.chg)}</td>${extra ? `<td class="num">${extra.cell(r)}</td>` : ""}<td>${r.rung == null ? "–" : badge(r.rung)}</td></tr>`).join("")
    + `</tbody></table></div>`;
}
const homeCache = {};
const homeApi = (name, ...args) => (homeCache[name] = homeCache[name] || api(name, ...args).catch(() => null));

async function homePortfolio() {
  const title = L("Portfolio", "المحفظة");
  if (!(settings.portfolio || []).length) return homeCard(title,
    `<p class="muted">${L("Nothing added yet. Add what you own, or try sample holdings to see how profit, loss and signals look.", "لم تُضف شيئًا بعد. أضف ما تملكه، أو جرّب أسهمًا تجريبية لترى شكل الربح والخسارة والإشارات.")}</p>` +
    `<div class="btn-row">${goBtn("portfolio", L("Add what you own", "أضف ما تملكه"))}${goBtn("sample", L("Try sample data", "جرّب بيانات تجريبية"))}</div>`);
  const p = await homeApi("portfolio");
  if (!p || p.error) return homeCard(title, `<p class="why">${esc(p ? p.error : L("Couldn't load the portfolio", "تعذّر تحميل المحفظة"))}</p>`);
  const sells = p.rows.filter((r) => r.rung < 0).map((r) => r.symbol);
  return homeCard(title, sampleNote() + `<div class="home-sum"><div><span class="k">${L("Value", "القيمة")}</span><b>${fmt(p.value, 0)} EGP</b></div>`
    + `<div><span class="k">${L("Profit / loss", "الربح / الخسارة")}</span><b>${fmt(p.pl, 0)} EGP ${signed(p.pl_pct)}</b></div></div>`
    + homeTable(p.rows.filter((r) => !r.error), { head: L("P/L", "ربح/خسارة"), cell: (r) => signed(r.pl_pct) })
    + (sells.length ? `<p class="why">${L(`Sell signs on ${sells.join(", ")}`, `علامات بيع على ${sells.join("، ")}`)}</p>` : ""), false, goBtn("portfolio", L("Open portfolio", "افتح المحفظة")));
}

async function homeMarket() {
  const h = await homeApi("market_health");
  if (!h || h.error) return homeCard(L("Market", "السوق"), `<p class="muted">${L("Market data is not available right now.", "بيانات السوق غير متاحة الآن.")}</p>`);
  const tone = { Healthy: "r2", Mixed: "r0", Weak: "rm3" }[h.label];
  return homeCard(L("Market", "السوق"), `<span class="badge ${tone}">${esc(h.label)}</span>` +
    kv("EGX30", `${fmt(h.egx30, 0)} (${signed(h.egx30_change)})`) + kv(L("Stocks above 50-day average", "أسهم فوق متوسط 50 يومًا"), `${h.above_sma50_pct}%`) +
    kv(L("Up / down today", "صاعد / هابط اليوم"), `${h.advancers} / ${h.decliners}`));
}

async function homeWatchRows(list) {
  // this session's scan when there is one; otherwise a fresh check of the first 12 stocks
  let rows = Date.now() - scanAt < 15 * 60 * 1000 ? (tableRows["#wTable"] || []).filter((r) => list.includes(r.symbol)) : [];
  if (!rows.length) rows = ((await homeApi("scan", list.slice(0, 12))) || []).filter((r) => !r.error);
  return rows;
}
async function homeWatchlist() {
  const title = L("Watchlist", "قائمة المتابعة"), list = settings.watchlist || [];
  if (!list.length) return homeCard(title,
    `<p class="muted">${L("Nothing added yet. Add a stock to follow its signal every day.", "لم تُضف شيئًا بعد. أضف سهمًا لتتابع إشارته كل يوم.")}</p>` +
    `<div class="btn-row">${goBtn("watchlist", L("Add a stock", "أضف سهمًا"))}${goBtn("sample", L("Try sample data", "جرّب بيانات تجريبية"))}</div>`);
  const rows = await homeWatchRows(list);
  const sig = settings.signals || {}, rungOf = (s) => { const r = rows.find((x) => x.symbol === s); return r ? r.rung : sig[s]; };
  const buys = list.filter((s) => rungOf(s) >= 1), sells = list.filter((s) => rungOf(s) <= -1);
  const best = rows.filter((r) => r.rung != null).sort((a, b) => b.rung - a.rung || (b.score ?? -99) - (a.score ?? -99)).slice(0, 6);
  return homeCard(title, `<div class="home-sum"><div><span class="k">${L("Stocks", "الأسهم")}</span><b>${list.length}</b></div>`
    + `<div><span class="k">${L("Buy signals", "إشارات شراء")}</span><b class="${buys.length ? "pos" : ""}">${buys.length}</b></div>`
    + `<div><span class="k">${L("Sell signals", "إشارات بيع")}</span><b class="${sells.length ? "neg" : ""}">${sells.length}</b></div></div>`
    + homeTable(best), false, goBtn("watchlist", L("Open watchlist", "افتح قائمة المتابعة")));
}

/* the Today strip: four numbers at the top of Home */
async function homeToday() {
  const tile = (k, v, sub, page) => { const inner = `<span class="k">${k}</span><b>${v}</b><span class="s">${sub}</span>`;
    return page ? `<button class="today-tile" data-home-go="${page}">${inner}</button>` : `<div class="today-tile">${inner}</div>`; };
  const [p, h, c] = await Promise.all([(settings.portfolio || []).length ? homeApi("portfolio") : null, homeApi("market_health"), homeApi("calendar")]);
  const port = !(settings.portfolio || []).length ? tile(L("Portfolio today", "المحفظة اليوم"), "–", L("Add what you own", "أضف ما تملكه"), "portfolio")
    : !p || p.error || p.day_pl == null ? tile(L("Portfolio today", "المحفظة اليوم"), p && !p.error ? `${fmt(p.value, 0)} EGP` : "–", L("Day change not available", "تغير اليوم غير متاح"), "portfolio")
    : tile(L("Portfolio today", "المحفظة اليوم"), L(`${p.day_pl >= 0 ? "+" : ""}${fmt(p.day_pl, 0)} EGP`, `\u2067\u2066${p.day_pl >= 0 ? "+" : ""}${fmt(p.day_pl, 0)}\u2069 جنيه\u2069`), `${signed(p.day_pct)} · ${L("value", "القيمة")} ${fmt(p.value, 0)}`, "portfolio");
  const ok = h && !h.error;
  const egx = tile("EGX30", ok ? fmt(h.egx30, 0) : "–", ok ? signed(h.egx30_change) : L("Not available", "غير متاح"), null);
  const tone = ok ? { Healthy: "r2", Mixed: "r0", Weak: "rm3" }[h.label] : "";
  const health = tile(L("Market health", "صحة السوق"), ok ? `<span class="badge ${tone}">${esc(h.label)}</span>` : "–",
    ok ? L(`${h.above_sma50_pct}% above the 50-day average`, `${h.above_sma50_pct}% فوق متوسط 50 يومًا`) : L("Not available", "غير متاح"), null);
  // 4.0: the signals in your watchlist right now (Alarm, First or Confirm, the same as the badges), one tap to the list
  const list = settings.watchlist || [], rows = list.length ? await homeWatchRows(list).catch(() => []) : [];
  const nb = rows.filter((r) => r.rung >= 1).length, ns = rows.filter((r) => r.rung <= -1).length;
  const sigs = !list.length ? tile(L("Signals", "الإشارات"), "–", L("Add stocks to your watchlist", "أضف أسهمًا لقائمة المتابعة"), "watchlist")
    : tile(L("Signals", "الإشارات"), `<span class="pos">▲ ${nb}</span> <span class="neg">▼ ${ns}</span>`,
      L(`buy · sell in your ${rows.length} stocks`, `شراء · بيع في أسهمك الـ${rows.length}`), "watchlist");
  return port + egx + health + sigs;
}

async function homeCalendar() {
  const c = await homeApi("calendar");
  if (!c || c.error || !c.events.length) return homeCard(L("Coming up", "القادم"), `<p class="muted">${L("No dates loaded.", "لا توجد مواعيد.")}</p>`);
  return homeCard(L("Coming up", "القادم"), c.events.slice(0, 3).map((e) => kv(esc(AR_UI() ? e.ar : e.en),
    `${esc(dt(e.date))} · ${L(`${e.days_left} days`, `${e.days_left} يوم`)}`)).join("") + goBtn("calendar", L("Open calendar", "افتح التقويم")));
}

function homeLearn() {
  const tips = [
    [L("A signal is a sign, not a promise", "الإشارة علامة وليست وعدًا"), L("Confirm Buy means several indicators agree. Prices can still fall, so always set a stop.", "شراء مؤكد يعني أن عدة مؤشرات تتفق. قد يهبط السعر رغم ذلك، فحدّد دائمًا وقف الخسارة.")],
    [L("Don't put it all in one stock", "لا تضع كل أموالك في سهم واحد"), L("Your rules cap each stock and each sector, so one bad company can't sink you.", "قواعدك تحدّ من نصيب كل سهم وكل قطاع، فلا تغرقك شركة واحدة سيئة.")],
    [L("Gold protects against a falling pound", "الذهب يحمي من هبوط الجنيه"), L("A part in gold funds or gold balances the risk of stocks. See Gold & Silver.", "جزء في صناديق الذهب أو الذهب يوازن مخاطر الأسهم. راجع صفحة الذهب والفضة.")],
  ];
  return homeCard(L("Learn the basics", "تعلّم الأساسيات"), tips.map(([h, p]) => `<div class="tip"><b>${h}</b><p class="muted tiny">${p}</p></div>`).join("") +
    `<button class="ghost small" id="homeGuide">${L("Open the user guide", "افتح دليل المستخدم")}</button>`);
}

// 4.0: until the risk questions are answered, a card on Home opens the step-by-step wizard
function homeProfile() {
  return `<div class="card home-card profile-card"><div class="card-head"><h3>${L("Your risk profile", "مستوى المخاطرة الخاص بك")}</h3></div>` +
    `<p>${L("6 quick questions, about a minute. The signals, stops and how much to buy then fit you.", "6 أسئلة سريعة في دقيقة تقريبًا. بعدها تناسبك الإشارات ووقف الخسارة والكمية التي تشتريها.")}</p>` +
    `<button class="primary" data-home-go="wizard">${L("Start", "ابدأ")}</button></div>`;
}

function homeTools() {
  return homeCard(L("Shortcuts", "اختصارات"), `<div class="btn-row">${goBtn("screener", L("Screener", "فرز الأسهم"))}${goBtn("portfolio", L("Example plan", "خطة مثال"), ' data-anchor="#buildCard"')}` +
    `${goBtn("watchlist", L("Check watchlist", "افحص قائمة المتابعة"))}${goBtn("news", L("News", "الأخبار"))}</div>`);
}

let homeRun = 0;
async function renderHome() {
  const level = LEVELS[settings.level] ? settings.level : "rookie", run = ++homeRun;
  Object.keys(homeCache).forEach((k) => delete homeCache[k]);
  $("#levelSel").value = level;
  $("#levelWhat").textContent = AR_UI() ? LEVELS[level].ar : LEVELS[level].en;
  const make = { steps: () => homeSteps(level === "rookie"), budget: homeBudget, portfolio: homePortfolio, market: homeMarket,
    watchlist: homeWatchlist, calendar: homeCalendar, learn: homeLearn, tools: homeTools, profile: homeProfile };
  const pair = ["portfolio", "watchlist"], rest = [...(settings.profile ? [] : ["profile"]), ...LEVELS[level].cards.filter((c) => !pair.includes(c))];
  $("#todayStrip").innerHTML = [0, 1, 2, 3].map(() => `<div class="today-tile skeleton"></div>`).join("");
  $("#homePair").innerHTML = pair.map(() => `<div class="card skeleton h160"></div>`).join("");
  $("#homeGrid").innerHTML = rest.map(() => `<div class="card skeleton h160"></div>`).join("");
  const safe = async (f) => { try { return await f(); } catch (e) { return ""; } };
  const [today, pairParts, restParts] = await Promise.all([safe(homeToday), Promise.all(pair.map((c) => safe(make[c]))), Promise.all(rest.map((c) => safe(make[c])))]);
  if (run !== homeRun) return;
  $("#todayStrip").innerHTML = today; $("#homePair").innerHTML = pairParts.join(""); $("#homeGrid").innerHTML = restParts.join("");
}
$("#levelSel").addEventListener("change", (e) => {
  save({ level: e.target.value }); settings.level = e.target.value; applyLevel(); renderHome();
  for (const id of Object.keys(tableRows)) fillTable(id, tableRows[id]);
});
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-home-go]");
  if (g && g.dataset.homeGo === "wizard") { e.preventDefault(); riskWizard(); return; }
  if (g && g.dataset.homeGo === "sample") { e.preventDefault(); loadSample(); return; }
  if (g && g.dataset.homeGo === "unsample") { e.preventDefault(); clearSample(); return; }
  if (g) {
    e.preventDefault(); go(g.dataset.homeGo);
    if (g.dataset.anchor) setTimeout(() => { const el = $(g.dataset.anchor); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 60);
  }
  if (e.target.closest("#homeGuide")) $("#guideBtn").click();
});

/* Budget card (Portfolio page) */
function fillBudget() {
  const b = settings.budget;
  if (!b || $("#bIncome").value) return;
  $("#bIncome").value = b.income; $("#bExpenses").value = b.expenses; $("#bSavings").value = b.savings; $("#bMonths").value = String(b.months);
  api("budget").then((r) => { if (r && !r.empty && !r.error) drawBudget(r); });
}
function drawBudget(b) {
  const stat = (k, v, s = "") => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  const names = { stocks: L("Stocks", "أسهم"), gold: L("Gold", "ذهب"), deposits: L("Deposits or money-market funds", "ودائع أو صناديق نقدية") };
  const how = { stocks: L("follow your rules; the example plan below picks them", "اتبع قواعدك؛ الخطة المثال أدناه تختارها"),
    gold: L("gold funds or gold; see Gold & Silver", "صناديق الذهب أو الذهب؛ راجع صفحة الذهب والفضة"),
    deposits: L("bank certificates or money-market funds: safe and ready", "شهادات بنكية أو صناديق نقدية: آمنة وجاهزة") };
  const steps = [
    b.emergency_gap
      ? (b.fill_months ? L(`Finish your emergency fund first: ${fmt(b.emergency_gap, 0)} EGP to go. Saving your monthly surplus fills it in about ${b.fill_months} months.`,
                          `أكمل صندوق الطوارئ أولًا: باقٍ ${fmt(b.emergency_gap, 0)} جنيه. ادخار الفائض الشهري يكمله في نحو ${b.fill_months} شهرًا.`)
                       : L(`Your spending is at or above your income, so the emergency fund (${fmt(b.emergency_gap, 0)} EGP to go) can't grow. Cut spending before investing.`,
                          `مصروفك يساوي دخلك أو يزيد عليه، فلا يمكن أن يكبر صندوق الطوارئ (باقٍ ${fmt(b.emergency_gap, 0)} جنيه). قلّل المصروف قبل الاستثمار.`))
      : L(`Your emergency fund of ${fmt(b.emergency_target, 0)} EGP is covered. Keep it in a bank account you can reach quickly.`,
          `صندوق الطوارئ (${fmt(b.emergency_target, 0)} جنيه) مكتمل. احتفظ به في حساب بنكي يسهل الوصول إليه.`),
    b.free_now ? L(`Invest the ${fmt(b.free_now, 0)} EGP above it in parts over a few weeks, not all on one day.`, `استثمر الـ ${fmt(b.free_now, 0)} جنيه الزائدة على دفعات خلال بضعة أسابيع، لا في يوم واحد.`)
               : L("Nothing is free to invest yet: savings go to the emergency fund first.", "لا يوجد مبلغ متاح للاستثمار بعد: المدخرات تذهب لصندوق الطوارئ أولًا."),
    b.monthly_invest ? L(`Each month, invest ${fmt(b.monthly_invest, 0)} EGP (${b.invest_share}% of what is left) with the same split.`, `كل شهر، استثمر ${fmt(b.monthly_invest, 0)} جنيه (${b.invest_share}% من الفائض) بنفس التوزيع.`) : "",
    L("Before each buy, check the signal and set your stop. Sell signs on what you own come first.", "قبل كل شراء، راجع الإشارة وحدّد وقف الخسارة. علامات البيع على ما تملكه لها الأولوية."),
  ].filter(Boolean);
  $("#budgetOut").innerHTML = `<div class="stats">` +
    stat(L("Left each month", "الفائض الشهري"), `<span class="${b.surplus >= 0 ? "pos" : "neg"}">${fmt(b.surplus, 0)} EGP</span>`, L(`${fmt(b.save_rate, 1)}% of income`, `${fmt(b.save_rate, 1)}% من الدخل`)) +
    stat(L("Emergency fund", "صندوق الطوارئ"), `${fmt(b.emergency_target, 0)} EGP`, L(`${b.inputs.months} months of spending`, `مصروف ${b.inputs.months} أشهر`)) +
    stat(L("Free to invest now", "متاح للاستثمار الآن"), `${fmt(b.free_now, 0)} EGP`) +
    stat(L("Invest each month", "استثمر شهريًا"), `${fmt(b.monthly_invest, 0)} EGP`) + `</div>` +
    `<h4>${L(`Split for a ${tr(b.profile)} profile`, `التوزيع لملف ${tr(b.profile)}`)}</h4>` +
    (b.profile_set ? "" : `<p class="muted tiny">${L("You haven't answered My trading rules yet, so this uses the Balanced split.", "لم تُجب عن قواعدي للتداول بعد، فاستُخدم التوزيع المتوازن.")}</p>`) +
    `<div class="split">` + Object.keys(b.split_pct).map((k) => `<div class="split-row"><div class="split-bar"><span style="width:${b.split_pct[k]}%"></span></div>
      <div><b>${names[k]} · ${b.split_pct[k]}%</b>${b.free_now ? ` · ${fmt(b.split[k], 0)} EGP` : ""}<div class="muted tiny">${how[k]}</div></div></div>`).join("") + `</div>` +
    `<h4>${L("How to invest it", "كيف تستثمره")}</h4><ol class="how">${steps.map((s) => `<li>${s}</li>`).join("")}</ol>` +
    (b.split.stocks >= 1000 ? `<button class="ghost small" id="budgetPlan" data-amount="${Math.floor(b.split.stocks)}">${L(`Build an example plan with ${fmt(b.split.stocks, 0)} EGP`, `ابنِ خطة مثال بمبلغ ${fmt(b.split.stocks, 0)} جنيه`)}</button>` : "") +
    `<p class="muted tiny">${L("A starting point for planning, not investment advice. Your own situation may call for a different split.", "نقطة بداية للتخطيط وليست نصيحة استثمارية. قد يناسب وضعك توزيعًا مختلفًا.")}</p>`;
}
$("#budgetForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#budgetForm button[type=submit]");
  await busy(btn, L("Working…", "جارٍ الحساب…"), async () => {
    const r = await api("save_budget", { income: Number($("#bIncome").value), expenses: Number($("#bExpenses").value),
      savings: Number($("#bSavings").value), months: Number($("#bMonths").value) });
    if (!r || r.error) { toast(r ? r.error : L("Couldn't save the budget", "تعذّر حفظ الميزانية")); return; }
    settings.budget = { ...r.inputs }; drawBudget(r);
  });
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("#budgetPlan");
  if (!b) return;
  $("#buildAmount").value = b.dataset.amount; $("#buildCard").scrollIntoView({ behavior: "smooth" });
});

/* ---------- start ---------- */
(async function init() {
  ladder($("#ladderLegend"), 99);
  settings = { ...settings, ...(await api("get_settings")) };
  loadNames(); drawLists();
  const info = await api("info");
  $("#version").textContent = `Version ${info.version}`;
  $("#verTag").textContent = `v${info.version}`; $("#aboutVer").textContent = `v${info.version}`;
  api("fx").then((f) => { if (!f || f.error) return; $("#fxRate").textContent = fmt(f.usd_egp); $("#fxChg").innerHTML = `${signed(f.usd_egp_change)} · ${esc(dt(f.fx_date))}`; $("#fxBox").classList.remove("hidden"); });
  $("#aboutInfo").textContent = `Version ${info.version}. Your settings are saved in ${info.data_dir}.`;
  $("#cash").value = settings.cash; $("#risk").value = settings.risk_pct;
  (settings.ma || [5, 9, 18]).forEach((v, i) => { $$("#maForm input")[i].value = v; });
  loadHealth();
  // Deep links (used for the guide's screenshots): #a=COMI, #p=watchlist&scan, #p=about, &theme=light, &role=shareholder
  const h = new URLSearchParams(location.hash.slice(1));
  if (settings.lang_auto) {  // a new install starts in the phone's own language
    const ar = /^ar\b/i.test(navigator.language || ""); await save({ lang_auto: false, ...(ar ? { lang: "ar" } : {}) });
  }
  if ((h.get("lang") || settings.lang) === "ar") { settings.lang = "ar"; startArabic(); }
  $("#langBtn").textContent = settings.lang === "ar" ? "English" : "العربية";
  applyTheme(h.get("theme") || settings.theme); applyLook(); drawChips(); drawAlerts(); fillRunSettings(); drawRules();
  checkUpdate(false);
  $("#autoUpdate").checked = settings.auto_update !== false; autoStamp();
  if (!h.has("noalerts")) setInterval(autoRefresh, 60 * 1000);
  if (!h.has("noalerts")) { checkAlerts(false); setInterval(() => checkAlerts(false), 15 * 60 * 1000); }
  if (h.get("a")) analyse(h.get("a")).then(() => { if (h.has("weekly")) $('#tf [data-tf="w"]').click(); if (h.has("bt")) $("#btBtn").click(); if (h.has("tm")) $("#tmBtn").click(); });
  else if (h.get("p")) { go(h.get("p")); if (h.has("scan")) $("#scanBtn").click(); if (h.has("run")) $("#runScreener").click(); }
  else go("home");
  applyLevel(); loadSectors(); loadSharia(); loadShorts(); stampBar();
  // 4.0: the welcome tour on a brand-new install only (people updating from 3.x already saw the 3.0 intro)
  let fresh = false; try { fresh = !localStorage.getItem("introSeen"); } catch { /* storage off */ }
  if (fresh && !settings.tour_done && !h.has("noalerts")) startTour();
  $("#symbol").focus();
})();

/* ---------- 3.0: calendar & news ---------- */
const AR_UI = () => settings.lang === "ar";
const dayFmt = (iso) => new Intl.DateTimeFormat(LOC(), { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${iso}T12:00:00`));
const L = (en, ar) => (AR_UI() ? ar : en);
const kindLabel = (k) => ({ fed: L("US Fed", "الفيدرالي الأمريكي"), cbe: L("CBE", "البنك المركزي المصري"), debt: L("Egypt debt", "ديون مصر") })[k] || k;
const arHours = (n) => (n === 1 ? "منذ ساعة" : n === 2 ? "منذ ساعتين" : `منذ ${n} ${n <= 10 ? "ساعات" : "ساعة"}`);
const arDays = (n) => (n === 1 ? "منذ يوم" : n === 2 ? "منذ يومين" : `منذ ${n} ${n <= 10 ? "أيام" : "يومًا"}`);
function whenText(n) { return n === 0 ? L("Today", "اليوم") : n === 1 ? L("Tomorrow", "غدًا") : n === 2 && AR_UI() ? "بعد يومين" : L(`In ${n} days`, `بعد ${n} ${n <= 10 ? "أيام" : "يومًا"}`); }
function renderEventNote(list) {
  const box = $("#eventNote");
  if (!box) return;
  const e = (list || [])[0];
  box.classList.toggle("hidden", !e);
  if (!e) return;
  const title = AR_UI() ? e.ar : e.en;
  const head = e.days > 0 ? L(`Rate decision ${e.days === 1 ? "tomorrow" : `in ${e.days} days`}: higher risk`, `قرار فائدة ${whenText(e.days)}: مخاطرة أعلى`)
    : e.days === 0 ? L("Rate decision today: higher risk", "قرار فائدة اليوم: مخاطرة أعلى") : L("Rate decision just made: higher risk", "صدر قرار فائدة للتو: مخاطرة أعلى");
  box.innerHTML = `<b>${esc(head)}</b>${esc(title)} · ${esc(dayFmt(e.date))}. ${esc(L("Prices can swing sharply around it, so treat this signal with extra care and consider a smaller position or waiting.", "قد تتحرك الأسعار بقوة حوله، فتعامل مع هذه الإشارة بحذر أكبر وفكّر في مركز أصغر أو الانتظار."))}`;
}
let calLoaded = false, newsTopic = "egx", newsKind = "mine";
/* 3.0: calendar reminders (the day before and on the day) and past rate decisions */
let calHist = null, histBank = "cbe";
const calPrefs = () => settings.cal_alerts || { all_rates: false, dates: [] };
const calKey = (e) => `${e.date}:${e.kind}`;
function bell(e) {
  const p = calPrefs(), on = (p.all_rates && e.kind !== "debt") || (p.dates || []).includes(calKey(e));
  const lock = p.all_rates && e.kind !== "debt";
  return `<button class="bell${on ? " on" : ""}" data-bell="${esc(calKey(e))}" aria-pressed="${on}" ${lock ? "disabled" : ""}
    title="${esc(lock ? L("On: you're reminded of every rate decision", "مفعّل: ستصلك تذكرة بكل قرار فائدة") : on ? L("Reminder on: press to turn off", "التذكير مفعّل: اضغط لإيقافه") : L("Remind me the day before and on the day", "ذكّرني قبلها بيوم وفي يومها"))}">
    <svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/></svg><span>${esc(on ? L("Reminder on", "التذكير مفعّل") : L("Remind me", "ذكّرني"))}</span></button>`;
}
function askNotify() {  // the desktop app shows a system notification too where the browser engine allows it
  notifyState(true);  // the phone asks its own question
  try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch (e) { /* not supported */ }
}
function sysNotify(h) {
  if (window.pywebview) return;  // 3.1: the Windows and Mac app sends its own system notifications (notify.py)
  try { if ("Notification" in window && Notification.permission === "granted") new Notification("Mo'ashir Trade", { body: h.text }); } catch (e) { /* not supported */ }
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-bell]");
  if (!b || b.disabled) return;
  const p = calPrefs(), k = b.dataset.bell, dates = new Set(p.dates || []);
  if (dates.has(k)) dates.delete(k); else { dates.add(k); askNotify(); toast(L("Reminder set: the day before and on the day", "تم ضبط التذكير: قبلها بيوم وفي يومها")); }
  save({ cal_alerts: { ...p, dates: [...dates] } }); loadCalendar();
});
$("#calAll").addEventListener("change", (ev) => {
  save({ cal_alerts: { ...calPrefs(), all_rates: ev.target.checked } });
  if (ev.target.checked) askNotify();
  loadCalendar();
});
$("#histSeg").addEventListener("click", (ev) => {
  const b = ev.target.closest("button[data-bank]");
  if (!b) return;
  histBank = b.dataset.bank; drawHistory();
});
const ratePct = (v) => `${fmt(v, 2)}%`;
function decisionText(e) {
  const c = Math.abs(e.change_bp), size = c % 100 === 0 ? L(`${c / 100} point${c === 100 ? "" : "s"}`, `${c / 100} ${c === 100 ? "نقطة" : "نقاط"}`)
    : L(`${c} bp`, `${c} نقطة أساس`);
  return e.decision === "hold" ? L("Hold", "تثبيت") : e.decision === "cut" ? L(`Cut ${size}`, `خفض ${size}`) : L(`Hike ${size}`, `رفع ${size}`);
}
function drawHistory() {
  $$("#histSeg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.bank === histBank)));
  const h = calHist, rows = h && h[histBank];
  if (!rows || !rows.length) { $("#histNow").innerHTML = ""; $("#histChart").innerHTML = ""; $("#histTable tbody").innerHTML = ""; return; }
  const fed = histBank === "fed", rate = (e) => fed ? `${fmt(e.low, 2)} – ${ratePct(e.high)}` : ratePct(e.low);
  const rateFull = (e) => fed ? L(`${fmt(e.low, 2)} – ${ratePct(e.high)} target range`, `النطاق المستهدف ${fmt(e.low, 2)} – ${ratePct(e.high)}`)
    : L(`${ratePct(e.low)} deposit · ${ratePct(e.high)} lending`, `${ratePct(e.low)} للإيداع · ${ratePct(e.high)} للإقراض`);
  const last = rows[0], move = rows.find((e) => e.decision !== "hold"), year = last.date.slice(0, 4);
  const inYear = rows.filter((e) => e.date.startsWith(year)), n = (d) => inYear.filter((e) => e.decision === d).length;
  $("#histNow").innerHTML = `<div class="hist-big">${esc(rate(last))}</div><div><div><b>${esc(fed ? L("US federal funds rate now", "سعر الفائدة الأمريكي الآن") : L("CBE overnight deposit rate now", "سعر عائد الإيداع لليلة واحدة الآن"))}</b></div>
    <div class="muted tiny">${esc(rateFull(last))}${move ? ` · ${esc(L(`last change: ${decisionText(move).toLowerCase()} on ${dt(move.date)}`, `آخر تغيير: ${decisionText(move)} في ${dt(move.date)}`))}` : ""}</div>
    <div class="muted tiny">${esc(L(`${year}: ${n("cut")} cut, ${n("hike")} hike, ${n("hold")} hold`, `${year}: ${n("cut")} خفض، ${n("hike")} رفع، ${n("hold")} تثبيت`))}</div></div>`;
  // step chart of the rate after each decision, oldest to newest
  const pts = [...rows].reverse(), W = 640, H = 150, pad = 26, vals = pts.map((e) => e.low);
  const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.5);
  const t0 = Date.parse(pts[0].date), t1 = Date.parse(pts[pts.length - 1].date) || t0 + 1;
  const X = (d) => pad + (Date.parse(d) - t0) / Math.max(1, t1 - t0) * (W - 2 * pad), Y = (v) => H - pad - (v - lo) / Math.max(0.01, hi - lo) * (H - 2 * pad);
  let path = `M${X(pts[0].date)},${Y(pts[0].low)}`;
  pts.slice(1).forEach((e, i) => { path += ` H${X(e.date)} V${Y(e.low)}`; });
  const dots = pts.filter((e) => e.decision !== "hold").map((e) => `<circle cx="${X(e.date)}" cy="${Y(e.low)}" r="4" class="${e.decision}"><title>${esc(dt(e.date))}: ${esc(decisionText(e))}, ${esc(rate(e))}</title></circle>`).join("");
  $("#histChart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(L("Rate after each decision", "السعر بعد كل قرار"))}">
    <line x1="${pad}" x2="${W - pad}" y1="${Y(hi)}" y2="${Y(hi)}" class="grid"/><line x1="${pad}" x2="${W - pad}" y1="${Y(lo)}" y2="${Y(lo)}" class="grid"/>
    <text x="${pad}" y="${Y(hi) - 6}" class="lbl">${hi}%</text><text x="${pad}" y="${Y(lo) - 6}" class="lbl">${lo}%</text>
    <text x="${pad}" y="${H - 6}" class="lbl">${esc(dt(pts[0].date))}</text><text x="${W - pad}" y="${H - 6}" class="lbl end">${esc(dt(pts[pts.length - 1].date))}</text>
    <path d="${path}" class="step"/>${dots}</svg>`;
  $("#histTable tbody").innerHTML = rows.map((e) => `<tr><td>${esc(dt(e.date))}</td>
    <td><span class="dec ${e.decision}">${e.decision === "hold" ? "" : e.decision === "cut" ? "▼ " : "▲ "}${esc(decisionText(e))}</span></td>
    <td class="num">${esc(rate(e))}</td></tr>`).join("");
  const src = h.sources[histBank];
  $("#histSrc").innerHTML = L(`Source: <a href="#" data-url="${esc(src)}">${fed ? "Federal Reserve, rate changes" : "Central Bank of Egypt, monetary policy"}</a>. Checked ${esc(dt(h.updated))}; new decisions are added to the app's calendar file.`,
    `المصدر: <a href="#" data-url="${esc(src)}">${fed ? "الاحتياطي الفيدرالي، تغييرات الفائدة" : "البنك المركزي المصري، السياسة النقدية"}</a>. آخر مراجعة ${esc(dt(h.updated))}؛ تُضاف القرارات الجديدة إلى ملف التقويم في التطبيق.`);
}
async function loadCalendar() {
  calLoaded = true;
  const err = $("#calError"); err.classList.add("hidden");
  const c = await api("calendar");
  if (!c || c.error) { err.innerHTML = `<b>${esc(L("Couldn't load the calendar", "تعذّر تحميل التقويم"))}</b>${esc(c ? c.error : "")}`; err.classList.remove("hidden"); calLoaded = false; $("#calList").innerHTML = ""; }
  else {
    $("#calMeta").textContent = L(`Updated ${dt(c.updated)}`, `آخر تحديث ${dt(c.updated)}`);
    if (c.reminders) settings.cal_alerts = c.reminders;
    $("#calAll").checked = !!calPrefs().all_rates;
    calHist = c.history || null; drawHistory();
    $("#calList").innerHTML = c.events.length ? c.events.map((e) => `<div class="cal-item ${e.kind}${e.days_left <= 3 && e.kind !== "debt" ? " soon" : ""}">
        <div class="cal-date"><b>${esc(dayFmt(e.date))}</b><span class="muted tiny">${esc(whenText(e.days_left))}</span></div>
        <div class="cal-body"><span class="cal-kind">${esc(kindLabel(e.kind))}</span>${bell(e)}<div class="cal-title">${esc(AR_UI() ? e.ar : e.en)}</div>
        <div class="muted tiny">${esc(AR_UI() ? e.note_ar || "" : e.note_en || "")}${e.source ? ` <a href="#" data-url="${esc(e.source)}">${esc(L("Source", "المصدر"))}</a>` : ""}</div></div></div>`).join("")
      : `<p class="muted">${esc(L("No dates ahead yet. They appear here as soon as the banks publish them.", "لا مواعيد قادمة بعد. ستظهر هنا فور إعلانها."))}</p>`;
    $("#calList").insertAdjacentHTML("beforeend", `<p class="muted hidden" id="calNone">${esc(L("No dates of this kind ahead yet.", "لا مواعيد قادمة من هذا النوع بعد."))}</p>`);
    calKindApply();
  }
}
/* News page: "My stocks" (watchlist and portfolio, by company name) or general news on the EGX or gold and silver */
async function loadNews() {
  const err = $("#newsError"), list = $("#newsList"), mine = newsKind === "mine";
  err.classList.add("hidden");
  $("#newsTopic").classList.toggle("hidden", mine); $("#newsMine").classList.toggle("hidden", !mine);
  list.innerHTML = '<div class="skeleton h160"></div>';
  const ask = mine ? "mine" : newsTopic;
  const n = mine ? await api("my_news") : await api("news", newsTopic);
  if (ask !== (newsKind === "mine" ? "mine" : newsTopic)) return;  // the user switched tabs while this was loading
  if (!n || n.error) { err.innerHTML = `<b>${esc(L("Couldn't load the news", "تعذّر تحميل الأخبار"))}</b>${esc(L("Check the internet connection and press Refresh.", "تحقق من الاتصال بالإنترنت واضغط تحديث."))}`; err.classList.remove("hidden"); list.innerHTML = ""; return; }
  const ago = (iso) => { if (!iso) return ""; const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    return m < 60 ? L(`${m} min ago`, `منذ ${m} دقيقة`) : m < 1440 ? L(`${Math.round(m / 60)} h ago`, arHours(Math.round(m / 60))) : L(`${Math.round(m / 1440)} d ago`, arDays(Math.round(m / 1440))); };
  if (mine && !(n.stocks || []).length) {
    list.innerHTML = `<p class="muted">${esc(L("Add stocks to your watchlist or portfolio to see their news here.", "أضف أسهمًا إلى قائمة المتابعة أو المحفظة لترى أخبارها هنا."))}</p>`;
    return;
  }
  list.innerHTML = n.items.length ? n.items.map((x) => `<a class="news-item" href="#" data-url="${esc(x.url)}" dir="auto">
      <span class="news-title">${x.symbol ? `<span class="news-sym" dir="ltr">${esc(x.symbol)}</span>` : ""}${esc(x.title)}</span><span class="muted tiny">${esc(x.source)}${x.time ? ` · ${esc(ago(x.time))}` : ""}</span></a>`).join("")
    : "";
  if (n.items.length) { newsLangApply(); return; }
  list.innerHTML = `<p class="muted">${esc(mine ? L("No headlines about your stocks in the last 14 days.", "لا عناوين عن أسهمك في آخر 14 يومًا.") : L("No headlines in the last 7 days.", "لا عناوين في آخر 7 أيام."))}</p>`;
}
$("#calRefresh").addEventListener("click", () => { calLoaded = false; $("#calList").innerHTML = '<div class="skeleton h160"></div>'; loadCalendar(); });
$("#newsRefresh").addEventListener("click", loadNews);
$("#newsKind").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-kind]"); if (!b) return;
  $$("#newsKind button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  newsKind = b.dataset.kind; loadNews();
});
$("#newsTopic").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-topic]"); if (!b) return;
  $$("#newsTopic button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  newsTopic = b.dataset.topic; loadNews();
});

/* ---------- gold & silver ---------- */
let metalsLoaded = false;
async function loadMetals() {
  metalsLoaded = true;
  const err = $("#metalsError"); err.classList.add("hidden");
  const m = await api("metals");
  if (!m || m.error) { err.innerHTML = `<b>Couldn't load prices</b>${esc(m ? m.error : "")}`; err.classList.remove("hidden"); metalsLoaded = false; return; }
  const g = m.gold, s = m.silver;
  const buttons = (code) => `<div class="btn-row"><button class="primary small" data-go="${code}">Analyze</button>
    <button class="ghost small" data-watch="${code}">Add to watchlist</button></div>`;
  const card = (cls, title, x, body) => `<div class="card metal">
      <div class="metal-top"><div class="metal-name"><i class="metal-dot ${cls}"></i>${title}</div><span class="muted tiny">${esc(dt(x.date))}</span></div>${body}
      <div class="kf-row"><span>Per ounce</span><b>$${fmt(x.usd_oz)} · ${fmt(x.egp_oz, 0)} EGP</b></div>
      <div class="kf-row"><span>Change today (USD)</span><b>${signed(x.change_usd)}</b></div>
      <div class="kf-row"><span>1 year (USD)</span><b>${signed(x.perf_1y_usd)}</b></div>
      <div class="kf-row"><span>52-week range (USD/oz)</span><b>${fmt(x.low_52w_usd)} – ${fmt(x.high_52w_usd)}</b></div>`;
  const ratioPos = Math.max(0, Math.min(100, ((m.gold_silver_ratio - 40) / (120 - 40)) * 100));
  $("#metalsGrid").innerHTML =
    card("gold", "Gold", g, `<div><div class="muted tiny">24k, per gram</div><div class="metal-big">${fmt(g.karats["24k"])} EGP</div></div>
      <div class="karats">${["24k", "21k", "18k"].map((k) => `<div class="karat"><div class="k">${k}</div><div class="v">${fmt(g.karats[k], 0)}</div></div>`).join("")}</div>`) + buttons("GOLD") + `</div>` +
    card("silver", "Silver", s, `<div><div class="muted tiny">999, per gram</div><div class="metal-big">${fmt(s.egp_gram)} EGP</div></div>`) + buttons("SILVER") + `</div>` +
    `<div class="card metal"><div class="metal-name">Market</div>
      <div><div class="muted tiny">US dollar, official rate</div><div class="metal-big">${fmt(m.usd_egp)} EGP</div><div class="muted tiny">${signed(m.usd_egp_change)} today · ${esc(dt(m.fx_date))}</div></div>
      <div><div class="kf-title">Gold / silver ratio</div><div class="metal-big">${fmt(m.gold_silver_ratio, 1)}</div>
      <div class="ratio-bar"><span style="left:${ratioPos}%"></span></div><div class="range-ends"><span>40 · gold cheap</span><span>120 · silver cheap</span></div>
      <p class="muted tiny">How many ounces of silver one ounce of gold buys. Above about 80, silver is cheap compared with gold; below about 50, gold is.</p></div></div>`;
  $("#metalsNote").textContent = `${m.source}. These are international prices: Egyptian shop prices for jewellery and bars add a local premium and workmanship fees. Not investment advice.`;
}
/* 3.0: Egypt's gold funds (not EGX shares), with their source */
async function loadGoldFunds(refresh = false) {
  const g = await api("gold_funds", refresh);
  if (!g || g.error && !g.fallback) return;
  const ar = AR_UI();
  if (g.funds && g.funds.length) {
    const priced = g.funds.filter((f) => f.price != null).length;
    $("#gfMeta").textContent = L(`${priced} of ${g.funds.length} funds priced`, `${priced} من ${g.funds.length} صناديق لها سعر`);
    $("#gfList").innerHTML = g.funds.map((f) => {
      const name = `<a href="#" data-url="${esc(f.url)}"><b>${esc(ar ? f.name_ar : f.name)}</b></a>`;
      if (f.price == null) return `<div class="gf">${name}<span class="muted tiny">${L("No price published yet", "لم يُنشر سعر بعد")}</span></div>`;
      const ch = f.change == null ? "" : ` <span class="${f.change >= 0 ? "pos" : "neg"}">${f.change >= 0 ? "+" : ""}${fmt(f.change, 2)}%</span>`;
      return `<div class="gf">${name}<span class="gf-price">${L("EGP", "ج.م")} ${fmt(f.price, 4)}${ch}</span>`
        + `<span class="muted tiny">${L("Unit price of", "سعر الوثيقة بتاريخ")} ${esc(dayFmt(f.date))}</span></div>`;
    }).join("");
    const when = g.checked ? new Intl.DateTimeFormat(LOC(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(g.checked)) : "–";
    $("#gfNote").innerHTML = L(`Prices: <a href="#" data-url="${esc(g.source_url)}">${esc(g.source)}</a>, read ${esc(when)}. Each fund publishes its price once a working day, so a price can be a day or two old: the date is under each price. ${g.stale ? "<b>These are the last prices read; the source couldn't be reached just now.</b> " : ""}Buy and sell through the fund manager or your bank. Not investment advice.`,
      `الأسعار: <a href="#" data-url="${esc(g.source_url)}">${esc(g.source)}</a>، قُرئت ${esc(when)}. ينشر كل صندوق سعره مرة كل يوم عمل، لذا قد يكون السعر عمره يوم أو يومين: التاريخ تحت كل سعر. ${g.stale ? "<b>هذه آخر أسعار قُرئت؛ تعذّر الوصول إلى المصدر الآن.</b> " : ""}الشراء والبيع عن طريق مدير الصندوق أو بنكك. ليست نصيحة استثمارية.`);
    return;
  }
  const f0 = g.fallback;  // no price could be read and none kept: the plain list of funds
  $("#gfMeta").textContent = L("Prices not available right now", "الأسعار غير متاحة الآن");
  $("#gfList").innerHTML = f0.funds.map((f) => `<div class="gf"><b>${esc(ar ? f.name_ar : f.name)}</b><span class="muted tiny">${esc(ar ? f.manager_ar : f.manager)}</span></div>`).join("");
  $("#gfNote").innerHTML = L(`The fund prices couldn't be read just now (they come from <a href="#" data-url="${esc(g.source_url)}">${esc(g.source)}</a>). Press Refresh to try again. List: <a href="#" data-url="${esc(f0.source_url)}">${esc(f0.source)}</a>, ${esc(f0.updated)}. Not investment advice.`,
    `تعذّرت قراءة أسعار الصناديق الآن (مصدرها <a href="#" data-url="${esc(g.source_url)}">${esc(g.source)}</a>). اضغط تحديث للمحاولة مرة أخرى. القائمة: <a href="#" data-url="${esc(f0.source_url)}">${esc(f0.source)}</a>، ${esc(f0.updated)}. ليست نصيحة استثمارية.`);
}
$("#metalsRefresh").addEventListener("click", () => { metalsLoaded = false; $("#metalsGrid").innerHTML = '<div class="card skeleton h160"></div>'.repeat(3); loadMetals(); loadGoldFunds(true); });
document.addEventListener("click", (e) => {
  const w = e.target.closest("[data-watch]");
  if (!w) return;
  if (!settings.watchlist.includes(w.dataset.watch)) { save({ watchlist: [...settings.watchlist, w.dataset.watch] }); drawChips(); }
  toast(`${w.dataset.watch} is on your watchlist`);
});

/* ---------- 1.5: update notice ---------- */
async function checkUpdate(manual) {
  const u = await api("check_update");
  if (u && u.newer) {
    const b = $("#updateBtn"); b.textContent = `Update available: ${u.latest}`; b.dataset.url = u.url; b.classList.remove("hidden");
    if (manual) toast(`Version ${u.latest} is available`);
  } else if (manual) toast(u && u.error ? "Couldn't check for updates. Check your internet connection." : "You have the latest version");
}
$("#updateCheck").addEventListener("click", () => checkUpdate(true));

/* ---------- 1.5: language ---------- */
$("#langBtn").addEventListener("click", async () => { await api("save_settings", { lang: settings.lang === "ar" ? "en" : "ar" }); location.reload(); });

/* ---------- 1.5: save as PDF, export to Excel ---------- */
// 3.1: the phone's web view can't print, so the app opens Android's print screen ("Save as PDF") instead
$("#printBtn").addEventListener("click", async () => { if (window.pywebview || !(await api("print_page"))?.ok) window.print(); });
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-export]");
  if (!b) return;
  const table = $(b.dataset.export);
  // What is on screen, row by row: the first line of each cell (the second line is a caption)
  const rows = $$("tr", table).filter((tr) => tr.children.length > 2).map((tr) => [...tr.children].slice(0, table.id === "pTable" ? -1 : undefined).map((c) => c.innerText.split("\n")[0].replace(/[✎✕\u200E\u2066-\u2069]/g, "").trim()));
  if (rows.length < 2) return toast("Nothing to export yet");
  const r = await api("export_csv", b.dataset.name, rows);
  if (r && r.error) toast(r.error); else if (r && r.ok) toast("Saved. Open the file with Excel.");
});

/* ---------- 1.5: weekly chart ---------- */
$$("#tf button").forEach((b) => b.addEventListener("click", async () => {
  if (!current) return;
  const weekly = b.dataset.tf === "w";
  // weeklyChart, not weekly: current.weekly is the weekly signal from the analysis
  if (weekly && !current.weeklyChart) {
    const w = await api("weekly", current.symbol);
    if (!w || w.error) return toast(w ? w.error : "Couldn't load weekly prices");
    current.weeklyChart = w;
  }
  $$("#tf button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  drawCharts(current, weekly ? current.weeklyChart : current.chart);
}));

/* ---------- 1.5: back-test ---------- */
$("#btBtn").addEventListener("click", async () => {
  if (!current) return;
  const btn = $("#btBtn"), out = $("#btOut"), sym = current.symbol;
  btn.disabled = true; btn.textContent = "Running…";
  const bt = { years: +$("#btYears").value, buy_at: +$("#btBuy").value, sell_at: +$("#btSell").value, fee_pct: +$("#btFee").value || 0 };
  save({ bt });
  try {
    const r = await api("backtest", sym, bt.years, bt.buy_at, bt.sell_at, bt.fee_pct);
    if (sym !== current.symbol) return;
    if (!r || r.error) { out.innerHTML = `<div class="plan"><div class="warn">${esc(r ? r.error : "Back-test failed")}</div></div>`; return; }
    const stat = (k, v, s) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    const done = r.trades.filter((t) => !t.open).length;
    out.innerHTML = `<div class="stats">${stat("Signal method", signed(r.method_pct), "following the signals")}${stat("Buy and hold", signed(r.hold_pct), "bought on the first day")}
      ${stat("Trades", fmt(r.trades.length, 0), `${done} closed`)}${stat("Winners", `${r.wins} of ${r.trades.length}`, "trades in profit")}</div>
      <p class="muted tiny">${esc(r.from)} to ${esc(r.to)}</p>${isCourse(bt, BT_COURSE) ? "" : `<p class="muted tiny">Your settings differ from the defaults.</p>`}` +
      (r.trades.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Bought</th><th class="num">Price</th><th>Sold</th><th class="num">Price</th><th class="num">Result</th></tr></thead><tbody>${
        r.trades.map((t) => `<tr><td>${esc(dt(t.buy_date))}</td><td class="num">${fmt(t.buy)}</td><td>${t.open ? "Still open" : esc(dt(t.sell_date))}</td><td class="num">${fmt(t.sell)}</td><td class="num">${signed(t.pct)}</td></tr>`).join("")}</tbody></table></div>`
        : `<p class="muted">The method gave no buy signal at your buy level in this period, so it stayed in cash.</p>`);
  } finally { btn.disabled = false; btn.textContent = "Run back-test"; }
});
// 2.3: back-test and time machine settings, remembered between sessions
const BT_COURSE = { years: 2, buy_at: 2, sell_at: -2, fee_pct: 0.2 }, TM_COURSE = { days: 20, rr: 2, entry: "", stop: "" };
const isCourse = (v, c) => Object.keys(c).every((k) => String(v[k] ?? "") === String(c[k]));
function fillRunSettings() {
  const b = { ...BT_COURSE, ...(settings.bt || {}) }, t = { ...TM_COURSE, ...(settings.tm || {}), entry: "", stop: "" };  // prices are per stock: never kept
  $("#btYears").value = b.years; $("#btBuy").value = b.buy_at; $("#btSell").value = b.sell_at; $("#btFee").value = b.fee_pct;
  $("#tmDays").value = t.days; $("#tmRR").value = t.rr; $("#tmEntry").value = ""; $("#tmStop").value = "";
  $("#buildAmount").value = settings.plan_amount || settings.cash || "";
}
$("#btReset").addEventListener("click", () => { save({ bt: { ...BT_COURSE } }); fillRunSettings(); });
$("#tmReset").addEventListener("click", () => { save({ tm: { days: 20, rr: 2 } }); fillRunSettings(); });

/* ---------- 1.6: time machine ---------- */
$("#tmBtn").addEventListener("click", async () => {
  if (!current) return;
  const btn = $("#tmBtn"), out = $("#tmOut"), sym = current.symbol;
  btn.disabled = true; btn.textContent = "Running…";
  const tm = { days: +$("#tmDays").value, rr: +$("#tmRR").value, entry: $("#tmEntry").value, stop: $("#tmStop").value };
  save({ tm: { days: tm.days, rr: tm.rr } });
  try {
    const r = await api("timemachine", sym, tm.days, tm.rr, tm.entry || null, tm.stop || null);
    if (sym !== current.symbol) return;
    if (!r || r.error) { out.innerHTML = `<div class="plan"><div class="warn">${esc(r ? r.error : "Time machine failed")}</div></div>`; return; }
    const stat = (k, v, s) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    const h = r.history, sig = esc(r.signal);
    const hist = h.enough ? `Same signal (${sig}) on ${h.cases} past days: target first ${h.target}, stop first ${h.stop}, neither ${h.neither}.`
      : `The same signal (${sig}) appeared on only ${h.cases} past days: too few to judge.`;
    out.innerHTML = `<div class="stats">${stat("Target first", `${fmt(r.target_pct, 1)}%`, `${fmt(r.target)} EGP`)}${stat("Stop first", `${fmt(r.stop_pct, 1)}%`, `${fmt(r.stop)} EGP`)}
      ${stat("Neither", `${fmt(r.neither_pct, 1)}%`, `within ${r.days} trading days`)}${stat("Average R", `<span class="${r.avg_r >= 0 ? "pos" : "neg"}">${r.avg_r > 0 ? "+" : ""}${fmt(r.avg_r, 2)}</span>`, `${fmt(r.rr, 1)}R plan`)}</div>
      <div class="plan"><p><b>${esc(r.verdict)}</b></p>${r.notes.map((n) => `<p class="muted">${esc(n)}</p>`).join("")}
      <p>${hist}</p><p>Price after ${r.days} trading days: median ${fmt(r.close.median)} EGP, 90% of replays between ${fmt(r.close.p5)} and ${fmt(r.close.p95)}.</p>
      <p class="muted tiny">${fmt(r.replays, 0)} replays, seed ${r.seed}, daily moves from ${esc(r.from)} to ${esc(r.to)}. A day that touches both the stop and the target counts as the stop.</p>${isCourse(tm, TM_COURSE) ? "" : `<p class="muted tiny">Your settings differ from the defaults.</p>`}</div>`;
  } finally { btn.disabled = false; btn.textContent = "Run time machine"; }
});

/* ---------- 2.3: dividends ---------- */
const monthName = (ym) => (ym ? new Intl.DateTimeFormat(LOC(), { month: "short", year: "numeric" })
  .format(new Date(`${ym.slice(0, 7)}-15T00:00:00`)) : "–");
const PAYS = { Cash: "Cash", Stock: "Bonus shares", Both: "Cash and bonus shares" };
let divRows = [];
ROW_FN["#dTable"] = (r) => `<tr class="click" data-go="${esc(r.symbol)}" tabindex="0">
    <td><b>${esc(r.symbol)}</b><div class="muted tiny" dir="auto">${esc(nm(r.symbol, r.name))}</div></td>
    <td>${esc(PAYS[r.kind])}</td>
    <td>${r.expected ? `${esc(monthName(r.expected.month))}<div class="muted tiny">${esc(PAYS[r.expected.kind])} · ${r.expected.regular ? "regular" : "often"}</div>` : `<span class="muted">No regular pattern</span>`}</td>
    <td>${r.last_cash ? `${fmt(r.last_cash.amount, 2)}<div class="muted tiny">${esc(monthName(r.last_cash.date))}</div>` : "–"}</td>
    <td class="num">${pct(r.yield_pct)}</td>
    <td>${r.last_bonus ? `1 for every ${fmt(r.last_bonus.one_for, r.last_bonus.one_for % 1 ? 1 : 0)}<div class="muted tiny">${esc(monthName(r.last_bonus.date))}</div>` : "–"}</td>
    <td class="num">${r.cash_years || r.bonus_years}</td></tr>`;
const drawDividends = () => {
  const k = $("#dKind").value, rows = divRows.filter((r) => !k || r.kind === k || (k !== "Both" && r.kind === "Both"));
  fillTable("#dTable", rows.map((r) => ({ ...r, expected_m: (r.expected || {}).month || "9999", cash: (r.last_cash || {}).amount, bonus: (r.last_bonus || {}).one_for, years: r.cash_years || r.bonus_years })));
  if (!rows.length) $("#dTable tbody").innerHTML = `<tr><td colspan="7" class="muted center">No dividend payers found.</td></tr>`;
};
async function loadDividends(scope) {
  const body = $("#dTable tbody"), btns = [$("#dWatch"), $("#dAll")];
  btns.forEach((b) => { b.disabled = true; });
  body.innerHTML = `<tr><td colspan="7" class="muted center">Checking dividend histories…</td></tr>`;
  try {
    const r = await api("dividends", scope);
    if (!r || r.error) { body.innerHTML = `<tr><td colspan="7" class="why">${esc(r ? r.error : "Couldn't load dividends")}</td></tr>`; return; }
    divRows = r.results; drawDividends();
    $("#dSummary").textContent = `Checked ${r.checked} companies · ${r.results.length} paid dividends in the last 5 years` + (r.failed ? ` · ${r.failed} have no data on Yahoo Finance` : "");
  } finally { btns.forEach((b) => { b.disabled = false; }); }
}
$("#dWatch").addEventListener("click", () => loadDividends("watchlist"));
$("#dAll").addEventListener("click", () => loadDividends("all"));
$("#dKind").addEventListener("change", drawDividends);

/* ---------- 2.3: my trading rules, example plan ---------- */
const QUESTIONS = [  // 1, 3, 4 and 5 measure willingness to take risk; 2 and 6 measure ability (the scoring is in engine.risk_profile)
  ["Investment objective: what do you want this money to do?", ["Preserve my capital", "Provide regular dividend income", "Grow steadily over several years", "Grow fast, accepting large swings"]],
  ["Time horizon: when might you need to withdraw this money?", ["Within 1 year", "In 1 to 3 years", "In 3 to 5 years", "In more than 5 years"]],
  ["Market decline: if your stocks fell 20% within a month, what would you most likely do?", ["Sell everything to stop further losses", "Sell part to reduce my risk", "Hold and wait for a recovery", "Buy more at the lower prices"]],
  ["Loss tolerance: what is the largest loss in one year you could accept on this money?", ["5%", "10%", "20%", "30% or more"]],
  ["Experience: how long have you invested in stocks?", ["No experience yet", "Less than 2 years", "2 to 5 years", "More than 5 years, always with a stop-loss"]],
  ["Financial capacity: what share of your total savings is this money?", ["Most of it (over 75%)", "50% to 75%", "25% to 50%", "Less than 25%"]],
];
const RULE_FIELDS = [
  ["risk_pct", "Risk per trade (%)", 0.25, 5, 0.25], ["max_stock_pct", "Max in one stock (%)", 5, 50, 1], ["max_stocks", "Number of stocks", 1, 15, 1],
  ["cash_pct", "Cash kept aside (%)", 0, 90, 5], ["max_sector_pct", "Max per sector (%)", 10, 100, 5],
  ["max_loss_pct", "Max total loss at stops (%)", 2, 50, 1],
];
const QUALITY_OPTS = [[2, "Strong only"], [1, "Strong or Fair"], [0, "Any rated company"]];
const RUNG_OPTS = [[3, "Confirm Buy only"], [2, "First or Confirm Buy"], [1, "Any buy, including Alarm Buy"]];
function drawRules(showQuiz = false) {
  const p = settings.profile, r = settings.rules, quiz = $("#rulesQuiz"), out = $("#rulesOut");
  const ans = (p && p.answers) || [];
  quiz.innerHTML = QUESTIONS.map(([q, opts], i) => `<fieldset><legend>${i + 1}. ${esc(q)}</legend>${opts.map((o, j) =>
    `<label class="opt"><input type="radio" name="q${i}" value="${j + 1}" ${ans[i] === j + 1 ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</fieldset>`).join("") +
    `<button class="primary" type="submit">Set my rules</button>`;
  const quizOn = showQuiz || !p;
  quiz.classList.toggle("hidden", !quizOn); $("#rulesRedo").classList.toggle("hidden", quizOn);
  if (quizOn || !r) { out.innerHTML = ""; return; }
  // rules saved before 2.3.2 have no total-loss limit: start from the answer to question 4
  const val = (k) => r[k] ?? (k === "max_loss_pct" ? [5, 10, 20, 30][(ans[3] || 3) - 1] : "");
  const sel = (id, opts, v) => `<select id="${id}">${opts.map(([k, t]) => `<option value="${k}" ${+v === k ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  out.innerHTML = `<p class="profile-line"><span class="k">Your profile:</span> <b>${esc(p.label)}</b> <span class="muted">(score ${p.score} of 24)</span></p>` +
    (p.date ? `<p class="muted tiny">Set on ${esc(dt(p.date))}. Review your answers once a year, or sooner if your income, savings or plans change.</p>` : "") +
    (p.ability ? `<p class="profile-line"><span class="k">Willingness:</span> <b>${esc(p.willingness)}</b> · <span class="k">Ability:</span> <b>${esc(p.ability)}</b></p>` : "") +
    (p.capped ? `<p class="muted">${p.ability ? "Your ability to take risk (when you need the money and how much of your savings it is) is lower than your willingness, so your rules follow the more careful of the two."
      : "Because you may need this money soon (or it is most of your savings), your rules are set to Careful."}</p>` : "") +
    `<form id="rulesForm" class="filters">${RULE_FIELDS.map(([k, t, lo, hi, st]) => `<label>${esc(t)}<input id="r_${k}" type="number" min="${lo}" max="${hi}" step="${st}" value="${val(k)}"></label>`).join("")}
      <label>Company quality${sel("r_min_quality", QUALITY_OPTS, r.min_quality)}</label>
      <label>Buy signals used${sel("r_min_rung", RUNG_OPTS, r.min_rung)}</label>
      <button class="ghost" type="submit">Save my rules</button></form>`;
}
$("#rulesQuiz").addEventListener("submit", async (e) => {
  e.preventDefault();
  const a = QUESTIONS.map((_, i) => +(($(`input[name=q${i}]:checked`) || {}).value || 0));
  if (a.includes(0)) return toast("Answer all six questions.");
  await saveProfile(a);
});
// shared by the Portfolio form and the 4.0 step-by-step wizard
async function saveProfile(a, quiet) {
  const r = await api("save_profile", a);
  if (!r || r.error) { toast(r ? r.error : "Couldn't save"); return null; }
  settings.profile = { answers: a, score: r.score, label: r.label, willingness: r.willingness, ability: r.ability, capped: r.capped, income: r.income, date: r.date };
  settings.rules = r.rules; settings.risk_pct = r.rules.risk_pct; $("#risk").value = r.rules.risk_pct;
  drawRules(); if (!quiet) toast(`Your profile: ${r.label}`); refreshPersonal();
  if ($("#page-home").classList.contains("active")) renderHome();
  return r;
}
// the open analysis follows the new profile or rules straight away
async function refreshPersonal() {
  if (!current) return;
  const r = await api("rescore", current.symbol);
  if (r && !r.error) { current = { ...current, ...r }; drawActions(current); }
}
$("#rulesRedo").addEventListener("click", () => drawRules(true));
$("#rulesOut").addEventListener("submit", async (e) => {
  e.preventDefault();
  const rules = Object.fromEntries([...RULE_FIELDS.map(([k]) => k), "min_quality", "min_rung"].map((k) => [k, +$(`#r_${k}`).value]));
  const r = await api("save_rules", rules);
  if (!r || r.error) return toast(r ? r.error : "Couldn't save");
  settings.rules = r.rules; settings.risk_pct = r.rules.risk_pct; $("#risk").value = r.rules.risk_pct;
  toast("Your rules are saved"); refreshPersonal();
});
ROW_FN["#bTable"] = (r) => `<tr class="click" data-go="${esc(r.symbol)}" tabindex="0">
    <td><b>${esc(r.symbol)}</b><div class="muted tiny" dir="auto">${esc(nm(r.symbol, r.name))}</div></td><td>${badge(r.rung)}</td>
    <td>${qbadge(r.quality, r.quality_level, r.quality_score)}</td><td class="num">${fmt(r.shares, 0)}</td><td class="num">${fmt(r.entry)}</td>
    <td class="num">${fmt(r.stop)}</td><td class="num">${fmt(r.cost, 0)}</td><td class="num">${pct(r.pct)}</td></tr>`;
$("#buildForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("#buildBtn"), out = $("#buildOut"), amount = +$("#buildAmount").value;
  btn.disabled = true; btn.textContent = "Building…";
  out.innerHTML = `<p class="muted">Rating every EGX company, then checking the best ones with technical and fundamental analysis…</p>`;
  try {
    const r = await api("plan_builder", amount);
    if (!r || r.error) { out.innerHTML = `<div class="plan"><div class="warn">${esc(r ? r.error : "Couldn't build the plan")}</div></div>`; return; }
    save({ plan_amount: amount });
    const stat = (k, v, s = "") => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    out.innerHTML = `<div class="stats">${stat("Amount", `${fmt(r.amount, 0)} EGP`, esc(r.profile || ""))}${stat("Invested", `${fmt(r.invested, 0)} EGP`, `${r.rows.length} stocks`)}${stat("Cash kept aside", `${fmt(r.cash, 0)} EGP`, pct(r.cash_pct))}${stat("Loss if every stop is hit", `${fmt(r.loss_total, 0)} EGP`, pct(r.loss_pct))}</div>` +
      (r.loss_capped ? `<p class="muted">Your limit of ${r.rules.max_loss_pct}% total loss at the stops was reached, so the rest stays in cash.</p>` : "") +
      (r.rows.length < r.rules.max_stocks ? `<p class="muted">Only ${r.rows.length} stocks meet your rules today, so the rest stays in cash. That is normal in a weak market.</p>` : "") +
      `<div class="table-wrap"><table class="table" id="bTable"><thead><tr><th>Stock</th><th>Signal</th><th>Company</th><th class="num">Shares</th><th class="num">Entry</th><th class="num">Stop</th><th class="num">Cost</th><th class="num">Share of the total</th></tr></thead><tbody></tbody></table></div>`;
    fillTable("#bTable", r.rows);
  } finally { btn.disabled = false; btn.textContent = "Build example plan"; }
});

/* ---------- 1.5: alerts ---------- */
const code = (el) => { const s = el.value.trim().toUpperCase(); return /^[A-Z0-9]{2,6}$/.test(s) ? s : (toast("Enter an EGX code such as COMI"), null); };
function drawAlerts() {
  $("#alertList").innerHTML = (settings.alerts || []).map((a, i) => `<span class="chip">${esc(a.symbol)}${a.above ? ` ≥ ${fmt(a.above)}` : ""}${a.below ? ` ≤ ${fmt(a.below)}` : ""}${a.score ? ` score ${a.score > 0 ? "≥ +" : "≤ "}${a.score}` : ""}<button class="x" data-alert-del="${i}" aria-label="Remove alert">✕</button></span>`).join("");
}
async function checkAlerts(manual) {
  const btn = $("#alertCheck"); btn.disabled = true;
  try {
    const r = await api("check_alerts"), hits = (r && r.hits) || [];
    $("#alertHits").innerHTML = hits.map((h) => `<div class="notice alert click" data-go="${esc(h.symbol)}">${esc(h.text)}</div>`).join("");
    $("#alertDot").classList.toggle("hidden", !hits.length || $("#page-watchlist").classList.contains("active"));
    hits.filter((h) => h.kind === "calendar").forEach(sysNotify);
    rateAtTarget(hits);
    if (hits.length) toast(hits.length === 1 ? hits[0].text : `${hits.length} alerts: open the Watchlist page`);
    else if (manual) toast("No alerts right now");
  } finally { btn.disabled = false; }
}
$("#alertCheck").addEventListener("click", () => checkAlerts(true));
$("#alertForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const symbol = code($("#alSym")), above = Number($("#alAbove").value) || null, below = Number($("#alBelow").value) || null,
    score = Math.max(-30, Math.min(30, Math.round(Number($("#alScore").value)))) || null;
  if (!symbol) return;
  if (!above && !below && !score) return toast("Enter a price or a score to be alerted at");
  const prefs = settings.alert_prefs;  // 4.0: an alert you add is one you want to hear about
  save({ alerts: [...(settings.alerts || []), { symbol, above, below, score }], ...(prefs && !prefs.prices ? { alert_prefs: { ...prefs, prices: true } } : {}) });
  e.target.reset(); drawAlerts(); askNotify();
});
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-alert-del]"), h = e.target.closest("[data-hold-del]");
  if (a) { save({ alerts: settings.alerts.filter((_, i) => i !== Number(a.dataset.alertDel)) }); drawAlerts(); }
  // 3.0.1: wait for the save, or the list reloads from the old copy and the removed row comes back
  if (h) { e.stopPropagation(); const was = settings.portfolio, gone = was[Number(h.dataset.holdDel)];
    endEdit(); save({ portfolio: was.filter((x) => x !== gone) }).then(loadPortfolio);
    toastUndo(L(`${gone.symbol} removed`, `تمت إزالة ${gone.symbol}`), () => save({ portfolio: was }).then(loadPortfolio)); }
  const ed = e.target.closest("[data-hold-edit]");
  if (ed) { e.stopPropagation(); startEdit(settings.portfolio[Number(ed.dataset.holdEdit)]); }
}, true);

/* ---------- 1.5: portfolio ---------- */
let pSeq = 0;  // 3.0.1: only the newest load may draw, or a slow older one brings a removed row back
async function loadPortfolio() {
  const body = $("#pTable tbody"), btn = $("#pRefresh"), seq = ++pSeq;
  const merged = mergeHoldings(settings.portfolio);
  if (merged.length !== (settings.portfolio || []).length) await save({ portfolio: merged });  // duplicates saved by older versions
  $("#pSample").innerHTML = (settings.portfolio || []).length ? sampleNote() : "";
  if (!(settings.portfolio || []).length) {
    $("#pTotals").innerHTML = "";
    body.innerHTML = `<tr><td colspan="10" class="muted center">${L("Add what you own above. Use GOLD or SILVER with a quantity in grams for metals.", "أضف ما تملكه بالأعلى. استخدم GOLD أو SILVER مع الكمية بالجرام للمعادن.")}` +
      `<div class="btn-row center-row"><button class="ghost small" data-home-go="sample">${L("Try sample data", "جرّب بيانات تجريبية")}</button></div></td></tr>`;
    return;
  }
  btn.disabled = true; body.innerHTML = `<tr><td colspan="10" class="muted center">Loading prices…</td></tr>`;
  try {
    const p = await api("portfolio");
    if (seq !== pSeq) return;
    if (!p || p.error) { body.innerHTML = `<tr><td colspan="10" class="why">${esc(p ? p.error : "Couldn't load the portfolio")}</td></tr>`; return; }
    const stat = (k, v, s = "") => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
    $("#pTotals").innerHTML = stat("Cost", `${fmt(p.cost, 0)} EGP`) + stat("Value", `${fmt(p.value, 0)} EGP`, "at the last close") +
      stat("Profit / loss", `<span class="${p.pl >= 0 ? "pos" : "neg"}">${fmt(p.pl, 0)} EGP</span>`) + stat("Return", signed(p.pl_pct)) +
      (p.div_year ? stat(L("Dividends a year", "التوزيعات في السنة"), `${fmt(p.div_year, 0)} EGP`, L("estimate from the current yield", "تقدير من العائد الحالي")) : "") +
      (p.hedge && !rookie() ? stat(L("To hedge (EGX30 ETF short)", "للتحوط (بيع صندوق EGX30 على المكشوف)"), `${fmt(p.hedge.value, 0)} EGP`, L(`margin about ${fmt(p.hedge.margin, 0)} EGP; protects against a market-wide fall`, `هامش نحو ${fmt(p.hedge.margin, 0)} ج.م؛ يحمي من هبوط السوق كله`)) : "");
    // 3.0.1: the remove button sits beside the code, so it stays on screen on a phone (testers couldn't reach the last column)
    const edit = (r) => `<button class="x" data-hold-edit="${r.i}" aria-label="${esc(L(`Edit ${r.symbol}`, `تعديل ${r.symbol}`))}" title="${esc(L("Edit", "تعديل"))}">✎</button>`;
    const del = (r) => edit(r) + `<button class="x" data-hold-del="${r.i}" aria-label="${esc(L(`Remove ${r.symbol}`, `حذف ${r.symbol}`))}" title="${esc(L("Remove", "حذف"))}">✕</button>`;
    body.innerHTML = p.rows.map((r) => r.error
      ? `<tr><td><b>${esc(r.symbol)}</b>${del(r)}</td><td class="num">${fmt(r.qty, 0)}</td><td class="num">${fmt(r.price)}</td><td colspan="7" class="why">${esc(r.error)}</td></tr>`
      : `<tr class="click" data-go="${esc(r.symbol)}" tabindex="0"><td><b>${esc(r.symbol)}</b>${r.short ? ` <span class="halal short-badge">${L("Sold short", "مباع على المكشوف")}</span>` : halal(r.symbol)}${del(r)}<div class="muted tiny ellipsis" dir="auto">${esc(nm(r.symbol, r.name))}</div>${r.div_year ? `<div class="muted tiny">${L(`Dividends ≈ ${fmt(r.div_year, 0)} EGP a year`, `توزيعات ≈ ${fmt(r.div_year, 0)} ج.م في السنة`)}</div>` : ""}</td>
        <td class="num">${fmt(r.qty, 0)}</td><td class="num">${fmt(r.price)}</td><td class="num">${fmt(r.close)}<div class="muted tiny">${esc(dt(r.date))}</div></td>
        <td class="num">${fmt(r.cost, 0)}</td><td class="num">${fmt(r.value, 0)}</td><td class="num"><span class="${r.pl > 0 ? "pos" : r.pl < 0 ? "neg" : ""}">${fmt(r.pl, 0)}</span></td>
        <td class="num">${signed(r.pl_pct)}</td><td>${badge(r.rung)}</td><td class="why">${r.short ? shortAction(r) : esc(r.action)}</td></tr>`).join("");
  } finally { btn.disabled = false; }
}
/* 3.2: what to do with an open short: margin first, then the signal */
function shortAction(r) {
  const s = r.short;
  if (s.status === "forced") return `<b class="neg">${L(`At the forced buy-back price (${fmt(s.forced)}): the broker buys the shares back.`, `عند سعر إعادة الشراء الإجبارية (${fmt(s.forced)}): الوسيط يعيد شراء الأسهم.`)}</b>`;
  if (s.status === "call") return `<b class="neg">${L(`Margin call (${fmt(s.margin_call)}): add margin within 2 working days or buy back.`, `طلب تغطية الهامش (${fmt(s.margin_call)}): أضف هامشًا خلال يومي عمل أو أعد الشراء.`)}</b>`;
  const near = s.status === "near" ? L(` Close to the margin call (${fmt(s.margin_call)}).`, ` قريب من طلب تغطية الهامش (${fmt(s.margin_call)}).`) : "";
  const sig = r.rung >= 1 ? L("The signal turned up: consider buying back (closing the short).", "الإشارة اتجهت للصعود: فكّر في إعادة الشراء (إغلاق المركز).")
    : L("Hold the short; buy back at your stop or at the target.", "احتفظ بالمركز؛ أعد الشراء عند وقف الخسارة أو الهدف.");
  // 4.0: collateral gauge from the forced buy-back (130%) to the start (150%+), the trailing stop and the running cost
  const g = Math.max(0, Math.min(100, ((s.collateral_pct || 0) - 130) / 30 * 100)), gc = s.status === "ok" ? "var(--up)" : "var(--down)";
  const run = r.running && r.running.days ? `<div class="muted tiny">${L(`Cost so far ${fmt(r.running.cost, 0)} EGP over ${r.running.days} days · break-even ${fmt(r.running.break_even)}`, `التكلفة حتى الآن ${fmt(r.running.cost, 0)} ج.م خلال ${r.running.days} يومًا · التعادل ${fmt(r.running.break_even)}`)}</div>` : "";
  return esc(sig + near) + `<div class="gauge" role="meter" aria-valuemin="130" aria-valuemax="160" aria-valuenow="${s.collateral_pct}" aria-label="${esc(L("Collateral", "الضمان"))}"><span style="width:${g}%;background:${gc}"></span><i style="left:33.3%"></i></div>`
    + `<div class="muted tiny">${L(`Collateral ${fmt(s.collateral_pct, 0)}% · call at ${fmt(s.margin_call)} (140%) · forced at ${fmt(s.forced)} (130%)`, `الضمان ${fmt(s.collateral_pct, 0)}% · الطلب عند ${fmt(s.margin_call)} (140%) · الإجباري عند ${fmt(s.forced)} (130%)`)}</div>`
    + (r.trail_stop ? `<div class="muted tiny">${L(`Trailing stop ${fmt(r.trail_stop)} (5% above the lowest close)`, `وقف متحرك ${fmt(r.trail_stop)} (5% فوق أدنى إغلاق)`)}</div>` : "") + run;
}
$("#pRefresh").addEventListener("click", () => { loadPortfolio(); loadJournal(); });
/* 3.0: a code is checked against the EGX list before it is saved, and the same stock bought twice becomes one
   holding with the quantities added and the average price recalculated (no duplicate rows) */
function mergeHoldings(list) {
  const out = [];
  for (const h of list || []) {
    const j = out.findIndex((o) => o.symbol === h.symbol);
    if (j < 0) { out.push({ ...h }); continue; }
    const o = out[j], qty = o.qty + h.qty;
    if ((o.side || "long") !== (h.side || "long")) continue;  // 3.2: a code is either owned or sold short
    out[j] = { ...o, qty, price: Math.round(((o.qty * o.price + h.qty * h.price) / qty) * 100) / 100 };
  }
  return out;
}
function notEgx(c, s) {
  const tip = c && c.suggest && c.suggest.length ? c.suggest.join(", ") : "";
  toast(tip ? L(`${s} isn't an EGX code. Did you mean ${tip}?`, `${s} ليس رمز سهم في البورصة المصرية. هل تقصد ${tip}؟`)
            : L(`${s} isn't an EGX code. Check the spelling.`, `${s} ليس رمز سهم في البورصة المصرية. راجع الكتابة.`));
}
async function busy(btn, label, work) {  // shows progress on the button and stops a second press while it works
  if (btn.disabled) return;
  const was = btn.textContent;
  btn.disabled = true; btn.classList.add("busy"); btn.textContent = label;
  try { return await work(); } finally { btn.disabled = false; btn.classList.remove("busy"); btn.textContent = was; }
}
$("#pForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target, btn = form.querySelector('button[type="submit"]');
  const symbol = code($("#pSym")), qty = Number($("#pQty").value), price = Number($("#pPrice").value);
  const side = !rookie() && $("#pSide").value === "short" ? "short" : "long";
  if (!symbol) return;
  if (!(qty > 0) || !(price > 0)) return toast("Enter the quantity and the price you paid");
  if (qty > MAX_QTY || price > MAX_PRICE) return toast(tooBig());
  busy(btn, L("Checking…", "جارٍ التحقق…"), async () => {
    if (editing && editing === symbol) {  // a correction: the new numbers replace the old ones
      await save({ portfolio: settings.portfolio.map((h) => (h.symbol === symbol ? { ...h, qty, price } : h)) });
      form.reset(); endEdit(); loadPortfolio(); return toast(L("Saved", "تم الحفظ"));
    }
    const c = await api("check_code", symbol);
    if (!c || !c.ok) return notEgx(c, symbol);  // the typed values stay in the boxes so they can be corrected
    if (c.unchecked) toast(L(`Couldn't check ${symbol} online, so it was added as typed. If it shows no prices, remove it with ✕.`,
                             `تعذّر التحقق من ${symbol} عبر الإنترنت، فتمت إضافته كما كُتب. إن لم تظهر له أسعار فاحذفه بزر ✕.`));
    if (side === "short" && !SHORTS.has(symbol)) return toast(L(`${symbol} is not on the EGX short-selling list`, `${symbol} ليس ضمن قائمة البيع على المكشوف`));
    const had = (settings.sample ? [] : settings.portfolio || []).find((h) => h.symbol === symbol);
    if (had && (had.side || "long") !== side) return toast(L(`${symbol} is already in your portfolio as ${had.side === "short" ? "a short" : "owned"}`, `${symbol} موجود في محفظتك بالفعل`));
    // 4.0: the first real holding replaces the sample, so the two never merge
    await save({ portfolio: mergeHoldings([...(settings.sample ? [] : settings.portfolio || []), { symbol, qty, price, ...(side === "short" ? { side, date: new Date().toISOString().slice(0, 10) } : {}) }]), sample: false });
    if (had) toast(L(`${symbol} is already in your portfolio: the quantities were added and the average price updated`,
                     `${symbol} موجود في محفظتك بالفعل: تمت إضافة الكمية وتحديث متوسط سعر الشراء`));
    form.reset(); endEdit(); loadPortfolio();
  });
});
/* correct a holding: its numbers go into the form above, and Save replaces them */
const MAX_QTY = 1e9, MAX_PRICE = 1e6;
const tooBig = () => L("That number is too large. Check the quantity and the price.", "هذا الرقم أكبر من اللازم. راجع الكمية والسعر.");
let editing = null;
const addLabel = () => L("Add holding", "إضافة");
function startEdit(h) {
  if (!h) return;
  editing = h.symbol; $("#pSym").value = h.symbol; $("#pQty").value = h.qty; $("#pPrice").value = h.price; $("#pSide").value = h.side || "long";
  $("#pForm button[type=submit]").textContent = L("Save changes", "حفظ التعديل"); $("#pCancel").classList.remove("hidden");
  $("#pForm").scrollIntoView({ block: "center" }); $("#pQty").focus();
}
$("#pCancel").addEventListener("click", () => endEdit());
function endEdit() { $("#pCancel").classList.add("hidden"); if (!editing) return; editing = null; $("#pForm").reset(); setTimeout(() => { if (!editing) $("#pForm button[type=submit]").textContent = addLabel(); }, 0); }
$("#pSym").addEventListener("input", () => { if (editing && code($("#pSym")) !== editing) { editing = null; $("#pForm button[type=submit]").textContent = addLabel(); } });
$("#pTable").addEventListener("keydown", (e) => { const tr = e.target.closest("tr[data-go]"); if (tr && e.key === "Enter") analyse(tr.dataset.go); });

/* ---------- 2.1: the same settings on every device ---------- */
const SHARED = { watchlist: Array.isArray, alerts: Array.isArray, portfolio: Array.isArray, ma: Array.isArray, steps_off: Array.isArray, journal: Array.isArray,
  cash: (v) => typeof v === "number", risk_pct: (v) => typeof v === "number",
  level: (v) => typeof v === "string", budget: (v) => !!v && typeof v === "object" && !Array.isArray(v) };
$("#setCopy").addEventListener("click", async () => {
  const s = await api("get_settings"), t = $("#setCode");
  t.value = btoa(unescape(encodeURIComponent(JSON.stringify(Object.fromEntries(Object.keys(SHARED).map((k) => [k, s[k]]))))));
  t.select();
  try { await navigator.clipboard.writeText(t.value); toast("Code copied"); } catch { toast("Code ready: copy it from the box"); }
});
async function applyShared(p) {
  p = Object.fromEntries(Object.entries(p || {}).filter(([k, v]) => SHARED[k] && SHARED[k](v)));
  if (!Object.keys(p).length) return toast("That code isn't valid");
  try {
    const r = await api("save_settings", p);
    if (r && r.error) return toast(r.error);
  } catch (e) { return toast(String(e)); }
  toast("Settings applied"); setTimeout(() => location.reload(), 800);
}
$("#setApply").addEventListener("click", () => {
  let p;
  try { p = JSON.parse(decodeURIComponent(escape(atob($("#setCode").value.trim())))); } catch { return toast("That code isn't valid"); }
  return applyShared(p);
});
/* 3.2: the same settings, plus the trade journal, as a backup file */
$("#bakSave").addEventListener("click", async () => {
  const s = await api("get_settings");
  const r = await api("backup_save", JSON.stringify({ app: "Moashir-Trade", saved: new Date().toISOString(), ...Object.fromEntries(Object.keys(SHARED).map((k) => [k, s[k]])) }, null, 1));
  if (r && r.error) toast(r.error); else if (r && r.ok) toast(L("Backup saved", "تم حفظ النسخة الاحتياطية"));
});
$("#bakLoad").addEventListener("click", async () => {
  const r = await api("backup_load");
  if (!r || r.cancelled) return;
  if (r.error) return toast(r.error);
  let p;
  try { p = JSON.parse(r.text); } catch { return toast(L("That file isn't a Mo'ashir Trade backup", "هذا الملف ليس نسخة احتياطية من مؤشر تريد")); }
  if (!p || p.app !== "Moashir-Trade") return toast(L("That file isn't a Mo'ashir Trade backup", "هذا الملف ليس نسخة احتياطية من مؤشر تريد"));
  return applyShared(p);
});

/* ---------- 3.2: trade journal (Portfolio page) ---------- */
async function loadJournal() {
  const j = await api("journal"), stat = (k, v, s = "") => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  if (!j || j.error) return;
  $("#jStats").innerHTML = j.closed ? stat(L("Win rate", "نسبة الربح"), `${j.win_rate}%`, L(`${j.closed} closed trades`, `${j.closed} صفقة مغلقة`))
    + stat(L("Average gain", "متوسط الربح"), j.avg_gain_pct == null ? "–" : signed(j.avg_gain_pct)) + stat(L("Average loss", "متوسط الخسارة"), j.avg_loss_pct == null ? "–" : signed(j.avg_loss_pct))
    + stat(L("Total result", "النتيجة الإجمالية"), `<span class="${j.total_pl >= 0 ? "pos" : "neg"}">${fmt(j.total_pl, 0)} EGP</span>`, L(`${j.open} still open`, `${j.open} ما زالت مفتوحة`)) : "";
  const del = (r) => `<button class="x" data-trade-del="${r.i}" aria-label="${esc(L(`Remove ${r.symbol}`, `حذف ${r.symbol}`))}">✕</button>`;
  $("#jTable tbody").innerHTML = j.rows.slice().reverse().map((r) => `<tr><td><b>${esc(r.symbol)}</b>${r.side === "short" ? ` <span class="halal short-badge">${L("Short", "مكشوف")}</span>` : ""}${del(r)}</td>
    <td>${esc(dt(r.opened || ""))}</td><td class="num">${fmt(r.qty, 0)}</td><td class="num">${fmt(r.entry)}</td>
    <td class="num">${r.exit ? fmt(r.exit) : `<button class="ghost small" data-trade-close="${r.i}">${L("Close", "إغلاق")}</button>`}</td>
    <td class="num">${r.pl_pct == null ? "–" : `${signed(r.pl_pct)}<div class="muted tiny">${fmt(r.pl, 0)} EGP</div>`}</td>
    <td>${esc(r.signal || "–")}</td><td class="why">${esc(r.reason || "")}</td></tr>`).join("") || `<tr><td colspan="8" class="muted center">${L("No trades yet.", "لا توجد صفقات بعد.")}</td></tr>`;
  $("#jSignals").innerHTML = j.signals.length ? `<p class="muted tiny">${L("By the signal at entry (best first):", "حسب الإشارة عند الدخول (الأفضل أولًا):")} `
    + j.signals.map((s) => `<b>${esc(s.signal)}</b> ${s.win_rate}% ${L("wins", "رابحة")}, ${L("avg", "متوسط")} ${signed(s.avg_pct)} (${s.trades})`).join(" · ") + `</p>` : "";
}
$("#jForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const symbol = code($("#jSym")), qty = Number($("#jQty").value), entry = Number($("#jEntry").value), exit = Number($("#jExit").value) || null;
  if (!symbol || !(qty > 0) || !(entry > 0)) return toast(L("Enter the code, the quantity and the entry price", "أدخل الرمز والكمية وسعر الدخول"));
  if (qty > MAX_QTY || entry > MAX_PRICE || exit > MAX_PRICE) return toast(tooBig());
  const t = { symbol, qty, entry, exit, signal: $("#jSignal").value, reason: $("#jReason").value.trim(), opened: new Date().toISOString().slice(0, 10),
    ...(exit ? { closed: new Date().toISOString().slice(0, 10) } : {}), ...(!rookie() && $("#jSide").value === "short" ? { side: "short" } : {}) };
  await save({ journal: [...(settings.journal || []), t] });
  e.target.reset(); loadJournal();
});
$("#jTable").addEventListener("click", async (e) => {
  const d = e.target.closest("[data-trade-del]"), c = e.target.closest("[data-trade-close]"), ok = e.target.closest("[data-trade-ok]"), list = [...(settings.journal || [])];
  if (d) { list.splice(Number(d.dataset.tradeDel), 1); await save({ journal: list }); loadJournal(); }
  // the exit price is typed in the row itself: phone web views may not show a prompt() box
  if (c) c.parentElement.innerHTML = `<input type="number" min="0" step="any" class="jx" aria-label="${esc(L("Exit price", "سعر الخروج"))}" style="width:80px"> <button class="ghost small" data-trade-ok="${c.dataset.tradeClose}">OK</button>`;
  if (ok) {
    const px = Number(ok.parentElement.querySelector(".jx").value), i = Number(ok.dataset.tradeOk);
    if (!(px > 0)) return toast(L("Enter the exit price", "أدخل سعر الخروج"));
    list[i] = { ...list[i], exit: px, closed: new Date().toISOString().slice(0, 10) }; await save({ journal: list }); loadJournal();
  }
});

/* ---------- 3.2: compare 2 to 4 stocks (Screener page) ---------- */
$("#cForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const syms = [...new Set($("#cSyms").value.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean))].slice(0, 4);
  if (syms.length < 2) return toast(L("Enter two to four codes", "أدخل من رمزين إلى أربعة رموز"));
  const btn = e.target.querySelector("button");
  await busy(btn, L("Comparing…", "جارٍ المقارنة…"), async () => {
    const rows = await api("scan", syms), ok = rows.filter((r) => !r.error);
    const line = (k, f) => `<tr><th>${k}</th>${rows.map((r) => `<td class="num">${r.error ? "–" : f(r)}</td>`).join("")}</tr>`;
    const best = (k, lo) => { const v = ok.map((r) => r[k]).filter((x) => x != null); return v.length ? (lo ? Math.min(...v) : Math.max(...v)) : null; };
    const mark = (r, k, lo) => r[k] == null ? "–" : `<span class="${r[k] === best(k, lo) && ok.length > 1 ? "pos" : ""}">${["roe", "dividend_yield"].includes(k) ? pct(r[k]) : fmt(r[k], k === "pe" ? 1 : 2)}</span>`;
    $("#cTable tbody").innerHTML = `<tr><th></th>${rows.map((r) => `<th class="num"><a href="#" data-go-sym="${esc(r.symbol)}">${esc(r.symbol)}</a>${halal(r.symbol)}${r.error ? `<div class="why tiny">${esc(r.error)}</div>` : ""}</th>`).join("")}</tr>`
      + line(L("Close", "الإغلاق"), (r) => fmt(r.close)) + line(L("Today", "اليوم"), (r) => signed(r.chg)) + line(L("Signal", "الإشارة"), (r) => badge(r.rung))
      + line(L("Score", "النقاط"), (r) => r.score == null ? "–" : r.score) + line(L("Company", "الشركة"), (r) => esc(r.quality || "–"))
      + line("P/E", (r) => mark(r, "pe", true)) + line("P/B", (r) => mark(r, "pb", true)) + line("ROE", (r) => mark(r, "roe"))
      + line(L("Div. yield", "عائد التوزيع"), (r) => mark(r, "dividend_yield")) + line(L("Debt/Eq.", "الدين/الملكية"), (r) => mark(r, "debt_to_equity", true))
      + line(L("View", "الرأي"), (r) => verdictChip(r.verdict));
    drawCompare(ok.map((r) => r.symbol));
  });
});
/* 4.0: the compared stocks on one chart, each as % change over 6 months */
let cmpChart = null;
async function drawCompare(syms) {
  const box = $("#cChart"), LC = window.LightweightCharts;
  if (cmpChart) { cmpChart.remove(); cmpChart = null; }
  $("#cLegend").innerHTML = ""; box.classList.add("hidden");
  if (!LC || syms.length < 2) return;
  const r = await api("compare_lines", syms);
  if (!r || r.error) return;
  box.classList.remove("hidden");
  cmpChart = LC.createChart(box, { ...chartOpts(), rightPriceScale: { borderColor: css("--line") }, localization: { locale: LOC(), priceFormatter: (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%` } });
  const cols = [css("--accent"), css("--ma9"), css("--ma18"), css("--ma5")];
  Object.entries(r.lines).forEach(([s, pts], i) => {
    cmpChart.addLineSeries({ color: cols[i], lineWidth: 2, priceLineVisible: false, title: s }).setData(pts);
    const last = pts.length ? pts[pts.length - 1].value : 0;
    $("#cLegend").insertAdjacentHTML("beforeend", `<span><i style="background:${cols[i]}"></i>${esc(s)} <b>${last > 0 ? "+" : ""}${fmt(last, 1)}%</b></span>`);
  });
  cmpChart.timeScale().fitContent();
}
$("#cTable").addEventListener("click", (e) => { const a = e.target.closest("[data-go-sym]"); if (a) { e.preventDefault(); analyse(a.dataset.goSym); } });

/* ---------- 3.0: automatic price updates ----------
   Every 15 minutes while the EGX trades (Sunday to Thursday, 10:00 to 15:00 Cairo time, as TradingView's prices are
   15 minutes delayed), the page in view fetches its prices again. Gold and silver trade around the clock on weekdays,
   so the Gold & Silver page also updates outside EGX hours. Gold funds are read at most every 6 hours on the device. */
const AUTO_MS = 15 * 60 * 1000;
let autoAt = Date.now(), autoBusy = false;
function cairoClock(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" })
    .formatToParts(now).map((x) => [x.type, x.value]));
  return { day: p.weekday, min: Number(p.hour) * 60 + Number(p.minute) };
}
function egxOpen(now) { const c = cairoClock(now); return ["Sun", "Mon", "Tue", "Wed", "Thu"].includes(c.day) && c.min >= 600 && c.min <= 900; }
function metalsOpen(now) { return !["Sat", "Sun"].includes(cairoClock(now).day); }
function autoStamp() {
  const el = $("#autoStamp"); if (!el) return;
  if (settings.auto_update === false) { el.textContent = L("Automatic updates off", "التحديث التلقائي متوقف"); mktPill(); return; }
  const t = new Intl.DateTimeFormat(LOC(), { hour: "2-digit", minute: "2-digit" }).format(new Date(autoAt));
  el.textContent = egxOpen() ? L(`Prices updated ${t}`, `آخر تحديث للأسعار ${t}`) : L("Market closed: prices update when it opens", "السوق مغلق: تُحدَّث الأسعار عند الفتح");
  mktPill(t);
}
function mktPill(t) {
  const el = $("#mktPill"); if (!el) return;
  const open = egxOpen();
  if (!t) t = new Intl.DateTimeFormat(LOC(), { hour: "2-digit", minute: "2-digit" }).format(new Date(autoAt));
  el.className = `mkt-pill ${open ? "open" : "closed"}`;
  el.innerHTML = `<i aria-hidden="true"></i>${open ? L(`EGX open · updated ${t}`, `البورصة مفتوحة · تحديث ${t}`) : L("EGX closed", "البورصة مغلقة")}`;
  stampBar();
}
async function autoRefresh(force = false, pull = false) {  // pull = the user pulled the page down: update now, open or not
  if ((!pull && settings.auto_update === false) || autoBusy || document.hidden) return autoStamp();
  if (!force && !pull && Date.now() - autoAt < AUTO_MS) return autoStamp();
  const page = ($(".page.active") || {}).id || "", stocks = egxOpen() || pull;
  autoBusy = true;
  try {
    if (page === "page-metals") { if (metalsOpen() || pull) await loadMetals(); await loadGoldFunds(false); }
    else if (stocks) {
      if (page === "page-home") await renderHome();
      else if (page === "page-portfolio") await loadPortfolio();
      else if (page === "page-analyze" && current && current.symbol && !String(current.source || "").startsWith("CSV")) await analyse(current.symbol, true);
      else if (page === "page-watchlist" && scanAt && settings.watchlist.length) {
        const rows = await api("scan", settings.watchlist);
        if (Array.isArray(rows)) { rows.sort((a, b) => (b.score ?? -99) - (a.score ?? -99) || (b.quality_score ?? -1) - (a.quality_score ?? -1)); fillTable("#wTable", rows); scanAt = Date.now(); }
      }
    }
    if (metalsOpen()) api("fx").then((f) => { if (f && !f.error) { $("#fxRate").textContent = fmt(f.usd_egp); $("#fxChg").innerHTML = `${signed(f.usd_egp_change)} · ${esc(dt(f.fx_date))}`; } });
  } catch (e) { /* a failed update keeps the last prices on screen */ }
  finally { autoAt = Date.now(); autoBusy = false; autoStamp(); }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) autoRefresh(); });
// 3.1: pull to refresh on touch screens. Pull the page down from the top and let go past the line.
(() => {
  const main = $("main"), pill = document.createElement("div");
  let y0 = null, dy = 0;
  pill.className = "pull-pill hidden"; document.body.appendChild(pill);
  main.addEventListener("touchstart", (e) => { y0 = main.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  main.addEventListener("touchmove", (e) => {
    if (y0 === null) return;
    dy = e.touches[0].clientY - y0;
    if (dy < 10 || main.scrollTop > 0) return pill.classList.add("hidden");
    pill.textContent = dy > 80 ? L("↻ Release to refresh", "↻ اترك للتحديث") : L("↓ Pull to refresh", "↓ اسحب للتحديث");
    pill.classList.remove("hidden");
  }, { passive: true });
  main.addEventListener("touchend", async () => {
    pill.classList.add("hidden");
    if (y0 === null || dy <= 80 || main.scrollTop > 0) return (y0 = null);
    y0 = null;
    toast(L("Refreshing…", "جارٍ التحديث…"));
    const btn = $(".page.active .pull-btn");  // the page's own Refresh (hidden on phones): Calendar, News, Portfolio, Gold
    if (btn) btn.click(); else await autoRefresh(true, true);
  });
})();
$("#autoUpdate").addEventListener("change", (e) => { save({ auto_update: e.target.checked }); settings.auto_update = e.target.checked; autoStamp(); });

/* ================= 4.0: step-by-step dialogs (welcome tour, risk questions), sample data, the "updated" bar ================= */
let stepRun = null;
function openSteps(title, steps, done) {
  stepRun = { title, steps, done, i: 0 };
  $("#modal").classList.remove("hidden"); drawStep();
}
function drawStep() {
  const { steps, i, title } = stepRun, s = steps[i];
  $("#modalTitle").textContent = title;
  $("#modalBar").style.width = `${Math.round(((i + 1) / steps.length) * 100)}%`;
  $("#modalCount").textContent = L(`Step ${i + 1} of ${steps.length}`, `الخطوة ${i + 1} من ${steps.length}`);
  $("#modalCount").classList.toggle("hidden", steps.length < 2); $("#modalBar").parentElement.classList.toggle("hidden", steps.length < 2);
  $("#modalStep").innerHTML = s.html();
  $("#modalBack").classList.toggle("invisible", i === 0);
  $("#modalNext").textContent = s.next || (i === steps.length - 1 ? L("Finish", "إنهاء") : L("Next", "التالي"));
  if (s.after) s.after();
  ($("#modalStep input:checked") || ($("#modalStep input") ? $("#modalTitle") : $("#modalNext"))).focus({ preventScroll: true });  // nothing looks chosen before the person chooses
  $("#modal .modal-body").scrollTop = 0;
}
function closeSteps() { const c = stepRun && stepRun.onClose; $("#modal").classList.add("hidden"); stepRun = null; if (c) c(); }
$("#modalBack").addEventListener("click", () => { if (stepRun && stepRun.i > 0) { stepRun.i--; drawStep(); } });
$("#modalNext").addEventListener("click", async () => {
  if (!stepRun) return;
  const s = stepRun.steps[stepRun.i];
  if (s.valid && !s.valid()) return;
  if (s.save) await s.save();
  if (!stepRun) return;
  if (stepRun.i < stepRun.steps.length - 1) { stepRun.i++; drawStep(); }
  else { const d = stepRun.done; stepRun.onClose = null; closeSteps(); if (d) d(); }
});
$("#modalClose").addEventListener("click", closeSteps);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && stepRun) closeSteps(); });

/* the six risk questions, one per screen */
function riskWizard() {
  const ans = [...((settings.profile && settings.profile.answers) || [0, 0, 0, 0, 0, 0])];
  openSteps(L("Your risk profile", "مستوى المخاطرة الخاص بك"), QUESTIONS.map(([q, opts], i) => ({
    html: () => `<fieldset class="wiz-q"><legend>${esc(q)}</legend>${opts.map((o, j) =>
      `<label class="opt big"><input type="radio" name="wq" value="${j + 1}" ${ans[i] === j + 1 ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</fieldset>`,
    // Next is the only way on: when a tap on an answer also moved on, people still tapped Next and were told off for it
    after: () => $$("#modalStep input").forEach((x) => x.addEventListener("change", () => { ans[i] = +x.value; })),
    valid: () => { const c = $("#modalStep input:checked"); if (!c) { toast(L("Pick one answer.", "اختر إجابة واحدة.")); return false; } ans[i] = +c.value; return true; },
    next: i === QUESTIONS.length - 1 ? L("See my profile", "اعرض ملفي") : null,
  })), async () => {
    const r = await saveProfile(ans, true); if (!r) return;
    infoSheet(L("Your risk profile", "مستوى المخاطرة الخاص بك"), `<p class="profile-result"><b>${esc(r.label)}</b> <span class="muted">${L(`${r.score} of 24 points`, `${r.score} من 24 نقطة`)}</span></p>`
      + `<p>${L(`Risk at most ${r.rules.risk_pct}% of your money on one trade. The signals, stops and how much to buy now follow this.`, `خاطر بـ ${r.rules.risk_pct}% من أموالك على الأكثر في الصفقة الواحدة. الإشارات ووقف الخسارة والكمية تتبع هذا الآن.`)}</p>`
      + `<p class="muted tiny">${L("You can change your answers any time in Settings.", "يمكنك تغيير إجاباتك في أي وقت من الإعدادات.")}</p>`);
  });
}

/* the welcome tour: first launch only (and from Settings): signal, Rookie or Pro, alerts, first stocks, then the risk questions */
const TOUR_STOCKS = ["COMI", "ETEL", "TMGH", "SWDY", "EAST", "EGAL", "ABUK", "HRHO", "FWRY", "ORAS"];
function startTour() {
  let mode = settings.level === "professional" ? "pro" : "rookie";
  const al = { summary: true, signals: false, prices: false, ...(settings.alert_prefs || {}) };
  let picks = [...(settings.watchlist || [])];
  const finish = () => { closeIntro(); save({ tour_done: true }); };
  openSteps(L("Welcome to Mo'ashir Trade", "مرحبًا بك في مؤشر تريد"), [
    { html: () => `<p>${L("Mo'ashir Trade reads each EGX chart the same way every time and gives one signal, with the entry, stop and target.", "يقرأ مؤشر تريد رسم كل سهم في البورصة المصرية بالطريقة نفسها في كل مرة ويعطي إشارة واحدة مع سعر الدخول ووقف الخسارة والهدف.")}</p>` +
        `<div class="ladder legend" id="tourLadder"></div>` +
        `<p class="muted tiny">${L("Alarm = an early sign. First = the first clear signal. Confirm = several indicators agree. None is an order, and it is not investment advice.", "تنبيه = علامة مبكرة. أولى = أول إشارة واضحة. مؤكدة = عدة مؤشرات تتفق. لا شيء منها أمر شراء أو بيع، وليست نصيحة استثمارية.")}</p>`,
      after: () => ladder($("#tourLadder"), 99) },
    { html: () => `<p>${L("How much should the app show you?", "ما مقدار ما يعرضه لك التطبيق؟")}</p>` +
        `<label class="opt big"><input type="radio" name="tmode" value="rookie" ${mode === "rookie" ? "checked" : ""}><span><b>${L("Rookie", "مبتدئ")}</b><br><span class="muted tiny">${L("Step-by-step help; short selling and the advanced screener tools stay hidden.", "مساعدة خطوة بخطوة؛ ويبقى البيع على المكشوف وأدوات الفرز المتقدمة مخفية.")}</span></span></label>` +
        `<label class="opt big"><input type="radio" name="tmode" value="pro" ${mode === "pro" ? "checked" : ""}><span><b>${L("Pro", "محترف")}</b><br><span class="muted tiny">${L("Everything, including short selling, compare and industry health.", "كل شيء، بما فيه البيع على المكشوف والمقارنة وصحة القطاعات.")}</span></span></label>` +
        `<p class="muted tiny">${L("You can change this any time on Home.", "يمكنك تغيير ذلك في أي وقت من الرئيسية.")}</p>`,
      save: () => { mode = ($("#modalStep input:checked") || {}).value || mode; const lv = mode === "pro" ? "professional" : "rookie";
        settings.level = lv; applyLevel(); return save({ level: lv }); } },
    { html: () => `<p>${L("Which alerts would you like? Fewer is calmer: you can add more later.", "ما التنبيهات التي تريدها؟ الأقل أهدأ، ويمكنك إضافة المزيد لاحقًا.")}</p>` +
        [["summary", L("A daily summary after the market closes", "ملخص يومي بعد إغلاق السوق")],
         ["signals", L("When a stock in my watchlist gets a new signal", "عند ظهور إشارة جديدة لسهم في قائمة المتابعة")],
         ["prices", L("When a price I set is reached", "عند الوصول إلى سعر حدّدته")]].map(([k, t]) =>
          `<label class="opt big"><input type="checkbox" data-al="${k}" ${al[k] ? "checked" : ""}><span>${t}</span></label>`).join(""),
      save: () => { $$("#modalStep [data-al]").forEach((x) => { al[x.dataset.al] = x.checked; }); settings.alert_prefs = al; if (al.summary || al.signals || al.prices) askNotify(); return save({ alert_prefs: al }); } },
    { html: () => `<p>${L("Pick a few stocks to follow. Tap to add or remove.", "اختر بعض الأسهم لتتابعها. اضغط للإضافة أو الإزالة.")}</p><div class="chips">` +
        [...new Set([...TOUR_STOCKS, ...picks])].map((s) => `<button class="chip pick ${picks.includes(s) ? "on" : ""}" data-pick="${esc(s)}" aria-pressed="${picks.includes(s)}">${esc(s)}<span class="chip-name" dir="auto">${esc(nm(s, nameOf(s)))}</span></button>`).join("") + `</div>`,
      after: () => $$("#modalStep [data-pick]").forEach((b) => b.addEventListener("click", () => {
        const s = b.dataset.pick; picks = picks.includes(s) ? picks.filter((x) => x !== s) : [...picks, s];
        b.classList.toggle("on"); b.setAttribute("aria-pressed", String(picks.includes(s))); })),
      valid: () => picks.length > 0 || (toast(L("Pick at least one stock.", "اختر سهمًا واحدًا على الأقل.")), false),
      save: async () => { await saveWatch(picks); drawChips(); drawLists(); finish(); } },
    { html: () => `<p><b>${L("You're set.", "كل شيء جاهز.")}</b> ${L("One more thing: 6 quick questions make the advice fit you, such as how much to risk on each trade.", "شيء أخير: 6 أسئلة سريعة تجعل النصيحة مناسبة لك، مثل مقدار ما تخاطر به في كل صفقة.")}</p>` +
        `<button class="ghost" id="tourLater">${L("Later", "لاحقًا")}</button>`,
      after: () => $("#tourLater").addEventListener("click", () => { closeSteps(); renderHome(); }),
      next: L("Answer the 6 questions", "أجب عن الأسئلة الستة") },
  ], () => riskWizard());
  stepRun.onClose = () => { finish(); renderHome(); };
}
$("#tourAgain").addEventListener("click", startTour);
$("#wizAgain").addEventListener("click", riskWizard);

/* sample data: three example holdings bought a little below today's price, clearly marked, removed with one tap */
const SAMPLE = ["COMI", "ETEL", "SWDY"];
const sampleNote = () => (settings.sample ? `<p class="sample-note">${L("Sample data: these holdings are examples, not yours.", "بيانات تجريبية: هذه الأسهم أمثلة وليست ملكك.")} <a href="#" data-home-go="unsample">${L("Clear sample", "امسح البيانات التجريبية")}</a></p>` : "");
async function loadSample() {
  toast(L("Loading sample data…", "جارٍ تحميل البيانات التجريبية…"));
  const rows = ((await api("scan", SAMPLE)) || []).filter((r) => !r.error && r.close);
  if (!rows.length) return toast(L("Sample data needs an internet connection.", "تحتاج البيانات التجريبية إلى اتصال بالإنترنت."));
  const hold = rows.map((r) => ({ symbol: r.symbol, qty: 100, price: Math.round(r.close * 0.95 * 100) / 100 }));
  await save({ portfolio: mergeHoldings([...(settings.portfolio || []), ...hold]), sample: true });
  if (!(settings.watchlist || []).length) await saveWatch([...SAMPLE]);
  drawChips(); drawLists(); renderHome(); if ($("#page-portfolio").classList.contains("active")) loadPortfolio();
}
async function clearSample() {
  await save({ portfolio: (settings.portfolio || []).filter((h) => !SAMPLE.includes(h.symbol)), sample: false });
  renderHome(); if ($("#page-portfolio").classList.contains("active")) loadPortfolio();
}

/* every screen: how fresh the prices are, and a note when the device is offline */
function stampBar() {
  const el = $("#stampBar"); if (!el) return;
  const t = new Intl.DateTimeFormat(LOC(), { hour: "2-digit", minute: "2-digit" }).format(new Date(autoAt || Date.now()));
  el.className = `stamp-bar ${navigator.onLine ? "" : "off"}`;
  el.textContent = !navigator.onLine ? L("Offline: showing the last saved data", "غير متصل: تُعرض آخر بيانات محفوظة")
    : egxOpen() ? L(`Prices updated ${t} · up to 15 minutes delayed`, `آخر تحديث ${t} · متأخرة حتى 15 دقيقة`)
    : L("EGX closed · prices are from the last close", "البورصة مغلقة · الأسعار من آخر إغلاق");
}
["online", "offline"].forEach((ev) => window.addEventListener(ev, stampBar));
setInterval(stampBar, 60 * 1000);

/* ================= 4.0: search by code, English or Arabic name, with recent searches ================= */
// Arabic names of the main EGX stocks (TradingView gives English names only); the rest are found by code or English name
const AR_NAMES = { GOLD: "الذهب", SILVER: "الفضة", COMI: "البنك التجاري الدولي", TMGH: "طلعت مصطفى القابضة", SWDY: "السويدي اليكتريك",
  ETEL: "المصرية للاتصالات", EAST: "الشرقية للدخان ايسترن كومباني", EGAL: "مصر للألومنيوم", FWRY: "فوري", ABUK: "أبوقير للأسمدة",
  HRHO: "إي إف جي القابضة هيرميس", ORAS: "أوراسكوم كونستراكشون", PHDC: "بالم هيلز للتعمير", MFPC: "مصر لإنتاج الأسمدة موبكو",
  AMOC: "الإسكندرية للزيوت المعدنية أموك", ESRS: "حديد عز", JUFO: "جهينة للصناعات الغذائية", EFID: "إيديتا للصناعات الغذائية",
  ORWE: "النساجون الشرقيون", HELI: "مصر الجديدة للإسكان والتعمير", MASR: "مدينة مصر للإسكان", EMFD: "إعمار مصر للتنمية",
  CIEB: "كريدي أجريكول مصر", SKPC: "سيدي كرير للبتروكيماويات", EKHO: "القابضة المصرية الكويتية", EFIH: "إي فاينانس",
  ADIB: "مصرف أبوظبي الإسلامي مصر", HDBK: "بنك التعمير والإسكان", SAUD: "بنك البركة مصر", EXPA: "البنك المصري لتنمية الصادرات",
  MNHD: "مدينة نصر للإسكان والتعمير", OCDI: "السادس من أكتوبر للتنمية سوديك", CCAP: "القلعة للاستشارات المالية", BTFH: "بلتون المالية القابضة",
  ISPH: "ابن سينا فارما", RAYA: "راية القابضة", TAQA: "طاقة عربية", CLHO: "مستشفى كليوباترا", ALCN: "الإسكندرية لتداول الحاويات",
  ARCC: "العربية للأسمنت", MCQE: "مصر للأسمنت قنا", SCEM: "أسمنت سيناء", CNFN: "كونتكت المالية", VALU: "فاليو", GBCO: "جي بي كوربوريشن غبور",
  OIH: "أوراسكوم للاستثمار القابضة", ORHD: "أوراسكوم للتنمية مصر", POUL: "القاهرة للدواجن", DSCW: "دايس للملابس الجاهزة",
  EGCH: "الصناعات الكيماوية المصرية كيما", AMER: "عامر جروب", ATQA: "مصر الوطنية للصلب عتاقة", MPRC: "مصر للإنتاج الإعلامي",
  ELKA: "القاهرة للإسكان والتعمير", EGTS: "المصرية للمنتجعات السياحية", PHAR: "المصرية الدولية للصناعات الدوائية إيبيكو", RMDA: "راميدا للأدوية" };
const normAr = (s) => String(s || "").toLowerCase().replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[\u064B-\u0652ـ]/g, "").replace(/\s+/g, " ").trim();
let NAMES = SUGGEST.map(([c, n]) => [c, n]);
async function loadNames() {
  const r = await api("stock_names").catch(() => null);
  if (Array.isArray(r) && r.length) NAMES = [...SUGGEST.filter(([c]) => !r.some((x) => x[0] === c)), ...r];
}
const nm = (c, name) => (AR_UI() && AR_NAMES[c]) || name || "";  // the Arabic name in the Arabic app, when there is one
const arName = (c) => (AR_UI() && AR_NAMES[c] ? `<span class="chip-name">${esc(AR_NAMES[c])}</span>` : "");  // Arabic readers see the company, not only its code
const nameOf = (c) => (NAMES.find((x) => x[0] === c) || [c, ""])[1];
function matches(q, n = 8) {
  const k = normAr(q); if (!k) return [];
  const score = ([c, en]) => { const ar = normAr(AR_NAMES[c]), e = normAr(en), cl = c.toLowerCase();
    return cl === k ? 0 : cl.startsWith(k) ? 1 : ar.startsWith(k) || e.startsWith(k) ? 2 : ar.includes(k) || e.includes(k) ? 3 : 9; };
  return NAMES.map((x) => [score(x), x]).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x]) => x[0]);
}
// a typed code stays a code; a name becomes the code of its best match
function findCode(text) {
  const t = String(text || "").trim(), up = t.toUpperCase();
  if (!t) return null;
  if (/^[A-Z0-9]{2,6}$/.test(up) && (NAMES.length < 30 || NAMES.some((x) => x[0] === up))) return up;
  const m = matches(t, 1)[0];
  if (m) return m;
  if (/^[A-Z0-9]{2,6}$/.test(up)) return up;
  toast(L(`No EGX stock matches "${t}"`, `لا يوجد سهم في البورصة المصرية يطابق "${t}"`)); return null;
}
function addRecent(c) { const r = [c, ...(settings.recent || []).filter((x) => x !== c)].slice(0, 8); if (String(r) !== String(settings.recent || [])) save({ recent: r }); }
const hideKeys = (input) => { input.blur(); setTimeout(() => input.blur(), 60); };  // close the phone keyboard so the result shows
function suggestBox(input, list, onPick) {
  const draw = () => {
    const q = input.value.trim(), codes = q ? matches(q) : (settings.recent || []).slice(0, 8);
    list.innerHTML = (!q && codes.length ? `<li class="sug-head">${L("Recent", "عمليات بحث سابقة")}</li>` : "") + codes.map((c) =>
      `<li role="option" data-pick="${esc(c)}"><b class="code">${esc(c)}</b><span dir="auto">${esc(AR_UI() && AR_NAMES[c] ? AR_NAMES[c] : nameOf(c) || AR_NAMES[c] || "")}</span></li>`).join("");
    list.classList.toggle("hidden", !codes.length);
  };
  input.addEventListener("input", draw); input.addEventListener("focus", draw);
  input.addEventListener("blur", () => setTimeout(() => list.classList.add("hidden"), 150));
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") list.classList.add("hidden"); });
  if (input.form) input.form.addEventListener("submit", () => { list.classList.add("hidden"); hideKeys(input); });  // Enter keeps the focus: do not cover the result
  list.addEventListener("mousedown", (e) => { const li = e.target.closest("[data-pick]"); if (!li) return; e.preventDefault(); input.value = li.dataset.pick; list.classList.add("hidden"); onPick(); hideKeys(input); });
}
suggestBox($("#symbol"), $("#symbolSug"), () => $("#searchForm").requestSubmit());
suggestBox($("#addSym"), $("#addSymSug"), () => $("#addForm").requestSubmit());

/* ================= 4.0: named watchlists; settings.watchlist is always the open list ================= */
const listsOf = () => (settings.lists && Object.keys(settings.lists).length ? settings.lists : { [L("My list", "قائمتي")]: settings.watchlist || [] });
const activeList = () => { const l = listsOf(); return l[settings.list_active] ? settings.list_active : Object.keys(l)[0]; };
function saveWatch(codes) { const lists = { ...listsOf(), [activeList()]: codes }; return save({ watchlist: codes, lists, list_active: activeList() }); }
function drawLists() {
  const l = listsOf(), a = activeList();
  $("#wList").innerHTML = Object.keys(l).map((n) => `<option value="${esc(n)}" ${n === a ? "selected" : ""}>${esc(AR_UI() && n === "My list" ? "قائمتي" : n)} (${l[n].length})</option>`).join("");
  $("#wDelList").disabled = Object.keys(l).length < 2;
}
function openList(name) {
  const l = listsOf(); save({ lists: l, list_active: name, watchlist: l[name] || [] });
  tableRows["#wTable"] = []; $("#wTable tbody").innerHTML = `<tr><td colspan="15" class="muted center">${L("Press \"Scan all\" to check every stock on this list.", "اضغط \"افحص الكل\" لفحص كل أسهم هذه القائمة.")}</td></tr>`;
  drawChips(); drawLists();
}
$("#wList").addEventListener("change", (e) => openList(e.target.value));
$("#wNew").addEventListener("click", () => {
  const n = (prompt(L("Name of the new list, e.g. Banks", "اسم القائمة الجديدة، مثل البنوك")) || "").trim().slice(0, 30);
  if (!n) return; if (listsOf()[n]) return toast(L("A list with this name exists", "توجد قائمة بهذا الاسم"));
  settings.lists = { ...listsOf(), [n]: [] }; openList(n);
});
$("#wRen").addEventListener("click", () => {
  const old = activeList(), n = (prompt(L("New name", "الاسم الجديد"), old) || "").trim().slice(0, 30);
  if (!n || n === old || listsOf()[n]) return;
  const lists = Object.fromEntries(Object.entries(listsOf()).map(([k, v]) => [k === old ? n : k, v]));
  settings.lists = lists; openList(n);
});
$("#wDelList").addEventListener("click", () => {
  const a = activeList(), l = { ...listsOf() };
  if (Object.keys(l).length < 2 || !confirm(L(`Delete the list "${a}"? Its stocks are removed from it.`, `حذف القائمة "${a}"؟ ستُزال أسهمها منها.`))) return;
  delete l[a]; settings.lists = l; openList(Object.keys(l)[0]);
});

/* sort and filter chips (phones have no column headers to tap) */
let wSort = null;
$("#wSortChips").addEventListener("click", (e) => {
  const b = e.target.closest("[data-wsort]"); if (!b) return;
  const rows = tableRows["#wTable"]; if (!rows || !rows.length) return toast(L("Press Scan all first", "اضغط افحص الكل أولًا"));
  wSort = wSort === b.dataset.wsort ? null : b.dataset.wsort;
  $$("#wSortChips .chip").forEach((c) => c.classList.toggle("on", c.dataset.wsort === wSort));
  const by = { rung: (r) => r.rung, chg: (r) => r.chg, score: (r) => r.score, buy: (r) => r.score }[wSort] || ((r) => r.score);
  const list = (wSort === "buy" ? rows.filter((r) => r.rung >= 1) : rows).slice().sort((a, b) => (by(b) ?? -99) - (by(a) ?? -99));
  $("#wTable tbody").innerHTML = list.length ? list.map(resultRow).join("") : `<tr><td colspan="15" class="muted center">${L("No buy signals on this list now.", "لا توجد إشارات شراء في هذه القائمة الآن.")}</td></tr>`;
});

/* swipe a watchlist row: left removes it (with Undo), right opens a price alert for it */
let swipe = null;
$("#wTable").addEventListener("touchstart", (e) => { const tr = e.target.closest("tr[data-go]"); swipe = tr ? { tr, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
$("#wTable").addEventListener("touchmove", (e) => {
  if (!swipe) return; const dx = e.touches[0].clientX - swipe.x;
  if (Math.abs(e.touches[0].clientY - swipe.y) > 30) { swipe.tr.style.transform = ""; swipe = null; return; }
  swipe.tr.style.transform = `translateX(${Math.max(-120, Math.min(120, dx))}px)`;
}, { passive: true });
$("#wTable").addEventListener("touchend", (e) => {
  if (!swipe) return; const { tr, x } = swipe, dx = e.changedTouches[0].clientX - x, s = tr.dataset.go; swipe = null;
  tr.style.transform = "";
  if (Math.abs(dx) < 90) return;
  const rtl = document.documentElement.dir === "rtl", remove = rtl ? dx > 0 : dx < 0;
  if (remove) {
    const before = [...settings.watchlist]; saveWatch(before.filter((c) => c !== s)); drawChips(); tr.remove(); buzz();
    toastUndo(L(`${s} removed`, `تمت إزالة ${s}`), () => { saveWatch(before); drawChips(); $("#scanBtn").click(); });
  } else {
    $("#alSym").value = s; $("#alAbove").focus(); $("#alertForm").scrollIntoView({ behavior: "smooth", block: "center" }); buzz();
  }
});
const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(15); } catch { /* not supported */ } };
function toastUndo(msg, undo) {
  toast(msg); const t = $("#toast");
  const b = document.createElement("button"); b.className = "toast-btn"; b.textContent = L("Undo", "تراجع");
  b.addEventListener("click", () => { t.classList.add("hidden"); undo(); }, { once: true }); t.appendChild(b);
}

/* ================= 4.0 stage 5: Analyze ================= */
let lastPlan = null;
const isinOf = (c) => (NAMES.find((x) => x[0] === c) || [])[2] || "";

/* tap a term to learn it: short explanations from the course */
const GLOSS = [
  [["Support", "Resistance", "Historical support & resistance", "Recent support & resistance", "الدعم", "المقاومة"],
    "Support is a price where buyers stepped in before (the price bounced up from it). Resistance is a price where sellers stepped in (the price turned down). The stop goes just below support.",
    "الدعم سعر تدخّل عنده المشترون من قبل فارتد السعر لأعلى. المقاومة سعر تدخّل عنده البائعون فهبط السعر. يوضع وقف الخسارة تحت الدعم مباشرة."],
  [["RSI 14", "RSI (14)"], "RSI measures the speed of recent moves from 0 to 100. Above 70 the stock may be overbought, below 30 oversold; crossing 50 shows the side in control.",
    "مؤشر القوة النسبية يقيس سرعة الحركة الأخيرة من 0 إلى 100. فوق 70 قد يكون السهم في تشبع شرائي، وتحت 30 في تشبع بيعي، وعبور 50 يبين الطرف المسيطر."],
  [["MACD (12 / 26 / 9)"], "MACD compares a fast and a slow average of the price. When its line crosses above the signal line the momentum turns up; below, it turns down.",
    "الماكد يقارن متوسطًا سريعًا وآخر بطيئًا للسعر. عندما يعبر خطه خط الإشارة لأعلى يتحول الزخم للصعود، ولأسفل يتحول للهبوط."],
  [["Volume"], "How many shares changed hands. A move on volume above the 20-day average is more trustworthy than one on thin volume.",
    "عدد الأسهم المتداولة. الحركة بحجم تداول أعلى من متوسط 20 يومًا أوثق من الحركة بحجم ضعيف."],
  [["Moving averages"], "The average closing price of the last N days. Fast crossing mid = Alarm, fast crossing slow = First, mid crossing slow = Confirm.",
    "متوسط سعر الإغلاق لآخر N يوم. عبور السريع للمتوسط = تنبيه، عبور السريع للبطيء = أولى، عبور المتوسط للبطيء = مؤكدة."],
  [["Trend"], "Higher highs and higher lows (2H/2L up) mean an uptrend; lower highs and lower lows mean a downtrend.",
    "قمم أعلى وقيعان أعلى تعني اتجاهًا صاعدًا، وقمم أدنى وقيعان أدنى تعني اتجاهًا هابطًا."],
  [["Price location"], "Where the price sits between the nearest support and resistance: near support is a better place to buy than near resistance.",
    "موقع السعر بين أقرب دعم وأقرب مقاومة: الشراء قرب الدعم أفضل من الشراء قرب المقاومة."],
  [["Reversal candles"], "Candle shapes such as a hammer or an engulfing candle that often appear where a move turns.", "أشكال شموع مثل المطرقة أو الشمعة الابتلاعية تظهر غالبًا عند انعكاس الحركة."],
  [["Price gaps"], "A gap is a jump between one day's close and the next day's open. Gaps often fill later.", "الفجوة قفزة بين إغلاق يوم وافتتاح اليوم التالي، وغالبًا ما تُغلق لاحقًا."],
  [["Reversal patterns", "Continuation patterns"], "Shapes drawn by the swing points: head and shoulders or double tops turn a trend; triangles usually continue it. They are shown, not scored.",
    "أشكال ترسمها القمم والقيعان: الرأس والكتفين والقمة المزدوجة تعكس الاتجاه، والمثلثات تكمله غالبًا. تُعرض ولا تدخل في النقاط."],
  [["Fundamentals"], "The company's reported results (profit, debt, growth) compared with similar companies. Not part of the technical signal.",
    "نتائج الشركة المعلنة (الربح والدين والنمو) مقارنة بشركات مشابهة. ليست جزءًا من الإشارة الفنية."],
  [["Score", "النقاط"], "The total of the ticked indicators: about +9 = Confirm Buy, +5 = First Buy, +2 = Alarm Buy; the same below zero for sells.",
    "مجموع المؤشرات المختارة: نحو +9 = شراء مؤكد، +5 = شراء أولى، +2 = تنبيه شراء، والعكس تحت الصفر للبيع."],
  [["Stop", "وقف الخسارة"], "The price where you sell to cap the loss, set before you buy, just below support.", "السعر الذي تبيع عنده لتحد من الخسارة، تحدده قبل الشراء تحت الدعم مباشرة."],
  [["Target", "الهدف"], "Where you take profit: by default twice the distance from the entry to the stop (2R).", "حيث تجني الربح: افتراضيًا ضعف المسافة من الدخول إلى وقف الخسارة (2R)."],
  [["Weekly trend", "الاتجاه الأسبوعي"], "The same checklist on weekly candles. When daily and weekly disagree, be careful.", "القائمة نفسها على الشموع الأسبوعية. عندما يختلف اليومي والأسبوعي فكن حذرًا."],
];
const glossFor = (label) => GLOSS.findIndex(([labels]) => labels.some((l) => label === l || label.startsWith(l)));
const termWrap = (label) => { const i = glossFor(String(label)); return i < 0 ? label : `<button type="button" class="term" data-term="${i}">${label}</button>`; };
function infoSheet(title, html, after) { openSteps(title, [{ html: () => html, next: L("Close", "إغلاق"), after }]); }
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-term]"); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const g = GLOSS[+t.dataset.term]; infoSheet(t.textContent, `<p>${L(g[1], g[2])}</p>`);
}, true);
$("#sigHelp").addEventListener("click", () => infoSheet(L("How to read the signal", "كيف تقرأ الإشارة"),
  `<div class="ladder legend" id="helpLadder"></div><p>${L("<b>Alarm</b>: an early sign; watch the stock.", "<b>تنبيه</b>: علامة مبكرة؛ راقب السهم.")}</p>` +
  `<p>${L("<b>First</b>: the first clear signal; the course enters here with a stop.", "<b>أولى</b>: أول إشارة واضحة؛ الطريقة تدخل هنا مع وقف خسارة.")}</p>` +
  `<p>${L("<b>Confirm</b>: several indicators agree; the strongest signal.", "<b>مؤكدة</b>: عدة مؤشرات تتفق؛ أقوى إشارة.")}</p>` +
  `<p class="muted tiny">${L("The score adds up the indicators: about +9 Confirm Buy, +5 First Buy, +2 Alarm Buy, and the same below zero for sells. A signal is a sign, not a promise, and not investment advice.", "النقاط مجموع المؤشرات: نحو +9 شراء مؤكد، +5 شراء أولى، +2 تنبيه شراء، والعكس تحت الصفر للبيع. الإشارة علامة وليست وعدًا، وليست نصيحة استثمارية.")}</p>`,
  () => ladder($("#helpLadder"), current ? current.signal.rung : 99)));

/* one main path: Analyze -> Plan this trade -> add to the real or the practice portfolio */
$("#planBtn").addEventListener("click", () => $("#plan").closest(".card").scrollIntoView({ behavior: "smooth", block: "center" }));
$("#planReal").addEventListener("click", () => {
  if (!current || !lastPlan) return toast(L("No plan for this stock yet", "لا توجد خطة لهذا السهم بعد"));
  go("portfolio");
  $("#pSym").value = current.symbol; $("#pQty").value = lastPlan.shares || ""; $("#pPrice").value = lastPlan.entry;
  setTimeout(() => { $("#pForm").scrollIntoView({ behavior: "smooth", block: "center" }); $("#pQty").focus(); }, 80);
  toast(L("Check the quantity and the price you paid, then press Add", "راجع الكمية والسعر الذي دفعته ثم اضغط إضافة"));
});
$("#planPaper").addEventListener("click", async () => {
  if (!current || !lastPlan) return toast(L("No plan for this stock yet", "لا توجد خطة لهذا السهم بعد"));
  const qty = lastPlan.shares || Math.max(1, Math.floor(10000 / lastPlan.entry));
  await save({ paper: [...(settings.paper || []), { symbol: current.symbol, qty, price: lastPlan.entry, stop: lastPlan.stop, target: lastPlan.target, date: new Date().toISOString().slice(0, 10) }] });
  buzz(); toast(L(`Practice trade added: ${qty} ${current.symbol} at ${fmt(lastPlan.entry)}`, `أُضيفت صفقة تجريبية: ${qty} ${current.symbol} بسعر ${fmt(lastPlan.entry)}`));
  if (typeof loadPaper === "function") loadPaper();
});

/* live price: the stock's page on the EGX website (a link only; nothing is copied into the app) */
$("#liveBtn").addEventListener("click", () => {
  const i = current && isinOf(current.symbol); if (!i) return;
  api("open_url", `https://www.egx.com.eg/${AR_UI() ? "ar" : "en"}/stocksdata.aspx?ISIN=${encodeURIComponent(i)}`);
});

/* share a picture: chart, signal, plan and a QR code to the Play listing */
const loadImg = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
$("#shareBtn").addEventListener("click", async () => {
  if (!current || !charts) return;
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), col = (v) => css(v) || "#888", rtl = AR_UI();
  g.fillStyle = col("--panel"); g.fillRect(0, 0, W, H);
  g.direction = rtl ? "rtl" : "ltr"; g.textAlign = rtl ? "right" : "left";
  const X = rtl ? W - 60 : 60, font = (s, w = 600) => `${w} ${s}px "Segoe UI", Tahoma, sans-serif`;
  g.fillStyle = col("--text"); g.font = font(64, 800); g.fillText(current.symbol, X, 110);
  g.font = font(32, 400); g.fillStyle = col("--muted"); g.fillText((current.name || "").slice(0, 48), X, 160);
  g.font = font(44, 700); g.fillStyle = col("--text"); g.fillText(`${fmt(current.last_bar.c)} EGP`, X, 230);
  const s = current.signal, lbl = $("#rBadge").textContent || s.label;
  g.font = font(40, 800); const bw = g.measureText(lbl).width + 60, bx = rtl ? W - 60 - bw : 60;
  g.fillStyle = getComputedStyle($("#rBadge")).backgroundColor; g.beginPath(); g.roundRect(bx, 270, bw, 76, 38); g.fill();
  g.fillStyle = getComputedStyle($("#rBadge")).color; g.textAlign = "center"; g.fillText(lbl, bx + bw / 2, 323); g.textAlign = rtl ? "right" : "left";
  const shot = charts.shot(); g.drawImage(shot, 40, 380, W - 80, Math.round((W - 80) * shot.height / shot.width));
  const p = lastPlan, y0 = 1010;
  g.font = font(34, 600); g.fillStyle = col("--text");
  if (p) [[L("Entry", "الدخول"), p.entry], [L("Stop", "وقف الخسارة"), p.stop], [L("Target", "الهدف"), p.target]].forEach(([k, v], i) => g.fillText(`${k}: ${fmt(v)}`, X, y0 + i * 56));
  try { const qr = await loadImg("play-qr.png"); g.drawImage(qr, rtl ? 60 : W - 60 - 220, 990, 220, 220); } catch { /* no QR: share without it */ }
  g.font = font(26, 400); g.fillStyle = col("--muted");
  g.fillText(L("Mo'ashir Trade · free on Google Play · not investment advice", "مؤشر تريد · مجاني على جوجل بلاي · ليست نصيحة استثمارية"), X, H - 60);
  const text = L(`${current.symbol}: ${lbl} on Mo'ashir Trade`, `${current.symbol}: ${lbl} على مؤشر تريد`) + " https://play.google.com/store/apps/details?id=io.github.beedoelomda.beedotrade";
  const r = await api("share_image", cv.toDataURL("image/png"), `${current.symbol}-Moashir-Trade.png`, text);
  if (r && r.error) toast(r.error); else if (r && r.ok) toast(L("Picture saved", "تم حفظ الصورة"));
});

/* full-screen chart: a button, and automatically when a phone is turned sideways on Analyze */
const setFull = (on) => {
  document.body.classList.toggle("chart-full", on); $("#fullBtn").setAttribute("aria-pressed", String(on));
  $("#fullBtn").textContent = on ? L("Exit full screen", "خروج من ملء الشاشة") : L("Full screen", "ملء الشاشة");
  if (charts) requestAnimationFrame(() => charts.fit());
};
$("#fullBtn").addEventListener("click", () => setFull(!document.body.classList.contains("chart-full")));
const sideways = matchMedia("(orientation: landscape) and (max-height: 520px)");
sideways.addEventListener("change", (e) => { if ($("#page-analyze").classList.contains("active") && current) setFull(e.matches); });

/* phones: the long cards on Analyze fold to their heading (tap to open) */
const FOLD = ["#keyFigures", "#fundGrid", "#checklist", "#btOut", "#tmOut"];
if (matchMedia("(max-width: 760px)").matches) FOLD.forEach((id) => { const c = $(id) && $(id).closest(".card"); if (c) c.classList.add("fold", "folded"); });
document.addEventListener("click", (e) => {
  const h = e.target.closest(".card.fold > .card-head h3, .card.fold > h3"); if (!h) return;
  const c = h.closest(".card"); c.classList.toggle("folded"); h.setAttribute("aria-expanded", String(!c.classList.contains("folded")));
});

/* signal track record inside the Back-test card */
$("#trBtn").addEventListener("click", async () => {
  if (!current) return;
  const out = $("#trOut"); out.innerHTML = `<div class="skeleton h160"></div>`;
  const r = await api("track_record", current.symbol, 20);
  if (!r || r.error) { out.innerHTML = `<p class="why">${esc(r ? r.error : "Couldn't load")}</p>`; return; }
  out.innerHTML = !r.rows.length ? `<p class="muted">${L("No new signals in the last year.", "لا إشارات جديدة في العام الأخير.")}</p>` :
    `<div class="table-wrap"><table class="table"><thead><tr><th>${L("Signal", "الإشارة")}</th><th class="num">${L("Times", "مرات")}</th><th class="num">${L("Went its way", "اتجهت كما توقعت")}</th><th class="num">${L(`Average move after ${r.days} days`, `متوسط الحركة بعد ${r.days} يومًا`)}</th></tr></thead><tbody>` +
    r.rows.map((x) => `<tr><td>${badge(x.rung)}</td><td class="num">${x.times}</td><td class="num">${x.right_pct}%</td><td class="num">${signed(x.avg_pct)}</td></tr>`).join("") + `</tbody></table></div>`;
});

/* ================= 4.0 stage 6: alerts and portfolio ================= */
/* notifications: which kinds, and quiet hours (saved as settings.alert_prefs; the welcome tour sets the first choice) */
function drawNotify() {
  const p = settings.alert_prefs || { summary: false, signals: true, prices: true };
  $("#nSummary").checked = !!p.summary; $("#nSignals").checked = !!p.signals; $("#nPrices").checked = !!p.prices;
  $("#nQuiet").value = p.quiet ? p.quiet.join("-") : "";
}
$("#notifyRow").addEventListener("change", () => {
  const q = $("#nQuiet").value;
  save({ alert_prefs: { summary: $("#nSummary").checked, signals: $("#nSignals").checked, prices: $("#nPrices").checked, quiet: q ? q.split("-").map(Number) : null } });
  if ($("#nSummary").checked || $("#nSignals").checked || $("#nPrices").checked) askNotify();
  toast(L("Saved", "تم الحفظ"));
});

/* support and resistance alert: fill the alert prices from the stock's nearest levels */
$("#alSR").addEventListener("click", async () => {
  const sym = findCode($("#alSym").value); if (!sym) return toast(L("Enter a stock first", "أدخل السهم أولًا"));
  $("#alSym").value = sym;
  const d = current && current.symbol === sym ? current : await api("analyze", sym);
  if (!d || d.error) return toast(d ? d.error : "Couldn't load");
  const lv = d.levels.recent_90d, s = lv.supports_nearest_first[0], r = lv.resistances_nearest_first[0];
  if (!s && !r) return toast(L("No clear support or resistance right now", "لا يوجد دعم أو مقاومة واضحة الآن"));
  $("#alBelow").value = s ? Math.round(s * 1.01 * 100) / 100 : ""; $("#alAbove").value = r || "";
  toast(L("Alert near support (1% above it) and on a break of resistance. Press Add alert.", "تنبيه قرب الدعم (أعلى منه بـ1%) وعند اختراق المقاومة. اضغط إضافة تنبيه."));
});

/* the practice portfolio: trades added from "Plan this trade", with their stop and target */
async function loadPaper() {
  const list = settings.paper || [], body = $("#paperTable tbody");
  const done = settings.paper_done || [], won = done.filter((x) => x.pct > 0).length;
  $("#paperDone").textContent = done.length ? L(`Closed practice trades: ${done.length}, ${won} with a profit.`, `صفقات تجريبية مغلقة: ${done.length}، منها ${won} رابحة.`) : "";
  if (!list.length) {
    $("#paperTotals").innerHTML = "";
    body.innerHTML = `<tr><td colspan="8" class="muted center">${L("Analyze a stock and press \"Add to practice portfolio\" under the trade plan.", "حلّل سهمًا واضغط \"أضف إلى المحفظة التجريبية\" تحت خطة الصفقة.")}</td></tr>`;
    return;
  }
  body.innerHTML = `<tr><td colspan="8" class="muted center">${L("Loading prices…", "جارٍ تحميل الأسعار…")}</td></tr>`;
  const p = await api("portfolio", true);
  if (!p || p.error) { body.innerHTML = `<tr><td colspan="8" class="why">${esc(p ? p.error : "Couldn't load")}</td></tr>`; return; }
  const stat = (k, v) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`;
  $("#paperTotals").innerHTML = stat(L("Pretend money in", "المبلغ التجريبي"), `${fmt(p.cost, 0)} EGP`) + stat(L("Profit / loss", "الربح / الخسارة"), `<span class="${p.pl >= 0 ? "pos" : "neg"}">${fmt(p.pl, 0)} EGP</span>`) + stat(L("Return", "العائد"), signed(p.pl_pct));
  const hits = [];
  body.innerHTML = p.rows.map((r) => {
    const st = r.error ? `<span class="why">${esc(r.error)}</span>` : r.target && r.close >= r.target ? (hits.push({ kind: "target" }), `<b class="pos">${L("Target reached", "تحقق الهدف")}</b>`)
      : r.stop && r.close <= r.stop ? `<b class="neg">${L("Stop reached", "وصل لوقف الخسارة")}</b>` : L("Open", "مفتوحة");
    return `<tr><td><b>${esc(r.symbol)}</b><button class="x" data-paper-close="${r.i}" aria-label="${esc(L(`Close ${r.symbol}`, `إغلاق ${r.symbol}`))}" title="${esc(L("Close the trade", "إغلاق الصفقة"))}">✕</button><div class="muted tiny">${esc(dt(r.date || ""))}</div></td>
      <td class="num">${fmt(r.qty, 0)}</td><td class="num">${fmt(r.price)}</td><td class="num">${r.close == null ? "–" : fmt(r.close)}</td><td class="num">${fmt(r.stop)}</td><td class="num">${fmt(r.target)}</td>
      <td class="num">${r.pl_pct == null ? "–" : signed(r.pl_pct)}</td><td>${st}</td></tr>`;
  }).join("");
  rateAtTarget(hits);
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-paper-close]"); if (!b) return;
  e.stopPropagation();
  const i = Number(b.dataset.paperClose), t = (settings.paper || [])[i]; if (!t) return;
  const row = $$("#paperTable tbody tr")[i], pctTxt = row ? row.children[6].textContent : "";
  const pct = parseFloat(pctTxt.replace(/[^\d.+-]/g, "")) || 0;
  await save({ paper: settings.paper.filter((_, k) => k !== i), paper_done: [...(settings.paper_done || []), { symbol: t.symbol, pct }].slice(-200) });
  toast(L(`Practice trade closed: ${t.symbol} ${pctTxt}`, `أُغلقت الصفقة التجريبية: ${t.symbol} ${pctTxt}`)); loadPaper();
}, true);

/* ================= 4.0 stage 7 ================= */
/* feedback on WhatsApp to the developer's username (never a phone number): WhatsApp has no official link that opens a
   chat by username yet, so this opens WhatsApp's own send screen with the message filled in; the user picks @BeedoOmda.
   shortcut: switch to the official username link when WhatsApp publishes one */
$("#waFeedback").addEventListener("click", () => {
  const v = ($("#verTag").textContent || "").trim();
  const text = L(`To @BeedoOmda, feedback on Mo'ashir Trade ${v} (English):\n`, `إلى @BeedoOmda، ملاحظات على مؤشر تريد ${v} (عربي):\n`);
  api("open_url", `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`);
  toast(L("In WhatsApp, search for @BeedoOmda and send", "في واتساب ابحث عن @BeedoOmda ثم أرسل"));
});

/* news language: All, Arabic or English (a headline with Arabic letters counts as Arabic) */
let newsLangSel = "";
function newsLangApply() {
  $$("#newsList .news-item").forEach((a) => {
    const ar = /[\u0600-\u06FF]/.test(a.querySelector(".news-title").textContent);
    a.classList.toggle("hidden", newsLangSel === "ar" ? !ar : newsLangSel === "en" ? ar : false);
  });
}
$("#newsLang").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-nlang]"); if (!b) return;
  $$("#newsLang button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  newsLangSel = b.dataset.nlang; newsLangApply();
});

/* Calendar: All, CBE, US Fed or Egypt debt (remembered on this device) */
function calKindApply() {
  const k = localStorage.getItem("calKind") || "";
  $$("#calKind button").forEach((x) => x.setAttribute("aria-checked", String(x.dataset.ckind === k)));
  let shown = 0;
  $$("#calList .cal-item").forEach((el) => { const hide = !!k && !el.classList.contains(k); el.classList.toggle("hidden", hide); if (!hide) shown++; });
  const none = $("#calNone"); if (none) none.classList.toggle("hidden", !!shown || !$("#calList .cal-item"));
  if ((k === "cbe" || k === "fed") && histBank !== k) { histBank = k; drawHistory(); }  // the rate history follows the bank you picked
}
$("#calKind").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-ckind]"); if (!b) return;
  localStorage.setItem("calKind", b.dataset.ckind); calKindApply();
});

/* the running cost of a short: the user's broker's yearly borrow fee and margin interest */
$("#shortCosts").addEventListener("change", () => {
  save({ short_fee: Number($("#sFee").value) || 0, short_interest: Number($("#sInt").value) || 0 }).then(loadPortfolio);
});

/* 4.0: Screener tools in tabs (Find stocks, Compare, Industries, Dividends), the last one used remembered */
function sTabApply() {
  let t = localStorage.getItem("sTab") || "find";
  if (rookie() && (t === "compare" || t === "industries")) t = "find";  // hidden at the Rookie level
  $$("#sTabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.stab === t)));
  $$("#page-screener .stab-panel").forEach((p) => p.classList.toggle("stab-off", p.dataset.stab !== t));
}
$("#sTabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-stab]"); if (!b) return;
  localStorage.setItem("sTab", b.dataset.stab); sTabApply();
  if (b.dataset.stab === "compare" && cmpChart) requestAnimationFrame(() => { try { cmpChart.timeScale().fitContent(); } catch (_) {} });
});
sTabApply();
/* buttons that open another page (About > Settings) */
$$("[data-page-go]").forEach((b) => b.addEventListener("click", () => go(b.dataset.pageGo)));
/* ================= 4.1 ================= */
/* notifications on the phone: asked for when the first alert is set, with a note while they are off */
async function notifyState(ask = false) {
  const r = await api("notifications", ask).catch(() => null), off = !!(r && r.phone && !r.on);
  $$(".notify-off").forEach((x) => x.classList.toggle("hidden", !off)); return off;
}
$$(".notify-off button").forEach((b) => b.addEventListener("click", askNotify));
document.addEventListener("visibilitychange", () => { if (!document.hidden) notifyState(); });
window.addEventListener("focus", () => notifyState());
notifyState();

/* Android's Back button (mobile/android/Shell.java): close what is open, then go Home; false = leave the app */
window.appBack = () => {
  if (!$("#modal").classList.contains("hidden")) { if (stepRun) closeSteps(); else $("#modal").classList.add("hidden"); return true; }
  if (document.body.classList.contains("chart-full")) { setFull(false); return true; }
  if (!$("#moreSheet").classList.contains("hidden")) { closeMore(); return true; }
  if (!$("#page-home").classList.contains("active")) { go("home"); return true; }
  return false;
};
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("chart-full")) setFull(false); });

/* phones: while the keyboard is open the tab bar steps aside, so it never covers the form */
let tallest = innerHeight, widest = innerWidth;
const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio)$/.test(a.type); };
const keysOpen = () => { document.body.classList.toggle("keys", typing() && innerHeight < tallest - 120); };
addEventListener("resize", () => {
  if (innerWidth !== widest) { widest = innerWidth; tallest = innerHeight; }
  tallest = Math.max(tallest, innerHeight); keysOpen();
  if (document.body.classList.contains("keys")) document.activeElement.scrollIntoView({ block: "center" });
});
document.addEventListener("focusout", () => setTimeout(keysOpen, 50));

/* the phone's own font size (Android enlarges every text in the web view): the tab labels stay inside their tabs,
   and from 130% the crowded parts of the page change layout */
(function textZoom() {
  const s = document.createElement("span"); s.textContent = "x";
  s.style.cssText = "position:absolute;visibility:hidden;font-size:100px;line-height:1;display:block"; document.body.appendChild(s);
  const z = s.offsetHeight / 100 || 1; s.remove();
  document.documentElement.style.setProperty("--tab-font", `${(12 * Math.min(1, 1.1 / z)).toFixed(2)}px`);
  document.body.classList.toggle("big-text", z >= 1.25); document.body.classList.toggle("huge-text", z >= 1.6);
})();
/* an older Android web view has no "gap" between items in a row (before version 84): margins do it instead */
(function oldGap() {
  const d = document.createElement("div"); d.style.cssText = "display:flex;flex-direction:column;row-gap:1px;position:absolute";
  d.appendChild(document.createElement("i")); d.appendChild(document.createElement("i")); document.body.appendChild(d);
  document.body.classList.toggle("no-gap", d.scrollHeight !== 1); d.remove();
})();

/* phones: the Portfolio tables show each row as a card; every value carries its column's name */
["#pTable", "#paperTable", "#jTable"].forEach((id) => {
  const t = $(id), body = $("tbody", t); t.classList.add("as-cards");
  const label = () => { const h = $$("thead th", t).map((x) => x.textContent.trim());
    $$("tr", body).forEach((r) => [...r.children].forEach((c, i) => { if (i && c.colSpan === 1) c.dataset.label = h[i]; })); };
  new MutationObserver(label).observe(body, { childList: true }); label();
});
/* number boxes follow the digits chosen in Settings, not the phone's language */
const plainDigits = () => { if (settings.digits !== "ar") $$("input[type=number]").forEach((x) => { x.lang = "en"; }); };
plainDigits(); setTimeout(plainDigits, 1500);
