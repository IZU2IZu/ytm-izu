// ==UserScript==
// @name         YTM IZU - shared sheet
// @namespace    izu
// @version      2.9
// @updateURL    https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-shared-sheet.user.js
// @downloadURL  https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-shared-sheet.user.js
// @description  Sends each finished IZU:OAS score to a shared Google Sheet and shows what the sheet already knows. Needs the "year lookup (helper)" script.
// @match        https://music.youtube.com/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      script.google.com
// @connect      script.googleusercontent.com
// ==/UserScript==
(function () {
  "use strict";
  try { const d = document.documentElement; let o = {}; try { o = JSON.parse(d.getAttribute("data-izu-ver") || "{}"); } catch (e) {} o.sheet = "2.9"; d.setAttribute("data-izu-ver", JSON.stringify(o)); } catch (e) {}   // read by the update checker in the helper
  // The link of your Apps Script is NOT in this file (so the file can live in a public place). It is asked once per device and remembered.
  let SHEET_URL = ""; try { SHEET_URL = GM_getValue("izuSheetUrl", ""); } catch (e) {}
  if (!/^https:\/\/script\.google\.com\/macros\/s\//.test(SHEET_URL)) {
    const a = window.prompt("YTM IZU shared sheet: paste your Apps Script web app link (https://script.google.com/macros/s/.../exec). Asked once on this device.", "");
    if (!a || !/^https:\/\/script\.google\.com\/macros\/s\//.test(a.trim())) return;
    SHEET_URL = a.trim(); try { GM_setValue("izuSheetUrl", SHEET_URL); } catch (e) {}
  }

  const ytWin = (typeof unsafeWindow !== "undefined" && unsafeWindow) || window;
  const cleanA = (a) => String(a || "").replace(/\s*[\u00b7\u2022]\s*IZU:OAS.*$/, "");   // the phone script may add "· IZU:OAS 62" for the lock screen
  const nk = (k) => String(k).toLowerCase().replace(/[\s\u3000]+/g, "");          // same key the helper uses for the queue
  const sq = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const same = (a, b) => { a = sq(a); b = sq(b); return !!a && !!b && (a === b || a.includes(b) || b.includes(a)); };
  const word = (v) => (v < 20 ? "human" : v < 40 ? "likely human" : v < 60 ? "unclear" : v < 80 ? "likely AI" : "AI");

  const req = (method, body) => new Promise((res) => { try {
    GM_xmlhttpRequest({ method, url: SHEET_URL, data: body, headers: body ? { "Content-Type": "text/plain;charset=utf-8" } : {}, timeout: 25000,
      onload: (r) => { if (r.status === 200 && (method === "GET" || String(r.responseText).trim() === "ok")) res(r.responseText); else { lastErr = "HTTP " + r.status + ": " + readPage(r.responseText); console.warn("[IZU sheet] page the sheet sent back:", String(r.responseText || "").slice(0, 1500)); res(null); } }, onerror: () => { lastErr = "no connection"; res(null); }, ontimeout: () => { lastErr = "timeout"; res(null); } });
  } catch (e) { lastErr = String(e); res(null); } });
  // the message a Google error page really shows (without its scripts and style sheets)
  function readPage(h) {
    h = String(h || ""); const t = (h.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
    const body = h.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
    return ((t && !body.includes(t) ? t + " - " : "") + (body || "empty page")).slice(0, 220);
  }
  let lastErr = "", fails = 0;                                                   // Apps Script answers an error with a normal page: only the word ok counts as saved

  // ---- the supervisor: the Apps Script keeps an audit of the sheet; a wrong row pops up here as a notification (once per new problem) ----
  async function supervise() {
    const t = await new Promise((res) => { try { GM_xmlhttpRequest({ method: "GET", url: SHEET_URL + (SHEET_URL.includes("?") ? "&" : "?") + "supervisor=1", timeout: 25000, onload: (r) => res(r.status === 200 ? r.responseText : null), onerror: () => res(null), ontimeout: () => res(null) }); } catch (e) { res(null); } });
    let s = null; try { s = t && JSON.parse(t); } catch (e) {}
    if (!s || typeof s.red !== "number") return;                                      // an old web app without the supervisor, or no answer: stay quiet
    let seenSig = ""; try { seenSig = String(GM_getValue("izuSupSeen", "")); } catch (e) {}
    const stale = s.at && Date.now() - s.at > 3 * 3600 * 1000, key = s.red > 0 ? "r" + s.sig : stale ? "stale" + Math.floor(s.at / 864e5) : "";
    if (!key || key === seenSig) return;
    toast(s, stale && !(s.red > 0));
    try { GM_setValue("izuSupSeen", key); } catch (e) {}
  }
  function toast(s, stale, title, msg) {
    const old = document.getElementById("izu-sup-toast"); if (old) old.remove();
    const hue = () => { let H = 8, A = .5; try { const M = ytWin.__izuMain; if (M && isFinite(M.h)) { H = Math.round(M.h); if (M.amt != null) A = Math.max(0, Math.min(1, M.amt)); } } catch (e) {} return [H, Math.round(34 + 40 * A)]; };
    let [H, S] = hue();
    const el = document.createElement("div"); el.id = "izu-sup-toast";
    el.style.cssText = "position:fixed;top:76px;right:22px;z-index:2147483646;max-width:340px;padding:12px 14px 12px 16px;border-radius:16px;color:#fff;font:500 12.5px/1.4 'YouTube Sans',Roboto,sans-serif;" +
      "backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4);opacity:0;transform:translateY(-10px) scale(.98);transition:opacity .4s cubic-bezier(.4,0,.2,1),transform .4s cubic-bezier(.4,0,.2,1),background .8s ease,border-color .8s ease;cursor:default;box-shadow:0 12px 36px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.14);";
    const paint = () => { el.style.background = "linear-gradient(160deg,hsla(" + H + "," + S + "%,24%,.9),hsla(" + H + "," + Math.round(S * .8) + "%,10%,.92))"; el.style.borderColor = "hsla(" + H + ",70%,75%,.3)"; el.style.border = "1px solid hsla(" + H + ",70%,75%,.3)";
      for (const b of el.querySelectorAll("[data-strong]")) { b.style.background = "hsl(" + H + ",80%,72%)"; b.style.color = "hsl(" + H + ",80%,10%)"; } };
    paint();
    const row = (css, txt) => { const d = document.createElement("div"); d.style.cssText = css; d.textContent = txt; el.appendChild(d); return d; };
    row("font-weight:700;letter-spacing:.02em;font-size:13px;margin-bottom:3px;", title || (stale ? "Sheet supervisor is quiet" : "⚠ Sheet supervisor"));
    row("opacity:.92;", msg ? msg : stale ? "No audit for over 3 hours. Check the hourly trigger in Apps Script." : s.red + " wrong row" + (s.red === 1 ? "" : "s") + (s.yellow ? ", " + s.yellow + " to check" : "") + " in the shared sheet");
    if (!stale && !msg) for (const it of (s.items || []).slice(0, 3)) row("opacity:.7;font-size:11.5px;margin-top:3px;word-break:break-word;", it);
    const bar = document.createElement("div"); bar.style.cssText = "display:flex;gap:8px;margin-top:9px;"; el.appendChild(bar);
    const btn = (txt, fn, strong) => { const b = document.createElement("span"); b.textContent = txt; b.style.cssText = "padding:4px 11px;border-radius:999px;font-weight:600;font-size:11.5px;cursor:pointer;user-select:none;transition:background .8s ease,color .8s ease;" + (strong ? "" : "background:rgba(255,255,255,.12);color:#fff;"); if (strong) b.setAttribute("data-strong", "1"); b.addEventListener("click", fn); bar.appendChild(b); };
    const close = () => { clearInterval(live); el.style.opacity = "0"; el.style.transform = "translateY(-10px) scale(.98)"; setTimeout(() => el.remove(), 450); };
    if (s.url) btn("Open sheet", () => { window.open(s.url, "_blank", "noopener"); close(); }, true);
    btn("Dismiss", close);
    paint();
    const live = setInterval(() => { if (!el.isConnected) { clearInterval(live); return; } const n = hue(); if (n[0] !== H || n[1] !== S) { [H, S] = n; paint(); } }, 1500);     // it follows the colour of the song while it stays
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = "1"; el.style.transform = "none"; });
  }
  const sent = new Set(); let queue = [], shared = {}, sharedAt = 0;

  const firstSeen = {};
  // the year as it is shown in the player: the all-in-one writes it next to the artist; the player bar's own "Artist • Album • 2025" line is the backup
  function yearNow(md) {
    const ok = (s) => { const m = String(s || "").match(/(?:^|[^\d])((?:19[5-9]|20[0-3])\d)(?!\d)/); return m ? +m[1] : 0; };
    const np = document.getElementById("ytm-np"), row = np && np.children[1];
    if (row) {
      let txt = "";
      for (const c of row.children) if (c.id !== "izu-shared" && c.id !== "izu-verdict") txt += " " + c.textContent;
      const y = ok(txt); if (y) return y;
    }
    for (const sel of ["ytmusic-track-info .byline", "ytmusic-player-bar .byline", "ytmusic-miniplayer .byline", ".byline"]) {
      const e = document.querySelector(sel), y = e && ok(e.textContent); if (y) return y;
    }
    try { const y = JSON.parse(document.documentElement.getAttribute("data-izu-year") || "null"); if (y && y.key === md.title + "|" + cleanA(md.artist) && y.year) return y.year; } catch (e) {}
    return 0;
  }
  // Every finished check of the playing song becomes a pending row. It is sent once the score has stayed the same for 20 s AND the year and the
  // found-count are known; if they are still missing after 2 minutes, or the song has changed, it is sent with those cells EMPTY (never 0).
  // A thin check (few sources answered) is sent too, marked sure = 0, so no song is silently lost.
  const pending = {};
  function collect() {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    let vd = {}; try { const mp = ytWin.document.getElementById("movie_player"); vd = (mp && mp.getPlayerResponse && mp.getPlayerResponse().videoDetails) || {}; } catch (er) {}
    const now = Date.now();
    if (md && md.title && vd.videoId && same(vd.title, md.title) && !sent.has(vd.videoId)) {
      let q; try { q = JSON.parse(document.documentElement.getAttribute("data-izu-q") || "null"); } catch (e) { q = null; }
      const key = md.title + "|" + cleanA(md.artist), e = q && q.m && q.m[nk(key)];
      const bd = document.getElementById("izu-verdict");              // a tag you set yourself (Shift+click) shows "SS" on the badge: never share that, it is your opinion, not a check
      const manual = bd && /(^|\s)SS(\s|$)/.test(bd.textContent || "");
      let found = -1; try { const f = String(document.documentElement.getAttribute("data-izu-found") || "").split("\t"); if (f[0] === key) found = +f[1] || 0; } catch (er) {}
      if (!manual && e && !e[2] && (e[1] === 1 || found >= 0)) {       // a finished score of the song that is playing (not an estimate)
        const p = pending[vd.videoId] || (pending[vd.videoId] = { first: now, since: now, v: e[0] });
        if (p.v !== e[0]) { p.v = e[0]; p.since = now; }               // the score moved (more checks finished): wait again
        const year = yearNow(md);
        p.md = { title: md.title, artist: cleanA(md.artist) }; p.vd = { author: vd.author || "", channelId: vd.channelId || "" }; p.year = year; p.found = found; p.sure = e[1] === 1 ? 1 : 0;
      } else if (manual && pending[vd.videoId]) delete pending[vd.videoId];
    }
    for (const id in pending) {
      const p = pending[id], gone = !vd.videoId || vd.videoId !== id;
      const complete = p.year && p.found >= 0, stable = now - p.since >= 20000;
      if (!stable) { if (gone && now - p.first > 60000) delete pending[id]; continue; }   // the song changed before its score settled: not trustworthy, drop it
      if (!(complete || gone || now - p.first >= 120000)) continue;
      delete pending[id]; sent.add(id);
      // the guard: never send a row that cannot be right. An unknown value is sent EMPTY, never as 0.
      const score = Math.round(+p.v);
      if (!(score >= 0 && score <= 100) || !/^[\w-]{11}$/.test(id) || !String(p.md.title || "").trim()) continue;
      queue.push([id, p.md.title, p.md.artist, p.vd.author, p.vd.channelId, score, word(score), p.year > 1950 && p.year <= new Date().getFullYear() + 1 ? p.year : "", p.found >= 0 ? p.found : "", "shared-2.6", p.sure]);
    }
  }
  async function sync() {
    if (queue.length) {
      const batch = queue.splice(0, 50);
      const ok = await req("POST", JSON.stringify({ rows: batch }));
      if (ok == null) { if (queue.length < 200) queue.unshift(...batch); if (++fails === 3) toast({ red: 0, yellow: 0, items: [], url: "" }, false, "Sheet is not recording", "The sheet refused the last 3 uploads (" + lastErr + "). Check the Apps Script deployment: Deploy > Manage deployments > New version."); console.warn("[IZU sheet] upload failed:", lastErr); }
      else { if (fails >= 3) { const t = document.getElementById("izu-sup-toast"); if (t && /not recording/.test(t.textContent)) t.remove(); } fails = 0; }
    }
    if (Date.now() - sharedAt > 30 * 60 * 1000) {
      sharedAt = Date.now();
      try { const t = await req("GET"); const j = t && JSON.parse(t); if (j && j.rows) shared = j.rows; } catch (e) {}
    }
  }
  // 1-99 as they are, then 100 = 1d, 200 = 2d ... 900 = 9d, 1000 = 1k ..., 1000000 = 1m (rounded down; hover shows the exact number)
  const short = (n) => (n < 100 ? String(n) : n < 1000 ? Math.floor(n / 100) + "d" : n < 1e6 ? Math.floor(n / 1000) + "k" : Math.floor(n / 1e6) + "m");
  function pill() {
    const slot = document.querySelector("#izu-verdict .izu-tagslot");                 // the little corner of the helper's indicator
    const row = document.getElementById("ytm-np") && document.getElementById("ytm-np").children[1];
    const host = slot || row;
    if (!host) return;
    let p = document.getElementById("izu-shared");
    if (!p || !p.isConnected || p.parentNode !== host) { if (p) p.remove(); p = document.createElement("span"); p.id = "izu-shared"; host.appendChild(p); }
    let id = ""; try { const mp = ytWin.document.getElementById("movie_player"); id = mp.getPlayerResponse().videoDetails.videoId; } catch (e) {}
    const s = shared[id];
    p.style.display = s ? "inline-flex" : "none";
    if (s) {                                                          // a small frosted tag "x3": how many checks. Its colour is the shared average score. Hover for the details
      const v = Math.round(+s[0]) || 0, hue = Math.round(140 + (v / 100) * 135), n = Math.max(1, Math.floor(+s[1]) || 1);
      let H = hue; try { const M = ytWin.__izuMain; if (M && isFinite(M.h)) H = Math.round(M.h); } catch (e) {}
      p.style.cssText = "display:inline-flex;font:inherit;letter-spacing:.02em;color:hsl(" + H + ",80%,10%);cursor:default;pointer-events:auto;";   // plain text inside the orange piece of the indicator
      p.textContent = "x" + short(n);
      p.title = "Shared sheet\nChecked " + n.toLocaleString("en-US") + " time" + (n === 1 ? "" : "s") + "\nAverage IZU:OAS " + v + " (" + word(v) + ")";
    }
  }
  // tell the helper what the sheet already knows about this song, so it can compare it with its own result (and settle an incomplete check)
  function publish() {
    let key = "", id = ""; try { const md = navigator.mediaSession && navigator.mediaSession.metadata; if (md && md.title) key = md.title + "|" + cleanA(md.artist); const mp = ytWin.document.getElementById("movie_player"); id = mp.getPlayerResponse().videoDetails.videoId; } catch (e) {}
    const s = id && shared[id], cur = document.documentElement.getAttribute("data-izu-sheet");
    const val = key && s ? JSON.stringify({ key, v: Math.round(+s[0]) || 0, n: Math.max(1, Math.floor(+s[1]) || 1) }) : "";
    if (val) { if (cur !== val) document.documentElement.setAttribute("data-izu-sheet", val); } else if (cur) document.documentElement.removeAttribute("data-izu-sheet");
  }
  setInterval(() => { try { collect(); pill(); publish(); } catch (e) {} }, 2000);
  setInterval(() => { sync().catch(() => {}); }, 20000);
  setTimeout(() => supervise().catch(() => {}), 25000); setInterval(() => { supervise().catch(() => {}); }, 5 * 60 * 1000);
})();