// ==UserScript==
// @name         YTM IZU - phone host + theme (use with the helper; no all-in-one needed)
// @version      1.9
// @updateURL    https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-phone.user.js
// @downloadURL  https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-phone.user.js
// @match        https://music.youtube.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
/* For the phone layout of YouTube Music. It gives the helper script (AI check, auto skip, score gem, sheet) a place to live:
   a small glass pill that floats above the player, and it reads the song's main colour from the cover so everything is coloured like the song. */
(function () {
  "use strict";
  try { const d = document.documentElement; let o = {}; try { o = JSON.parse(d.getAttribute("data-izu-ver") || "{}"); } catch (e) {} o.phone = (() => { try { return GM_info.script.version; } catch (e) { return "1.7"; } })(); d.setAttribute("data-izu-ver", JSON.stringify(o)); } catch (e) {}   // read by the update checker in the helper
  const doc = document.documentElement;
  // "Original look": every switch in the Settings page is off, so the page is left as YouTube made it (only the score pill stays)
  const fxAllOff = () => { try { const o = JSON.parse(localStorage.getItem("izuFx") || "{}") || {}; return ["square", "bars", "bar", "particles", "shapes", "tracks", "stars", "adapt"].every((k) => o[k] === false); } catch (e) { return false; } };
  const VAN = fxAllOff();
  function izuReload() {   // reload without YouTube's "Leave site?" question: our listener runs first and stops the others
    const stop = (e) => { try { e.stopImmediatePropagation(); } catch (x) {} };
    try { document.documentElement.setAttribute("data-izu-reload", "1"); window.addEventListener("beforeunload", stop, true); window.onbeforeunload = null; } catch (e) {}
    try { const v = document.querySelector("video"); if (v && !v.paused) v.pause(); } catch (e) {}
    setTimeout(() => location.reload(), 150);
  }

  setInterval(() => { if (fxAllOff() !== VAN) izuReload(); }, 800);
  const cleanA = (a) => String(a || "").replace(/\s*[\u00b7\u2022]\s*IZU:OAS.*$/, "");
  const st = document.createElement("style");
  st.textContent =
    "#ytm-np{position:fixed;right:12px;bottom:150px;z-index:2147483000;display:block;max-width:calc(100vw - 16px);border-radius:16px;overflow:visible;" +
    "background:linear-gradient(160deg,rgba(18,16,30,.72),rgba(8,8,16,.72));-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);" +
    "box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 6px 20px rgba(0,0,0,.45);font:600 12px/1.2 system-ui,sans-serif;color:#fff;touch-action:manipulation;transform:scale(.64);transform-origin:100% 0}" +
    "#ytm-np>div:first-child{display:none}#ytm-np>div:nth-child(2){display:flex;align-items:center;gap:8px;padding:6px 10px}" +
    "#ytm-np .izu-yr{opacity:.85;font-variant-numeric:tabular-nums}";
  (document.head || doc).appendChild(st);

  let np = document.getElementById("ytm-np");
  if (!np) {
    np = document.createElement("div"); np.id = "ytm-np";
    np.appendChild(document.createElement("div"));
    const row = document.createElement("div"); np.appendChild(row);
    const yr = document.createElement("span"); yr.className = "izu-yr"; row.appendChild(yr);
    document.body.appendChild(np);
  }
  const yr = np.querySelector(".izu-yr");
  const showYear = () => { try { const y = JSON.parse(doc.getAttribute("data-izu-year") || "null"); yr.textContent = y && y.year ? y.year : ""; } catch (e) { yr.textContent = doc.getAttribute("data-izu-year") || ""; } };
  new MutationObserver(showYear).observe(doc, { attributes: true, attributeFilter: ["data-izu-year"] }); showYear();

  // The pill sits at the right end of the artist line of the full player (found by the artist's name); otherwise at the bottom right.
  const visible = (r) => r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight;
  function findArtist(name) {
    if (!name) return null;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let best = null, t;
    while ((t = w.nextNode())) {
      if (t.nodeValue.trim() !== name.trim()) continue;
      const el = t.parentElement, r = el && el.getBoundingClientRect();
      if (!r || !visible(r) || el.closest("#ytm-np")) continue;
      if (r.top > innerHeight * 0.35 && r.top < innerHeight * 0.85 && (!best || r.height > best.height)) best = r;   // the big artist line under the title, not the mini player
    }
    return best;
  }
  function place() {
    if (!np.isConnected && document.body) document.body.appendChild(np);
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    if (!(md && md.title)) { np.style.display = "none"; return; }
    np.style.display = "block";
    const r = findArtist(cleanA(md.artist)), h = np.offsetHeight || 59;
    if (r) { np.style.top = Math.max(8, Math.round(r.top - 2)) + "px"; np.style.bottom = "auto"; np.style.transformOrigin = "100% 0"; np.style.opacity = "1"; }
    else { np.style.top = "auto"; np.style.bottom = "78px"; np.style.transformOrigin = "100% 100%"; np.style.opacity = ".95"; }
  }
  setInterval(place, 700); place();

  // ---------- the theme for the whole site: one soft gradient of the song's colour behind everything ----------
  const L_TOP = 17, L_MID = 11, L_BOT = 6;
  const ts = document.createElement("style"); ts.id = "izu-pt-css";
  ts.textContent =
    "html.izu-pt{background:#000 !important}" +
    "html.izu-pt,html.izu-pt body,html.izu-pt ytmusic-app,html.izu-pt ytmusic-app-layout,html.izu-pt ytmusic-player-page,html.izu-pt ytmusic-browse-response,html.izu-pt ytmusic-section-list-renderer," +
    "html.izu-pt ytmusic-nav-bar,html.izu-pt ytmusic-search-page,html.izu-pt ytmusic-tabs,html.izu-pt ytmusic-tab-renderer{background-color:transparent !important;background-image:none !important}" +
    "html.izu-pt ytmusic-player-bar,html.izu-pt ytmusic-mealbar-promo-renderer{background:rgba(10,8,16,.55) !important;-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}" +
    "#izu-bgA,#izu-bgB{position:fixed;inset:0;z-index:-1;pointer-events:none;transition:opacity 1.1s ease}";
  (document.head || doc).appendChild(ts);
  const bgA = document.createElement("div"), bgB = document.createElement("div"); bgA.id = "izu-bgA"; bgB.id = "izu-bgB"; bgB.style.opacity = "0";
  let front = bgA, backL = bgB, lastBg = "";
  function paintTheme() {
    const M = window.__izuMain; if (!M || VAN) return;
    if (!bgA.isConnected && document.body) { document.body.prepend(bgA, bgB); }
    doc.classList.add("izu-pt");
    const h = Math.round(M.h), s = Math.round(10 + 52 * M.amt);
    const g = "linear-gradient(180deg,hsl(" + h + " " + s + "% " + L_TOP + "%) 0%,hsl(" + h + " " + s + "% " + L_MID + "%) 55%,hsl(" + h + " " + Math.round(s * 0.9) + "% " + L_BOT + "%) 100%)";
    doc.style.setProperty("--izu-glass", "hsla(" + h + "," + Math.round(s * 0.8) + "%,10%,.78)");
    if (g === lastBg) return; lastBg = g;
    backL.style.background = g; backL.style.opacity = "1"; front.style.opacity = "0"; [front, backL] = [backL, front];
  }
  setInterval(paintTheme, 1200);
  // Any box that still paints its own flat colour is made see-through (light scan, only when the page changed).
  // Menus and drawers (fixed panels) are the exception: they become frosted glass in the song's colour, so their letters stay readable.
  const clear = (el) => { el.style.setProperty("background-color", "transparent", "important"); el.style.setProperty("background-image", "none", "important"); };
  let swT = 0;
  function sweep() {
    swT = 0; if (VAN) return;
    const root = document.querySelector("ytmusic-app") || document.body; if (!root) return;
    for (const v of document.querySelectorAll("video")) {                               // the video and everything around it: no grey bars
      v.style.setProperty("background", "transparent", "important");
      for (let e = v.parentElement; e && e !== document.documentElement && e !== document.body; e = e.parentElement) { if (e.tagName !== "YTMUSIC-PLAYER-BAR" && e.id !== "ytm-np") clear(e); }
    }
    const list = root.querySelectorAll("*"); let n = 0, panel = null;
    for (let i = 0; i < list.length && n < 500; i++) {
      const el = list[i]; if (el.id === "ytm-np" || el.closest("#ytm-np") || ["VIDEO", "IMG", "CANVAS", "SVG", "YTMUSIC-PLAYER-BAR"].includes(el.tagName.toUpperCase())) continue;
      if (panel && !panel.contains(el)) panel = null;
      const cs = getComputedStyle(el), rc = el.getBoundingClientRect();
      if (!panel && cs.position === "fixed" && rc.width > innerWidth * 0.4 && rc.height > innerHeight * 0.4 && !el.closest("ytmusic-player-bar")) {   // a menu / drawer
        panel = el; el.style.setProperty("background-color", "var(--izu-glass, rgba(12,10,20,.82))", "important"); el.style.setProperty("background-image", "none", "important");
        el.style.setProperty("-webkit-backdrop-filter", "blur(20px) saturate(1.4)", "important"); el.style.setProperty("backdrop-filter", "blur(20px) saturate(1.4)", "important"); n++; continue;
      }
      const m = cs.backgroundColor.match(/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/);
      if (!m || (m[4] !== undefined && +m[4] < 0.9)) continue;
      const dark = +m[1] < 40 && +m[2] < 40 && +m[3] < 40, wide = rc.width >= (panel ? panel.getBoundingClientRect().width : innerWidth) * 0.9 && rc.height >= 30 && !el.querySelector("input,button,a");
      if (panel ? (dark || rc.width >= panel.getBoundingClientRect().width * 0.9) : (dark || wide)) { clear(el); n++; }
    }
  }
  new MutationObserver(() => { if (!swT) swT = setTimeout(sweep, 900); }).observe(document.documentElement, { childList: true, subtree: true });
  setTimeout(sweep, 1500);

  // the song's main colour from the cover: window.__izuMain = { h, amt, pal } (the same shape the desktop script uses)
  let lastArt = "";
  function palette(px) {
    const bins = {}; let chrom = 0, nonBlack = 0, total = 0;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
      total++; if (l < 0.08) continue; nonBlack++;
      const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)); if (s < 0.22 || l > 0.93) continue;
      chrom++;
      let h = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
      const k = Math.round(h / 12) % 30; const e = bins[k] || (bins[k] = { w: 0, h: 0, s: 0, l: 0, x: 0, y: 0 });
      e.w += s; e.x += Math.cos(h * Math.PI / 180) * s; e.y += Math.sin(h * Math.PI / 180) * s; e.s += s * s; e.l += l * s;
    }
    const cl = Object.values(bins).sort((a, b) => b.w - a.w).slice(0, 4), wsum = cl.reduce((t, c) => t + c.w, 0) || 1;
    if (!cl.length) return { h: null, amt: 0, pal: [] };
    const pal = cl.map((c) => ({ h: Math.round((Math.atan2(c.y, c.x) * 180 / Math.PI + 360) % 360), s: Math.round(c.s / c.w * 100), l: Math.round(c.l / c.w * 100), w: c.w / wsum }));
    const frac = chrom / Math.max(1, nonBlack), share = chrom / Math.max(1, total);
    return { h: pal[0].h, amt: Math.max(0, Math.min(1, (frac - 0.08) / 0.22)) * Math.max(0, Math.min(1, share / 0.03)), pal };
  }
  // on/off switches from the Settings page of the lookup helper (localStorage "izuFx"): this script uses "particles" and "adapt"
  let fxC = {}, fxT = 0;
  const fxOn = (k) => { const n = Date.now(); if (n - fxT > 500) { fxT = n; try { fxC = JSON.parse(localStorage.getItem("izuFx") || "{}") || {}; } catch (e) { fxC = {}; } } return fxC[k] !== false; };
  const FIXED_MI = { h: 262, amt: 0.6, pal: [{ h: 262, s: 58, l: 64, w: 0.55 }, { h: 215, s: 52, l: 62, w: 0.28 }, { h: 300, s: 46, l: 64, w: 0.17 }] };
  let lastCoverPx = null;
  function applyMi(mi0) {
    const mi = fxOn("adapt") ? mi0 : FIXED_MI, keep = window.__izuMain ? window.__izuMain.h : 250;
    window.__izuMain = { h: mi.h == null ? keep : mi.h, amt: mi.amt, pal: mi.pal };
    const H = window.__izuMain.h, S = Math.round(70 * mi.amt);
    doc.style.setProperty("--izu-h", String(H));
    paintTheme(); np.style.boxShadow = "inset 0 0 0 1px hsla(" + H + "," + S + "%,75%,.45),0 6px 20px rgba(0,0,0,.45)";
  }
  let fxAdaptSeen = fxOn("adapt"); setInterval(() => { const a = fxOn("adapt"); if (a !== fxAdaptSeen) { fxAdaptSeen = a; if (lastCoverPx) applyMi(lastCoverPx); } }, 700);
  function readCover(url) {
    const img = new Image(); img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas"); c.width = c.height = 48;
        const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 48, 48);
        lastCoverPx = palette(g.getImageData(0, 0, 48, 48).data); applyMi(lastCoverPx);
      } catch (e) {}
    };
    img.src = url;
  }
  setInterval(() => {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    const a = md && md.artwork && md.artwork.length ? md.artwork[md.artwork.length - 1].src : "";
    if (a && a !== lastArt) { lastArt = a; readCover(a.replace(/=w\d+-h\d+[^&]*/, "=w96-h96")); }
  }, 1000);

  // ---------- the galaxy particles, light version: soft glowing dots and small four-point stars drifting up in the song's colour ----------
  (function particles() {
    const cv = document.createElement("canvas"); cv.id = "izu-pcv"; cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
    const g = cv.getContext("2d"); let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 1.5);
    const N = 34, P = [];
    const size = () => { W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 12, r: 1 + Math.random() * 2.6, v: 6 + Math.random() * 16, d: (Math.random() - .5) * 8, a: .25 + Math.random() * .55, star: Math.random() < .16, ph: Math.random() * 6.28, dh: (Math.random() - .5) * 40 });
    size(); for (let i = 0; i < N; i++) P.push(mk(true));
    addEventListener("resize", size);
    let last = performance.now();
    function frame(t) {
      requestAnimationFrame(frame);
      if (document.hidden) { last = t; return; }
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      if (VAN || !fxOn("particles")) { cv.style.display = "none"; return; } cv.style.display = "";
      if (!cv.isConnected && document.body) document.body.prepend(cv);
      const M = window.__izuMain || { h: 250, amt: .4 }, sat = Math.round(30 + 60 * M.amt);
      g.clearRect(0, 0, W, H);
      for (const p of P) {
        p.y -= p.v * dt; p.x += p.d * dt; p.ph += dt * 1.6;
        if (p.y < -12) Object.assign(p, mk(false));
        const al = p.a * (.6 + .4 * Math.sin(p.ph)), col = "hsla(" + Math.round(M.h + p.dh) + "," + sat + "%,78%,";
        if (p.star) {
          const r = p.r * 3; g.fillStyle = col + al + ")"; g.beginPath();
          g.moveTo(p.x, p.y - r); g.quadraticCurveTo(p.x, p.y, p.x + r, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y + r); g.quadraticCurveTo(p.x, p.y, p.x - r, p.y); g.quadraticCurveTo(p.x, p.y, p.x, p.y - r); g.fill();
        } else {
          const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4); gr.addColorStop(0, col + al + ")"); gr.addColorStop(1, col + "0)"); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 4, 0, 6.2832); g.fill();
        }
      }
    }
    requestAnimationFrame(frame);
  })();

  // ---------- lock screen / notification: the score goes next to the artist ("ORT Music · IZU:OAS 62") ----------
  let lockOn = true; try { lockOn = localStorage.getItem("izuLock") !== "0"; } catch (e) {}
  setInterval(() => {
    const md = navigator.mediaSession && navigator.mediaSession.metadata; if (!md || !md.title) return;
    let sc = null; try { sc = JSON.parse(doc.getAttribute("data-izu-score") || "null"); } catch (e) {}
    const base = cleanA(md.artist), want = lockOn && sc && sc.t === md.title && typeof sc.v === "number" ? base + " \u00b7 IZU:OAS " + sc.v : base;
    if (md.artist !== want) { try { md.artist = want; } catch (e) {} }
  }, 1500);
})();
