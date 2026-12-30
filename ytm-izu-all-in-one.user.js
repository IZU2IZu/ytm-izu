// ==UserScript==
// @name         YTM IZU - all in one (grid, HD covers, particles, galaxy glass, theme colour, galaxy bars)
// @version      5.10
// @updateURL    https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-all-in-one.user.js
// @downloadURL  https://raw.githubusercontent.com/IZU2IZu/ytm-izu/main/ytm-izu-all-in-one.user.js
// @match        https://music.youtube.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

/* ==================================================================
   PART 1: grid, covers, particles, chips, IZU, galaxy glass, floating crystals
   ================================================================== */
// ---- on/off switches (set in the Details panel of the lookup helper, Settings page; shared through localStorage "izuFx") ----
const FX = { bar: true, particles: true, shapes: true, tracks: true, stars: true, adapt: true, bars: true, square: true };
function fxLoad() {
  try {
    const o = JSON.parse(localStorage.getItem("izuFx") || "{}") || {}; let ch = false;
    for (const k in FX) { const v = o[k] !== false; if (FX[k] !== v) { FX[k] = v; ch = true; } }
    if (ch) window.dispatchEvent(new Event("izu-fx"));
  } catch (e) {}
}
fxLoad(); setInterval(fxLoad, 600); window.addEventListener("storage", fxLoad);
// "Original look": with every switch off this script does nothing visual at all (YouTube Music stays as YouTube made it; the helper still shows the score).
// Crossing that line in either direction reloads the page once, because the layout work cannot be taken back cleanly while the page is running.
function izuReload() {   // reload without YouTube's "Leave site?" question: our listener runs first and stops the others
  const stop = (e) => { try { e.stopImmediatePropagation(); } catch (x) {} };
  try { document.documentElement.setAttribute("data-izu-reload", "1"); window.addEventListener("beforeunload", stop, true); window.onbeforeunload = null; } catch (e) {}
  try { const v = document.querySelector("video"); if (v && !v.paused) v.pause(); } catch (e) {}
  setTimeout(() => location.reload(), 150);
}
const VANILLA = !Object.keys(FX).some((k) => FX[k]);
window.addEventListener("izu-fx", () => { if (!Object.keys(FX).some((k) => FX[k]) !== VANILLA) setTimeout(izuReload, 400); });
(function () {
  try { const d = document.documentElement; let o = {}; try { o = JSON.parse(d.getAttribute("data-izu-ver") || "{}"); } catch (e) {} o.all = (() => { try { return GM_info.script.version; } catch (e) { return "5.7"; } })(); d.setAttribute("data-izu-ver", JSON.stringify(o)); } catch (e) {}   // read by the update checker in the helper
  if (VANILLA) return;
  /* ================= SETTINGS ================= */
  const COUNT = 90;            // default particle amount (the +/- buttons change it and it is remembered)
  const COUNT_STEP = 15;
  const COUNT_MAX = 400;
  const SYNC_STRENGTH = 1;     // music sync: how hard the bass pushes the particles
  const SIZE_MIN = 8;
  const SIZE_RANGE = 14;
  const COLOR_FULL = 0.25;
  const FALLBACK_HUE = 210;
  const HOME_AND_PLAYER_ONLY = false;
  const HD_SIZE = 544;
  const PARTICLE_FPS = 30;     // frame rate of the particles of light (lower = smoother page, 60 = full speed)
  const GLASS_FPS = 30;        // frame rate of the galaxy bar and floating crystals (it speeds up to full rate while you drag a shape)
  const BAR_WIDTH = 70;        // width of the galaxy bar on the player page (the same for every song)
  const BAR_LEFT = 28;         // its distance from the left edge of the screen
  const GLASS_DPR_MAX = 1.5;   // sharpness of the galaxy bar canvas (2 = sharpest, 1 = lightest)

  // Idle (nothing playing) particles
  const STICK_LEN = 3.2;       // glow stick length compared with the particle size (bigger = longer sticks)
  const STICK_WIDTH = 0.45;    // glow stick thickness compared with the particle size
  const STICK_PAIRS = true;    // sticks come in pairs, like a person holding two. false = single sticks
  const STICK_PAIR_GAP = 34;   // distance between the two sticks of a pair (px)
  const STICK_SWAY = 0.38;     // how far each stick waves left and right on its own (radians, 0.38 = about 22 degrees)
  const IDLE_PARTICLES = true;
  const IDLE_ALPHA = 0.45;
  const IDLE_SPEED = 0.35;
  const IDLE_SWAY = 0.4;
  const IDLE_HUE = 330;
  const IDLE_BEHIND_COVERS = true;

  // Layout
  const GRID_MIN_COL = "clamp(150px, 15vw, 230px)";

  // Player page side panel (Up next + Related)
  const QUEUE_MIN_COL = "92px";
  const QUEUE_GAP = "10px 8px";
  const QUEUE_HD_SIZE = 226;

  // Glass strip (home) + Float space (player page)
  const GLASS = true;              // false = turn the glass strip and the space effect off
  const GLASS_REFORM_MS = 22000;   // time without clicks before broken glass is replaced by fresh glass
  const GLASS_MIN_AREA = 70;
  const GLASS_BLEND = 38;          // how softly the space effect fades around the cover, Up Next panel and bottom bar (px)
  const GLASS_UNDER = 0.6;         // how much of the space effect stays under the Up Next panel and bottom bar (0 = none, 1 = all)
  const GLASS_SPARKLES = 56;       // (unused)
  const GLASS_DUST = 28;           // (unused)
  const GLASS_GLOW = 7;            // glow along the glass edge (px). 0 = no glow
  const LIQUID_TINT = 0.9;         // how far the liquid moves toward the page colour (0 = none, 1 = fully the page colour)
  const GLASS_MEMORY = true;       // each finished song turns ONE crystal into that song's colour. When all are coloured, the oldest gets replaced
  const GLASS_SPIN = 0.16;         // cylinder turning speed in radians per second (0.16 = one full turn about every 39 s)
  const GLASS_RISE = 7;            // how fast the crystals climb up the pole (px per second)
  const SPARKLES_ON = true;        // twinkling stars where triangles meet and ALL 6 triangles around that point are filled (more filled = more sparkles)
  const KEEP_OLD_MOSAIC = false;   // false = the colours saved by older versions of this script (a rainbow) are wiped ONCE so the bar starts clean. true = keep them
  const CRYSTAL_SAT = 1;           // how colourful filled crystals are (1 = old vivid look, 0 = grey). Lower = calmer
  const CRYSTAL_DARK = 1;          // how dark filled crystals are (1 = old look, lower = darker, so the stars inside stand out)
  const CRYSTAL_STARS = 4;        // twinkling stars inside every filled crystal
  const SPARKLE_SIZE = 2.6;        // size of those stars (px)
  const SPARKLE_GAP_MIN = 3;     // each sparkle point rests at least this long (seconds) before it twinkles again
  const SPARKLE_GAP_MAX = 12;       // ... and at most this long. Smaller numbers = busier
  const GLASS_DEBUG = false;       // true = cyan box around what the script thinks the cover is

  // Colour -> black switch
  // The liquid and the crystals start in the THEME COLOUR. Only after a crystal is shattered do they turn black (deep space).
  const BLACK_SPEED = 1.6;         // how fast the colour fades to black after a shatter (bigger = faster)
  const CRYSTAL_COLOURS = 64;      // size of the colour palette. The palette is built from the THEME COLOUR OF THE SONG (it changes with every song)
  const PAL_SPREAD = 36;           // how far (degrees on the colour wheel) the palette reaches to each side of the song's MAIN colour (a white / grey song has no colour at all, so it stays white / grey)
  const COLOUR_BACK_ON_REFORM = false; // (old setting) now the colour only comes back when the next song starts, after the onyx crystal has formed. Leave this false

  // Random twinkle stars + rare constellations (player page space)
  const TWINKLE_MAX = 40;          // most random stars shown at once. 0 = none
  const TWINKLE_RATE = 0.3;        // average seconds between new random stars
  const CONST_EVERY_MIN = 45;      // a constellation shows up at most this often (seconds)
  const CONST_EVERY_MAX = 120;     // ... and at least this often (seconds). Bigger numbers = rarer
  const STAR_SIZE = 2.2;           // size of the random stars and constellation stars (1 = old size)
  const STAR_GLOW = 2;             // brightness: how many times each star is drawn (1 = old, 2 = brighter, 3 = very bright)
  const CONST_ENABLED = true;      // false = no constellations

  // Player controls under the cover
  const CTRL_GAP_TOP = 26;         // space between the cover and the controls (px)
  const CTRL_ROW_GAP = 16;         // space between the button rows (px)
  const CTRL_BTN_GAP = 18;         // space between the playback buttons (px)
  const CTRL_BTN_GAP2 = 16;        // space between the small buttons (volume, 3-dots, Themesong) (px)
  const CENTER_COVER = true;       // wide (video) covers: centre cover + controls in the galaxy block so there is no empty strip at the bottom. false = always start at the top line

  /* ================= CSS ================= */
  const QI = "ytmusic-player-page ytmusic-player-queue-item, ytmusic-player-page ytmusic-playlist-panel-video-renderer";
  const qi = (suffix) =>
    QI.split(", ").map((s) => s + suffix).join(",\n");

  const css = `
:root { --ytm-pad: clamp(16px, 3vw, 48px); }
ytmusic-carousel-shelf-renderer:has(a[href*="library"]) { display: none !important; }

/* ---------- fit: same left/right edge for chips, title and grid ---------- */
ytmusic-carousel-shelf-renderer {
  box-sizing: border-box !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: var(--ytm-pad) !important;
  padding-right: var(--ytm-pad) !important;
  max-width: 100vw !important;
  overflow: visible !important;
}
ytmusic-carousel-shelf-basic-header-renderer,
ytmusic-carousel-shelf-basic-header-renderer #header,
ytmusic-carousel-shelf-basic-header-renderer .details,
ytmusic-carousel-shelf-basic-header-renderer .title-group {
  margin-left: 0 !important;
  padding-left: 0 !important;
}
ytmusic-chip-cloud-renderer {
  box-sizing: border-box !important;
  margin-left: 0 !important;
  padding-left: var(--ytm-pad) !important;
}
ytmusic-chip-cloud-renderer #chips-wrapper,
ytmusic-chip-cloud-renderer #chips {
  margin-left: 0 !important;
  padding-left: 0 !important;
}

/* ---------- grid ---------- */
ytmusic-carousel-shelf-renderer #items {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(${GRID_MIN_COL}, 1fr)) !important;
  grid-auto-flow: row !important;
  gap: 20px 16px !important;
  transform: none !important;
  overflow: visible !important;
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  box-sizing: border-box !important;
}
ytmusic-carousel-shelf-renderer #previous-items-button,
ytmusic-carousel-shelf-renderer #next-items-button { display: none !important; }
ytmusic-carousel-shelf-renderer:has(ytmusic-responsive-list-item-renderer) #items > :not(ytmusic-responsive-list-item-renderer) {
  display: contents !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer {
  position: relative !important;
  display: block !important;
  width: 100% !important;
  min-width: 0 !important;
  height: auto !important;
  max-height: none !important;
  aspect-ratio: 1 / 1 !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 12px !important;
  overflow: hidden !important;
  background: transparent !important;
  --ytmusic-responsive-list-item-height: auto !important;
}

/* thumbnails fill the whole square, no black bars */
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer ytmusic-thumbnail-renderer,
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .image-wrapper,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .left-items {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 12px !important;
  background: transparent !important;
}
ytmusic-carousel-shelf-renderer ytmusic-thumbnail-renderer .thumbnail,
ytmusic-carousel-shelf-renderer ytmusic-thumbnail-renderer #img,
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer yt-img-shadow,
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer img,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer ytmusic-thumbnail-renderer,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer yt-img-shadow,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .left-items img {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  object-fit: cover !important;
  border-radius: 12px !important;
  margin: 0 !important;
  background: transparent !important;
}

/* hover titles */
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .details,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .flex-columns {
  position: absolute !important;
  left: 0 !important; right: 0 !important; bottom: 0 !important;
  width: auto !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 36px 10px 12px !important;
  display: block !important;
  background: linear-gradient(transparent, rgba(0,0,0,.85)) !important;
  opacity: 0 !important;
  transition: opacity 150ms ease !important;
  pointer-events: none !important;
  z-index: 2 !important;
}
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .flex-columns {
  padding-bottom: 46px !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer:hover .details,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer:hover .flex-columns {
  opacity: 1 !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .title,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .title {
  font-size: 14px !important; font-weight: 500 !important; color: #fff !important; margin: 0 !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .subtitle,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .secondary-flex-columns {
  font-size: 12px !important; color: #fff !important; opacity: .75 !important;
  display: -webkit-box !important; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden !important;
}
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .menu,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer ytmusic-menu-renderer {
  position: absolute !important;
  left: 0 !important; right: 0 !important; bottom: 0 !important; top: auto !important;
  width: 100% !important; height: 40px !important;
  margin: 0 !important; padding: 0 !important;
  display: flex !important; align-items: center !important; justify-content: center !important;
  opacity: 0 !important;
  transition: opacity 150ms ease !important;
  z-index: 3 !important;
}
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer:hover .menu,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer:hover ytmusic-menu-renderer {
  opacity: 1 !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer img,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .left-items img {
  transition: transform 180ms ease !important;
}
ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer:hover img,
ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer:hover .left-items img {
  transform: scale(1.04) !important;
}

/* ================= PLAYER PAGE SIDE PANEL: UP NEXT + RELATED as small squares ================= */
ytmusic-player-page ytmusic-carousel-shelf-renderer { --ytm-pad: 0px; }
ytmusic-player-page ytmusic-carousel-shelf-renderer #items {
  grid-template-columns: repeat(auto-fill, minmax(${QUEUE_MIN_COL}, 1fr)) !important;
  gap: ${QUEUE_GAP} !important;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer ytmusic-thumbnail-renderer,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer img,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .left-items,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .left-items img {
  border-radius: 8px !important;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .details,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .flex-columns {
  padding: 24px 6px 8px !important;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .flex-columns {
  padding-bottom: 30px !important;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .title,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .title {
  font-size: 11px !important;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-two-row-item-renderer .subtitle,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .secondary-flex-columns {
  font-size: 10px !important;
  -webkit-line-clamp: 1;
}
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer .menu,
ytmusic-player-page ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer ytmusic-menu-renderer {
  height: 28px !important;
}
ytmusic-player-page ytmusic-chip-cloud-renderer {
  padding-left: 0 !important;
  transform: none !important;
}

/* --- Up next list: rows become a grid of squares --- */
ytmusic-player-page :is(#contents, #automix-contents):has(> :is(ytmusic-player-queue-item, ytmusic-playlist-panel-video-renderer, ytmusic-playlist-panel-video-wrapper-renderer)) {
  display: grid !important;
  grid-template-columns: repeat(auto-fill, minmax(${QUEUE_MIN_COL}, 1fr)) !important;
  grid-auto-flow: row !important;
  gap: ${QUEUE_GAP} !important;
  padding: 8px 0 !important;
  margin: 0 !important;
  box-sizing: border-box !important;
}
ytmusic-player-page ytmusic-playlist-panel-video-wrapper-renderer,
ytmusic-player-page ytmusic-playlist-panel-video-wrapper-renderer #primary-renderer {
  display: contents !important;
}
${QI} {
  position: relative !important;
  display: block !important;
  width: 100% !important;
  min-width: 0 !important;
  height: auto !important;
  max-height: none !important;
  aspect-ratio: 1 / 1 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 8px !important;
  overflow: hidden !important;
  background: transparent !important;
}
${qi(" .left-items")},
${qi(" ytmusic-thumbnail-renderer")} {
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 8px !important;
  background: transparent !important;
}
${qi(" img")},
${qi(" yt-img-shadow")} {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  object-fit: cover !important;
  border-radius: 8px !important;
  margin: 0 !important;
  background: transparent !important;
  transition: transform 180ms ease !important;
}
${qi(":hover img")} { transform: scale(1.05) !important; }
${qi(" .song-info")} {
  position: absolute !important;
  left: 0 !important; right: 0 !important; bottom: 0 !important;
  width: auto !important;
  max-width: none !important;
  margin: 0 !important;
  padding: 24px 6px 7px !important;
  display: block !important;
  background: linear-gradient(transparent, rgba(0,0,0,.88)) !important;
  opacity: 0 !important;
  transition: opacity 150ms ease !important;
  pointer-events: none !important;
  z-index: 2 !important;
}
${qi(":hover .song-info")} { opacity: 1 !important; }
${qi(" .song-title")} {
  font-size: 11px !important; font-weight: 500 !important; color: #fff !important; margin: 0 !important;
  display: -webkit-box !important; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden !important;
  white-space: normal !important;
}
${qi(" .byline")} {
  font-size: 10px !important; color: #fff !important; opacity: .75 !important;
  display: -webkit-box !important; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden !important;
}
${qi(" .duration")},
${qi(" .counterpart")},
${qi(" .drag-handle")} { display: none !important; }
${qi(" .menu")},
${qi(" ytmusic-menu-renderer")} {
  position: absolute !important;
  top: 2px !important; right: 2px !important; left: auto !important; bottom: auto !important;
  width: auto !important; height: auto !important;
  margin: 0 !important; padding: 0 !important;
  opacity: 0 !important;
  transition: opacity 150ms ease !important;
  z-index: 3 !important;
}
${qi(":hover .menu")},
${qi(":hover ytmusic-menu-renderer")} { opacity: 1 !important; }
ytmusic-player-page ytmusic-player-queue-item[selected],
ytmusic-player-page ytmusic-playlist-panel-video-renderer[selected] {
  outline: 2px solid rgba(255,255,255,.85) !important;
  outline-offset: -2px !important;
}

/* ---------- minimal chrome (hidden until hamburger) ---------- */
body:not(.ytm-reveal) ytmusic-search-box {
  width: 44px !important;
  min-width: 0 !important;
  overflow: hidden !important;
  background: transparent !important;
  border-color: transparent !important;
  transition: width 200ms ease !important;
}
body:not(.ytm-reveal) ytmusic-search-box:hover,
body:not(.ytm-reveal) ytmusic-search-box:focus-within {
  width: min(520px, 60vw) !important;
  background: rgba(255,255,255,.1) !important;
}
body:not(.ytm-reveal) ytmusic-search-box:not(:hover):not(:focus-within),
body:not(.ytm-reveal) ytmusic-search-box:not(:hover):not(:focus-within) * {
  background: transparent !important;
  background-color: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  outline: 0 !important;
}
body:not(.ytm-reveal) ytmusic-search-box:not(:hover):not(:focus-within) #layout {
  width: 44px !important;
  min-width: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  justify-content: center !important;
  align-items: center !important;
}
body:not(.ytm-reveal) ytmusic-search-box:not(:hover):not(:focus-within) #search-icon,
body:not(.ytm-reveal) ytmusic-search-box:not(:hover):not(:focus-within) .search-icon {
  margin: 0 !important;
  padding: 0 !important;
  position: static !important;
  transform: none !important;
}
body:not(.ytm-reveal) #nav-bar-divider,
body:not(.ytm-reveal) ytmusic-app-layout #nav-bar-divider {
  display: none !important;
}
body:not(.ytm-reveal) ytmusic-nav-bar,
body:not(.ytm-reveal) ytmusic-app-layout #nav-bar-background {
  border: 0 !important;
  box-shadow: none !important;
}
body:not(.ytm-reveal) tp-yt-app-drawer#mini-guide,
body:not(.ytm-reveal) tp-yt-app-drawer#mini-guide #contentContainer,
body:not(.ytm-reveal) ytmusic-guide-renderer#mini-guide-renderer,
body:not(.ytm-reveal) ytmusic-app-layout #mini-guide {
  border: 0 !important;
  box-shadow: none !important;
  background: transparent !important;
}
body:not(.ytm-reveal) ytmusic-nav-bar #right-content,
body:not(.ytm-reveal) ytmusic-nav-bar .right-content {
  display: none !important;
}
body:not(.ytm-reveal) ytmusic-app-layout #mini-guide,
body:not(.ytm-reveal) ytmusic-app-layout tp-yt-app-drawer#mini-guide,
body:not(.ytm-reveal) ytmusic-guide-renderer#mini-guide-renderer {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
body:not(.ytm-reveal) ytmusic-app-layout[mini-guide-visible] #content,
body:not(.ytm-reveal) ytmusic-app-layout[mini-guide-visible] ytmusic-nav-bar {
  margin-left: 0 !important;
  padding-left: 0 !important;
}
body:not(.ytm-reveal) ytmusic-carousel-shelf-basic-header-renderer .thumbnail,
body:not(.ytm-reveal) ytmusic-carousel-shelf-basic-header-renderer yt-img-shadow,
body:not(.ytm-reveal) ytmusic-carousel-shelf-basic-header-renderer .strapline,
body:not(.ytm-reveal) ytmusic-carousel-shelf-basic-header-renderer .strapline-text {
  display: none !important;
}

/* ---------- player page open: hide menu, logo, search and the particle buttons ---------- */
ytmusic-nav-bar { transition: opacity 250ms ease; }
body.ytm-player-open ytmusic-nav-bar,
body.ytm-player-open ytmusic-search-box {
  opacity: 0 !important;
  pointer-events: none !important;
}
body.ytm-player-open ytmusic-nav-bar * { pointer-events: none !important; }
body.ytm-player-open #ytm-ptl-ui { opacity: .8; }
body.ytm-player-open #ytm-ptl-ui:hover { opacity: 1; }
body.ytm-player-open ytmusic-player-page #song-image,
body.ytm-player-open ytmusic-player-page #song-video,
body.ytm-player-open ytmusic-player-page ytmusic-player { background: transparent !important; box-shadow: none !important; }

/* ---------- home: the mood chips (Energise, Relax ...) live in the top ribbon next to the search icon ---------- */
body.ytm-player-open ytmusic-chip-cloud-renderer.ytm-pinned,
body.ytm-reveal ytmusic-chip-cloud-renderer.ytm-pinned,
body:has(ytmusic-search-box:hover, ytmusic-search-box:focus-within) ytmusic-chip-cloud-renderer.ytm-pinned {
  opacity: 0 !important;
  pointer-events: none !important;
}
ytmusic-chip-cloud-renderer.ytm-pinned { transition: opacity 150ms ease; }

/* pinned chips: just words, no grey pill / border around them */
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer,
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer * {
  background: transparent !important;
  background-color: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  outline: 0 !important;
  color: rgba(255,255,255,.72) !important;
}
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer:hover,
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer:hover *,
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[selected],
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[selected] *,
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[is-selected],
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[is-selected] * {
  color: #fff !important;
}
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[selected] *,
ytmusic-chip-cloud-renderer.ytm-pinned ytmusic-chip-cloud-chip-renderer[is-selected] * { font-weight: 700 !important; }

/* "IZU" after the Music logo (placed by the script) */
body.ytm-player-open #ytm-izu { display: none !important; }

/* ---------- the red song progress line is gone (the glass block fills up instead) ---------- */
ytmusic-player-bar #progress-bar,
ytmusic-player-bar tp-yt-paper-slider#progress-bar { display: none !important; }
ytmusic-player-bar { --paper-slider-active-color: transparent !important; --paper-slider-knob-color: transparent !important; --paper-progress-active-color: transparent !important; }

/* ---------- player page: the dark strip behind the bottom bar goes away (the bar itself is moved by the script) ---------- */
body.ytm-player-open #player-bar-background,
body.ytm-player-open [id*="player-bar-background"] { display: none !important; }

/* ---------- the Up Next panel floats: no solid dark box behind it ---------- */
ytmusic-player-page #side-panel,
ytmusic-player-page #side-panel ytmusic-tabs,
ytmusic-player-page #side-panel tp-yt-paper-tabs,
ytmusic-player-page #side-panel #tabs-content-wrapper,
ytmusic-player-page #side-panel #tabs-content,
ytmusic-player-page #side-panel ytmusic-player-queue,
ytmusic-player-page #side-panel ytmusic-tab-renderer,
ytmusic-player-page #side-panel ytmusic-section-list-renderer {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
}
`;

  const st = document.createElement("style");
  st.id = "ytm-allinone-css";
  // the grid / square-cover rules must not touch pop-up windows (Save to playlist etc.), or their cards get blown up
  const NOT_POPUP = ":not(:is(ytmusic-popup-container, tp-yt-paper-dialog, ytmusic-dialog) *)";
  const cssAll = css.replace(/ytmusic-carousel-shelf-renderer(?![\w-])/g, "ytmusic-carousel-shelf-renderer" + NOT_POPUP);
  // the square grid (home thumbnails, Up Next squares) is its own style sheet, so "Square layout: off" can give YouTube's own layout back
  const iSq1 = cssAll.indexOf("/* ---------- grid ---------- */"), iSq2 = cssAll.indexOf("/* ---------- minimal chrome");
  if (iSq1 > 0 && iSq2 > iSq1) {
    st.textContent = cssAll.slice(0, iSq1);
    document.head.appendChild(st);
    const stSq = document.createElement("style"); stSq.id = "ytm-allinone-squares"; stSq.textContent = cssAll.slice(iSq1, iSq2); document.head.appendChild(stSq);
    const stRest = document.createElement("style"); stRest.id = "ytm-allinone-css2"; stRest.textContent = cssAll.slice(iSq2); document.head.appendChild(stRest);
    const sqSync = () => { stSq.disabled = !FX.square; document.documentElement.classList.toggle("izu-no-squares", !FX.square); };
    sqSync(); window.addEventListener("izu-fx", sqSync);
  } else { st.textContent = cssAll; document.head.appendChild(st); }

  // The top ribbon (profile picture, full search bar) follows the sidebar: open sidebar = shown. When the page can tell us whether the
  // sidebar is open we use that (so the two can never get out of step); otherwise each press of the hamburger just toggles.
  const HAMBURGER = "#guide-button, ytmusic-nav-bar #left-content tp-yt-paper-icon-button, ytmusic-nav-bar #left-content yt-icon-button, ytmusic-nav-bar #left-content button, ytmusic-guide-renderer #guide-button, tp-yt-paper-icon-button[aria-label*='uide' i], [aria-label='Main menu' i]";
  const guideDrawer = () => document.querySelector("tp-yt-app-drawer#guide");
  function revealFromDrawer() {
    const d = guideDrawer();
    if (!d || typeof d.opened !== "boolean") return false;
    document.body.classList.toggle("ytm-reveal", d.opened && !document.body.classList.contains("ytm-player-open"));
    return true;
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest(HAMBURGER)) return;
    const d = guideDrawer(), before = d && typeof d.opened === "boolean" ? d.opened : null;
    setTimeout(() => {
      if (before !== null && d.opened !== before && revealFromDrawer()) return;       // the sidebar really moved: follow it
      document.body.classList.toggle("ytm-reveal");                                     // otherwise: plain toggle
    }, 120);
  }, true);

  /* ================= HD COVERS ================= */
  function hd(src, size) {
    if (/googleusercontent\.com|ggpht\.com/.test(src)) {
      if (/=w\d+-h\d+/.test(src)) return src.replace(/=w\d+-h\d+/, "=w" + size + "-h" + size);
      if (/=s\d+/.test(src)) return src.replace(/=s\d+/, "=s" + size);
    }
    const v = src.match(/^(https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/[^/]+)\/[^/?]+\.(jpg|webp)/);
    if (v) return v[1] + "/hq720.jpg";
    return null;
  }

  function upgrade(img, size) {
    const src = img.currentSrc || img.src;
    if (!src || src.startsWith("data:")) return;
    if (src === img.dataset.hdSrc) return;
    const next = hd(src, size);
    if (!next || next === src) return;
    img.dataset.hdSrc = next;
    img.removeAttribute("srcset");
    img.onerror = () => {
      img.onerror = null;
      const fb = next.replace(/\/hq720\.jpg$/, "/mqdefault.jpg");
      if (fb !== next) {
        img.dataset.hdSrc = fb;
        img.src = fb;
      }
    };
    img.src = next;
  }

  setInterval(() => {
    document.querySelectorAll("ytmusic-responsive-list-item-renderer img, ytmusic-two-row-item-renderer img")
      .forEach((i) => upgrade(i, HD_SIZE));
    document.querySelectorAll("ytmusic-player-queue-item img, ytmusic-playlist-panel-video-renderer img")
      .forEach((i) => upgrade(i, QUEUE_HD_SIZE));
  }, 1000);

  /* ================= PARTICLES ================= */
  let targetHue = FALLBACK_HUE, hue = FALLBACK_HUE;
  let tintTargetHue = 250, tintTargetAmt = 0;
  let targetSat = 1, satNow = 1;
  let spriteHue = -999, spriteSat = -1;
  let sprites = [], sticks = [];
  let show = 0, showTarget = 0;
  let energy = 0, energyTarget = 0;
  let coverEls = [];
  let playerEls = [];
  let bigEl = null;
  let vcrop = null;                          // black bars of the current video, as fractions of the frame: { t, b, l, r } (null = none)

  const PLAYER_SEL =
    "ytmusic-player-page ytmusic-player-queue-item, ytmusic-player-page ytmusic-playlist-panel-video-renderer, " +
    "ytmusic-player-page ytmusic-two-row-item-renderer, ytmusic-player-page ytmusic-responsive-list-item-renderer";

  function isShown(e) {
    if (!e) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return false;
    const cs = getComputedStyle(e);
    return cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.05;
  }

  function findArt() {
    for (const s of ["#song-image img", "#song-image", "video", "ytmusic-player"]) {
      for (const e of document.querySelectorAll("ytmusic-player-page " + s)) {
        if (isShown(e)) return e;
      }
    }
    return null;
  }

  function artRect(e) {
    const b = artRect0(e);
    if (!vcrop || !e || e.tagName === "IMG" || e.id === "song-image") return b;
    const v = e.tagName === "VIDEO" ? e : (e.querySelector && e.querySelector("video"));
    const vb = v ? artRect0(v) : b;                                   // where the video picture really is
    const left = vb.left + vcrop.l * vb.width, top = vb.top + vcrop.t * vb.height;
    const w = vb.width * (1 - vcrop.l - vcrop.r), h = vb.height * (1 - vcrop.t - vcrop.b);
    return { left, top, width: w, height: h, right: left + w, bottom: top + h };
  }
  function artRect0(e) {
    const r = e.getBoundingClientRect();
    let nw = 0, nh = 0;
    if (e.tagName === "IMG") { nw = e.naturalWidth; nh = e.naturalHeight; }
    else if (e.tagName === "VIDEO") { nw = e.videoWidth; nh = e.videoHeight; }
    if (nw > 0 && nh > 0) {
      const fit = getComputedStyle(e).objectFit;
      if (fit === "contain" || fit === "scale-down") {
        const s = Math.min(r.width / nw, r.height / nh) * (fit === "scale-down" ? Math.min(1, Math.max(nw / r.width, nh / r.height)) : 1);
        const w = nw * s, h = nh * s;
        const left = r.left + (r.width - w) / 2, top = r.top + (r.height - h) / 2;
        return { left, top, width: w, height: h, right: left + w, bottom: top + h };
      }
    }
    return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
  }

  // ----- black bars (letterbox / pillarbox): found by looking at the video picture, then cut away so only the content shows -----
  const BARS = true;               // false = leave black bars alone
  const BAR_LUMA = 14;             // a pixel counts as "black" below this brightness (0 - 255)
  const BAR_SHARE = 0.985;         // a row / column is a bar when this share of its pixels is black
  const bcv = document.createElement("canvas");
  bcv.width = 96; bcv.height = 54;
  const bctx = bcv.getContext("2d", { willReadFrequently: true });
  let barKey = "", barN = 0, barSong = "", barBlocked = false;
  function sampleBars() {
    if (!BARS || !FX.bars || barBlocked) { vcrop = null; barKey = ""; barN = 0; return; }
    const v = document.querySelector("video");
    if (!document.body.classList.contains("ytm-player-open") || !bigEl || bigEl.tagName === "IMG" || !v || v.readyState < 2 || !v.videoWidth) return;
    const song = (v.currentSrc || "") + "|" + Math.round(v.duration || 0);
    if (song !== barSong) { barSong = song; barKey = ""; barN = 0; vcrop = null; }
    let d;
    try { bctx.drawImage(v, 0, 0, 96, 54); d = bctx.getImageData(0, 0, 96, 54).data; }
    catch (e) { barBlocked = true; vcrop = null; console.warn("[YTM all-in-one] black bar detection unavailable:", e); return; }
    const Wp = 96, Hp = 54;
    const dark = (x, y) => { const i = (y * Wp + x) * 4; return 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] < BAR_LUMA; };
    const rowBar = (y) => { let n = 0; for (let x = 0; x < Wp; x++) if (dark(x, y)) n++; return n >= Wp * BAR_SHARE; };
    let t = 0, b = 0;
    while (t < Hp && rowBar(t)) t++;
    if (t >= Hp) return;                                              // an all-black frame (fade in / out): learn nothing from it
    while (b < Hp - t && rowBar(Hp - 1 - b)) b++;
    const colBar = (x) => { let n = 0; for (let y = t; y < Hp - b; y++) if (dark(x, y)) n++; return n >= (Hp - t - b) * BAR_SHARE; };
    let l = 0, r = 0;
    while (l < Wp && colBar(l)) l++;
    if (l >= Wp) return;
    while (r < Wp - l && colBar(Wp - 1 - r)) r++;
    if (t < 2) t = 0;                                                 // thin lines are not bars
    if (b < 2) b = 0;
    if (l < 3) l = 0;
    if (r < 3) r = 0;
    if ((Hp - t - b) * (Wp - l - r) < Hp * Wp * 0.3) return;          // that would cut away too much: not trusted
    const key = t + "," + b + "," + l + "," + r;
    if (key === barKey) barN++; else { barKey = key; barN = 1; }
    if (barN >= 3) {                                                  // the same result three times in a row (about 1.5 s)
      const nv = t || b || l || r ? { t: t / Hp, b: b / Hp, l: l / Wp, r: r / Wp } : null;
      const same = (!nv && !vcrop) || (nv && vcrop && Math.abs(nv.t - vcrop.t) + Math.abs(nv.b - vcrop.b) + Math.abs(nv.l - vcrop.l) + Math.abs(nv.r - vcrop.r) < 0.02);
      if (!same) vcrop = nv;
    }
  }
  setInterval(() => { try { sampleBars(); } catch (e) {} }, 500);

  // cut the bars away on screen: the video (and the box around it) is clipped to the content, rounded like the cover
  const clipped = new Set();
  function applyBarClip() {
    const want = new Set();
    if (vcrop && bigEl && bigEl.tagName !== "IMG" && document.body.classList.contains("ytm-player-open")) {
      const cr = artRect(bigEl);
      // captions are drawn in the bars under the picture: while some are on screen only the video itself is clipped, the boxes around it are not
      const capOn = !!document.querySelector(".ytp-caption-segment, .caption-visual-line");
      for (const el of capOn ? [bigEl] : [bigEl, bigEl.closest("#song-video"), bigEl.closest("ytmusic-player")]) {
        if (!el || want.has(el)) continue;
        want.add(el);
        const er = el.getBoundingClientRect();
        const T = Math.max(0, cr.top - er.top), R = Math.max(0, er.right - cr.right), B = Math.max(0, er.bottom - cr.bottom), L = Math.max(0, cr.left - er.left);
        el.style.setProperty("clip-path", `inset(${T.toFixed(1)}px ${R.toFixed(1)}px ${B.toFixed(1)}px ${L.toFixed(1)}px round 12px)`, "important");
      }
    }
    for (const el of clipped) if (!want.has(el)) el.style.removeProperty("clip-path");
    clipped.clear();
    for (const el of want) clipped.add(el);
  }
  setInterval(() => { try { applyBarClip(); } catch (e) {} }, 250);

  setInterval(() => {
    coverEls = [...document.querySelectorAll(
      "ytmusic-two-row-item-renderer, ytmusic-carousel-shelf-renderer ytmusic-responsive-list-item-renderer"
    )].filter((el) => !el.closest("ytmusic-player-page"));
    playerEls = [...document.querySelectorAll(PLAYER_SEL)].filter(
      (el) => !(el.parentElement && el.parentElement.closest(PLAYER_SEL)));
    bigEl = findArt();
  }, 500);

  let cv = document.createElement("canvas");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:1000;";
  document.body.appendChild(cv);
  let ctx = cv.getContext("2d");
  let W, H;
  function resize() { W = cv.width = innerWidth; H = cv.height = innerHeight; }
  addEventListener("resize", resize);
  resize();
  // "heal": brand-new canvas (a fresh drawing surface, like after a refresh). Firefox can quietly drop a canvas to slow software drawing
  // after the player page is minimised / reopened, and it never goes back by itself.
  addEventListener("izu-heal", () => {
    try { const n = document.createElement("canvas"); n.style.cssText = cv.style.cssText; cv.replaceWith(n); cv = n; ctx = cv.getContext("2d"); resize(); } catch (e) {}
  });
  // lag watchdog: if the page runs below ~18 fps for 3 s in a row, heal (at most once every 20 s)
  let wdPrev = 0, wdAvg = 16, wdSlow = 0, wdLast = 0;
  document.addEventListener("visibilitychange", () => { wdPrev = 0; wdAvg = 16; wdSlow = 0; });
  function wdTick(t) {
    if (wdPrev) wdAvg += (Math.min(500, t - wdPrev) - wdAvg) * 0.05;
    wdPrev = t;
    if (document.hidden) { wdSlow = 0; return; }
    if (wdAvg <= 55) { wdSlow = 0; return; }
    if (!wdSlow) { wdSlow = t; return; }
    if (t - wdSlow > 3000 && t - wdLast > 20000) {
      wdLast = t; wdSlow = 0; wdAvg = 16;
      console.warn("[YTM all-in-one] page was running slowly: rebuilding the animation surfaces");
      dispatchEvent(new Event("izu-heal"));
    }
  }

  function palette(h) {
    // the particles of light use four colours from the song palette (h = the eased theme hue)
    return [8, 22, 36, 50].map((i) => {
      const P = palCol(i);
      const off = ((P.h - tintHue + 540) % 360) - 180;
      return [(h + off + 360) % 360, Math.max(60, P.s), Math.min(92, P.l + 22)];
    });
  }

  function makeSprites(h, k) {
    sprites = palette(h).map(([hh, s, l]) => {
      const sat = s * k;
      const lit = l + (100 - l) * (1 - k) * 0.5;
      const c = document.createElement("canvas");
      c.width = c.height = 64;
      const g = c.getContext("2d");
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0,    `hsl(${hh} ${sat}% ${lit}% / 1)`);
      grad.addColorStop(0.45, `hsl(${hh} ${sat}% ${lit}% / 0.95)`);
      grad.addColorStop(0.7,  `hsl(${hh} ${sat}% ${lit}% / 0.3)`);
      grad.addColorStop(1,    `hsl(${hh} ${sat}% ${lit}% / 0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return c;
    });
    // glow sticks: a bright capsule with a white-hot core and a coloured glow around it (48 x 144, capsule 14 wide and 100 long)
    sticks = palette(h).map(([hh, s, l]) => {
      const sat = Math.max(0, s * k), lit = Math.min(70, l);
      const c = document.createElement("canvas");
      c.width = 48; c.height = 144;
      const g = c.getContext("2d");
      const cap = (x, y, w, hgt) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hgt, w / 2); else g.rect(x, y, w, hgt); };
      g.shadowColor = `hsla(${hh}, ${sat}%, ${lit}%, 0.95)`;
      g.shadowBlur = 16;
      g.fillStyle = `hsla(${hh}, ${sat}%, ${lit}%, 0.9)`;
      cap(17, 22, 14, 100);
      g.fill();
      g.shadowBlur = 0;
      const gr = g.createLinearGradient(17, 0, 31, 0);
      gr.addColorStop(0, `hsl(${hh} ${sat}% ${lit}%)`);
      gr.addColorStop(0.5, `hsl(${hh} ${Math.round(sat * 0.35)}% 97%)`);
      gr.addColorStop(1, `hsl(${hh} ${sat}% ${lit}%)`);
      g.fillStyle = gr;
      cap(17, 22, 14, 100);
      g.fill();
      const lg = g.createLinearGradient(0, 22, 0, 122);        // a touch brighter in the middle, like a real glow stick
      lg.addColorStop(0, "rgba(255,255,255,0)");
      lg.addColorStop(0.5, "rgba(255,255,255,0.35)");
      lg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = lg;
      cap(17, 22, 14, 100);
      g.fill();
      return c;
    });
  }

  function spawn(anywhere) {
    return {
      tilt0: (Math.random() - 0.5) * 0.5,
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : H + 40,
      d: SIZE_MIN + Math.random() * SIZE_RANGE,
      vy: 14 + Math.random() * 30,
      ph: Math.random() * 6.28,
      sw: 8 + Math.random() * 20,
      tw: 0.5 + Math.random() * 1.5,
      c: Math.floor(Math.random() * 4),
    };
  }

  /* ---------- saved settings ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem("ytmAio_" + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("ytmAio_" + k, String(v)); } catch (e) {} },
  };
  let mode = store.get("mode", "on");            // "on" | "sync" | "off"
  if (!["on", "sync", "off"].includes(mode)) mode = "on";
  const styleA = { glass: 1, float: 0 };         // glass strip (home) and space effect (player page) cross-fade
  let behind = store.get("behind", "1") !== "0";
  let shape = store.get("shape", "stick") === "dot" ? "dot" : "stick";      // glow sticks (default) or round dots
  const savedCount = parseInt(store.get("count", (window.matchMedia && matchMedia("(pointer:coarse)").matches) ? 45 : COUNT), 10);
  let count = Math.max(0, Math.min(COUNT_MAX, isNaN(savedCount) ? COUNT : savedCount));
  const ps = Array.from({ length: count }, () => spawn(true));

  function setCount(n) {
    count = Math.max(0, Math.min(COUNT_MAX, n));
    store.set("count", count);
    while (ps.length < count) ps.push(spawn(true));
    if (ps.length > count) ps.length = count;
  }

  /* ---------- music sync ---------- */
  let actx = null, analyser = null, freq = null, audioFailed = false;
  let bass = 0;
  let flock = 0;
  let fFast = 0, fSlow = 0, lowAvg = 0, lowPrev = 0, upT = 0, quietFor = 0;
  let holdT = 0, holdLow = 1, liftT = 0, boost = 0, sinceBeat = 0, beatKick = 0;
  let swayPh = 0, swayAmp = 12, swayRate = 0.4, riseMul = 1, bri = 1;
  let prevFreq = null, fluxAvg = 0, swell = 0, fQuick = 0, dynS = 0, peakL = 0.1, wildOn = false, wild = 0, aboveT = 0, beatEvt = 0, lastEvt = 0, beatHit = 0;

  function initAudio() {
    if (analyser || audioFailed) return;
    const v = document.querySelector("video");
    if (!v) { audioFailed = true; return; }
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      const src = actx.createMediaElementSource(v);
      analyser = actx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.55;
      src.connect(analyser);
      analyser.connect(actx.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
    } catch (e) {
      audioFailed = true;
      analyser = null;
      console.warn("[YTM all-in-one] music sync unavailable:", e);
    }
  }

  function readBass(dt) {
    let low = 0, loud = 0, flux = 0;
    if (analyser && freq) {
      if (actx.state === "suspended") actx.resume();
      analyser.getByteFrequencyData(freq);
      let a = 0;
      for (let i = 1; i <= 4; i++) a += freq[i];
      low = a / 4 / 255;
      let b = 0;
      for (let i = 1; i <= 120; i++) b += freq[i];
      loud = b / 120 / 255;
      if (!prevFreq || prevFreq.length !== freq.length) prevFreq = new Uint8Array(freq.length);
      let f = 0;
      for (let i = 1; i <= 120; i++) { const d = freq[i] - prevFreq[i]; if (d > 0) f += d; }
      flux = f / 120 / 255;
      prevFreq.set(freq);
    }
    musicStep(dt, low, loud, flux);
  }

  function musicStep(dt, low, loud, flux) {
    upT += dt;
    fFast += (loud - fFast) * Math.min(1, dt * 3);
    if (holdT === 0) fSlow += (loud - fSlow) * Math.min(1, dt * (upT < 3 ? 0.8 : 0.25));
    const rel = fFast / (fSlow + 0.015);
    quietFor = rel < 0.55 ? quietFor + dt : 0;
    if (holdT > 0) {
      holdT += dt;
      holdLow = Math.min(holdLow, fFast);
      if (fFast > fSlow * 0.8 && fFast > holdLow * 1.5) {
        if (holdT > 0.8) { liftT = 1; boost = 1; }
        holdT = 0; quietFor = 0;
      } else if (holdT > 7) { holdT = 0; quietFor = 0; }
    } else if (upT > 4 && quietFor > 0.5 && fSlow > 0.08) {
      holdT = 0.001; holdLow = fFast;
    }
    liftT = Math.max(0, liftT - dt / 1.6);
    boost = Math.max(0, boost - dt / 9);
    lowAvg += (low - lowAvg) * Math.min(1, dt * 0.25);
    fluxAvg += (flux - fluxAvg) * Math.min(1, dt * 0.25);
    fQuick += (loud - fQuick) * Math.min(1, dt * 12);
    sinceBeat += dt;
    const lowRel = low / (lowAvg + 0.01);
    const fluxRel = flux / (fluxAvg + 0.002);
    const kick = lowRel > 1.1 && low - lowAvg > 0.006 && low > lowPrev;
    const onset = fluxRel > 1.3 && flux - fluxAvg > 0.001;
    if (holdT === 0 && (kick || onset) && sinceBeat > 0.2) {
      const hit = kick ? Math.min(1, Math.max(0.3, (lowRel - 1) / 0.5))
                       : Math.min(0.8, Math.max(0.25, (fluxRel - 1) / 2));
      beatKick = Math.max(beatKick, hit);
      beatHit = hit; beatEvt++;
      sinceBeat = 0;
    }
    lowPrev = low;
    beatKick *= Math.exp(-dt * 6);
    const q = fQuick / (fSlow + 0.015);
    peakL = Math.max(peakL * (1 - dt * 0.012), fFast, 0.08);
    const lvl = fFast / peakL;
    aboveT = lvl > 0.98 ? aboveT + dt : 0;
    wildOn = holdT === 0 && upT > 6 && (wildOn ? lvl > 0.93 : aboveT > 0.3);
    wild += ((wildOn ? 1 : 0) - wild) * Math.min(1, dt * (wildOn ? 7 : 0.7));
    swell += (Math.max(0, Math.min(1, (q - 0.9) / 0.4)) - swell) * Math.min(1, dt * 8);
    dynS += (Math.max(-0.8, Math.min(1, (q - 1) * 3)) - dynS) * Math.min(1, dt * 10);
    const bTarget = Math.min(1, Math.max(beatKick, swell * 0.7)) * SYNC_STRENGTH;
    bass += (bTarget - bass) * Math.min(1, dt * (bTarget > bass ? 14 : 5));
    const soft = rel < 0.75 && holdT === 0;
    const tAmp  = (holdT > 0 ? 5 : soft ? 10 : 14 + 10 * swell + 20 * boost) * (1 - wild) + 38 * wild;
    const tRate = (holdT > 0 ? 0.3 : soft ? 0.35 : 0.5 + 0.2 * boost) * (1 - wild) + 1.0 * wild;
    const tRise = holdT > 0 ? -0.9 : 1 + 3.5 * liftT;
    const tBri  = (holdT > 0 ? 0.65 : 1 + 0.3 * boost) + 0.2 * wild;
    const k = Math.min(1, dt * (liftT > 0 ? 4 : 1.2));
    swayAmp += (tAmp - swayAmp) * k;
    swayRate += (tRate - swayRate) * k;
    riseMul += (tRise - riseMul) * k;
    bri += (tBri - bri) * k;
    swayPh += dt * swayRate * 6.283;
  }

  /* ---------- rectangles particles must go behind (player page) ---------- */
  function playerRects() {
    const out = [];
    const onscreen = (r) => r.width > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W;
    if (bigEl) {
      const r = artRect(bigEl);
      if (onscreen(r)) out.push({ left: r.left, top: r.top, width: r.width, height: r.height, rad: 12 });
    }
    const panel = document.querySelector("ytmusic-player-page #side-panel");
    const pr = panel ? panel.getBoundingClientRect() : null;
    for (const el of playerEls) {
      const r = el.getBoundingClientRect();
      if (!onscreen(r)) continue;
      let l = r.left, t = r.top, rt = r.right, b = r.bottom;
      if (pr && pr.width > 0) {
        l = Math.max(l, pr.left); t = Math.max(t, pr.top);
        rt = Math.min(rt, pr.right); b = Math.min(b, pr.bottom);
      }
      if (rt - l <= 0 || b - t <= 0) continue;
      out.push({ left: l, top: t, width: rt - l, height: b - t, rad: 8 });
    }
    return out;
  }

  /* ---------- the buttons ---------- */
  const uiCss = document.createElement("style");
  uiCss.textContent = `
#ytm-ptl-ui { position: fixed; top: 12px; right: 16px; z-index: 1100; display: flex; align-items: center; gap: 2px;
  padding: 3px 5px; border-radius: 999px; background: rgba(0,0,0,.35); backdrop-filter: blur(6px);
  color: #fff; font: 500 12px/1 Roboto, Arial, sans-serif; opacity: .35; transition: opacity 150ms ease; user-select: none; }
#ytm-ptl-ui:hover { opacity: 1; }
#ytm-ptl-ui button { all: unset; cursor: pointer; min-width: 22px; height: 22px; line-height: 22px; text-align: center;
  border-radius: 11px; padding: 0 7px; box-sizing: border-box; }
#ytm-ptl-ui button:hover { background: rgba(255,255,255,.2); }
#ytm-ptl-ui .sep { width: 1px; height: 14px; background: rgba(255,255,255,.3); margin: 0 3px; }
#ytm-ptl-count { min-width: 28px; text-align: center; opacity: .85; }
html[data-izu-gem] #izu-oldai { display: none !important; }   /* the helper's indicator replaces the little "AI" pill */
body.ytm-reveal #ytm-ptl-ui { display: none; }
html:not([data-izu-ctl]) body.ytm-player-open #ytm-ptl-ui { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }   /* on the player page the bar is shown by the gear in the indicator */`;
  document.head.appendChild(uiCss);

  // Built with createElement (no innerHTML): YouTube Music blocks innerHTML strings (Trusted Types)
  const ui = document.createElement("div");
  ui.id = "ytm-ptl-ui";
  const mk = (tag, id, text, title) => {
    const e = document.createElement(tag);
    if (id) e.id = id;
    if (text) e.textContent = text;
    if (title) e.title = title;
    return e;
  };
  const modeBtn = mk("button", "ytm-ptl-mode");
  const sep = mk("span"); sep.className = "sep";
  const minusBtn = mk("button", "ytm-ptl-minus", "\u2212", "Fewer particles");
  const countLbl = mk("span", "ytm-ptl-count");
  const plusBtn = mk("button", "ytm-ptl-plus", "+", "More particles");
  const sep2 = mk("span"); sep2.className = "sep";
  const layerBtn = mk("button", "ytm-ptl-layer");
  const sep3 = mk("span"); sep3.className = "sep";
  const shapeBtn = mk("button", "ytm-ptl-shape");
  const sep4 = mk("span"); sep4.className = "sep";
  const fsBtn = mk("button", "ytm-ptl-fs", "\u26F6", "Full screen (Esc to leave)");
  ui.append(modeBtn, sep, minusBtn, countLbl, plusBtn, sep2, layerBtn, sep3, shapeBtn, sep4, fsBtn);
  document.body.appendChild(ui);

  const MODE_TEXT = { on: "\u2726 On", sync: "\u266A Sync", off: "\u2726 Off" };
  const MODE_TIP = {
    on: "Particles on. Click: sync to the music",
    sync: "Particles move to the music. Click: turn off",
    off: "Particles off. Click: turn on",
  };
  function refreshUi() {
    modeBtn.textContent = MODE_TEXT[mode];
    modeBtn.title = MODE_TIP[mode];
    countLbl.textContent = count;
    shapeBtn.textContent = shape === "stick" ? "\u2503 Sticks" : "\u25CF Dots";
    shapeBtn.title = shape === "stick" ? "Particles are glow sticks. Click: round dots" : "Particles are round dots. Click: glow sticks";
    layerBtn.textContent = behind ? "\u25A3 Behind" : "\u25B2 Above";
    layerBtn.title = behind ? "Particles are behind the covers. Click: bring them above" : "Particles are above the covers. Click: put them behind";
  }
  modeBtn.addEventListener("click", () => {
    let next = mode === "on" ? "sync" : mode === "sync" ? "off" : "on";
    if (next === "sync") {
      initAudio();
      if (!analyser) {
        next = "off";
        modeBtn.title = "Music sync is not available here";
      } else if (actx.state === "suspended") actx.resume();
    }
    mode = next;
    store.set("mode", mode);
    refreshUi();
  });
  minusBtn.addEventListener("click", () => { setCount(count - COUNT_STEP); refreshUi(); });
  plusBtn.addEventListener("click", () => { setCount(count + COUNT_STEP); refreshUi(); });
  shapeBtn.addEventListener("click", () => { shape = shape === "stick" ? "dot" : "stick"; store.set("shape", shape); refreshUi(); });
  layerBtn.addEventListener("click", () => { behind = !behind; store.set("behind", behind ? "1" : "0"); refreshUi(); });
  fsBtn.addEventListener("click", () => {
    try {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      const mp = document.getElementById("movie_player");
      if (mp && typeof mp.toggleFullscreen === "function") { mp.toggleFullscreen(); return; }
      const el = document.querySelector("ytmusic-player") || document.documentElement;
      el.requestFullscreen();
    } catch (e) {}
  });
  if (mode === "sync") mode = "on";
  refreshUi();

  let last = performance.now();
  function frame(t) {
    wdTick(t);
    if (t - last < 1000 / PARTICLE_FPS - 4) { requestAnimationFrame(frame); return; }     // frame-rate cap: skip this refresh
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const ease = Math.min(1, dt * 2);
    show += (showTarget - show) * Math.min(1, dt * 2.5);
    energy += (energyTarget - energy) * Math.min(1, dt * 1.5);
    const diff = ((targetHue - hue + 540) % 360) - 180;
    hue = (hue + diff * ease + 360) % 360;
    satNow += (targetSat - satNow) * ease;
    if (satNow < 0.1) hue = targetHue;
    const hueMoved = Math.abs(((hue - spriteHue + 540) % 360) - 180) > 1;
    if (!sprites.length || hueMoved || Math.abs(satNow - spriteSat) > 0.02) {
      makeSprites(hue, satNow);
      spriteHue = hue;
      spriteSat = satNow;
    }
    if (mode === "sync" && energy > 0.05) readBass(dt);
    else bass += (0 - bass) * Math.min(1, dt * 4);
    const pulse = mode === "sync" ? bass * energy : 0;
    const dyn = mode === "sync" ? dynS * energy : 0;
    const sizeMul = 1 + (pulse * 0.7 + dyn * 0.45) * wild;
    const speed = (IDLE_SPEED + (1 - IDLE_SPEED) * energy) * (1 + flock * (riseMul - 1));
    const sway = IDLE_SWAY + (1 - IDLE_SWAY) * energy;
    flock += ((mode === "sync" ? energy : 0) - flock) * Math.min(1, dt * 2);
    const level = (IDLE_ALPHA + (1 - IDLE_ALPHA) * energy) * show * (mode === "sync" ? Math.max(0.15, (0.8 + 0.35 * pulse + 0.25 * dyn) * wild + (0.5 + 0.7 * pulse + 0.45 * dyn) * (1 - wild)) * (1 + flock * (bri - 1)) : 1);

    ctx.clearRect(0, 0, W, H);
    if (level > 0.01) {
      let jumpNow = false;
      if (beatEvt !== lastEvt) { lastEvt = beatEvt; jumpNow = wild > 0.12 && flock > 0.5; }
      for (let pi = 0; pi < ps.length; pi++) {
        const p = ps[pi];
        // glow sticks come in PAIRS, like one person holding two: every second stick follows the one before it
        const lead = shape === "stick" && STICK_PAIRS && (pi & 1) ? ps[pi - 1] : null;
        if (lead) {
          if (p.gap === undefined) { p.gap = STICK_PAIR_GAP * (0.8 + Math.random() * 0.5); p.dyo = (Math.random() - 0.5) * 14; p.phoff = 0.8 + Math.random() * 1.6; }
          lead.tilt0 = -Math.abs(lead.tilt0 || 0.15);                 // the two sticks lean slightly apart, like two raised hands
          p.tilt0 = Math.abs(lead.tilt0);
          p.x = lead.x + p.gap; p.y = lead.y + p.dyo; p.vy = lead.vy; p.d = lead.d * 0.94; p.c = lead.c;
          p.sw = lead.sw; p.tw = lead.tw; p.ph = lead.ph + p.phoff;   // same drift as the first stick, but the hand waves a little differently
          p.jy = lead.jy || 0; p.jv = lead.jv || 0; p.fadeIn = lead.fadeIn;
        }
        if (p.jy === undefined) { p.jy = 0; p.jv = 0; }
        if (!lead && jumpNow && p.jy > -8) p.jv = -(200 + Math.random() * 180) * (0.6 + 0.4 * beatHit) * (0.35 + 0.65 * wild);
        if (!lead && (p.jy !== 0 || p.jv !== 0)) {
          p.jv += 900 * dt;
          p.jy += p.jv * dt;
          if (p.jy >= 0) { p.jy = 0; p.jv = 0; }
        }
        if (!lead) { p.y -= p.vy * dt * speed; p.ph += dt * p.tw * sway; }
        // Smooth wrap: when a particle exits past the top or bottom edge, recycle it with a fresh fade-in
        // instead of popping straight back into view at full opacity.
        if (lead) { /* the follower moves with its pair */ }
        else if (p.y < -50) {
          Object.assign(p, spawn(false));
          p.fadeIn = 0;
        } else if (p.y > H + 60) {
          p.y = -40;
          p.x = Math.random() * W;
          p.fadeIn = 0;
        }
        if (!lead && p.fadeIn !== undefined && p.fadeIn < 1) {
          p.fadeIn = Math.min(1, p.fadeIn + dt * 2.2);
        }
        const cph = (p.x / W) * 2.2;
        const sx = Math.sin(swayPh + cph) * swayAmp;
        const sy = Math.sin(swayPh * 0.5 + cph) * swayAmp * 0.3 - bass * 3;
        p.rx = p.x + Math.sin(p.ph) * p.sw * (1 - 0.7 * flock) + sx * flock;
        p.ry = p.y + (sy * (1 - wild) + p.jy) * flock;
        p.ra = (0.7 + 0.3 * Math.sin(p.ph * 1.7 + p.x)) * (p.fadeIn === undefined ? 1 : p.fadeIn);
        if (lead) p.ra = lead.ra;                                   // both sticks of a pair glow equally bright
        // glow stick angle: every stick waves on its own; with the music the whole crowd waves together and kicks with the beat
        const own = Math.sin(p.ph * 0.9) * STICK_SWAY;
        const crowd = Math.sin(swayPh * 1.4 + cph * 1.5) * (0.4 + 0.35 * wild);
        p.rang = (p.tilt0 || 0) * (1 - 0.6 * flock) + own * (1 - 0.7 * flock) + crowd * flock + bass * 0.25 * ((p.tilt0 || 0) >= 0 ? 1 : -1) * flock;
      }
      const drawAll = (mul) => {
        for (const p of ps) {
          const d = p.d * sizeMul;
          ctx.globalAlpha = Math.min(1, p.ra * level * mul);
          if (shape === "stick" && sticks.length) {
            const k = Math.max(2.5, d * STICK_WIDTH) / 14 * (STICK_LEN / 3.2);
            ctx.save();
            ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 1.7);          // sticks glow brighter than dots
            ctx.translate(p.rx, p.ry);
            ctx.rotate(p.rang || 0);
            ctx.drawImage(sticks[p.c], -24 * k, -(22 + 100 * 0.75) * k, 48 * k, 144 * k * 1);   // held at the bottom, the tip waves
            ctx.restore();
          } else ctx.drawImage(sprites[p.c], p.rx - d / 2, p.ry - d / 2, d, d);
        }
      };
      const rects = [];
      if (behind && IDLE_BEHIND_COVERS && energy < 0.99) {
        for (const el of coverEls) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.bottom > 0 && r.top < H && r.right > 0 && r.left < W)
            rects.push({ left: r.left, top: r.top, width: r.width, height: r.height, rad: 12 });
        }
      }
      const solid = behind ? playerRects() : [];
      const addRects = (list) => {
        for (const r of list) {
          if (ctx.roundRect) ctx.roundRect(r.left, r.top, r.width, r.height, r.rad);
          else ctx.rect(r.left, r.top, r.width, r.height);
        }
      };
      ctx.globalCompositeOperation = "lighter";
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      addRects(rects);
      addRects(solid);
      ctx.clip("evenodd");
      drawAll(1);
      ctx.restore();
      if (rects.length && energy > 0.02) {
        ctx.save();
        ctx.beginPath();
        addRects(rects);
        ctx.clip();
        drawAll(energy);
        ctx.restore();
      }
    }
    const VL = window.__izuVial;                       // the galaxy bar is solid glass: light rays and sticks pass behind it
    if (VL && VL.pieces && VL.a > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0,0,0,${Math.min(1, VL.a * 1.4)})`;
      ctx.beginPath();
      for (const q of VL.pieces) if (window.__izuVialPath) window.__izuVialPath(ctx, q, -1);
      ctx.fill();
      ctx.restore();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  function parseRgb(str) {
    const m = str && str.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const n = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    const a = n.length > 3 ? n[3] : 1;
    return a < 0.5 ? null : { r: n[0], g: n[1], b: n[2] };
  }

  function bgColour() {
    const sels = ["ytmusic-app-layout", "ytmusic-player-page", "#player-page", "ytmusic-app", "body", "html"];
    for (const s of sels) {
      const e = document.querySelector(s);
      if (!e) continue;
      const c = parseRgb(getComputedStyle(e).backgroundColor);
      if (c) return c;
    }
    for (const e of document.elementsFromPoint(innerWidth * 0.55, innerHeight * 0.5)) {
      const c = parseRgb(getComputedStyle(e).backgroundColor);
      if (c) return c;
    }
    return null;
  }

  function toHS(c) {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2, d = max - min;
    if (d < 0.01) return { h: targetHue, s: 0 };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s };
  }

  function pageAllowed() {
    if (!HOME_AND_PLAYER_ONLY) return true;
    return location.pathname === "/" || location.pathname.startsWith("/watch");
  }

  setInterval(() => {
    const v = document.querySelector("video");
    const playing = !!(v && !v.paused && !v.ended && v.readyState > 2);
    energyTarget = playing ? 1 : 0;
    const c = bgColour();
    let { h, s } = c ? toHS(c) : { h: targetHue, s: 0 };
    const M = window.__izuMain;                                   // main colour of the song's cover / video (set by Part 2): mostly white = grey, no colour
    const hasTrack = !!(v && isFinite(v.duration) && v.duration > 0);
    if (M && hasTrack) { h = M.h; s = M.amt * COLOR_FULL; }
    tintTargetHue = h; tintTargetAmt = ((M && hasTrack) ? M.amt : (c ? Math.min(1, s / COLOR_FULL) : 0)) * (1 - blackTarget);   // onyx: everything goes white / grey
    if (!playing && s < COLOR_FULL && !(M && hasTrack)) {
      targetHue = IDLE_HUE;
      targetSat = 1;
    } else {
      targetHue = h;
      targetSat = Math.min(1, s / COLOR_FULL) * (1 - blackTarget);
    }
    showTarget = FX.particles && mode !== "off" && pageAllowed() && (playing || IDLE_PARTICLES) ? 1 : 0;
  }, 300);

  /* ================= ALIGN TITLES + CHIPS TO THE GRID ================= */
  const ALIGN_TITLES = true;
  const inPlayer = (el) => !!el.closest("ytmusic-player-page");

  function firstTextLeft(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      const b = r.getBoundingClientRect();
      if (b.width > 0) return b.left;
    }
    return null;
  }

  function shiftTo(el, targetLeft, textLeft) {
    const tx = parseFloat(el.dataset.ytmTx || "0");
    const natural = textLeft - tx;
    const next = document.body.classList.contains("ytm-reveal") ? 0 : targetLeft - natural;
    if (Math.abs(next - tx) < 0.5) return;
    el.dataset.ytmTx = String(next);
    el.style.transform = next ? `translateX(${next}px)` : "";
  }

  function cardLeft(scope) {
    const c = (scope || document).querySelector(
      "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer");
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return r.width > 0 ? r.left : null;
  }

  function alignAll() {
    if (!ALIGN_TITLES) return;
    const shelves = [...document.querySelectorAll("ytmusic-carousel-shelf-renderer")].filter((s) => !inPlayer(s));
    let globalLeft = null;
    for (const s of shelves) {
      globalLeft = cardLeft(s);
      if (globalLeft != null) break;
    }
    if (globalLeft == null) return;
    document.querySelectorAll("ytmusic-carousel-shelf-basic-header-renderer").forEach((hd) => {
      if (inPlayer(hd)) return;
      const shelf = hd.closest("ytmusic-carousel-shelf-renderer");
      const target = cardLeft(shelf) ?? globalLeft;
      const tl = firstTextLeft(hd);
      if (tl != null) shiftTo(hd, target, tl);
    });
    const chips = [...document.querySelectorAll("ytmusic-chip-cloud-renderer")].find((c) => !inPlayer(c));
    if (chips && !chips.classList.contains("ytm-pinned")) {
      const first = chips.querySelector("ytmusic-chip-cloud-chip-renderer");
      if (first) shiftTo(chips, globalLeft, first.getBoundingClientRect().left);
    }
  }
  setInterval(alignAll, 400);
  addEventListener("resize", () => setTimeout(alignAll, 100));

  /* ================= HOME: MOOD CHIPS PINNED INTO THE TOP RIBBON ================= */
  // The chips (Energise, Relax, Work out ...) sit in the top bar right of the search icon, so they stay clickable while you scroll.
  const CHIP_PROPS = ["position", "left", "top", "right", "margin", "padding", "width", "max-width", "height", "transform", "z-index", "background", "overflow"];
  const CHIP_NUDGE = 0;                 // move the chips up (negative) or down (positive) by this many px if they are not exactly on the icon line
  const CHIP_RIGHT_SPACE = 250;          // keep this much room on the right for the particle buttons (px)
  let chipEl = null, chipFind = 0;

  function unpinChips() {
    if (!chipEl) return;
    for (const k of CHIP_PROPS) chipEl.style.removeProperty(k);
    chipEl.classList.remove("ytm-pinned");
    delete chipEl.dataset.ytmTx;         // lets the grid alignment measure it fresh again
    chipEl = null;
  }

  function pinChips(nowMs) {
    const home = location.pathname === "/" || location.pathname === "";
    if (!home) { unpinChips(); return; }
    if (!chipEl || !chipEl.isConnected || nowMs - chipFind > 400) {
      chipFind = nowMs;
      const found = [...document.querySelectorAll("ytmusic-chip-cloud-renderer")].find((c) => !inPlayer(c)) || null;
      if (found !== chipEl) unpinChips();
      chipEl = found;
    }
    if (!chipEl) return;
    const sb = document.querySelector("ytmusic-nav-bar ytmusic-search-box") || document.querySelector("ytmusic-search-box");
    const chip = chipEl.querySelector("ytmusic-chip-cloud-chip-renderer");
    if (!sb || !chip) return;
    const sr = sb.getBoundingClientRect(), cr = chip.getBoundingClientRect();
    if (sr.width <= 0 || cr.width <= 0) return;
    const wantL = Math.round(sr.left + Math.min(sr.width, 44) + 14);
    // vertical centre of the top ribbon, taken from the hamburger button (always on the same line as the magnifying glass).
    // The search box element is taller than its icon, so it is NOT used for this.
    let ir = null;
    for (const q of ["ytmusic-nav-bar #guide-button", "ytmusic-nav-bar #left-content", "ytmusic-nav-bar"]) {
      const e = document.querySelector(q);
      const r = e ? e.getBoundingClientRect() : null;
      if (r && r.height > 8) { ir = r; break; }
    }
    if (!ir) ir = sr;
    const wantCy = ir.top + ir.height / 2 + CHIP_NUDGE;
    if (!chipEl.classList.contains("ytm-pinned")) {
      chipEl.classList.add("ytm-pinned");
      delete chipEl.dataset.ytmTx;
      const o = {
        position: "fixed", right: "auto", margin: "0", padding: "0", height: "auto", transform: "none", "z-index": "1050",
        background: "transparent", overflow: "visible", left: wantL + "px", top: Math.round(wantCy - 16) + "px",
      };
      for (const k in o) chipEl.style.setProperty(k, o[k], "important");
    }
    const w = Math.max(160, innerWidth - wantL - CHIP_RIGHT_SPACE);
    chipEl.style.setProperty("width", w + "px", "important");
    chipEl.style.setProperty("max-width", w + "px", "important");
    // measure where the first chip really landed and correct (also covers a transformed ancestor)
    const er = chipEl.getBoundingClientRect();
    const curL = parseFloat(chipEl.style.left) || 0, curT = parseFloat(chipEl.style.top) || 0;
    const dx = wantL - er.left, dy = wantCy - (cr.top + cr.height / 2);
    if (Math.abs(dx) > 0.5) chipEl.style.setProperty("left", (curL + dx) + "px", "important");
    if (Math.abs(dy) > 0.5) chipEl.style.setProperty("top", (curT + dy) + "px", "important");
  }
  let chipPrev = 0;
  (function chipLoop(t) { if (t - chipPrev >= 80) { chipPrev = t; try { pinChips(t); } catch (e) {} } requestAnimationFrame(chipLoop); })(0);

  /* ================= "IZU" AFTER THE MUSIC LOGO ================= */
  const izu = document.createElement("div");
  izu.id = "ytm-izu";
  izu.textContent = "IZU";
  izu.style.cssText = "position:fixed;z-index:1050;pointer-events:none;display:none;color:#fff;font:700 21px/24px 'YouTube Sans',Roboto,Arial,sans-serif;letter-spacing:-.2px;white-space:nowrap;";
  document.body.appendChild(izu);
  setInterval(() => {
    const logo = document.querySelector("ytmusic-nav-bar ytmusic-logo");
    const r = logo ? logo.getBoundingClientRect() : null;
    if (!r || r.width < 20 || r.height < 10) { izu.style.display = "none"; return; }
    izu.style.display = "block";
    izu.style.left = Math.round(r.right + 4) + "px";
    izu.style.top = Math.round(r.top + r.height / 2 - 12) + "px";
  }, 150);

  /* ================= GLASS STRIP (home) + FLOAT SPACE (player page) ================= */
  //   home/search : a slim vertical glass CYLINDER at the left edge (a barber pole of triangles, click a triangle to shatter it)
  //   player page : Float: the player drifts through space (stars, floating crystals, an orbit around the cover)
  const DPR = Math.min(GLASS_DPR_MAX, window.devicePixelRatio || 1);
  let glassCv = document.createElement("canvas");
  glassCv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:900;";
  document.body.appendChild(glassCv);
  let gctx = glassCv.getContext("2d");

  function glassResize() {
    glassCv.width = Math.round(innerWidth * DPR);
    glassCv.height = Math.round(innerHeight * DPR);
  }
  addEventListener("resize", glassResize);
  glassResize();
  addEventListener("izu-heal", () => {
    try {
      const n = document.createElement("canvas"); n.style.cssText = glassCv.style.cssText; glassCv.replaceWith(n); glassCv = n; gctx = glassCv.getContext("2d"); glassResize();
      maskCv = document.createElement("canvas"); mctx = maskCv.getContext("2d"); maskKey = "";
    } catch (e) {}
  });

  const newRegion = () => ({ x: 0, y: 0, w: 0, h: 0, on: false, a: 0, shards: [], lastClick: 0, broken: false, pieces: [], genPieces: [], pendPieces: [], edges: [], sparks: [], motes: [] });
  const regions = { glass: newRegion() };
  const ghosts = [];
  const SWEEP = { glass: 0 };
  let fadeTarget = {};
  const fadeCur = {};
  const mouse = { x: -999, y: -999 };
  let ripples = [];
  let gk = 1;
  let playerIsOpen = false;                  // the full player page is open (Float space is shown)
  const drag = { on: false };                // the shape you are holding right now

  // colour -> black switch: 0 = full theme colour (start), 1 = black (after a crystal was shattered)
  let blackK = 0, blackTarget = 0;
  let onyxPending = false;                   // the bar was shattered: the liquid is onyx until the end of this song, then it forms a permanent onyx crystal
  const mN = (a, b, k) => a + (b - a) * k;

  // PALETTE: CRYSTAL_COLOURS colours made from the song's theme colour (tintHue / tintAmt, which follow the song).
  // Index 0 .. N-1 runs from (theme - PAL_SPREAD) to (theme + PAL_SPREAD); 8 saturation / lightness looks keep neighbours different.
  // The glass liquid, the progress bar, the liquid inside the crystals, the particles and the painted crystals all read from it.
  const PAL_LOOKS = [[90, 62], [70, 76], [96, 50], [60, 84], [85, 40], [100, 58], [75, 66], [55, 56]];
  let palKey = null, palSlots = null;
  function coverPal() {
    const M = window.__izuMain;
    return M && M.pal && M.pal.length ? M.pal : null;
  }
  // the 64 crystal colours: spread over the cover's own palette colours (the biggest colour gets the most), each with a little variation
  function palCol(i) {
    const N = Math.max(1, CRYSTAL_COLOURS);
    i = ((Math.round(i) % N) + N) % N;
    const P = coverPal();
    if (P) {
      if (palKey !== P) {
        palKey = P;
        const tot = P.reduce((t, c) => t + c.w, 0) || 1, slots = [];
        P.forEach((c, k) => { const n = Math.max(1, Math.round((c.w / tot) * N)); for (let q = 0; q < n; q++) slots.push(k); });
        palSlots = slots;
      }
      const c = P[palSlots[(i * 7) % palSlots.length]];            // *7 shuffles the order, so neighbours differ
      const j1 = ((i * 37) % 21) - 10, j2 = ((i * 53) % 15) - 7;
      return { h: (c.h + j1 + 360) % 360, s: Math.max(20, c.s) * tintAmt, l: Math.max(34, Math.min(84, c.l + j2)) };
    }
    const u = N > 1 ? i / (N - 1) : 0.5;
    const lk = PAL_LOOKS[(i * 3 + ((i / 8) | 0)) % PAL_LOOKS.length];
    return { h: (tintHue + (u * 2 - 1) * PAL_SPREAD + 360) % 360, s: lk[0] * tintAmt, l: lk[1] };
  }
  // the liquid / progress bar colours: a gradient through the cover's main colours (second colour -> main colour -> third colour), eased between songs
  const liqHues = [250, 250, 250];
  const palB = (b) => {
    if (!coverPal()) return palCol(((Math.max(-1, Math.min(1, (b - 250) / 110)) + 1) / 2) * (CRYSTAL_COLOURS - 1)).h;
    const u = Math.max(0, Math.min(1, (b - 190) / 150));
    return u < 0.5 ? mixHue(liqHues[0], liqHues[1], u * 2) : mixHue(liqHues[1], liqHues[2], (u - 0.5) * 2);
  };
  const shuffledDeck = () => {
    const d = Array.from({ length: Math.max(1, CRYSTAL_COLOURS) }, (_, i) => i);
    for (let i = d.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  };

  const moteCv = document.createElement("canvas");
  moteCv.width = moteCv.height = 32;
  {
    const g = moteCv.getContext("2d");
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, "rgba(240,244,255,1)");
    gr.addColorStop(0.3, "rgba(185,205,255,0.55)");
    gr.addColorStop(1, "rgba(150,170,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
  }

  const polyArea = (pts) => {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) / 2;
  };
  const centroid = (pts) => {
    let x = 0, y = 0;
    for (const p of pts) { x += p[0]; y += p[1]; }
    return [x / pts.length, y / pts.length];
  };
  const extent = (pts) => Math.max(...pts.map((p) => Math.hypot(p[0], p[1])));
  // where a triangle is on screen right now (cx / cy are set every frame by placeFacet: cylinder + pole position)
  const gworld = (reg, sh) => [reg.x + (sh.cx || 0) + sh.ox, reg.y + (sh.cy || 0) + sh.oy];
  const fairyHue = (x, y) =>
    (240 + 38 * Math.sin(x * 0.004 + y * 0.006) + 22 * Math.sin(y * 0.011 - x * 0.003) + 720) % 360;

  /* ---------- the glass cylinder ----------
     The triangles live on a TORUS: COLS triangles around the cylinder, `rows` rows along the pole.
     Every triangle owns one fixed slot (tx around, ty along). Each frame the slots are turned around the cylinder
     (x = sin of the angle, width shrinks with cos = real foreshortening) and slid up the pole.
     Triangles only wrap round the BACK of the cylinder (x) and outside the strip (y), so nothing ever teleports,
     and the front is always one solid mass of triangles with no gaps. */
  let CELL = 28;                             // triangle width (px): set from the bar's width every time the glass is built
  let RH = CELL * 0.8660254;                 // triangle height (px)
  const COLS = 6;                            // triangles around the cylinder
  const TAU = 6.2831853;

  // each song turns ONE triangle into its colour. The mosaic is remembered (also after a reload)
  const mosaic = (() => {
    try { const o = JSON.parse(store.get("mosaic", "{}")); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
  })();
  const mosaicSave = () => store.set("mosaic", JSON.stringify(mosaic));
  if (!KEEP_OLD_MOSAIC && store.get("mosaicV", "") !== "4") {       // one-time clean start: older versions saved rainbow colours
    for (const k in mosaic) delete mosaic[k];
    mosaicSave();
    store.set("mosaicV", "4");
  }

  function makeFacet(pts, hue, seed, up) {
    const cut = (up ? 1.12 : 0.86) + 0.08 * Math.sin(seed * 9);
    return {
      pal: 0, tx: 0, ty: 0, cx: 0, cy: 0, depth: 1, sc: 1,
      ox: 0, oy: 0, vx: 0, vy: 0, ang: 0, spin: 0, tilt: 0,
      pts, ext: extent(pts), hue, seed, up, cut, a: 1, dying: false,
      key: null, pk: 0, pH: 250, pS: 75, pL: 56, tk: 1, nH: 0, nS: 0, nL: 0, order: 0, pgrow: false,
    };
  }

  // position of one triangle for time t (seconds). Pure function of its slot, so it is perfectly smooth.
  function placeFacet(reg, sh, t) {
    let a = (sh.tx / reg.Pw) * TAU + t * GLASS_SPIN;
    a = (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI;       // -PI .. PI, 0 = middle of the front
    const c = Math.cos(a);
    sh.depth = c;                                             // 1 = front centre, 0 = edge, <0 = behind
    sh.cx = reg.w / 2 + (reg.w / 2) * Math.sin(a);
    sh.sc = Math.max(0.001, c) * (reg.w * Math.PI) / reg.Pw;
    const yy = (((sh.ty - t * GLASS_RISE) % reg.Ph) + reg.Ph) % reg.Ph;
    sh.cy = yy - reg.m;
  }

  function genGlass(reg, pieces, fresh) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pieces) {
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x + p.w); y1 = Math.max(y1, p.y + p.h);
    }
    reg.x = x0; reg.y = y0; reg.w = x1 - x0; reg.h = y1 - y0;
    reg.pieces = pieces.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h, bleed: !!p.bleed }));
    reg.genPieces = pieces.map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h, bleed: !!p.bleed }));
    reg.edges = []; reg.sparks = []; reg.motes = []; reg.broken = false; reg.verts = [];
    if (pieces.some((p) => p.bleed)) return [];   // player page: no glass sheet, only the Float space effect

    CELL = (reg.w * Math.PI) / COLS;                           // triangles stay equilateral however wide the bar is
    RH = CELL * 0.8660254;
    reg.m = RH * 1.5;                                          // margin above and below the strip where triangles wrap round unseen
    const rows = 2 * Math.ceil((reg.h + 2 * reg.m) / (2 * RH)); // even, so the lattice repeats exactly
    reg.rows = rows;
    reg.Ph = rows * RH;
    reg.Pw = COLS * CELL;
    const out = [];
    const vmap = new Map();                                    // lattice corner -> the triangles that touch it
    let deck = shuffledDeck(), di = 0;                         // every crystal draws its colour from a shuffled deck, so all palette colours show up
    const nextPal = () => { if (di >= deck.length) { deck = shuffledDeck(); di = 0; } return deck[di++]; };
    const add = (r, k, tri, abs, cx, cy, up) => {
      const sh = makeFacet(abs.map((q) => [q[0] - cx, q[1] - cy]), fairyHue(cx, cy), cx * 0.006 + cy * 0.01, up);
      sh.pal = nextPal();
      for (const q of abs) {
        const gx = Math.round(q[0] / (CELL / 2)), gy = Math.round(q[1] / RH);
        const id = (((gx % (2 * COLS)) + 2 * COLS) % (2 * COLS)) + "," + (((gy % rows) + rows) % rows);
        let v = vmap.get(id);
        if (!v) vmap.set(id, (v = { x: gx * CELL / 2, y: gy * RH, tris: [], age: -1, nt: Math.random() * SPARKLE_GAP_MAX, dur: 2, sz: 1 }));
        v.tris.push(sh);
      }
      sh.tx = ((cx % reg.Pw) + reg.Pw) % reg.Pw;
      sh.ty = cy;
      sh.key = r + "," + k + "," + tri;
      const m = mosaic[sh.key];
      if (m) { sh.pk = 1; sh.pH = m[0]; sh.pS = m[1]; sh.pL = m[2]; sh.order = m[3] || 0; sh.onyx = m[4] === 1; }
      placeFacet(reg, sh, 0);
      out.push(sh);
    };
    for (let r = 0; r < rows; r++) {
      const odd = r & 1, yy = r * RH;
      for (let k = 0; k < COLS; k++) {
        const xo = k * CELL + (odd ? CELL / 2 : 0);
        // pointing down
        add(r, k, 0, [[xo, yy], [xo + CELL, yy], [xo + CELL / 2, yy + RH]], xo + CELL / 2, yy + RH / 3, false);
        // pointing up
        const xa = xo + (odd ? 0 : CELL);
        add(r, k, 1, [[xa - CELL / 2, yy + RH], [xa + CELL / 2, yy + RH], [xa, yy]], xa, yy + (2 * RH) / 3, true);
      }
    }
    reg.verts = [...vmap.values()].filter((v) => v.tris.length === 6);   // only corners where 6 triangles meet
    return out;
  }

  // every coloured crystal drains back to empty glass (top first, then down the strip) and the saved mosaic is wiped
  function drainAll(reg) {
    for (const k in mosaic) if (!(mosaic[k] && mosaic[k][4] === 1)) delete mosaic[k];   // onyx crystals are permanent: they stay
    mosaicSave();
    crystalOrder = Object.values(mosaic).reduce((mx, v) => Math.max(mx, (v && v[3]) || 0), 0);
    for (const s of reg.shards) {
      if ((s.pk || 0) <= 0 || s.onyx) continue;
      s.pgrow = false; s.tk = 1; s.order = 0;
      const delay = Math.max(0, (s.cy || 0) / Math.max(1, reg.h)) * 1.2;   // the colour runs out from the top downwards
      s.drain = delay;
      // the colour leaves the crystal as a drop that falls and stains the liquid
      if (false && s.depth > 0.1 && s.cy > -10 && s.cy < reg.h + 10 && drops.length < 400) {   // (no coloured drops any more: the liquid stays pure onyx)
        const w = gworld(reg, s);
        drops.push({ x: w[0], y: w[1], vy: 10 + Math.random() * 40, hue: s.pH, sat: s.pS, r: 2.5 + Math.random() * 2.5, delay: delay + Math.random() * 0.4 });
      }
    }
  }

  // Pulling an onyx crystal out of the bar (click it, or drag it away): the only way to remove one.
  // It leaves a copy that falls away and fades, and its place in the bar becomes an empty crystal again.
  function removeOnyx(reg, sh, vx, vy) {
    const g = makeFacet(sh.pts, sh.hue, sh.seed, sh.up);
    if (Math.hypot(vx, vy) < 40) { vx = (Math.random() - 0.5) * 120; vy = 60; }
    Object.assign(g, {
      tx: sh.tx, ty: sh.ty, cx: sh.cx, cy: sh.cy, depth: sh.depth, sc: sh.sc, ox: sh.ox, oy: sh.oy, vx, vy,
      ang: sh.ang, spin: (Math.random() - 0.5) * 4, cut: sh.cut, key: null, pk: 1, tk: 1, pH: 0, pS: 0, pL: 10, onyx: true, leaving: true, la: 1, pal: sh.pal,
    });
    reg.shards.push(g);
    if (sh.key) { delete mosaic[sh.key]; mosaicSave(); }
    Object.assign(sh, { onyx: false, pk: 0, pgrow: false, tk: 1, ox: 0, oy: 0, vx: 0, vy: 0, spin: 0, ang: 0 });
    delete sh.drain;
    reg.lastClick = performance.now();
    ripples.push({ key: "glass", x: gworld(reg, g)[0], y: gworld(reg, g)[1], t: 0 });
  }

  function shatter(key, cx, cy) {
    const reg = regions[key];
    reg.lastClick = performance.now();
    let best = -1, bd = 1e9;
    reg.shards.forEach((sh, i) => {
      if (sh.dying || sh.leaving || sh.onyx || (sh.depth || 0) < 0.1) return;   // onyx crystals are not pushed by the blast
      const [wx, wy] = gworld(reg, sh);
      const d = Math.hypot(cx - wx, cy - wy);
      if (d < bd) { bd = d; best = i; }
      const f = Math.max(0, 1 - d / 130);
      if (f > 0) {
        const k = d || 1;
        sh.vx += ((wx - cx) / k) * 90 * f;
        sh.vy += ((wy - cy) / k) * 90 * f;
        sh.spin += (Math.random() - 0.5) * 3 * f;
      }
    });
    if (best >= 0 && bd < 70 && reg.shards.length < 1500) {
      const sh = reg.shards[best];
      if (polyArea(sh.pts) > GLASS_MIN_AREA) {
        const p = sh.pts;
        let parts;
        if (p.length === 4) {
          const k = Math.random() < 0.5 ? 0 : 1;
          parts = [[p[k], p[k + 1], p[k + 2]], [p[k], p[k + 2], p[(k + 3) % 4]]];
        } else {
          const i = (Math.random() * 3) | 0;
          const a = p[i], b = p[(i + 1) % 3], c = p[(i + 2) % 3];
          const m = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
          parts = [[a, b, m], [a, m, c]];
        }
        reg.shards.splice(best, 1);
        sh.gone = true;
        const cs = Math.cos(sh.ang), sn = Math.sin(sh.ang);
        for (const part of parts) {
          const cen = centroid(part);
          const lp = part.map((q) => [q[0] - cen[0], q[1] - cen[1]]);
          const rx = cen[0] * cs - cen[1] * sn, ry = cen[0] * sn + cen[1] * cs;
          const len = Math.hypot(rx, ry) || 1, sp = 35 + Math.random() * 30;
          const child = makeFacet(lp, sh.hue + (Math.random() - 0.5) * 14, sh.seed, sh.up);
          Object.assign(child, {
            tx: sh.tx, ty: sh.ty, cx: sh.cx, cy: sh.cy, depth: sh.depth, sc: sh.sc,
            ox: sh.ox + rx * sh.sc, oy: sh.oy + ry,
            vx: sh.vx + (rx / len) * sp, vy: sh.vy + (ry / len) * sp,
            ang: sh.ang, spin: sh.spin + (Math.random() - 0.5) * 2.5, tilt: sh.tilt,
            cut: Math.min(1.35, Math.max(0.65, sh.cut + (Math.random() - 0.5) * 0.3)),
            key: null, pal: sh.pal,                            // pieces are not part of the saved mosaic, but keep their colour
            pk: sh.pk, pH: sh.pH, pS: sh.pS, pL: sh.pL, tk: sh.tk, nH: sh.nH, nS: sh.nS, nL: sh.nL, order: sh.order,
          });
          reg.shards.push(child);
        }
        reg.broken = true;
        blackTarget = 1; onyxPending = true;                      // a crystal broke: the liquid turns onyx until the end of the song
        drainAll(reg);                                            // breaking a crystal empties the whole mosaic
      }
    }
    ripples.push({ key, x: cx, y: cy, t: 0 });
  }

  // ----- grab, throw and shatter -----
  // Press a shape and drag to carry it, let go while moving to throw it, or just click it to break it.
  const canHit = (e) => !(e.target && e.target.closest && e.target.closest("[role='button'], tp-yt-paper-toast, yt-notification-action-renderer, ytmusic-notification-action-renderer, ytmusic-notification-renderer, ytmusic-popup-container, tp-yt-paper-dialog, ytmusic-dialog, tp-yt-iron-dropdown, ytmusic-menu-popup-renderer, yt-button-shape, yt-button-renderer, ytmusic-button-renderer, yt-icon, button, a, input, tp-yt-paper-icon-button, yt-icon-button, tp-yt-paper-slider, ytmusic-search-box, ytmusic-menu-renderer, ytmusic-player-bar, ytmusic-player, #song-video, #ytm-np, #ytm-ptl-ui, [aria-label*='ull' i], [aria-label*='xpand' i]"))
    && !Object.values(fadeCur).some((r) => r.m > 0.3 && e.clientX >= r.l - 4 && e.clientX <= r.r + 4 && e.clientY >= r.t - 4 && e.clientY <= r.b + 4);

  function grabAt(x, y) {
    const reg = regions.glass;
    if (reg.on && reg.a > 0.3 && reg.pieces.some((p) => x >= p.x - 2 && x <= p.x + p.w + 2 && y >= p.y - 2 && y <= p.y + p.h + 2)) {
      let best = null, bd = 1e9, bw = null;
      for (const sh of reg.shards) {
        if (sh.dying || sh.leaving || (sh.depth || 0) < 0.2) continue;       // triangles round the back can't be grabbed
        const w = gworld(reg, sh), d = Math.hypot(x - w[0], y - w[1]);
        if (d < bd) { bd = d; best = sh; bw = w; }
      }
      if (best && bd < Math.max(16, best.ext * 1.15)) return { kind: "facet", obj: best, reg, dx: bw[0] - x, dy: bw[1] - y };
    }
    if (styleA.float > 0.3 && space.shards && FX.shapes) {
      let best = null, bd = 0;
      for (const s of space.shards) {
        if (s.hidden || s.life < 0.4) continue;
        const R = s.size * s.d * 0.5, d = Math.hypot(x - s.px, y - s.py);
        if (d < R * 0.95 && s.d > bd) { bd = s.d; best = s; }
      }
      if (best) return { kind: "crystal", obj: best, dx: best.px - x, dy: best.py - y };
    }
    return null;
  }

  let suppressClick = false;
  addEventListener("mousedown", (e) => {
    if (e.button !== 0 || !GLASS || !canHit(e)) return;
    const g = grabAt(e.clientX, e.clientY);
    if (!g) return;
    e.preventDefault();
    e.stopPropagation();
    const now = performance.now();
    Object.assign(drag, g, { on: true, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, lt: now, t0: now, vx: 0, vy: 0, moved: 0 });
    if (g.kind === "facet") {
      const i = g.reg.shards.indexOf(g.obj);
      if (i > 0) { g.reg.shards.splice(i, 1); g.reg.shards.unshift(g.obj); }   // the held piece is drawn on top
      g.obj.vx = g.obj.vy = 0;
    }
    document.body.style.setProperty("cursor", "grabbing", "important");
  }, true);

  addEventListener("mousemove", (e) => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (drag.on) {
      const now = performance.now(), dtm = Math.max(1, now - drag.lt) / 1000;
      drag.vx = drag.vx * 0.5 + ((e.clientX - drag.lx) / dtm) * 0.5;
      drag.vy = drag.vy * 0.5 + ((e.clientY - drag.ly) / dtm) * 0.5;
      drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = now;
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy));
    } else {
      document.body.style.cursor = GLASS && canHit(e) && grabAt(e.clientX, e.clientY) ? "grab" : "";
    }
  }, { passive: true });

  addEventListener("mouseup", (e) => {
    if (!drag.on) return;
    drag.on = false;
    document.body.style.removeProperty("cursor");
    e.stopPropagation();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 60);
    const now = performance.now();
    const idle = now - drag.lt > 90;                         // stopped moving before letting go = no throw
    const vx = idle ? 0 : drag.vx, vy = idle ? 0 : drag.vy;
    const sp = Math.hypot(vx, vy), cap = sp > 1800 ? 1800 / sp : 1;
    const click = drag.moved < 6 && now - drag.t0 < 450;
    if (drag.kind === "facet") {
      const sh = drag.obj, reg = drag.reg;
      reg.lastClick = now;
      if (sh.onyx) removeOnyx(reg, sh, vx * cap, vy * cap);
      else if (click) shatter("glass", e.clientX, e.clientY);
      else { sh.vx = vx * cap; sh.vy = vy * cap; sh.spin = (Math.random() - 0.5) * 3 + vx * cap * 0.004; reg.broken = true; }
    } else {
      const s = drag.obj;
      if (click) shatterCrystal(s);
      else { s.fx = vx * cap; s.fy = vy * cap; s.spin += vx * cap * 0.003; }
    }
  }, true);

  addEventListener("click", (e) => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);

  function playerOpen() {
    const pg = document.querySelector("ytmusic-player-page");
    if (!pg || !isShown(pg)) return false;
    const r = pg.getBoundingClientRect();
    return r.width > 120 && r.height > innerHeight * 0.35 && r.top < innerHeight * 0.45 && r.bottom > innerHeight * 0.4;
  }

  function syncPlayerClass() {
    const open = GLASS && playerOpen();
    if (open !== document.body.classList.contains("ytm-player-open")) {
      document.body.classList.toggle("ytm-player-open", open);
      if (open) document.body.classList.remove("ytm-reveal");
      else revealFromDrawer();                                                          // back from the player: the ribbon matches the sidebar again
    }
  }
  setInterval(syncPlayerClass, 150);

  function barTopY() {
    if (document.body.classList.contains("ytm-player-open")) return innerHeight - 18;   // controls now live under the cover, so the page is free to the bottom edge
    let best = Infinity;
    for (const q of ["ytmusic-player-bar", "ytmusic-player-bar #progress-bar", "ytmusic-player-bar .left-controls",
                     "ytmusic-player-bar .middle-controls", "ytmusic-player-bar .right-controls"]) {
      const e = document.querySelector(q);
      if (!e) continue;
      const r = e.getBoundingClientRect();
      if (r.height > 0 && r.top > innerHeight * 0.5) best = Math.min(best, r.top);
    }
    return isFinite(best) ? best : innerHeight - 72;
  }

  // Kills the red song-progress line for good. By name first, then by LOOK (thin + red / gradient / full-width) anywhere near the bottom:
  // YouTube paints it as a gradient and themes restyle it, so name-based hiding alone kept missing it.
  function hideProgressLine() {
    const kill = (el) => {
      if (!el || !el.style || el.dataset.ytmHid) return;
      el.style.setProperty("display", "none", "important");
      el.dataset.ytmHid = "1";
    };
    kill(document.querySelector("ytmusic-player-bar #progress-bar"));
    const y0 = innerHeight - 190;
    for (const el of document.body.querySelectorAll("*")) {
      if (el.tagName === "CANVAS") continue;
      const r = el.getBoundingClientRect();
      if (r.height <= 0 || r.height > 8 || r.width < 20 || r.top < y0) continue;
      if (el.dataset.ytmHid || el.closest("#ytm-ptl-ui, #side-panel, #ytm-np, svg")) continue;
      const cs = getComputedStyle(el);
      const bg = parseRgb(cs.backgroundColor);
      const sat = bg ? Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b) : 0;
      const grad = !!cs.backgroundImage && cs.backgroundImage.indexOf("gradient") >= 0;
      if (sat > 90 || grad || r.width > innerWidth * 0.4) kill(el);
    }
  }
  setInterval(hideProgressLine, 800);

  // ----- layout on the player page: cover, controls and Up Next all start at the top of the galaxy block -----
  // Everything is done with inline !important styles (undone when the player page closes), and the bar is found through the
  // VISIBLE play button, so it does not depend on YouTube's class names.
  const BAR_DEBUG = false;               // true = small status text top-left of the player page (tell me what it says if something is off)
  const barTouched = new Map();          // element -> inline properties we set
  let pbKey = "", pbStruct = 0, dbgEl = null, dbgLast = "";
  const imp = (el, o) => {
    if (!el || !el.style) return;
    let set = barTouched.get(el);
    if (!set) barTouched.set(el, (set = new Set()));
    for (const k in o) { el.style.setProperty(k, o[k], "important"); set.add(k); }
  };

  function undoBar() {
    for (const [el, set] of barTouched) for (const k of set) el.style.removeProperty(k);
    barTouched.clear();
    pbKey = ""; pbStruct = 0;
  }

  function dbg(msg) {
    if (!BAR_DEBUG) { if (dbgEl) dbgEl.style.display = "none"; return; }
    if (!dbgEl) {
      dbgEl = document.createElement("div");
      dbgEl.style.cssText = "position:fixed;left:76px;top:4px;z-index:1200;font:11px/1.3 monospace;color:rgba(255,255,255,.7);pointer-events:none;";
      document.body.appendChild(dbgEl);
    }
    dbgEl.style.display = msg ? "block" : "none";
    if (msg && msg !== dbgLast) { dbgEl.textContent = msg; dbgLast = msg; }
  }

  // querySelector that also looks inside shadow roots (YouTube Music may hide the player bar in one)
  function deepAll(root, sel, firstOnly) {
    const out = [], st = [root];
    while (st.length) {
      const n = st.pop();
      if (n.nodeType === 1 && n !== root && n.matches(sel)) { out.push(n); if (firstOnly) return out; }
      if (n.shadowRoot) st.push(n.shadowRoot);
      if (n.children) for (let i = n.children.length - 1; i >= 0; i--) st.push(n.children[i]);
    }
    return out;
  }
  const deepQ = (root, sel) => deepAll(root, sel, true)[0] || null;

  let barCache = null, barSearchAt = 0, barHow = "";
  const wideShort = (r) => r.width > innerWidth * 0.8 && r.height > 30 && r.height < 170 && r.top > innerHeight * 0.7;

  function findBar() {
    if (barCache && barCache.isConnected && barCache.getBoundingClientRect().width > 0) return barCache;
    barCache = null;
    let el = document.querySelector('ytmusic-player-bar, [slot="player-bar"]');
    if (el) barHow = "tag";
    if (!el) {                                            // by geometry: the wide, short element along the bottom edge
      for (const e of document.elementsFromPoint(innerWidth * 0.5, innerHeight - 24)) {
        if (e === document.documentElement || e === document.body || e.tagName === "CANVAS") continue;
        if (wideShort(e.getBoundingClientRect())) { el = e; barHow = "geometry"; break; }
      }
    }
    if (!el && performance.now() - barSearchAt > 3000) {  // last resort: search shadow roots for the play button and climb up
      barSearchAt = performance.now();
      for (const pp of deepAll(document, "#play-pause-button, .play-pause-button")) {
        if (pp.getBoundingClientRect().width <= 0) continue;
        for (let e = pp; e; e = e.parentElement || (e.getRootNode && e.getRootNode().host)) {
          if (e === document.body || e === document.documentElement) break;
          if (e.getBoundingClientRect().width > innerWidth * 0.8) { el = e; barHow = "shadow"; break; }
        }
        if (el) break;
      }
    }
    barCache = el;
    return el;
  }

  function whatIsAtBottom() {                             // for the debug line when nothing was found
    return document.elementsFromPoint(innerWidth * 0.5, innerHeight - 24).slice(0, 6).map((e) => {
      const r = e.getBoundingClientRect();
      return e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + "(" + Math.round(r.width) + "x" + Math.round(r.height) + ")";
    }).join(" > ");
  }

  const visibleKids = (el) => [...el.children].filter((c) => getComputedStyle(c).display !== "none");
  const transformY = (el) => {
    const t = getComputedStyle(el).transform;
    if (!t || t === "none") return 0;
    try { return new DOMMatrix(t).m42; } catch (e) { return 0; }
  };

  // Makes the Up Next / Related panel (and the scrolling list inside it) end exactly at the bottom of the galaxy block,
  // so the squares keep going down to that line instead of stopping where YouTube's own panel used to end.
  function stretchPanel(sp, yEnd) {
    let scroller = null, bestH = 0;
    const stack = [[sp, 0]];
    while (stack.length) {
      const [el, d] = stack.pop();
      if (d > 0) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY)) {
          const h = el.getBoundingClientRect().height;
          if (h > bestH) { bestH = h; scroller = el; }
        }
      }
      if (d < 6) for (const ch of el.children) stack.push([ch, d + 1]);
    }
    const chain = [];
    for (let e = scroller || sp; e; e = e.parentElement) {
      chain.push(e);
      if (e === sp) break;
    }
    for (let e = sp.parentElement, n = 0; e && n < 3; e = e.parentElement, n++) {   // outer boxes that would clip it
      if (e === document.body) break;
      if (getComputedStyle(e).overflowY !== "visible") chain.push(e);
    }
    for (const el of chain) {
      const r = el.getBoundingClientRect();
      const diff = yEnd - r.bottom;
      if (diff > 3 && r.height > 40) imp(el, { height: Math.round(r.height + diff) + "px", "max-height": "none" });
    }
    if (scroller) imp(scroller, { "padding-bottom": "0px", "overflow-y": "auto" });
  }

  // ----- our own "now playing" block under the cover: song title, artist and a progress bar in the galaxy colours -----
  // (YouTube's own title and red progress line are hidden; this is built from scratch so it does not depend on YouTube's layout)
  const np = document.createElement("div");
  np.id = "ytm-np";
  np.style.cssText = "position:fixed;display:none;z-index:1001;box-sizing:border-box;text-align:center;color:#fff;font-family:Roboto,Arial,sans-serif;";
  const npTitle = document.createElement("div");
  npTitle.style.cssText = "font-size:17px;font-weight:600;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
  const npArtist = document.createElement("div");
  npArtist.style.cssText = "display:flex;justify-content:center;align-items:center;gap:8px;font-size:13px;line-height:1.4;";
  const npArtistTxt = document.createElement("span");                    // artist name
  npArtistTxt.style.cssText = "opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;";
  const npYear = document.createElement("span");                         // published year
  npYear.style.cssText = "flex:none;opacity:.55;font-size:12px;letter-spacing:.3px;display:none;";
  const npAi = document.createElement("span");                           // "AI" badge, only when the song says it was made with AI
  npAi.id = "izu-oldai"; npAi.textContent = "\u2726 AI";
  npAi.style.cssText = "flex:none;display:none;font-size:10px;font-weight:700;letter-spacing:.6px;padding:1px 7px;border-radius:9px;color:#fff;background:linear-gradient(90deg,rgba(168,85,247,.75),rgba(56,189,248,.75));box-shadow:0 0 8px rgba(168,120,255,.55);cursor:help;";
  npArtist.append(npArtistTxt, npYear, npAi);
  const npHit = document.createElement("div");
  npHit.style.cssText = "padding:8px 0;margin-top:8px;cursor:pointer;";
  const npTrack = document.createElement("div");
  npTrack.style.cssText = "position:relative;height:6px;border-radius:3px;background:rgba(255,255,255,.26);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);";
  const npFill = document.createElement("div");
  npFill.style.cssText = "position:absolute;left:0;top:0;bottom:0;width:0;border-radius:3px;";
  npTrack.appendChild(npFill);
  npHit.appendChild(npTrack);
  const npTimes = document.createElement("div");
  npTimes.style.cssText = "display:flex;justify-content:space-between;font-size:11px;opacity:.6;";
  const npT1 = document.createElement("span"), npT2 = document.createElement("span");
  npTimes.append(npT1, npT2);
  np.append(npTitle, npArtist, npHit, npTimes);
  document.body.appendChild(np);

  npHit.addEventListener("click", (e) => {
    const v = document.querySelector("video");
    if (!v || !isFinite(v.duration) || v.duration <= 0) return;
    const r = npTrack.getBoundingClientRect();
    v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration;
  });

  const fmtT = (s) => { if (!isFinite(s) || s < 0) return "0:00"; s = Math.floor(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  let npFillKey = "";
  let fillEl = null, uiPlaced = false;                                   // paints the strip at the bottom of the player page (see placeBar)
  addEventListener("resize", () => { undoBar(); });    // window size changed: drop every inline size and measure again

  // ----- published year and AI-made detection (read from YouTube's own data for the song that is playing) -----
  // AI detection can only catch songs that SAY they are AI: the title, channel name, description or tags mention an AI music tool or "AI cover" etc.
  const AI_RES = [
    /\bsuno(?:\s*ai)?\b/i, /\budio\b/i, /\bmureka\b/i, /\bsoundraw\b/i, /\bboomy\b/i, /\baiva\b/i, /\briffusion\b/i,
    /\bstable\s*audio\b/i, /\bmusicgen\b/i, /\bmusicfx\b/i, /\bso-?vits\b/i, /\brvc\b/i, /\bai[\s-]*(?:generated|music|song|cover|voice|vocals?|remix|made|artist|singer|version|track|produced)\b/i,
    /\b(?:generated|created|made|produced|composed|sung)\s+(?:by|with|using|via)\s+(?:an?\s+)?(?:ai|a\.i\.|artificial intelligence)\b/i,
    /\bartificial\s+intelligence\b/i, /\bvoice\s+(?:clone|model|swap|conversion)\b/i, /#ai(?:music|cover|song|generated)\b/i, /\bsynthetic\s+(?:voice|vocals)\b/i,
  ];
  const trackInfo = { id: "", year: "", ai: "", aiId: "", dbg: "", pending: "", shownFor: "", tries: 0, lastTry: 0 };
  const currentVideoId = () => {
    try {
      const mp = document.getElementById("movie_player");
      const cur = mp && typeof mp.getVideoData === "function" ? mp.getVideoData() : null;
      if (cur && cur.video_id) return cur.video_id;
    } catch (e) {}
    try { return new URL(location.href).searchParams.get("v") || ""; } catch (e) { return ""; }
  };
  const bylineYear = (title) => {                                        // YouTube Music's own line under the song: "Artist • Album • 2023"
    let txt = "";                                                            // newer layouts call the bar ytmusic-miniplayer / ytmusic-track-info
    for (const q of ["ytmusic-track-info", "ytmusic-miniplayer", "ytmusic-player-bar", "[class*='TrackInfo' i]"]) {
      for (const e of document.querySelectorAll(q)) txt += " " + (e.textContent || "");
      if (txt.trim()) break;
    }
    txt = txt.replace(/\s+/g, " ");
    if (!txt.trim()) return "";
    if (title && !txt.includes(String(title).trim())) return "";              // the bar still shows the previous song
    const m = txt.match(/[\u2022\u00b7]\s*((?:19|20)\d{2})(?!\d)/);
    return m ? m[1] : "";
  };
  function showYear(y, why) {
    trackInfo.year = y || "";
    npYear.textContent = y || "year ?";
    npYear.title = y ? "" : "Couldn't read the published year for this song" + (why ? " (" + why + ")" : "");
    npYear.style.opacity = y ? ".55" : ".3";
    npYear.style.display = "inline";
  }
  function applyTrackInfo(pr, id, title, artist) {
    const vd = pr && pr.videoDetails;
    if (!vd) return false;
    const desc = vd.shortDescription || "";
    const mf = pr.microformat && pr.microformat.playerMicroformatRenderer;
    let y = "";
    const rel = desc.match(/Released on:\s*(\d{4})/i);                    // auto-generated "Provided to YouTube" songs say when they came out
    if (rel) y = rel[1];
    else y = bylineYear(title) || (mf && (mf.publishDate || mf.uploadDate) ? String(mf.publishDate || mf.uploadDate).slice(0, 4) : "");   // release year > upload year
    if (!/^\d{4}$/.test(y)) {                                           // not in the usual place: look anywhere in the data for a date
      try { const dm = JSON.stringify(pr).match(/"(?:publishDate|uploadDate|dateText)"\s*:\s*(?:\{[^}]*?"(?:simpleText|text)"\s*:\s*)?"[^"]*?((?:19|20)\d{2})/); if (dm) y = dm[1]; } catch (e) {}
    }
    trackInfo.apiYear = /^\d{4}$/.test(y) ? y : "";
    trackInfo.apiYearId = id;
    if (trackInfo.apiYear) trackInfo.id = id;                              // done for this song (otherwise it tries the other source too)
    const hay = [vd.title, vd.author, desc, (vd.keywords || []).join(" "), title, artist].join("\n");
    let hit = "";
    for (const re of AI_RES) { const m = hay.match(re); if (m) { hit = m[0]; break; } }
    if (!hit) {                                                        // YouTube's own label: uploaders must mark realistic AI content as "altered or synthetic"
      let js = "";
      try { js = JSON.stringify(pr); } catch (e) {}
      const m = js.match(/altered or synthetic|synthetic content|"isAiGenerated"|aiGenerated/i);
      if (m) hit = "YouTube's synthetic-content label";
    }
    trackInfo.ai = hit;
    trackInfo.aiId = id;
    return !!trackInfo.apiYear;
  }
  // YouTube Music's own "player" request, the same one the page makes: gives the publish date and description of any song
  async function fetchPlayerResponse(id) {
    const cfg = window.ytcfg;
    const get = (k) => (cfg && typeof cfg.get === "function" ? cfg.get(k) : (cfg && cfg.data_ && cfg.data_[k]));
    const key = get("INNERTUBE_API_KEY"), ctx = get("INNERTUBE_CONTEXT");
    if (!key || !ctx) { trackInfo.dbg += " | request: no ytcfg (" + typeof cfg + ")"; return null; }
    const r = await fetch("/youtubei/v1/player?prettyPrint=false&key=" + encodeURIComponent(key), {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ context: ctx, videoId: id }),
    });
    if (!r.ok) trackInfo.dbg += " | request: http " + r.status;
    return r.ok ? r.json() : null;
  }
  // the year line: ticks twice a second and simply shows the best year known for the song that is playing
  let aiShown = null, lookupSrc = "";
  let yearTickAt = 0, yearShown = null, yearSid = "", yearSince = 0;
  function yearTick(title, now, artist) {
    if (now - yearTickAt < 400) return;
    if (!yearTickAt) console.log("[IZU] year line is running");
    yearTickAt = now;
    let y = "";
    try {
      y = bylineYear(title);
      if (!y) {                                                            // the helper script ("YTM IZU - year lookup") writes what it found in iTunes / MusicBrainz here
        try {
          const L = JSON.parse(document.documentElement.getAttribute("data-izu-year") || "null");
          if (L && L.year && L.key === title + "|" + artist) { y = String(L.year); lookupSrc = L.src || ""; }
        } catch (e) {}
      }
      if (!y && trackInfo.apiYear && trackInfo.apiYearId === currentVideoId()) y = trackInfo.apiYear;
    } catch (e) { console.log("[IZU] year error", e && e.message); }
    const sid = currentVideoId();
    if (yearSid !== sid) { yearSid = sid; yearSince = now; }
    const shown = y || (now - yearSince > 5000 ? "year ?" : "");           // nothing found for 5 seconds: say so instead of staying silent
    // the AI badge: the song's own data first, otherwise what the screen says
    let aiTxt = "";
    if (trackInfo.ai && trackInfo.aiId === sid) aiTxt = trackInfo.ai.startsWith("YouTube") ? "Marked as AI / synthetic content by " + trackInfo.ai : 'Looks AI-made: the song\'s details mention "' + trackInfo.ai + '"';
    else { const h = domAiHint(title, artist); if (h) aiTxt = 'Looks AI-made: the ' + h.label + ' says "' + h.word + '"'; }
    let maybe = false;
    if (!aiTxt) {                                                            // the helper script searched the web about the artist
      try {
        const A = JSON.parse(document.documentElement.getAttribute("data-izu-ai") || "null");
        if (A && A.maybe && A.key === title + "|" + artist) { aiTxt = "Maybe AI: several web results call this artist AI-generated.  " + (A.why || ""); maybe = true; }
      } catch (e) {}
    }
    if (aiTxt !== aiShown) {
      aiShown = aiTxt;
      try { if (aiTxt) document.documentElement.setAttribute("data-izu-flag", JSON.stringify({ key: title + "|" + artist, t: aiTxt, maybe })); else document.documentElement.removeAttribute("data-izu-flag"); } catch (e) {}   // the helper's indicator shows this note in its tooltip and panel
      npAi.style.display = aiTxt ? "inline-block" : "none";
      npAi.title = aiTxt;
      npAi.textContent = maybe ? "\u2726 AI?" : "\u2726 AI";
      npAi.style.opacity = maybe ? ".8" : "1";
      npAi.style.background = maybe ? "rgba(255,255,255,.12)" : "linear-gradient(90deg,rgba(168,85,247,.75),rgba(56,189,248,.75))";
      npAi.style.boxShadow = maybe ? "inset 0 0 0 1px rgba(190,170,255,.7)" : "0 0 8px rgba(168,120,255,.55)";
    }
    if (shown === yearShown) return;
    yearShown = shown;
    npYear.textContent = shown;
    npYear.style.opacity = y ? ".55" : ".3";
    npYear.title = y ? (lookupSrc && !bylineYear(title) ? "Release year from " + lookupSrc : "") : "Couldn't read the published year for this song. " + trackInfo.dbg;
    npYear.style.display = shown ? "inline" : "none";
  }
  // what the screen itself says: the song title, the channel name and the playlist it is playing from ("Playing from AI Guyanese songs")
  function domAiHint(title, artist) {
    let list = "";
    const sp = document.querySelector("#side-panel, ytmusic-player-page #side-panel, ytmusic-tab-renderer");
    const pf = sp && (sp.textContent || "").replace(/\s+/g, " ").match(/Playing from\s*(.{0,90})/i);
    if (pf) list = pf[1];
    const where = [[title, "title"], [artist, "channel name"], [list, "playlist name"]];
    for (const [t, label] of where) {
      if (!t) continue;
      for (const re of AI_RES) { const m = t.match(re); if (m) return { word: m[0], label }; }
      if (label !== "channel name" && /(^|[^A-Za-z])ai([^A-Za-z]|$)/i.test(t)) return { word: "AI", label };      // a standalone "AI" / "Ai" in the title or playlist
    }
    return null;
  }
  function readTrackInfo(title, artist) {
    try {
      const id = currentVideoId();
      if (!id || id === trackInfo.id) return;
      const now = performance.now();
      if (trackInfo.pending !== id) { trackInfo.pending = id; trackInfo.tries = 0; trackInfo.lastTry = -1e9; aiShown = null; }
      if (trackInfo.tries >= 4 || now - trackInfo.lastTry < 4000) {
        if (trackInfo.tries >= 4 && trackInfo.id !== id) trackInfo.id = id;
        return;
      }       // a few tries per song, not a flood
      trackInfo.lastTry = now; trackInfo.tries++;
      const mp = document.getElementById("movie_player");
      let pr = null;
      try { pr = mp && typeof mp.getPlayerResponse === "function" ? mp.getPlayerResponse() : null; } catch (e) {}
      trackInfo.dbg = "page data: " + (mp ? typeof mp.getPlayerResponse : "no player") + "/" + (pr ? (pr.videoDetails ? "ok" : "no details") : "none");
      if (pr && pr.videoDetails && pr.videoDetails.videoId === id && applyTrackInfo(pr, id, title, artist)) return;
      fetchPlayerResponse(id).then((j) => {
        if (j) trackInfo.dbg += " | request: " + (j.playabilityStatus && j.playabilityStatus.status) + (j.videoDetails ? " +details" : " no details") + (j.microformat ? " +date" : " no date");
        if (j && currentVideoId() === id && trackInfo.id !== id && applyTrackInfo(j, id, title, artist)) return;
        if (pr && pr.videoDetails && pr.videoDetails.videoId === id && trackInfo.id !== id && applyTrackInfo(pr, id, title, artist)) return;
        console.log("[IZU] year: no usable data", { id, fetched: !!j, status: j && j.playabilityStatus && j.playabilityStatus.status, hasDetails: !!(j && j.videoDetails), hasPage: !!(pr && pr.videoDetails) });
      }).catch((err) => { trackInfo.dbg += " | request failed: " + (err && err.message); console.log("[IZU] year: request failed", err && err.message); });
    } catch (e) { console.log("[IZU] song info error", e && e.message); }
  }

  function updateNp() {
    if (np.style.display === "none") return;
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    let title = md && md.title, artist = md && md.artist;
    if (!title) title = (document.title || "").replace(/\s*-\s*YouTube Music\s*$/, "");
    if (npTitle.textContent !== (title || "")) npTitle.textContent = title || "";
    if (npArtistTxt.textContent !== (artist || "")) npArtistTxt.textContent = artist || "";
    yearTick(title || "", performance.now(), artist || "");
    readTrackInfo(title || "", artist || "");
    const v = document.querySelector("video");
    const d = v && isFinite(v.duration) ? v.duration : 0, c = v ? v.currentTime : 0;
    npFill.style.width = (d > 0 ? Math.min(1, c / d) * 100 : 0).toFixed(2) + "%";
    npT1.textContent = fmtT(c);
    npT2.textContent = fmtT(d);
    const tk = Math.min(1, LIQUID_TINT * tintAmt);                  // same colours as the liquid in the glass block
    const Hh = (b) => Math.round(palB(b));
    const sa = Math.round(tintAmt * 20) / 20;
    const ok = Math.round(blackK * 25) / 25;                         // 0 = theme colour, 1 = onyx (after the bar was shattered)
    const key = Hh(280) + "," + Hh(250) + "," + Hh(195) + "," + sa + "," + ok;
    if (key !== npFillKey) {
      npFillKey = key;
      const mx = (c, o) => c + (o - c) * ok;                         // blend a value toward its onyx value
      const S1 = Math.round(mx(75 * sa, 8)), S2 = Math.round(mx(80 * sa, 8)), S3 = Math.round(mx(90 * sa, 8));
      npFill.style.background = "linear-gradient(90deg, hsl(" + Hh(280) + " " + S1 + "% " + Math.round(mx(42, 5)) + "%), hsl(" + Hh(250) + " " + S2 + "% " + Math.round(mx(58, 12)) + "%), hsl(" + Hh(195) + " " + S3 + "% " + Math.round(mx(70, 24)) + "%))";
      npFill.style.boxShadow = "0 0 8px hsla(" + Hh(200) + "," + Math.round(mx(100 * sa, 6)) + "%," + Math.round(mx(78, 80)) + "%," + (0.7 - 0.2 * ok).toFixed(2) + ")" + (ok > 0.05 ? ", 0 0 0 1px rgba(205,210,222," + (0.5 * ok).toFixed(2) + ")" : "");
    }
  }

  // inside the small-button group: hide everything except the 3-dots menu (our own volume bar replaces the speaker button)
  function hideAllButMenu(el) {
    if (!el.querySelector("ytmusic-menu-renderer")) return;      // no 3-dots found here: leave the group alone
    for (const k of el.children) {
      if (k.tagName === "YTMUSIC-MENU-RENDERER" || k.id === "ytm-ptl-ui") continue;
      if (k.querySelector("ytmusic-menu-renderer")) hideAllButMenu(k);
      else imp(k, { display: "none" });
    }
  }

  function placeBar() {
    const open = document.body.classList.contains("ytm-player-open");
    if (!open || !bigEl) { np.style.display = "none"; if (fillEl) fillEl.style.display = "none"; if (barTouched.size) undoBar(); dbg("");
      if (uiPlaced) { ui.style.left = ui.style.top = ui.style.right = ui.style.transform = ui.style.visibility = ""; uiPlaced = false; }
      return; }
    updateNp();
    const now = performance.now();
    if (now - pbStruct < 400) return;                     // layout work runs ~2x a second
    pbStruct = now;
    const bar = findBar();
    if (!bar) { dbg("v11 bar not found. bottom stack: " + whatIsAtBottom()); return; }
    // while a pop-up window (Save to playlist ...) is open, our title and controls step out of its way
    const dlgOpen = [...document.querySelectorAll("tp-yt-paper-dialog, ytmusic-dialog")].some((d) => {
      const dr = d.getBoundingClientRect();
      return isShown(d) && dr.width > 200 && dr.height > 120;
    });
    np.style.display = "block";
    np.style.visibility = dlgOpen ? "hidden" : "visible";
    const gp = regions.glass.pieces && regions.glass.pieces[0];
    const y0 = gp ? gp.y : 72;                            // top edge of the galaxy block = the common start line
    const yEnd = gp ? gp.y + gp.h : innerHeight - 30;     // bottom edge of the galaxy block
    // 1) cover/video: slide it up so its top edge sits on the start line
    const UI_GAP = 12, uiH = ui.offsetHeight || 28;
    let free = 0;
    const mp = bigEl.closest("#main-panel") || document.querySelector("ytmusic-player-page #main-panel");
    if (mp) {
      // square covers fill the block exactly; wide covers are centred (cover + gap + controls) so no gap is left at the bottom
      const coverH = artRect(bigEl).height, bh0 = bar.offsetHeight || 60, nph0 = np.offsetHeight || 80;
      free = (yEnd - y0) - (coverH + CTRL_GAP_TOP + nph0 + 8 + bh0 + UI_GAP + uiH);
      const yc = y0 + (CENTER_COVER ? Math.max(0, Math.round(free / 2)) : 0);
      const cur = transformY(mp), top = artRect(bigEl).top;
      const want = Math.round(yc - (top - cur));
      if (Math.abs(want - cur) > 0.5) imp(mp, { transform: "translateY(" + want + "px)" });
    }
    // 2) Up Next panel: same start line, and it runs down to the bottom of the galaxy block
    const sp = document.querySelector("ytmusic-player-page #side-panel");
    if (sp) {
      const cur = transformY(sp), top = sp.getBoundingClientRect().top;
      const want = Math.round(y0 - (top - cur));
      if (Math.abs(want - cur) > 0.5) imp(sp, { transform: "translateY(" + want + "px)" });
      stretchPanel(sp, yEnd);
      // keep the panel above the bottom strip painter
      const spPos = getComputedStyle(sp).position;
      imp(sp, spPos === "static" ? { position: "relative", "z-index": "3" } : { "z-index": "3" });
    }
    // the page ends above the reserved bottom space and clips the panel there: let it draw past that edge
    {
      const pgc = document.querySelector("ytmusic-player-page");
      let n = 0;
      for (let e = pgc; e && e !== document.body && n < 5; e = e.parentElement, n++) {
        const cs = getComputedStyle(e);
        if (cs.overflowY !== "visible" || cs.overflowX !== "visible") imp(e, { overflow: "visible" });
        if (cs.contain && cs.contain !== "none") imp(e, { contain: "none" });
      }
    }
    // the page background stops above the reserved bottom space and showed up as a darker band: paint that strip with the page's own background
    // (the page itself is NOT resized: the cover size depends on its height)
    const pg = document.querySelector("ytmusic-player-page");
    if (pg) {
      const pr2 = pg.getBoundingClientRect();
      let srcCs = null;
      for (let e = pg; e && e !== document.documentElement; e = e.parentElement) {
        const cs = getComputedStyle(e), m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
        let al = 0;
        if (m) { const n = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); al = n.length > 3 ? n[3] : 1; }
        if (al > 0.02 || (cs.backgroundImage && cs.backgroundImage !== "none")) { srcCs = cs; break; }
      }
      if (!fillEl) {
        fillEl = document.createElement("div");
        fillEl.style.cssText = "position:fixed;pointer-events:none;";
      }
      // sits right BEFORE the page in the DOM, so it paints under the page (and under the Up Next squares), not over them
      if (fillEl.parentNode !== pg.parentNode) pg.parentNode.insertBefore(fillEl, pg);
      const gapH = innerHeight - pr2.bottom;
      if (srcCs && gapH > 2 && pr2.width > 100) {
        fillEl.style.display = "block";
        fillEl.style.left = Math.round(pr2.left) + "px";
        fillEl.style.width = Math.round(pr2.width) + "px";
        fillEl.style.top = Math.round(pr2.bottom) + "px";
        fillEl.style.height = Math.round(gapH) + "px";
        fillEl.style.backgroundColor = srcCs.backgroundColor;
        fillEl.style.backgroundImage = srcCs.backgroundImage;
      } else fillEl.style.display = "none";
    }
    const r = artRect(bigEl);                             // read again: the cover has moved
    if (r.width < 60 || r.height < 60) return;
    // 3) controls: under the cover, as wide as the cover, with room to breathe
    for (const e of [document.documentElement, document.querySelector("ytmusic-app"), document.querySelector("ytmusic-app-layout")])
      imp(e, { "--ytmusic-player-bar-height": "215px" });
    const l = Math.round(r.left), w = Math.round(r.width);
    imp(bar, {
      position: "fixed", left: l + "px", top: "0px", right: "auto", bottom: "auto",
      width: w + "px", "max-width": w + "px", height: "auto", "min-height": "0", margin: "0", padding: "0", transform: "none",
      display: "flex", "flex-wrap": "wrap", "justify-content": "center", "align-items": "center",
      "row-gap": CTRL_ROW_GAP + "px", "column-gap": "24px",
      background: "transparent", border: "0", "box-shadow": "none", "z-index": "1001", visibility: dlgOpen ? "hidden" : "visible",
    });
    let lay = bar;                                        // some layouts wrap the groups in one extra container
    for (let i = 0; i < 3; i++) { const k = visibleKids(lay); if (k.length === 1) lay = k[0]; else break; }
    if (lay !== bar) imp(lay, { display: "flex", "flex-wrap": "wrap", "justify-content": "center", "align-items": "center", width: "100%", height: "auto", margin: "0", padding: "0", position: "relative", transform: "none",
      "row-gap": CTRL_ROW_GAP + "px", "column-gap": "24px" });
    const base = { position: "relative", left: "auto", right: "auto", top: "auto", bottom: "auto", transform: "none", margin: "0", padding: "0", height: "auto", "min-height": "0", "max-width": "100%" };
    // YouTube's own progress line (the red one) is hidden: ours below the title replaces it
    for (const x of bar.querySelectorAll("*")) {
      const sig = (x.id || "") + " " + (typeof x.className === "string" ? x.className : "") + " " + x.tagName;
      if (/progress|slider/i.test(sig) && !/volume/i.test(sig) && !x.closest("#volume-slider, [class*=volume], [id*=volume]")) imp(x, { display: "none" });
    }
    const hasMenu = (g) => !!(g.querySelector("ytmusic-menu-renderer") || deepQ(g, "ytmusic-menu-renderer"));
    const menuG = visibleKids(lay).find((g) => !deepQ(g, "#play-pause-button, .play-pause-button") && hasMenu(g));
    for (const g of visibleKids(lay)) {
      if (deepQ(g, "#play-pause-button, .play-pause-button")) {
        // playback buttons: their own centred row, evenly spaced
        g.setAttribute("data-ytm-play", "1");              // Part 3 puts the compact mute icon into this row
        imp(g, Object.assign({}, base, { order: "2", flex: "0 0 100%", width: "100%", display: "flex", "justify-content": "center", "align-items": "center", gap: CTRL_BTN_GAP + "px" }));
      } else if (deepQ(g, "#progress-bar, .content-info-wrapper, .thumbnail-image-wrapper, .song-title, .byline, .title")) {
        imp(g, { display: "none" });                       // YouTube's title / cover thumbnail / progress: replaced by our own block
      } else if (menuG && g !== menuG) {
        imp(g, { display: "none" });                       // any other small-button group (YouTube's speaker button, extension buttons) is hidden
      } else {
        // small buttons (3-dots, Themesong): centred row under the playback buttons (YouTube's own volume button is hidden, we have our own bar)
        imp(g, Object.assign({}, base, { order: "3", flex: "0 0 auto", width: "auto", display: "flex", "justify-content": "center", "align-items": "center", gap: CTRL_BTN_GAP2 + "px" }));
        hideAllButMenu(g);                                 // YouTube's own volume / speaker button goes away, only the 3-dots stays
      }
    }
    // position, then measure where it REALLY landed and correct (handles transformed ancestors)
    const bh = bar.offsetHeight || 60;
    const gapTop = Math.max(8, CTRL_GAP_TOP + Math.min(0, free));   // tight windows: shrink the gap under the cover instead of overflowing
    const npTop = Math.round(r.bottom + gapTop);
    np.style.left = l + "px"; np.style.top = npTop + "px"; np.style.width = w + "px";
    const t = Math.round(npTop + np.offsetHeight + 8);
    imp(bar, { top: t + "px", left: l + "px" });
    const rr = bar.getBoundingClientRect();
    const dx = rr.left - l, dy = rr.top - t;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) imp(bar, { left: (l - dx) + "px", top: (t - dy) + "px" });
    const fin = bar.getBoundingClientRect();
    // particle buttons: centred under the controls
    ui.style.left = Math.round(l + w / 2) + "px"; ui.style.right = "auto";
    ui.style.top = Math.round(fin.bottom + UI_GAP) + "px";
    ui.style.transform = "translateX(-50%)";
    ui.style.visibility = dlgOpen ? "hidden" : "visible";
    uiPlaced = true;
    dbg("v10 bar(" + barHow + ")=" + bar.tagName.toLowerCase() + " " + Math.round(fin.left) + "," + Math.round(fin.top) + " " + Math.round(fin.width) + "x" + Math.round(fin.height) +
        " | cover " + Math.round(r.left) + "," + Math.round(r.top) + " " + Math.round(r.width) + "x" + Math.round(r.height) + " | start y=" + Math.round(y0) + " end y=" + Math.round(yEnd));
  }

  let lastOpenState = false, lastOpenChange = 0;
  function computeRegions() {
    const open = GLASS && playerOpen();
    if (open !== lastOpenState) {                 // player page minimised and opened again: start on fresh drawing surfaces
      if (open && lastOpenChange && Date.now() - lastOpenChange > 1500) dispatchEvent(new Event("izu-heal"));
      lastOpenState = open; lastOpenChange = Date.now();
    }
    playerIsOpen = open;
    const barTop = barTopY();
    const nav = document.querySelector("ytmusic-nav-bar");
    const G = 12, EDGE = 10;
    let pieces = [];
    fadeTarget = {};
    if (open) {
      const ar = bigEl ? artRect(bigEl) : null;
      const hasArt = !!ar && ar.width > 40 && ar.height > 40;
      const panel = document.querySelector("ytmusic-player-page #side-panel");
      const pr = panel ? panel.getBoundingClientRect() : null;
      const hasPanel = !!pr && pr.width > 100;
      const blur = Math.max(1, GLASS_BLEND);
      if (hasArt) fadeTarget.cover = { kind: "cover", l: ar.left, t: ar.top, r: ar.right, b: ar.bottom, keep: 0, blur: blur * 0.5 };
      else fadeTarget.cover = { kind: "veil", l: 70, t: 96, r: (hasPanel ? pr.left : innerWidth * 0.64) - G, b: barTop - G, keep: 0, blur };
      if (hasPanel) fadeTarget.panel = { kind: "veil", l: pr.left, t: pr.top, r: innerWidth + 60, b: barTop, keep: GLASS_UNDER, blur: blur * 0.8 };
      fadeTarget.bar = { kind: "veil", l: -60, t: barTop, r: innerWidth + 60, b: innerHeight + 60, keep: GLASS_UNDER, blur: blur * 0.8 };
    }
    {
      // the slim glass block at the left edge (home, search and the player page)
      let contentL = Infinity;
      for (const el of document.querySelectorAll("ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer")) {
        if (el.closest("ytmusic-player-page")) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0) { contentL = r.left; break; }
      }
      if (!isFinite(contentL)) contentL = Math.min(48, Math.max(16, innerWidth * 0.03));
      let y = (nav ? nav.getBoundingClientRect().bottom : 64) + 12;
      let w = open ? 60 : Math.min(54, contentL - 10) - 6;
      let h = barTop - 12 - y;
      let bx = 6;
      if (open) {                                  // the galaxy bar is the centrepiece of the left side: as wide as the space beside the cover allows
        const ar0 = bigEl ? artRect(bigEl) : null;
        bx = BAR_LEFT;                              // always the same size and place, whatever the cover looks like
        w = BAR_WIDTH;
        y += 12; h -= 12 + 10;
      }
      if (GLASS && w > 14 && h > 120) pieces.push({ x: bx, y, w, h });
    }
    pieces = pieces.map((p) => {
      const x = Math.round(p.x), y = Math.round(p.y);
      return { x, y, w: Math.round(p.x + p.w) - x, h: Math.round(p.y + p.h) - y, bleed: p.bleed };
    });
    const reg = regions.glass;
    const reveal = document.body.classList.contains("ytm-reveal");
    reg.on = GLASS && FX.bar && pieces.length > 0 && !(!open && reveal);
    if (!reg.on) return;
    const same = (A, B, tol) => A.length === B.length && A.every((p, k) =>
      !!p.bleed === !!B[k].bleed &&
      Math.abs(p.x - B[k].x) <= tol && Math.abs(p.y - B[k].y) <= tol && Math.abs(p.w - B[k].w) <= tol && Math.abs(p.h - B[k].h) <= tol);
    if (!reg.genPieces.length) {
      reg.shards = genGlass(reg, pieces, true);
    } else if (!same(pieces, reg.genPieces, 4)) {
      if (same(pieces, reg.pendPieces, 2)) {
        ghosts.push(Object.assign({}, reg, { on: false, ghost: true }));
        if (ghosts.length > 4) ghosts.shift();
        reg.a = 0;
        reg.shards = genGlass(reg, pieces, false);
      } else reg.pendPieces = pieces;
    }
  }
  computeRegions();
  setInterval(computeRegions, 400);

  function tracePoly(g, pts, dx, dy) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) g.moveTo(pts[i][0] + dx, pts[i][1] + dy);
      else g.lineTo(pts[i][0] + dx, pts[i][1] + dy);
    }
    g.closePath();
  }

  // Elven lancet: straight sides, both ends rising to a soft point (like a pointed arch)
  function vialPath(g, p, inset) {
    // the original slim rounded tube
    const i = inset || 0, x = p.x + i, y = p.y + i, w = p.w - 2 * i, h = p.h - 2 * i;
    const r = Math.max(1, Math.min(16, w / 2, h / 2));
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  window.__izuVialPath = vialPath;

  function clipShape(g, reg) {
    g.beginPath();
    for (const p of reg.pieces) vialPath(g, p, 0);
    g.clip();
  }

  function outlineShape(g, reg, alpha) {
    g.lineWidth = 1;
    g.lineJoin = "round";
    g.strokeStyle = `rgba(228,230,236,${Math.min(1, alpha * 1.2)})`;
    g.beginPath();
    for (const p of reg.pieces) vialPath(g, p, 0.5);
    g.stroke();
  }

  function drawStar(g, x, y, r, a) {
    g.save();
    g.translate(x, y);
    g.globalAlpha *= Math.min(1, a);
    g.drawImage(moteCv, -r * 1.7, -r * 1.7, r * 3.4, r * 3.4);
    g.fillStyle = "rgba(238,243,255,0.95)";
    g.beginPath();
    g.moveTo(0, -r);
    g.quadraticCurveTo(0, 0, r, 0);
    g.quadraticCurveTo(0, 0, 0, r);
    g.quadraticCurveTo(0, 0, -r, 0);
    g.quadraticCurveTo(0, 0, 0, -r);
    g.fill();
    g.restore();
  }

  const inPieces = (reg, x, y) => reg.pieces.some((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);

  // ----- the space effect melts into the page around the cover, the Up Next panel and the bottom bar -----
  function stepFade(dt) {
    const k = Math.min(1, dt * 7);
    for (const n in fadeTarget) {
      const T = fadeTarget[n];
      let C = fadeCur[n];
      if (!C) C = fadeCur[n] = Object.assign({}, T, { m: 0 });
      for (const f of ["l", "t", "r", "b"]) C[f] += (T[f] - C[f]) * k;
      C.kind = T.kind; C.keep = T.keep; C.blur = T.blur;
      C.m += (1 - C.m) * k;
    }
    for (const n in fadeCur) {
      if (fadeTarget[n]) continue;
      fadeCur[n].m += (0 - fadeCur[n].m) * k;
      if (fadeCur[n].m < 0.02) delete fadeCur[n];
    }
  }

  let maskCv = document.createElement("canvas");
  let mctx = maskCv.getContext("2d");
  let maskKey = "";
  const rrPath = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };

  function updateMask() {
    const names = Object.keys(fadeCur);
    const key = glassCv.width + "x" + glassCv.height + "|" + names.map((n) => {
      const r = fadeCur[n];
      return n + [r.l, r.t, r.r, r.b, r.keep * 100, r.blur, r.m * 50].map(Math.round).join(",");
    }).join(";");
    if (key === maskKey) return;
    maskKey = key;
    maskCv.width = glassCv.width;
    maskCv.height = glassCv.height;
    mctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    mctx.fillStyle = "#000";
    mctx.shadowColor = "#000";
    mctx.shadowOffsetX = 0;
    mctx.shadowOffsetY = 0;
    for (const n of names) {
      const r = fadeCur[n];
      if (r.kind === "cover") {                        // a clean rounded cut-out for the cover
        mctx.globalAlpha = r.m;
        mctx.shadowBlur = 0;
        rrPath(mctx, r.l, r.t, r.r - r.l, r.b - r.t, 12);
        mctx.fill();
      } else {
        mctx.globalAlpha = (1 - r.keep) * r.m;
        mctx.shadowBlur = r.blur * DPR;
        mctx.fillRect(r.l, r.t, r.r - r.l, r.b - r.t);
      }
    }
    mctx.globalAlpha = 1;
    mctx.shadowBlur = 0;
  }

  // ================= FLOAT (space) =================
  function drawClouds(g, t, a, list, strength) {
    const W = innerWidth, H = innerHeight, R = Math.max(W, H) * 0.45;
    for (const [hu, bx, by, sp, ph] of list) {
      const cx = W * (bx + 0.12 * Math.sin(t * sp + ph)), cy = H * (by + 0.12 * Math.cos(t * sp * 1.3 + ph));
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, `hsla(${hu},70%,78%,${strength * a})`);
      gr.addColorStop(1, `hsla(${hu},70%,78%,0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    }
  }

  const space = { stars: null, shards: null, frags: [], tw: [], con: null, nextTw: 0, nextCon: 20 + Math.random() * 20 };
  // every ray starts hidden BEHIND the cover (a = direction, u = how far inside, as a share of the way to the cover's edge) and flies out of it
  const newStar = (anywhere) => ({ a: Math.random() * 6.2832, u: 0.7 + Math.random() * 0.25, z: anywhere ? 0.05 + Math.random() * 0.95 : 0.85 + Math.random() * 0.15, h: 190 + Math.random() * 150 });

  function seedSpace() {
    space.stars = Array.from({ length: 150 }, () => newStar(true));
    let deck = shuffledDeck(), di = 0;
    space.shards = Array.from({ length: 20 }, () => {
      const spin = (Math.random() - 0.5) * 0.3;
      if (di >= deck.length) { deck = shuffledDeck(); di = 0; }
      return {
        pal: deck[di++],
        px: Math.random() * innerWidth, py: Math.random() * innerHeight, d: 0.3 + Math.random() * 0.7,
        rot: Math.random() * 6.283, spin, spin0: spin, kind: (Math.random() * 6) | 0,
        size: 40 + Math.random() * 100, hue: 190 + Math.random() * 150, vx: (Math.random() - 0.5) * 10, vy: -(5 + Math.random() * 9),
        fx: 0, fy: 0, life: 1, hidden: false, respawn: 0,
      };
    });
  }

  function shardPath(g, kind, R) {
    g.beginPath();
    const ngon = (n) => Array.from({ length: n }, (_, i) => [Math.sin(i * 6.2832 / n) * R, -Math.cos(i * 6.2832 / n) * R]);
    const pts = kind === 0 ? [[0, -R], [R * 0.87, R * 0.5], [-R * 0.87, R * 0.5]]      // triangle
      : kind === 1 ? [[0, -R], [R * 0.6, 0], [0, R], [-R * 0.6, 0]]                    // diamond
      : kind === 2 ? ngon(6)                                                           // hexagon
      : kind === 3 ? [[0, -R], [R * 0.28, -R * 0.1], [0, R * 0.9], [-R * 0.28, -R * 0.1]]  // long splinter
      : kind === 4 ? ngon(5)                                                           // pentagon
      : [[-R * 0.7, -R * 0.7], [R * 0.7, -R * 0.7], [R * 0.7, R * 0.7], [-R * 0.7, R * 0.7]]; // square
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    return pts;
  }

  // a crystal breaks into small pieces that fly apart and fade; a fresh one drifts back in a few seconds later
  function shatterCrystal(s) {
    const R = s.size * s.d * 0.5;
    for (let k = 0; k < 8; k++) {
      const ang = Math.random() * 6.2832, sp = 90 + Math.random() * 260;
      space.frags.push({ x: s.px, y: s.py, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, rot: Math.random() * 6.283, spin: (Math.random() - 0.5) * 6,
        R: R * (0.16 + Math.random() * 0.24), hue: palCol(s.pal || 0).h, life: 1, kind: Math.random() < 0.5 ? 0 : 1 });
    }
    s.hidden = true; s.respawn = 3 + Math.random() * 3; s.life = 0; s.fx = s.fy = 0;
    blackTarget = 1; onyxPending = true;                             // a crystal broke: the liquid turns onyx until the end of the song
    regions.glass.lastClick = performance.now();                     // starts the "colour comes back" timer
  }

  // ----- random twinkle stars (blend in and out at random spots) + rare constellations (the 12 zodiac ones, or random lines) -----
  // Everything is only placed where it can be SEEN: never behind the cover, the Up Next panel, the controls or the glass strip.
  // Zodiac shapes are simplified stick figures: p = star positions (0..1), l = the lines joining them.
  const ZODIAC = [
    { n: "Aries", p: [[0.05, 0.75], [0.35, 0.55], [0.6, 0.42], [0.95, 0.3]], l: [[0, 1], [1, 2], [2, 3]] },
    { n: "Taurus", p: [[0.0, 0.2], [0.3, 0.5], [0.5, 0.55], [0.35, 0.85], [0.8, 0.3], [1.0, 0.1]], l: [[0, 1], [1, 2], [1, 3], [2, 4], [4, 5]] },
    { n: "Gemini", p: [[0.2, 0.05], [0.42, 0.1], [0.25, 0.4], [0.45, 0.4], [0.2, 0.75], [0.5, 0.7], [0.1, 1.0], [0.6, 0.95]], l: [[0, 2], [2, 4], [4, 6], [1, 3], [3, 5], [5, 7], [2, 3]] },
    { n: "Cancer", p: [[0.5, 0.5], [0.3, 0.15], [0.8, 0.1], [0.2, 0.9], [0.75, 0.9]], l: [[0, 1], [0, 2], [0, 3], [0, 4]] },
    { n: "Leo", p: [[0.05, 0.85], [0.15, 0.6], [0.2, 0.4], [0.3, 0.2], [0.45, 0.1], [0.5, 0.45], [0.75, 0.35], [1.0, 0.5], [0.72, 0.65]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 8], [8, 5]] },
    { n: "Virgo", p: [[0.3, 0.95], [0.4, 0.7], [0.5, 0.5], [0.25, 0.35], [0.1, 0.2], [0.7, 0.4], [0.95, 0.25], [0.55, 0.15]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [2, 7]] },
    { n: "Libra", p: [[0.5, 0.05], [0.1, 0.4], [0.9, 0.45], [0.3, 0.9], [0.75, 0.95]], l: [[0, 1], [0, 2], [1, 3], [2, 4]] },
    { n: "Scorpius", p: [[0.95, 0.05], [0.85, 0.2], [0.7, 0.38], [0.55, 0.5], [0.45, 0.65], [0.35, 0.82], [0.2, 0.95], [0.05, 0.85], [0.05, 0.65], [1.0, 0.35]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [9, 2]] },
    { n: "Sagittarius", p: [[0.3, 0.4], [0.5, 0.3], [0.7, 0.45], [0.65, 0.7], [0.35, 0.75], [0.15, 0.55], [0.85, 0.2], [0.95, 0.5]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 6], [2, 7]] },
    { n: "Capricornus", p: [[0.05, 0.2], [0.5, 0.1], [0.95, 0.3], [0.7, 0.8], [0.35, 0.85], [0.15, 0.5]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
    { n: "Aquarius", p: [[0.1, 0.2], [0.3, 0.3], [0.5, 0.2], [0.65, 0.4], [0.5, 0.55], [0.7, 0.7], [0.9, 0.6], [0.4, 0.9]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [4, 7]] },
    { n: "Pisces", p: [[0.05, 0.15], [0.2, 0.08], [0.28, 0.22], [0.12, 0.28], [0.45, 0.55], [0.7, 0.65], [0.9, 0.5], [0.95, 0.7], [0.8, 0.85]], l: [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 5]] },
  ];

  function blockedRects() {                                         // everything that would hide a star
    const out = [];
    const add = (r, pad) => { if (r && r.width > 4 && r.height > 4) out.push([r.left - pad, r.top - pad, r.right + pad, r.bottom + pad]); };
    if (bigEl) add(artRect(bigEl), 28);
    const sp = document.querySelector("ytmusic-player-page #side-panel");
    if (sp) add(sp.getBoundingClientRect(), 10);
    if (np.style.display !== "none") add(np.getBoundingClientRect(), 14);
    add(ui.getBoundingClientRect(), 14);
    if (barCache && barCache.isConnected) add(barCache.getBoundingClientRect(), 14);
    const gp = regions.glass.pieces && regions.glass.pieces[0];
    if (gp) out.push([gp.x - 14, gp.y - 14, gp.x + gp.w + 14, gp.y + gp.h + 14]);
    return out;
  }

  const freeAt = (rs, x, y) => x > 30 && x < innerWidth - 30 && y > 30 && y < innerHeight - 30 && !rs.some((r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]);
  const freeLine = (rs, a, b) => { for (let k = 0; k <= 6; k++) { const t = k / 6; if (!freeAt(rs, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false; } return true; };

  function newConstellation() {
    const rs = blockedRects(), W = innerWidth, H = innerHeight;
    const real = Math.random() < 0.5;                               // half real zodiac shapes, half random lines
    for (let tries = 0; tries < 70; tries++) {
      let pts, links;
      if (real) {
        const z = ZODIAC[(Math.random() * ZODIAC.length) | 0];
        const sc = 150 + Math.random() * 130, rot = (Math.random() - 0.5) * 1.0, flip = Math.random() < 0.5 ? -1 : 1;
        const cx = 60 + Math.random() * (W - 120), cy = 60 + Math.random() * (H - 120);
        const cs = Math.cos(rot), sn = Math.sin(rot);
        pts = z.p.map(([u, v]) => { const x = (u - 0.5) * sc * flip, y = (v - 0.5) * sc * 0.8; return { x: cx + x * cs - y * sn, y: cy + x * sn + y * cs }; });
        links = z.l;
      } else {
        const n = 4 + ((Math.random() * 4) | 0);
        let x = 60 + Math.random() * (W - 120), y = 60 + Math.random() * (H - 120), ang = Math.random() * 6.2832;
        pts = [];
        for (let i = 0; i < n; i++) {
          pts.push({ x, y });
          ang += (Math.random() - 0.5) * 2.1;
          const len = 45 + Math.random() * 70;
          x += Math.cos(ang) * len; y += Math.sin(ang) * len;
        }
        links = [];
        for (let i = 0; i < n - 1; i++) links.push([i, i + 1]);
        if (n >= 5 && Math.random() < 0.5) links.push([1 + ((Math.random() * (n - 3)) | 0), n - 1]);
      }
      if (!pts.every((p) => freeAt(rs, p.x, p.y))) continue;        // every star must be in the open
      if (!links.every(([i, j]) => freeLine(rs, pts[i], pts[j]))) continue;   // and so must every line
      pts.forEach((p, i) => { p.r = (1.6 + Math.random() * 2.2) * STAR_SIZE; p.d = i * (0.35 + Math.random() * 0.4); p.ph = Math.random() * 6.283; p.sp = 0.8 + Math.random() * 1.2; });
      return { pts, links, age: 0, dur: 12 + Math.random() * 5, hue: 205 + Math.random() * 60 };
    }
    return null;                                                    // no free room right now: try again soon
  }

  function drawTwinkles(g, dt, t, a) {
    if (TWINKLE_MAX > 0) {
      space.nextTw -= dt;
      if (space.nextTw <= 0) {
        space.nextTw = TWINKLE_RATE * (0.4 + Math.random() * 1.2);
        if (space.tw.length < TWINKLE_MAX) {
          const rs = blockedRects();
          for (let k = 0; k < 10; k++) {
            const x = Math.random() * innerWidth, y = Math.random() * innerHeight;
            if (!freeAt(rs, x, y)) continue;                        // never in a spot that is hidden
            space.tw.push({ x, y, r: (1.6 + Math.random() * 2.6) * STAR_SIZE, age: 0, dur: 2.2 + Math.random() * 4.5, h: 200 + Math.random() * 120 });
            break;
          }
        }
      }
      for (let i = space.tw.length - 1; i >= 0; i--) {
        const s = space.tw[i];
        s.age += dt;
        if (s.age >= s.dur) { space.tw.splice(i, 1); continue; }
        const k = Math.pow(Math.sin(Math.PI * s.age / s.dur), 1.6);   // fades smoothly in, then smoothly out
        g.save();
        g.globalAlpha = Math.min(1, k * a);
        for (let q = 0; q < STAR_GLOW; q++) drawStar(g, s.x, s.y, s.r * (0.6 + 0.5 * k), 1);
        g.restore();
      }
    }
    if (!CONST_ENABLED) return;
    if (!space.con) {
      space.nextCon -= dt;
      if (space.nextCon <= 0) {
        space.con = newConstellation();
        space.nextCon = space.con ? CONST_EVERY_MIN + Math.random() * Math.max(1, CONST_EVERY_MAX - CONST_EVERY_MIN) : 4;
      }
      if (!space.con) return;
    }
    const c = space.con;
    c.age += dt;
    if (c.age >= c.dur) { space.con = null; return; }
    const env = Math.pow(Math.sin(Math.PI * c.age / c.dur), 0.8);   // whole group fades in and out slowly
    const grow = Math.min(1, c.age / 3);                            // stars light up one after another
    const lit = (p) => Math.max(0, Math.min(1, (c.age - p.d) / 1.2));
    g.save();
    g.lineCap = "round";
    for (const [i, j] of c.links) {
      const A = c.pts[i], B = c.pts[j];
      const la = lit(A), lb = lit(B);
      if (la <= 0 || lb <= 0) continue;
      g.beginPath();
      g.moveTo(A.x, A.y);
      g.lineTo(B.x, B.y);
      g.lineWidth = 1.3;
      g.strokeStyle = `hsla(${c.hue},80%,88%,${0.65 * env * Math.min(la, lb) * grow * a})`;
      g.stroke();
    }
    for (const p of c.pts) {
      const lp = lit(p);
      if (lp <= 0) continue;
      const tw = 0.75 + 0.25 * Math.sin(t * p.sp * 2 + p.ph);
      g.save();
      g.globalAlpha = Math.min(1, env * lp * tw * a);
      for (let q = 0; q < STAR_GLOW; q++) drawStar(g, p.x, p.y, p.r * (0.7 + 0.4 * lp), 1);
      g.restore();
    }
    g.restore();
  }

  function drawFloat(g, dt, t, a) {
    if (!space.stars) seedSpace();
    const W = innerWidth, H = innerHeight;
    // the rays come out from the middle of the COVER (whatever its size or shape), not from the middle of the screen
    const car = bigEl ? artRect(bigEl) : null;
    const hasCover = !!car && car.width > 40 && car.height > 40;
    const cx = hasCover ? (car.left + car.right) / 2 : W / 2, cy = hasCover ? (car.top + car.bottom) / 2 : H / 2;
    const hw = hasCover ? car.width / 2 : 120, hh = hasCover ? car.height / 2 : 120;
    // (no tinted clouds: they lightened the whole page except the cut-out Up Next panel and made the panel look darker)
    const speed = 0.05 * (1 + (mode === "sync" ? bass * energy * 3 : 0));
    g.lineCap = "round";
    for (let i = 0; FX.tracks && i < space.stars.length; i++) {
      const s = space.stars[i];
      s.z -= speed * dt;
      const ca = Math.cos(s.a), sa = Math.sin(s.a);
      const edge = Math.min(hw / Math.max(1e-4, Math.abs(ca)), hh / Math.max(1e-4, Math.abs(sa)));   // distance from the cover's middle to its edge in this direction
      const r1 = (edge * s.u) / s.z;
      const x1 = cx + ca * r1, y1 = cy + sa * r1;
      if (s.z <= 0.03 || x1 < -20 || x1 > W + 20 || y1 < -20 || y1 > H + 20) { space.stars[i] = newStar(false); continue; }
      const z0 = s.z + speed * 0.5;
      const r0 = (edge * s.u) / z0;
      const x0 = cx + ca * r0, y0 = cy + sa * r0;
      const near = Math.min(1, Math.max(0, (r1 / edge - 1) * 1.2)) * 0.6 + (1 - s.z) * 0.4;     // fades in as it comes out from behind the cover
      g.strokeStyle = `hsla(${s.h},80%,88%,${Math.min(1, near * 1.1) * a * 0.9})`;
      g.lineWidth = 0.4 + near * 2;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    }
    // random stars that blend in and out, and the rare constellation
    if (FX.stars) drawTwinkles(g, dt, t, a);
    // free-floating crystals: drag one to carry it, let go while moving to throw it, click it to shatter it
    for (const s of (FX.shapes ? space.shards : [])) {
      if (s.hidden) {
        s.respawn -= dt;
        if (s.respawn <= 0) { s.hidden = false; s.px = Math.random() * W; s.py = H + 140; s.life = 0; s.fx = s.fy = 0; }
        continue;
      }
      s.life += (1 - s.life) * Math.min(1, dt * 1.5);
      const held = drag.on && drag.kind === "crystal" && drag.obj === s;
      if (held) { s.px = mouse.x + drag.dx; s.py = mouse.y + drag.dy; s.fx = s.fy = 0; }
      else {
        s.px += (s.vx * s.d + s.fx) * dt; s.py += (s.vy * s.d + s.fy) * dt;
        const fd = Math.exp(-dt * 1.1);
        s.fx *= fd; s.fy *= fd;
        // Smoothly re-enter crystals with a gentle fade-in when they cross screen bounds so they don't pop in abruptly.
        let wrapped = false;
        if (s.py < -160) { s.py = H + 160; s.px = Math.random() * W; wrapped = true; }
        else if (s.py > H + 220) { s.py = -160; s.px = Math.random() * W; wrapped = true; }
        if (s.px < -160) { s.px = W + 160; wrapped = true; } else if (s.px > W + 160) { s.px = -160; wrapped = true; }
        if (wrapped) s.life = 0.05;
      }
      s.spin += (s.spin0 - s.spin) * Math.min(1, dt * 0.8);
      // Smoothly integrate angular rotation using a damped frame step so spin velocity changes never snap
      const rotStep = Math.max(-0.25, Math.min(0.25, s.spin * dt));
      s.rot += rotStep;
      const R = s.size * s.d * 0.5;
      g.save();
      g.translate(s.px, s.py);
      g.rotate(s.rot);
      const pts = shardPath(g, s.kind, R);
      const al = a * (0.35 + 0.65 * s.d) * s.life * (held ? 1.5 : 1);
      const gr = g.createLinearGradient(-R, -R, R, R);
      gr.addColorStop(0, `hsla(0,0%,92%,${0.2 * al})`);        // empty floating crystals: see-through, no colour
      gr.addColorStop(1, `hsla(0,0%,80%,${0.07 * al})`);
      g.fillStyle = gr;
      g.fill();
      // --- galaxy liquid inside the crystal: rises with the song, same colours and stars as the glass bar ---
      if (liqProg > 0.01) {
        const tkc = Math.min(1, LIQUID_TINT * tintAmt);
        const Hc = (b) => Math.round(palB(b));
        const A = Math.min(1, al * 1.5);
        const ytop = R - 2 * R * liqProg;                    // water level (the crystal spans -R ... +R)
        const amp = Math.max(0.8, R * 0.035) + (mode === "sync" ? bass * energy * R * 0.06 : 0);
        const surfC = (x) => ytop + Math.sin(x * 0.14 + t * 2.1 + s.hue) * amp;
        g.save();
        g.clip();                                            // clip to the crystal outline (still the current path)
        g.rotate(-s.rot);                                    // the water stays level while the crystal turns
        g.beginPath();
        g.moveTo(-R * 1.4, R * 1.4);
        for (let x = -R * 1.4; x <= R * 1.4; x += 3) g.lineTo(x, surfC(x));
        g.lineTo(R * 1.4, R * 1.4);
        g.closePath();
        const lgc = g.createLinearGradient(0, ytop, 0, R);
        // theme colour at the start, fading to black after a shatter
        lgc.addColorStop(0, `hsla(${Hc(195)},${mN(90, 4, blackK) * tintAmt}%,${mN(68, 10, blackK)}%,${0.7 * A})`);
        lgc.addColorStop(0.4, `hsla(${Hc(250)},${mN(80, 4, blackK) * tintAmt}%,${mN(56, 5, blackK)}%,${0.75 * A})`);
        lgc.addColorStop(1, `hsla(${Hc(280)},${mN(75, 4, blackK) * tintAmt}%,${mN(34, 2, blackK)}%,${0.8 * A})`);
        g.fillStyle = lgc;
        g.fill();
        // stars inside the liquid
        if (!s.fs) s.fs = Array.from({ length: 9 }, () => ({ x: (Math.random() * 2 - 1) * R, y: (Math.random() * 2 - 1) * R, r: 0.6 + Math.random() * 1.3, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 1.8 }));
        const csr = Math.cos(s.rot), snr = Math.sin(s.rot);
        g.fillStyle = "#f0f5ff";
        for (const st of s.fs) {
          const px = st.x * csr - st.y * snr, py = st.x * snr + st.y * csr;
          if (py < ytop + 1) continue;
          g.globalAlpha = Math.min(1, (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * st.sp + st.ph), 2)) * A);
          g.beginPath();
          g.arc(px, py, st.r * (1 + 0.5 * starPulse), 0, 6.2832);
          g.fill();
        }
        g.globalAlpha = 1;
        // glowing surface line
        g.beginPath();
        for (let x = -R * 1.4; x <= R * 1.4; x += 3) { if (x === -R * 1.4) g.moveTo(x, surfC(x)); else g.lineTo(x, surfC(x)); }
        g.lineWidth = 1.2;
        g.strokeStyle = `hsla(${Hc(200)},${100 * tintAmt}%,90%,${0.8 * A})`;
        g.stroke();
        g.restore();
        shardPath(g, s.kind, R);                             // rebuild the outline path for the lines drawn after this block
      }
      g.lineWidth = 1;
      g.lineJoin = "round";
      g.strokeStyle = `rgba(228,230,236,${0.4 * al})`;
      g.shadowColor = `rgba(190,195,210,${0.7 * al})`;
      g.shadowBlur = 10 * s.d;
      g.stroke();
      g.shadowBlur = 0;
      g.beginPath();
      for (const p of pts) { g.moveTo(0, 0); g.lineTo(p[0], p[1]); }
      g.strokeStyle = `rgba(228,230,236,${0.13 * al})`;
      g.stroke();
      g.restore();
    }
    // pieces of broken crystals
    for (let i = space.frags.length - 1; i >= 0; i--) {
      const fr = space.frags[i];
      fr.x += fr.vx * dt; fr.y += fr.vy * dt;
      // Clamp per-frame fragment rotation delta so fast spin impulses transition smoothly
      fr.rot += Math.max(-0.25, Math.min(0.25, fr.spin * dt));
      const fd = Math.exp(-dt * 1.6);
      fr.vx *= fd; fr.vy *= fd;
      fr.life -= dt / 1.6;
      if (fr.life <= 0) { space.frags.splice(i, 1); continue; }
      const al = a * fr.life;
      g.save();
      g.translate(fr.x, fr.y);
      g.rotate(fr.rot);
      shardPath(g, fr.kind, fr.R);
      g.fillStyle = `hsla(0,0%,90%,${0.3 * al})`;
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = `rgba(235,240,255,${0.6 * al})`;
      g.stroke();
      g.restore();
    }
  }

  // clear the solid dark box behind the Up Next panel so it floats
  function clearPanelBg() {
    if (!document.body.classList.contains("ytm-player-open")) return;
    const root = document.querySelector("ytmusic-player-page #side-panel");
    if (!root) return;
    const SKIP = "button, a, img, tp-yt-paper-tab, tp-yt-paper-button, ytmusic-chip-cloud-chip-renderer, ytmusic-button-renderer, yt-button-shape, ytmusic-thumbnail-renderer, yt-img-shadow, ytmusic-player-queue-item, ytmusic-playlist-panel-video-renderer, ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, tp-yt-paper-toggle-button, tp-yt-paper-spinner";
    const stack = [[root, 0]];
    while (stack.length) {
      const [el, d] = stack.pop();
      if (d > 0 && !el.dataset.ytmClr && !el.matches(SKIP)) {
        const c = getComputedStyle(el);
        const m = c.backgroundColor.match(/rgba?\(([^)]+)\)/);
        let al = 0;
        if (m) { const n = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat); al = n.length > 3 ? n[3] : 1; }
        const hasImg = !!c.backgroundImage && c.backgroundImage !== "none";
        const bw = el.getBoundingClientRect().width;
        if ((al > 0.05 || hasImg) && bw > 120) {
          el.style.setProperty("background", "transparent", "important");
          el.dataset.ytmClr = "1";
        }
        if (bw > 120 && c.boxShadow && c.boxShadow !== "none") {        // shadows around the panel look like a darker box
          el.style.setProperty("box-shadow", "none", "important");
          el.dataset.ytmClr = "1";
        }
      }
      if (d < 8) for (const ch of el.children) stack.push([ch, d + 1]);
    }
  }
  setInterval(clearPanelBg, 800);

  // ----- the song progress fills the glass block like a liquid galaxy -----
  let liqProg = 0;
  let starPulse = 0;                              // slow, smoothed beat level used by every star in the block (no flicker)
  let tintHue = 250, tintAmt = 0;                 // the page colour (from the theme), eased, used to tint the liquid
  let lastSongId = "", songTurn = 0, paintedThisSong = false;
  let crystalOrder = Object.values(mosaic).reduce((mx, v) => Math.max(mx, (v && v[3]) || 0), 0);
  const mixHue = (base, to, k) => (base + (((to - base + 540) % 360) - 180) * k + 360) % 360;
  const liqStars = Array.from({ length: 110 }, () => ({ u: Math.random(), v: Math.random(), r: 0.4 + Math.random() * 1.5, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 1.8 }));
  const drops = [];                               // colour poured out of shattered crystals, falling
  const stains = [];                              // colour that has landed in the liquid and slowly spreads and fades
  const STAIN_LIFE = 90;                          // seconds until a stain has faded away

  function stepDrops(g, reg, dt, t) {
    const liqTop = reg.y + reg.h * (1 - liqProg), floor = reg.y + reg.h;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.delay > 0) { d.delay -= dt; continue; }
      d.vy += 700 * dt;
      d.y += d.vy * dt;
      const inLiquid = liqProg > 0.02 && d.y >= liqTop;
      if (inLiquid || d.y >= floor) {
        if (stains.length < 300) stains.push({ u: Math.max(0.05, Math.min(0.95, (d.x - reg.x) / reg.w)), off: Math.max(0, floor - d.y), hue: d.hue, sat: d.sat, r: d.r * 5 + 8, born: t, ph: Math.random() * 6.283 });
        drops.splice(i, 1);
        continue;
      }
      g.save();
      g.globalCompositeOperation = "lighter";
      const tail = Math.min(26, d.vy * 0.05);
      const gr = g.createLinearGradient(d.x, d.y - tail, d.x, d.y);
      gr.addColorStop(0, `hsla(${d.hue},90%,60%,0)`);
      gr.addColorStop(1, `hsla(${d.hue},90%,65%,0.85)`);
      g.strokeStyle = gr; g.lineWidth = d.r * 0.8; g.lineCap = "round";
      g.beginPath(); g.moveTo(d.x, d.y - tail); g.lineTo(d.x, d.y); g.stroke();
      g.fillStyle = `hsla(${d.hue},95%,75%,0.9)`;
      g.beginPath(); g.arc(d.x, d.y, d.r * 0.7, 0, 6.2832); g.fill();
      g.restore();
    }
  }

  // A song is finished: the liquid turns ONE triangle into that song's colour.
  // Empty triangles are used first (a visible one, picked at random). When every triangle has a colour, the OLDEST one is repainted.
  function paintOne(reg, songHue) {
    if (!GLASS_MEMORY || !reg || !reg.shards) return;
    const all = reg.shards.filter((s) => s.key && !s.dying && !s.leaving && !s.onyx);
    if (!all.length) return;
    const empty = all.filter((s) => (s.pk || 0) < 0.5);
    let pick;
    if (empty.length) {
      const vis = empty.filter((s) => s.depth > 0.35 && s.cy > 0 && s.cy < reg.h);
      const pool = vis.length ? vis : empty;
      pick = pool[(Math.random() * pool.length) | 0];
    } else {
      pick = all.reduce((a, b) => ((a.order || 0) <= (b.order || 0) ? a : b));
    }
    if (onyxPending) {                               // the bar was shattered during this song: it ends as a permanent ONYX crystal
      pick.onyx = true;
      pick.order = ++crystalOrder;
      delete pick.drain;
      pick.pH = 0; pick.pS = 0; pick.pL = 10; pick.tk = 1;
      if ((pick.pk || 0) < 0.5) { pick.pk = 0.02; pick.pgrow = true; } else { pick.pk = 1; pick.pgrow = false; }
      mosaic[pick.key] = [0, 0, 10, pick.order, 1];
      mosaicSave();
      onyxPending = false;
      return;
    }
    const PC = palCol(pick.pal || 0);                // the colour comes from this song's theme palette
    const h = PC.h;
    const s = PC.s;                                    // white / grey song = grey crystal
    const l = Math.min(70, Math.max(46, PC.l));
    pick.order = ++crystalOrder;
    delete pick.drain;
    if ((pick.pk || 0) < 0.5) {                  // empty triangle: the colour grows in
      pick.pH = h; pick.pS = s; pick.pL = l; pick.pk = 0.02; pick.pgrow = true; pick.tk = 1;
    } else {                                     // oldest triangle: old colour melts into the new one
      pick.nH = h; pick.nS = s; pick.nL = l; pick.tk = 0;
    }
    mosaic[pick.key] = [Math.round(h), Math.round(s), Math.round(l), pick.order];
    mosaicSave();
  }

  function drawLiquid(g, reg, a, t) {
    const p = reg.pieces[0];
    if (!p || a < 0.02) return;
    const level = p.h * liqProg;
    if (level < 2) return;
    const top = p.y + p.h - level, bot = p.y + p.h + 4;
    const amp = 2.2 + (mode === "sync" ? bass * energy * 5 : 0);
    // every colour moves toward the page colour (keeping a little spread between them so it still looks like a galaxy)
    const tk = Math.min(1, LIQUID_TINT * tintAmt);
    const Hh = (b) => Math.round(palB(b));
    const bk = blackK;                                              // 0 = theme colour, 1 = black (after a shatter)
    const surf = (x) => top + Math.sin(x * 0.13 + t * 2.1) * amp + Math.sin(x * 0.07 - t * 1.3) * amp * 0.6;
    g.save();
    g.beginPath();
    g.moveTo(p.x - 3, bot);
    for (let x = p.x - 3; x <= p.x + p.w + 3; x += 3) g.lineTo(x, surf(x));
    g.lineTo(p.x + p.w + 3, bot);
    g.closePath();
    const lg = g.createLinearGradient(0, top, 0, p.y + p.h);
    // starts as the theme colour (light on top, deeper below), fades to deep-space black after a crystal is shattered
    lg.addColorStop(0, `hsla(${Hh(280)},${mN(72, 4, bk) * tintAmt}%,${mN(48, 8, bk)}%,${0.9 * a})`);
    lg.addColorStop(0.5, `hsla(${Hh(270)},${mN(74, 4, bk) * tintAmt}%,${mN(34, 4, bk)}%,${0.94 * a})`);
    lg.addColorStop(1, `hsla(${Hh(260)},${mN(70, 4, bk) * tintAmt}%,${mN(22, 2, bk)}%,${0.97 * a})`);
    g.fillStyle = lg;
    g.fill();
    g.save();
    g.clip();
    g.globalCompositeOperation = "lighter";
    const mw = g.createLinearGradient(p.x - 10, top, p.x + p.w + 10, top + level);   // a faint milky-way band
    mw.addColorStop(0, "rgba(255,255,255,0)");
    mw.addColorStop(0.5, `hsla(${Hh(290)},${35 * tintAmt}%,80%,${0.11 * a * (1 - 0.75 * bk)})`);
    mw.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = mw;
    g.fillRect(p.x - 4, top - 10, p.w + 8, level + 14);
    const blobs = [[300, 0.3, 0.7, 0.35], [20, 0.75, 0.4, 0.28], [330, 0.5, 0.15, 0.3]];   // very faint drifting nebula clouds
    blobs.forEach(([hu, bx, by, sp], i) => {
      const cx = p.x + p.w * (bx + 0.45 * Math.sin(t * sp + i * 2)), cy = top + level * (by + 0.35 * Math.cos(t * sp * 0.8 + i)), R = p.w * 1.1;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, `hsla(${Hh(hu)},${60 * tintAmt}%,45%,${0.16 * a * (1 - 0.9 * bk)})`);
      gr.addColorStop(1, `hsla(${Hh(hu)},${60 * tintAmt}%,45%,0)`);
      g.fillStyle = gr;
      g.fillRect(p.x - 4, top - 10, p.w + 8, level + 14);
    });
    // colour that was poured out of shattered crystals: stains the black liquid, spreads slowly and fades
    const floorY = p.y + p.h;
    for (let i = stains.length - 1; i >= 0; i--) {
      const s = stains[i], age = t - s.born, life = 1 - age / STAIN_LIFE;
      if (life <= 0) { stains.splice(i, 1); continue; }
      const sx = p.x + s.u * p.w + Math.sin(t * 0.3 + s.ph) * 3;
      const sy = floorY - s.off - age * 0.4 + Math.cos(t * 0.25 + s.ph) * 3;
      const R = s.r * (1 + Math.min(1.6, age * 0.05));
      if (sy + R < top) continue;
      const gr = g.createRadialGradient(sx, sy, 0, sx, sy, R);
      gr.addColorStop(0, `hsla(${s.hue},${Math.max(60, s.sat)}%,55%,${0.5 * life * a})`);
      gr.addColorStop(1, `hsla(${s.hue},${Math.max(60, s.sat)}%,55%,0)`);
      g.fillStyle = gr;
      g.fillRect(sx - R, sy - R, R * 2, R * 2);
    }
    for (const st of liqStars) {                                    // stars inside the liquid: steady twinkle, size/brightness follow the smoothed beat
      const sx = p.x + st.u * p.w, sy = p.y + st.v * p.h;
      if (sy < top) continue;
      const tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * st.sp + st.ph), 2);
      g.globalAlpha = Math.min(1, tw * (1 + 0.35 * starPulse) * a);
      g.fillStyle = "rgba(240,245,255,1)";
      g.beginPath();
      g.arc(sx, sy, st.r * (1 + 0.5 * starPulse), 0, 6.2832);
      g.fill();
    }
    g.restore();
    g.beginPath();                                                  // glowing surface line
    for (let x = p.x - 3; x <= p.x + p.w + 3; x += 3) { const y = surf(x); if (x === p.x - 3) g.moveTo(x, y); else g.lineTo(x, y); }
    g.lineWidth = 1.6;
    g.strokeStyle = `hsla(${Hh(200)},${100 * tintAmt * (1 - bk)}%,${mN(90, 70, bk)}%,${0.85 * a})`;
    g.shadowColor = `hsla(${Hh(200)},${100 * tintAmt * (1 - bk)}%,${mN(75, 85, bk)}%,${0.6 * a})`;
    g.shadowBlur = 8;
    g.stroke();
    g.restore();
  }

  // Sparkles: a star twinkles in and out at every corner where 6 triangles meet and every one of them is filled.
  // They follow the cylinder turning and climbing, and the more crystals get filled, the more corners qualify.
  function drawVertexSparkles(g, reg, dt, t) {
    if (!SPARKLES_ON || !reg.verts) return;
    for (const v of reg.verts) {
      let ok = true;
      for (const sh of v.tris) {
        if (sh.gone || (sh.pk || 0) < 0.97 || sh.pgrow || sh.drain !== undefined || Math.abs(sh.ox) + Math.abs(sh.oy) > 2) { ok = false; break; }
      }
      if (!ok) { v.age = -1; continue; }
      if (v.age < 0) {
        if (t < v.nt) continue;
        v.age = 0; v.dur = 1.8 + Math.random() * 2.6; v.sz = 0.8 + Math.random() * 0.6;
      }
      v.age += dt;
      if (v.age >= v.dur) { v.age = -1; v.nt = t + SPARKLE_GAP_MIN + Math.random() * Math.max(0.1, SPARKLE_GAP_MAX - SPARKLE_GAP_MIN); continue; }
      const a = (v.x / reg.Pw) * TAU + t * GLASS_SPIN;
      const c = Math.cos(a);
      if (c < 0.15) continue;                                  // round the back of the cylinder
      const cx = reg.x + reg.w / 2 + (reg.w / 2) * Math.sin(a);
      const yy = (((v.y - t * GLASS_RISE) % reg.Ph) + reg.Ph) % reg.Ph;
      const cy = reg.y + yy - reg.m;
      if (cy < reg.y + 3 || cy > reg.y + reg.h - 3) continue;
      const k = Math.pow(Math.sin(Math.PI * v.age / v.dur), 1.5);   // fades smoothly in, then out
      g.save();
      g.globalAlpha = Math.min(1, k * reg.a * (0.4 + 0.6 * c));
      const t0 = v.tris[0];
      if (t0 && !t0.onyx && (t0.pS || 0) > 10) {                   // a soft glow in the song's colour around the white star
        const gr = SPARKLE_SIZE * v.sz * 2.4 * (0.6 + 0.5 * k);
        const gg = g.createRadialGradient(cx, cy, 0, cx, cy, gr);
        gg.addColorStop(0, `hsla(${Math.round(t0.pH)},90%,70%,0.25)`);
        gg.addColorStop(1, `hsla(${Math.round(t0.pH)},95%,70%,0)`);
        g.fillStyle = gg;
        g.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
      }
      g.globalAlpha *= 0.85;
      drawStar(g, cx, cy, SPARKLE_SIZE * v.sz * (0.6 + 0.5 * k) * (0.6 + 0.4 * c), 1);
      g.restore();
    }
  }

  // The galaxy bar as a showpiece: a glass vial with metal caps, glass shading and a soft aura in the song's colour.
  function drawAura(g, reg, a) {
    const p = reg.pieces[0];
    if (!p || a < 0.02) return;
    const sat = Math.round(70 * Math.max(0.15, tintAmt) * (1 - 0.8 * blackK));
    g.save();
    g.shadowColor = `hsla(${Math.round(tintHue)},${sat}%,62%,${0.5 * a})`;
    g.shadowBlur = 30;
    g.strokeStyle = `hsla(${Math.round(tintHue)},${sat}%,76%,${0.2 * a})`;
    g.lineWidth = 1.5;
    g.beginPath();
    vialPath(g, p, 0);
    g.stroke();
    g.restore();
  }

  function drawVialShell(g, reg, a0, t) {
    const a = a0;
    const p = reg.pieces[0];
    if (!p || a < 0.02 || reg.ghost) return;
    const x = p.x, y = p.y, w = p.w, h = p.h;
    const capH = 14;
    // round volume: darker toward both sides
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, `rgba(0,0,0,${0.16 * a})`);
    gr.addColorStop(0.24, "rgba(0,0,0,0)");
    gr.addColorStop(0.76, "rgba(0,0,0,0)");
    gr.addColorStop(1, `rgba(0,0,0,${0.2 * a})`);
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    { const a = a0 * (reg.goldK || 0);       // the golden fairy-wing layer only appears once EVERY crystal is filled
    if (a > 0.01) {
    // ---- celestial layer: an ink-wash indigo sky, a drifting nebula, a gold constellation and falling gold dust ----
    const M0 = window.__izuMain || { h: 250, amt: 0.6 };
    const nh = Math.round(M0.h), na = Math.max(0.25, M0.amt);
    // fairy-wing colour: deep night at the top, then magenta / violet / teal / amber veils in the song's colours, and a golden shimmer gathering toward the bottom
    const PL = (M0.pal && M0.pal.length) ? M0.pal : null;
    const sw = na > 0.4 ? 1 : na * 2.5;                                  // grey songs stay silvery
    const wing = [335 + ((nh - 335 + 540) % 360 - 180) * 0.2, 282 + ((nh - 282 + 540) % 360 - 180) * 0.2, 188, 38];
    const wg = g.createLinearGradient(0, y, 0, y + h);
    wg.addColorStop(0, `hsla(${232 + ((nh - 232 + 540) % 360 - 180) * 0.25},55%,14%,${0.55 * a})`);
    wg.addColorStop(0.3, `hsla(${wing[1]},${48 * sw}%,24%,${0.4 * a})`);
    wg.addColorStop(0.62, `hsla(${wing[0]},${58 * sw}%,34%,${0.34 * a})`);
    wg.addColorStop(1, `hsla(${wing[3]},${70 * sw}%,42%,${0.4 * a})`);
    g.fillStyle = wg;
    g.fillRect(x, y, w, h);
    g.globalCompositeOperation = "screen";
    for (let i = 0; i < 4; i++) {                                        // translucent wing veils that drift and overlap
      const f = (i + 0.5) / 4;
      const by = y + f * h + Math.sin(t * 0.16 + i * 2.3) * h * 0.05, bx2 = x + w * (0.5 + 0.3 * Math.sin(t * 0.12 + i * 1.9));
      const br = Math.max(w * 1.4, h * 0.15);
      const bh = i < 3 && PL && PL[0].s > 20 ? (wing[i] * 0.5 + PL[Math.min(PL.length - 1, i * 2)].h * 0.5) : wing[i];
      const bg = g.createRadialGradient(bx2, by, 0, bx2, by, br);
      bg.addColorStop(0, `hsla(${bh},${70 * sw}%,${58 + i * 3}%,${0.34 * a})`);
      bg.addColorStop(1, `hsla(${bh},${70 * sw}%,58%,0)`);
      g.fillStyle = bg;
      g.fillRect(x, by - br, w, br * 2);
    }
    // the golden hem: warm light rising from the bottom tip, like the tulle of the dress
    const hem = g.createLinearGradient(0, y + h, 0, y + h * 0.55);
    hem.addColorStop(0, `hsla(40,95%,62%,${0.5 * a})`);
    hem.addColorStop(0.35, `hsla(34,90%,50%,${0.2 * a})`);
    hem.addColorStop(1, "hsla(36,90%,58%,0)");
    g.fillStyle = hem;
    g.fillRect(x, y + h * 0.55, w, h * 0.45);
    g.globalCompositeOperation = "source-over";
    // fine gold wing veins that fork down the glass
    g.save();
    g.lineWidth = 0.5;
    g.strokeStyle = `rgba(246,214,150,${0.2 * a})`;
    for (let v = 0; v < 3; v++) {
      const vx = x + w * (0.25 + v * 0.25);
      g.beginPath();
      g.moveTo(vx, y + h * 0.08);
      g.bezierCurveTo(vx + w * 0.25, y + h * 0.3, vx - w * 0.25, y + h * 0.55, vx + w * (v - 1) * 0.3, y + h * 0.95);
      g.stroke();
    }
    g.restore();
    // constellation: fixed gold points joined by hairlines, with small four-point glints
    const CP = [[0.3, 0.07], [0.68, 0.14], [0.45, 0.22], [0.72, 0.31], [0.28, 0.4], [0.6, 0.5], [0.34, 0.62], [0.7, 0.72], [0.45, 0.83], [0.62, 0.93]];
    const CL = [[0, 2], [2, 1], [2, 3], [3, 5], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]];
    g.save();
    g.lineWidth = 0.6;
    g.strokeStyle = `rgba(236,208,140,${0.28 * a})`;
    g.beginPath();
    for (const [i, j] of CL) {
      g.moveTo(x + CP[i][0] * w, y + CP[i][1] * h);
      g.lineTo(x + CP[j][0] * w, y + CP[j][1] * h);
    }
    g.stroke();
    for (let i = 0; i < CP.length; i++) {
      const px = x + CP[i][0] * w, py = y + CP[i][1] * h;
      const tw = 0.55 + 0.45 * Math.sin(t * (0.9 + i * 0.23) + i * 1.7);
      g.fillStyle = `rgba(250,226,160,${(0.55 + 0.4 * tw) * a})`;
      g.beginPath(); g.arc(px, py, 0.9 + (i % 3) * 0.35, 0, 6.2832); g.fill();
      if (i % 3 === 0) {                                                // a fine gold glint
        const L = (3 + 3 * tw) * (w / 70 + 0.5);
        g.strokeStyle = `rgba(255,236,180,${0.8 * tw * a})`;
        g.lineWidth = 0.6;
        g.beginPath(); g.moveTo(px - L, py); g.lineTo(px + L, py); g.moveTo(px, py - L); g.lineTo(px, py + L); g.stroke();
      }
    }
    // gold dust drifting slowly upward, like the glitter on the dress
    for (let i = 0; i < 40; i++) {
      const sp = 0.012 + (i % 5) * 0.004;
      const dy0 = (((i * 0.6180339 + 0.37) - t * sp) % 1 + 1) % 1, dy = Math.pow(dy0, 0.55);   // more dust toward the bottom
      const dx = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 0.84 + 0.08 + Math.sin(t * 0.4 + i) * 0.02;
      const tw = 0.4 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + (i % 7) * 0.2) + i * 2.1), 2);
      g.fillStyle = `rgba(250,222,150,${(0.4 + 0.5 * dy) * tw * a})`;
      g.beginPath(); g.arc(x + dx * w, y + dy * h, 0.5 + (i % 4) * 0.22 + dy * 0.3, 0, 6.2832); g.fill();
    }
    g.restore();
    } }
    // glass reflections running down the tube
    const strip = (sx, sw, al) => {
      const vg = g.createLinearGradient(0, y + capH * 0.8, 0, y + h - capH * 0.8);
      vg.addColorStop(0, "rgba(255,255,255,0)");
      vg.addColorStop(0.1, `rgba(255,255,255,${al * a})`);
      vg.addColorStop(0.8, `rgba(255,255,255,${al * 0.45 * a})`);
      vg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = vg;
      g.beginPath();
      if (g.roundRect) g.roundRect(sx, y + capH * 0.8, sw, h - capH * 1.6, sw / 2); else g.rect(sx, y + capH * 0.8, sw, h - capH * 1.6);
      g.fill();
    };
    strip(x + w * 0.14, Math.max(3, w * 0.085), 0.26);
    strip(x + w * 0.27, Math.max(1.5, w * 0.025), 0.12);
    strip(x + w * 0.8, Math.max(2, w * 0.04), 0.1);
  }

  // ----- the elven frame: a fine silver-gold line, a crown of slender leaves, gems in the song's colour, an orbit ring, climbing leaves -----
  function leaf(g, x, y, ang, len, wid, alpha, hue) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.45, -wid, len, 0);
    g.quadraticCurveTo(len * 0.45, wid, 0, 0);
    const lg = g.createLinearGradient(0, 0, len, 0);
    lg.addColorStop(0, `hsla(${hue},60%,92%,${0.1 * alpha})`);
    lg.addColorStop(1, `hsla(${hue},70%,92%,${0.5 * alpha})`);
    g.fillStyle = lg;
    g.fill();
    g.lineWidth = 0.7;
    g.strokeStyle = `hsla(${hue},65%,90%,${0.7 * alpha})`;
    g.stroke();
    g.beginPath();                                              // the leaf's middle vein
    g.moveTo(len * 0.06, 0);
    g.lineTo(len * 0.85, 0);
    g.lineWidth = 0.4;
    g.strokeStyle = `hsla(${hue},65%,92%,${0.45 * alpha})`;
    g.stroke();
    g.restore();
  }

  function gemAt(g, gx, gy, r, alpha, t, hue, sat) {
    const gm = g.createRadialGradient(gx, gy, 0, gx, gy, r * 3.2);
    gm.addColorStop(0, `hsla(${hue},${sat}%,82%,${0.9 * alpha})`);
    gm.addColorStop(0.3, `hsla(${hue},${sat}%,64%,${0.5 * alpha})`);
    gm.addColorStop(1, `hsla(${hue},${sat}%,55%,0)`);
    g.fillStyle = gm;
    g.fillRect(gx - r * 3.2, gy - r * 3.2, r * 6.4, r * 6.4);
    g.save();
    g.globalAlpha *= alpha;
    drawStar(g, gx, gy, r * (1.5 + 0.2 * Math.sin(t * 1.6)), 1);
    g.restore();
  }

  function drawElvenFrame(g, reg, a, t) {
    const p = reg.pieces[0];
    if (!p || a < 0.02 || reg.ghost) return;
    const x = p.x, y = p.y, w = p.w, h = p.h, cx = x + w / 2;
    const tH = Math.min(w * 0.7, h * 0.14);
    const M_ = window.__izuMain || { h: 250, amt: 0.6 }, bk_ = window.__izuOnyxK || 0;
    const th = Math.round(M_.h), sat = Math.round(75 * Math.max(0.12, M_.amt) * (1 - 0.8 * bk_));
    const pearl = 48;                                             // pale gold / silver for all the filigree
    g.save();
    // fine double line around the vial, silver at the sides and warm at both tips
    const gk = reg.goldK || 0;
    g.lineJoin = "round";
    if (gk < 0.99) {                                              // plain silver line while the bar is still filling
      g.strokeStyle = `rgba(226,230,240,${0.62 * a * (1 - gk)})`;
      g.lineWidth = 1.1;
      g.beginPath(); vialPath(g, p, 0); g.stroke();
    }
    if (gk > 0.01) {                                              // golden border + glow, only when every crystal is filled
      const eg = g.createLinearGradient(0, y, 0, y + h);
      eg.addColorStop(0, `hsla(44,85%,78%,${0.95 * a * gk})`);
      eg.addColorStop(0.25, `hsla(42,60%,68%,${0.8 * a * gk})`);
      eg.addColorStop(0.75, `hsla(42,60%,68%,${0.8 * a * gk})`);
      eg.addColorStop(1, `hsla(44,85%,78%,${0.95 * a * gk})`);
      g.shadowColor = `hsla(44,90%,70%,${0.5 * a * gk})`;
      g.shadowBlur = 9;
      g.strokeStyle = eg;
      g.lineWidth = 1.3;
      g.beginPath(); vialPath(g, p, 0); g.stroke();
      g.shadowBlur = 0;
      g.lineWidth = 0.6;
      g.strokeStyle = `hsla(44,70%,80%,${0.28 * a * gk})`;
      g.beginPath(); vialPath(g, p, 4); g.stroke();
    }
    if (playerIsOpen && h > 200) {
      // a glowing star-gem at each tip, in the song's colour
      gemAt(g, cx, y + 13, Math.max(2.6, w * 0.05), a, t, th, sat);
      gemAt(g, cx, y + h - 13, Math.max(2.6, w * 0.05), a, t + 1.7, th, sat);
    }
    g.restore();
  }

  let gLast = performance.now(), gT = 0;
  function glassFrame(t) {
    if (!drag.on && t - gLast < 1000 / GLASS_FPS - 4) { requestAnimationFrame(glassFrame); return; }
    const dt = Math.min(0.05, (t - gLast) / 1000);
    gLast = t;
    gT += dt;
    gctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    gctx.clearRect(0, 0, innerWidth, innerHeight);
    stepFade(dt);
    placeBar();

    // colour <-> black (colour at the start, black after a shatter)
    blackK += (blackTarget - blackK) * Math.min(1, dt * BLACK_SPEED);
    if (Math.abs(blackTarget - blackK) < 0.002) blackK = blackTarget;
    window.__izuOnyxK = blackK;                  // Part 2 (page background) reads this, so the whole theme can turn onyx with the liquid

    const wantFloat = playerIsOpen ? 1 : 0;
    const wantGlass = regions.glass.on ? 1 : 0;
    styleA.float += (wantFloat - styleA.float) * Math.min(1, dt * 3);
    styleA.glass += (wantGlass - styleA.glass) * Math.min(1, dt * 3);

    const v = document.querySelector("video");
    const dur = v && isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
    const curT = v ? v.currentTime : 0;
    const hasActiveTrack = !!(v && !v.ended && dur > 0 && (curT > 0.05 || liqProg > 0.005));
    const progTarget = dur > 0 ? Math.min(1, Math.max(0, curT / dur)) : 0;
    liqProg += (progTarget - liqProg) * Math.min(1, dt * 6);

    // ----- colour memory: each song turns ONE triangle into its colour -----
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    const songId = (md && md.title ? md.title : "") + "|" + (md && md.artist ? md.artist : "") + "|" + Math.round(dur);
    if (songId !== lastSongId && dur > 0) {
      // a song was skipped half way: it still leaves its colour (the page colour has not changed yet at this moment)
      if (lastSongId !== "" && !paintedThisSong && liqProg > 0.5) paintOne(regions.glass, tintTargetHue);
      lastSongId = songId;
      if (!onyxPending) blackTarget = 0;               // the onyx crystal has formed (or nothing was shattered): the next song starts in colour again
      songTurn++;
      paintedThisSong = false;
    }
    if (GLASS_MEMORY && hasActiveTrack && !paintedThisSong && progTarget >= 0.95) {
      paintOne(regions.glass, tintTargetHue);       // the liquid has filled the whole bar: it turns into a triangle
      paintedThisSong = true;
    }
    if (progTarget < 0.3) paintedThisSong = false;  // song restarted / repeated

    tintHue = mixHue(tintHue, tintTargetHue, Math.min(1, dt * 2.5));
    {
      const P = coverPal();                     // liquid colours glide to the new cover's palette
      if (P) { const g = [(P[1] || P[0]).h, P[0].h, (P[2] || P[1] || P[0]).h]; for (let q = 0; q < 3; q++) liqHues[q] = mixHue(liqHues[q], g[q], Math.min(1, dt * 2.5)); }
    }
    tintAmt += (tintTargetAmt - tintAmt) * Math.min(1, dt * 2.5);
    starPulse += ((mode === "sync" ? bass * energy : 0) - starPulse) * Math.min(1, dt * 4);
    const glow = 1 + 0.35 * starPulse;

    {
      const gr = regions.glass;
      if (!gr.goldT || t - gr.goldT > 200) {                    // is every crystal filled? (checked 5 times a second)
        gr.goldT = t;
        const sh = gr.shards;
        let n = 0, full = !!sh && sh.length > 0;
        if (full) for (const q of sh) { if (!q.key || q.dying || q.leaving) continue; n++; if ((q.pk || 0) < 0.98) { full = false; break; } }
        gr.goldTarget = full && n > 0 ? 1 : 0;
      }
      gr.goldK = (gr.goldK || 0) + ((gr.goldTarget || 0) - (gr.goldK || 0)) * Math.min(1, dt * 1.6);
    }
    window.__izuVial = regions.glass.on ? { pieces: regions.glass.pieces, a: regions.glass.a } : null;
    const allRegs = [
      ...ghosts.map((gh) => ({ key: "glass", reg: gh })),
      { key: "glass", reg: regions.glass },
    ];

    for (const { key, reg } of allRegs) {
      if (reg.ghost) {
        reg.a -= dt * 1.8;
        if (reg.a <= 0) continue;
      } else if (reg.on) {
        reg.a += (1 - reg.a) * Math.min(1, dt * 4);
        if (reg.broken && GLASS_REFORM_MS > 0 && performance.now() - reg.lastClick > GLASS_REFORM_MS) {
          reg.shards = genGlass(reg, reg.pieces, true);
          if (COLOUR_BACK_ON_REFORM) blackTarget = 0;   // fresh glass: the colour comes back
        }
      } else {
        reg.a += (0 - reg.a) * Math.min(1, dt * 4);
        if (reg.a < 0.01) continue;
      }
      if (!reg.Pw) continue;                      // nothing generated for this region

      if (!reg.ghost) drawAura(gctx, reg, reg.a);
      gctx.save();
      clipShape(gctx, reg);

      // Solid backdrop inside the block, then the rising galaxy liquid under the triangles
      if (!reg.ghost) {
        const bgGrad = gctx.createLinearGradient(reg.x, reg.y, reg.x + reg.w, reg.y + reg.h);
        bgGrad.addColorStop(0, "rgba(18, 22, 42, " + (0.45 * reg.a) + ")");
        bgGrad.addColorStop(1, "rgba(12, 14, 28, " + (0.52 * reg.a) + ")");
        gctx.fillStyle = bgGrad;
        gctx.fillRect(reg.x, reg.y, reg.w, reg.h);
      }

      for (let i = reg.shards.length - 1; i >= 0; i--) {
        const sh = reg.shards[i];
        const held = drag.on && drag.kind === "facet" && drag.obj === sh;
        placeFacet(reg, sh, gT);                  // cylinder turn + climb up the pole (smooth, no jumps)
        if (held) {
          sh.ox = mouse.x + drag.dx - (reg.x + sh.cx);
          sh.oy = mouse.y + drag.dy - (reg.y + sh.cy);
          sh.vx = sh.vy = 0;
        } else {
          // thrown / broken pieces keep flying and slow down
          sh.ox += sh.vx * dt; sh.oy += sh.vy * dt;
          const fd = Math.exp(-dt * 1.3);
          sh.vx *= fd; sh.vy *= fd;
          sh.spin += (0 - sh.spin) * Math.min(1, dt * 1.0);
          sh.ang += Math.max(-0.25, Math.min(0.25, sh.spin * dt));
        }
        if (sh.leaving) {                           // an onyx crystal that was pulled out: falls and fades
          sh.vy += 260 * dt;
          sh.la -= dt * 0.7;
          if (sh.la <= 0) { reg.shards.splice(i, 1); continue; }
        }
        if (sh.a < 1) sh.a = Math.min(1, sh.a + dt * 1.5);
        if (sh.pgrow) { sh.pk = Math.min(1, (sh.pk || 0) + dt * 0.7); if (sh.pk >= 1) sh.pgrow = false; }
        if (sh.drain !== undefined) {
          sh.drain -= dt;
          if (sh.drain <= 0) {
            sh.pk = Math.max(0, (sh.pk || 0) - dt * 0.8);
            if (sh.pk <= 0) { sh.pk = 0; delete sh.drain; }
          }
        }

        if (!held && sh.depth < 0.02) continue;   // round the back of the cylinder
        const wx = reg.x + sh.cx + sh.ox, wy = reg.y + sh.cy + sh.oy;
        if (!held && (wy < reg.y - 40 || wy > reg.y + reg.h + 40)) continue;   // outside the strip (where triangles wrap unseen)

        // colour: grown-in memory colour, or the old colour melting into a new one
        const pk = sh.pk || 0;
        let pH = sh.pH, pS = sh.pS, pL = sh.pL;
        if (sh.tk < 1) {
          sh.tk = Math.min(1, sh.tk + dt * 0.7);
          pH = mixHue(sh.pH, sh.nH, sh.tk);
          pS = sh.pS + (sh.nS - sh.pS) * sh.tk;
          pL = sh.pL + (sh.nL - sh.pL) * sh.tk;
          if (sh.tk >= 1) { sh.pH = sh.nH; sh.pS = sh.nS; sh.pL = sh.nL; }
        }
        const lit = held ? 1.9 : 1;
        const P = palCol(sh.pal || 0);
        const idleHue = (P.h + Math.sin(gT * 0.45 + sh.seed * 4) * 5 + 360) % 360;
        const hue = pk > 0 ? mixHue(idleHue, pH, pk) : idleHue;
        const sat = pk > 0 ? P.s + (pS - P.s) * pk : P.s;
        const baseL = P.l + (sh.cut - 1) * 10;
        const L = pk > 0 ? baseL * (1 - pk) + pL * pk : baseL;
        // real cylinder shading: bright in the middle, darker and thinner towards the sides
        const depthA = held ? 1 : 0.4 + 0.6 * Math.max(0, sh.depth);
        const al = reg.a * sh.a * depthA * (sh.la === undefined ? 1 : sh.la);
        const A = (x) => Math.min(1, x * al * glow * lit);
        const wave = Math.sin(gT * 1.2 + wx * 0.04 + wy * 0.015 + sh.seed * 3);
        const shimmer = (0.82 + 0.18 * wave) * (0.7 + 0.3 * Math.max(0, sh.depth));

        // Triangles still in their place on the cylinder: every CORNER is projected on its own, so neighbouring triangles share
        // exactly the same corners and fit against each other with no gaps (before, each one was just squashed around its middle).
        let tp = sh.pts;
        if (!held && Math.abs(sh.ox) + Math.abs(sh.oy) < 0.5 && Math.abs(sh.ang) < 0.01 && sh.sc > 0.02) {
          const ac = ((((sh.tx / reg.Pw) * TAU + gT * GLASS_SPIN + Math.PI) % TAU) + TAU) % TAU - Math.PI;
          const sA = Math.sin(Math.max(-1.5708, Math.min(1.5708, ac)));
          tp = sh.pts.map((q) => {
            const a = Math.max(-1.5708, Math.min(1.5708, ac + (q[0] / reg.Pw) * TAU));
            return [((reg.w / 2) * (Math.sin(a) - sA)) / sh.sc, q[1]];      // divided by sc: the drawing below scales x by sc again
          });
        }
        gctx.save();
        gctx.translate(wx, wy);
        gctx.scale(sh.sc, 1);
        gctx.rotate(sh.ang);
        tracePoly(gctx, tp, 0, 0);
        // empty crystals are plain see-through glass, no colour at all. Only a filled crystal gets its liquid's colour
        const pearlH = (hue + 40 + ((sh.seed * 97) % 90) + wave * 18 + 360) % 360;           // each empty crystal has its own soft wing-tint
        gctx.fillStyle = pk > 0 ? `hsla(${hue}, ${sat * CRYSTAL_SAT}%, ${L * CRYSTAL_DARK}%, ${A(0.12 * shimmer)})` : `hsla(${pearlH}, ${46 * Math.max(0.35, tintAmt)}%, 86%, ${A(0.2 * shimmer)})`;
        gctx.fill();
        if (pk > 0.05) {
          // painted crystal = a little block of the galaxy liquid: theme colour at the start, black after a shatter
          const E = sh.ext, ka = pk * al * glow * lit;
          // a filled crystal is ONE clean colour (its liquid): same hue top to bottom, just a little lighter on top, no clouds
          const sk = Math.min(1, 0.55 + pS / 110) * CRYSTAL_SAT, dk = CRYSTAL_DARK;   // vivid: even a soft palette colour keeps most of its richness
          const Hq0 = Math.round(pH);
          gctx.save();
          gctx.clip();                                              // stay inside the triangle (path is still the current one)
          const lq = gctx.createLinearGradient(0, -E, 0, E);
          if (sh.onyx) {
            // ONYX: deep glossy black, a faint cool sheen across it, a few fixed white stars
            lq.addColorStop(0, `hsla(225,10%,17%,${Math.min(1, 0.97 * al * pk)})`);
            lq.addColorStop(1, `hsla(225,12%,3%,${Math.min(1, 0.99 * al * pk)})`);
          } else {
            // FILLED crystal: black like onyx (only the faintest tint of the song colour); the colour lives in the stars inside
            // FILLED crystal: a luminous, translucent wing-cell, iridescent across its face (hue drifts one way, light fades the other)
            const wS = Math.min(100, 58 + pS * 0.42) * (1 - 0.8 * blackK);
            const wl = gctx.createLinearGradient(-E, -E * 0.9, E * 0.8, E);
            wl.addColorStop(0, `hsla(${(Hq0 - 22 + 360) % 360},${wS}%,${70 - 6 * blackK * 10}%,${Math.min(1, 0.8 * ka)})`);
            wl.addColorStop(0.55, `hsla(${Hq0},${wS}%,54%,${Math.min(1, 0.8 * ka)})`);
            wl.addColorStop(1, `hsla(${(Hq0 + 34) % 360},${wS}%,40%,${Math.min(1, 0.92 * ka)})`);
            lq.addColorStop(0, "rgba(0,0,0,0)");
            lq.addColorStop(1, "rgba(0,0,0,0)");
            gctx.fillStyle = wl;
          }
          if (sh.onyx) gctx.fillStyle = lq;
          gctx.fillRect(-E * 1.5, -E * 1.5, E * 3, E * 3);
          {
            const sg = gctx.createLinearGradient(-E, -E, E * 0.6, E * 0.6);      // the same faint cool sheen as onyx
            sg.addColorStop(0, `rgba(255,255,255,${(sh.onyx ? 0.14 : 0.3) * al})`);
            sg.addColorStop(0.5, "rgba(255,255,255,0)");
            gctx.fillStyle = sg;
            gctx.fillRect(-E * 1.5, -E * 1.5, E * 3, E * 3);
          }
          if (!sh.onyx) {
            // a faint living glow of the song's colour deep inside the crystal, slowly drifting, plus a soft light that sweeps down the bar
            gctx.globalCompositeOperation = "lighter";
            const nx = Math.sin(gT * 0.3 + sh.seed * 5) * E * 0.35, ny = E * 0.25 + Math.cos(gT * 0.23 + sh.seed * 3) * E * 0.25;
            const ng = gctx.createRadialGradient(nx, ny, 0, nx, ny, E * 1.05);
            ng.addColorStop(0, `hsla(${(Hq0 + 20) % 360},${Math.min(100, 65 + pS * 0.35) * (1 - 0.7 * blackK)}%,62%,${0.42 * ka})`);
            ng.addColorStop(1, `hsla(${Hq0},80%,40%,0)`);
            gctx.fillStyle = ng;
            gctx.fillRect(-E * 1.5, -E * 1.5, E * 3, E * 3);
            const bandY = ((gT * 55) % (reg.h + 260)) - 130 + reg.y, dy = (wy - bandY) / 70;
            const sweep = Math.exp(-dy * dy) * 0.22;
            if (sweep > 0.01) {
              gctx.fillStyle = `hsla(${Hq0},60%,78%,${sweep * ka})`;
              gctx.fillRect(-E * 1.5, -E * 1.5, E * 3, E * 3);
            }
            gctx.globalCompositeOperation = "source-over";
          }
          // stars: onyx crystals keep a few fixed white ones; every other filled crystal glows with stars in the SONG'S colour
          const isc = 1 / Math.max(0.4, sh.sc);
          const nStars = sh.onyx ? 5 : CRYSTAL_STARS;
          const starSat = Math.min(100, 62 + pS * 0.45) * (1 - 0.75 * blackK);
          for (let q = 0; q < nStars; q++) {
            const sx = Math.sin(sh.seed * 13 + q * 2.1) * E * 0.5, sy = Math.cos(sh.seed * 7 + q * 3.3) * E * 0.45;
            const tw = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(gT * (0.8 + q * 0.37) + sh.seed * 9 + q), 2);
            const big = 0.7 + (q % 3) * 0.3;
            if (sh.onyx) {
              gctx.fillStyle = "#ffffff";
              gctx.globalAlpha = Math.min(1, tw * ka * 0.9);
            } else {
              const sHue = (Hq0 + ((q * 47) % 41) - 20 + 360) % 360;                 // a little variation, all around the song's colour
              const core = q % 3 === 2 ? `hsl(${sHue} ${starSat * 0.3}% 96%)` : `hsl(${sHue} ${starSat * 0.6}% 88%)`;
              gctx.globalAlpha = Math.min(1, tw * ka * 0.95);
              gctx.fillStyle = core;
            }
            gctx.beginPath();
            gctx.ellipse(sx, sy, big * isc, big, 0, 0, 6.2832);
            gctx.fill();
            if (!sh.onyx && q === 0 && tw > 0.55) {                  // one star per crystal glints with a fine cross
              const L2 = big * 4.2 * (tw - 0.3);
              gctx.globalAlpha = Math.min(1, (tw - 0.3) * ka * 0.7);
              gctx.lineWidth = 0.5;
              gctx.strokeStyle = gctx.fillStyle;
              gctx.beginPath();
              gctx.moveTo(sx - L2 * isc, sy); gctx.lineTo(sx + L2 * isc, sy);
              gctx.moveTo(sx, sy - L2); gctx.lineTo(sx, sy + L2);
              gctx.stroke();
            }
          }
          gctx.globalAlpha = 1;
          gctx.restore();
          tracePoly(gctx, tp, 0, 0);                                // rebuild the outline for the edge line below
        }
        gctx.lineWidth = (pk > 0.1 ? 0.6 : 0.5) / Math.max(0.35, sh.sc);
        gctx.lineJoin = "round";
        gctx.strokeStyle = pk > 0.1
          ? (sh.onyx ? `rgba(205,210,222,${Math.min(1, 0.3 * al * lit)})` : `hsla(${(Math.round(pH) * 0.4 + 44 * 0.6)}, 70%, 88%, ${Math.min(1, (0.34 + 0.16 * pk) * al * lit)})`)
          : `hsla(${pearlH}, 50%, 92%, ${Math.min(1, 0.26 * al * lit)})`;
        gctx.stroke();
        gctx.restore();
      }

      // the liquid flows OVER the crystals, so the crystals sit below it (they show through its surface)
      if (!reg.ghost) { drawLiquid(gctx, reg, reg.a * 0.7, gT); stepDrops(gctx, reg, dt, gT); drawVertexSparkles(gctx, reg, dt, gT); }

      for (const r of ripples) {
        if (r.key !== key) continue;
        const k = 1 - r.t;
        if (k <= 0) continue;
        gctx.beginPath();
        gctx.arc(r.x, r.y, 6 + r.t * 120, 0, 6.2832);
        gctx.lineWidth = 1.2;
        gctx.strokeStyle = `hsla(230, 90%, 88%, ${0.45 * k * k * reg.a})`;
        gctx.stroke();
      }

      drawVialShell(gctx, reg, reg.a, gT);
      outlineShape(gctx, reg, 0.15 * reg.a);
      gctx.restore();
      if (!reg.ghost) drawElvenFrame(gctx, reg, reg.a, gT);
    }

    if (styleA.float > 0.01) {
      gctx.save();
      const vr = regions.glass;
      if (vr.on && vr.pieces && vr.pieces.length) {         // the floating crystals pass BEHIND the galaxy bar, never into it
        gctx.beginPath();
        gctx.rect(0, 0, innerWidth, innerHeight);
        for (const p of vr.pieces) vialPath(gctx, p, -1);
        gctx.clip("evenodd");
      }
      drawFloat(gctx, dt, gT, styleA.float);
      gctx.restore();
    }

    if (Object.keys(fadeCur).length) {
      updateMask();
      gctx.save();
      gctx.setTransform(1, 0, 0, 1, 0, 0);
      gctx.globalCompositeOperation = "destination-out";
      gctx.drawImage(maskCv, 0, 0);
      gctx.restore();
    }

    // soft hairline + glow around the cover (outside only)
    const cvr = fadeCur.cover;
    if (cvr && cvr.kind === "cover") {
      const ga = cvr.m * styleA.float;
      if (ga > 0.02) {
        const rx = cvr.l - 1, ry = cvr.t - 1, rw = cvr.r - cvr.l + 2, rh = cvr.b - cvr.t + 2;
        gctx.save();
        gctx.beginPath();
        gctx.rect(0, 0, innerWidth, innerHeight);
        if (gctx.roundRect) gctx.roundRect(rx, ry, rw, rh, 13); else gctx.rect(rx, ry, rw, rh);
        gctx.clip("evenodd");
        rrPath(gctx, rx, ry, rw, rh, 13);
        gctx.lineWidth = 1.2;
        gctx.strokeStyle = `rgba(255,255,255,${0.35 * ga})`;
        gctx.shadowColor = `hsla(235,90%,78%,${0.6 * ga})`;
        gctx.shadowBlur = 28;
        gctx.stroke();
        gctx.restore();
      }
    }

    for (let k = ghosts.length - 1; k >= 0; k--) if (ghosts[k].a < 0.02) ghosts.splice(k, 1);
    for (const r of ripples) r.t += dt / 1.1;
    ripples = ripples.filter((r) => r.t < 1);
    requestAnimationFrame(glassFrame);
  }
  requestAnimationFrame(glassFrame);
  console.log("[YTM all-in-one] running, shelves found:", document.querySelectorAll("ytmusic-carousel-shelf-renderer").length);
})();

/* ==================================================================
   PART 2: built-in theme colour (replaces the Themesong extension)
   ================================================================== */
(function () {
  if (VANILLA) return;
  /* ================= SETTINGS ================= */
  const THEME_HOME = true;      // true = the colour covers the whole site (home, search, playlists). false = player page only
  const LIGHT_TOP = 24;         // lightness (%) at the top of the gradient
  const LIGHT_BOTTOM = 9;       // lightness (%) at the bottom of the gradient
  const SAT_BOOST = 1.0;        // 1 = as found in the cover, >1 = more vivid
  const SAT_MAX = 70;           // never go more saturated than this (%)
  const NEUTRAL_SAT = 8;        // saturation (%) used when the cover is grey/black and white
  const BAR_ALPHA = 0.94;       // bottom mini player on the home page (1 = solid)
  const TOP_BAR_ALPHA = 0.9;    // top ribbon (hamburger, logo, search, chips) on the home page. Higher = covers the scrolling covers more
  const TOP_BAR_BLUR = 14;      // px of blur behind the top ribbon

  /* ================= CSS ================= */
  // ONE vertical gradient painted on <html>, fixed to the window. Every YouTube layer on top of it is made see-through
  // (by CSS, and by a sweeper for anything the CSS misses), so there are no boxes with their own shade.
  const st = document.createElement("style");
  st.id = "ytm-builtin-theme-css";
  document.head.appendChild(st);

  let onyxK = 0;                // 0 = theme colour, 1 = onyx (set from Part 1 once the bar is shattered)
  function setCss(h, s) {
    const LIGHT_TOP_ = LIGHT_TOP + (7 - LIGHT_TOP) * onyxK, LIGHT_BOTTOM_ = LIGHT_BOTTOM + (2.5 - LIGHT_BOTTOM) * onyxK;
    s = Math.round(s + (8 - s) * onyxK);
    const top = `hsl(${h} ${s}% ${LIGHT_TOP_}%)`;
    const mid = `hsl(${h} ${s}% ${Math.round((LIGHT_TOP_ + LIGHT_BOTTOM_) / 2)}%)`;
    const bot = `hsl(${h} ${Math.round(s * 0.9)}% ${LIGHT_BOTTOM_}%)`;
    const bar = `hsl(${h} ${s}% ${LIGHT_BOTTOM_ + 3}% / ${BAR_ALPHA})`;
    const nav = `hsl(${h} ${s}% ${LIGHT_TOP_ - 2}% / ${TOP_BAR_ALPHA})`;
    st.textContent = `
html.izu-theme {
  --ytmusic-general-background-a: ${mid} !important;
  --ytmusic-general-background-b: ${mid} !important;
  --ytmusic-general-background-c: ${mid} !important;
  --ytmusic-black: ${mid} !important;
  --ytmusic-player-bar-background: ${bar} !important;
  --ytmusic-nav-bar-background: transparent !important;
  background-color: ${mid} !important;
  background-image: linear-gradient(180deg, ${top} 0%, ${mid} 55%, ${bot} 100%) !important;
  background-attachment: fixed !important;
  background-repeat: no-repeat !important;
}
html.izu-theme body,
html.izu-theme ytmusic-app,
html.izu-theme ytmusic-app-layout,
html.izu-theme ytmusic-app-layout #layout,
html.izu-theme ytmusic-app-layout #content,
html.izu-theme ytmusic-app-layout #player-page,
html.izu-theme ytmusic-app-layout #nav-bar-divider,
html.izu-theme ytmusic-app-layout #mini-guide-background,
html.izu-theme ytmusic-nav-bar,
html.izu-theme ytmusic-browse-response,
html.izu-theme ytmusic-section-list-renderer,
html.izu-theme ytmusic-search-page,
html.izu-theme ytmusic-tabbed-search-results-renderer,
html.izu-theme ytmusic-header-renderer,
html.izu-theme ytmusic-carousel-shelf-renderer,
html.izu-theme ytmusic-carousel-shelf-basic-header-renderer,
html.izu-theme ytmusic-shelf-renderer,
html.izu-theme ytmusic-playlist-shelf-renderer,
html.izu-theme ytmusic-grid-renderer,
html.izu-theme ytmusic-player-page,
html.izu-theme ytmusic-chip-cloud-renderer,
html.izu-theme ytmusic-chip-cloud-renderer #chips-wrapper,
html.izu-theme tp-yt-app-drawer#mini-guide,
html.izu-theme tp-yt-app-drawer#mini-guide #contentContainer,
html.izu-theme ytmusic-guide-renderer,
html.izu-theme ytmusic-guide-renderer #contentContainer {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}
html.izu-theme ytmusic-app-layout #mini-guide-background,
html.izu-theme tp-yt-app-drawer#mini-guide,
html.izu-theme ytmusic-guide-renderer { border: 0 !important; box-shadow: none !important; }
html.izu-theme ytmusic-player-page #song-image,
html.izu-theme ytmusic-player-page #song-video { background: transparent !important; }

/* top ribbon: tinted glass, so the covers scrolling underneath never make the chips hard to read */
html.izu-theme ytmusic-app-layout #nav-bar-background {
  background: ${nav} !important;
  background-color: ${nav} !important;
  backdrop-filter: blur(${TOP_BAR_BLUR}px) !important;
  -webkit-backdrop-filter: blur(${TOP_BAR_BLUR}px) !important;
  border: 0 !important;
  box-shadow: none !important;
}
html.izu-theme.izu-player ytmusic-app-layout #nav-bar-background {
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

/* bottom mini player: same colour family as the page */
html.izu-theme ytmusic-player-bar,
html.izu-theme ytmusic-app-layout #player-bar-background {
  background: ${bar} !important;
  background-color: ${bar} !important;
  border-top: 0 !important;
  box-shadow: none !important;
}
html.izu-theme.izu-player ytmusic-player-bar,
html.izu-theme.izu-player ytmusic-app-layout #player-bar-background {
  background: transparent !important;
  background-color: transparent !important;
}
`;
  }

  /* ================= SWEEPER: clears any leftover box with its own background ================= */
  const cleared = [];
  const SKIP_SUB = "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-player-queue-item, ytmusic-playlist-panel-video-renderer, ytmusic-player-bar, ytmusic-nav-bar, ytmusic-chip-cloud-renderer, tp-yt-paper-dialog, ytmusic-dialog, ytmusic-popup-container, tp-yt-iron-dropdown, ytmusic-menu-popup-renderer, ytmusic-thumbnail-renderer, #nav-bar-background, #player-bar-background, #ytm-ptl-ui, #ytm-np, #ytm-izu, canvas, video, img, svg, button";

  function alphaOf(cs) {
    const m = cs.backgroundColor.match(/rgba?\(([^)]+)\)/);
    if (!m) return 0;
    const n = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    return n.length > 3 ? n[3] : 1;
  }

  function sweep() {
    const root = document.querySelector("ytmusic-app-layout");
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.matches(SKIP_SUB) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n, visited = 0;
    const t0 = performance.now();
    while ((n = walker.nextNode())) {
      if ((++visited & 63) === 0 && performance.now() - t0 > 8) break;     // never hold the page up for long: the rest is done next time
      if (n.dataset.izuClr) continue;
      const r = n.getBoundingClientRect();
      const wide = r.width > innerWidth * 0.45 && r.height > 20;
      const leftColumn = r.left < 90 && r.right <= 100 && r.height > innerHeight * 0.4;     // the side-menu strip
      if (!wide && !leftColumn) continue;
      const cs = getComputedStyle(n);
      const hasGrad = !!cs.backgroundImage && cs.backgroundImage !== "none" && cs.backgroundImage.indexOf("url(") < 0;
      if (alphaOf(cs) > 0.04 || hasGrad) {
        n.style.setProperty("background", "transparent", "important");
        n.dataset.izuClr = "1";
        cleared.push(n);
      }
    }
  }

  // YouTube's own coloured glow at the top of the home page (colours from the first cover, hard edge at the bottom).
  // Found by LOOK, never by name: a big, empty (no text, no links, no covers) block near the top of the page.
  const hiddenGlow = [];
  const CONTENT = "ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-carousel-shelf-renderer, ytmusic-shelf-renderer, ytmusic-chip-cloud-renderer, ytmusic-section-list-renderer, a, button, input, video";

  function hideGlow() {
    if (!(location.pathname === "/" || location.pathname === "")) return;
    const root = document.querySelector("ytmusic-browse-response");
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => (n.matches("ytmusic-section-list-renderer, ytmusic-two-row-item-renderer, ytmusic-responsive-list-item-renderer, ytmusic-carousel-shelf-renderer") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n, seen = 0;
    while ((n = walker.nextNode()) && seen++ < 200) {
      if (n.dataset.izuGlow) continue;
      const r = n.getBoundingClientRect();
      if (r.width < innerWidth * 0.8 || r.height < 150 || r.height > 800 || r.top > 200) continue;
      if (n.textContent.trim() || n.querySelector(CONTENT)) continue;
      const cs = getComputedStyle(n);
      const looksLikeGlow = n.tagName === "CANVAS" || n.tagName === "IMG" || (cs.backgroundImage && cs.backgroundImage !== "none") || alphaOf(cs) > 0.04;
      if (!looksLikeGlow) continue;
      n.style.setProperty("display", "none", "important");
      n.dataset.izuGlow = "1";
      hiddenGlow.push(n);
    }
  }

  function unsweep() {
    for (const el of cleared) { el.style.removeProperty("background"); delete el.dataset.izuClr; }
    cleared.length = 0;
    for (const el of hiddenGlow) { el.style.removeProperty("display"); delete el.dataset.izuGlow; }
    hiddenGlow.length = 0;
  }

  /* ================= COLOUR FROM THE COVER ================= */
  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (d < 0.001) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  }

  function dominant(data) {
    // 12 hue buckets, each weighted by how vivid and how mid-bright its pixels are
    const B = Array.from({ length: 12 }, () => ({ w: 0, x: 0, y: 0, s: 0, n: 0 }));
    let grey = 0, total = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      total++;
      if (s < 0.15 || l < 0.08 || l > 0.95) { grey++; continue; }
      const w = s * (1 - Math.abs(l - 0.5) * 1.2);
      const b = B[Math.floor(h / 30) % 12];
      const rad = (h * Math.PI) / 180;
      b.w += w; b.x += Math.cos(rad) * w; b.y += Math.sin(rad) * w; b.s += s * w; b.n++;
    }
    let best = null;
    for (const b of B) if (!best || b.w > best.w) best = b;
    if (!best || best.w < 0.5 || grey / Math.max(1, total) > 0.85) return null;   // grey cover
    const h = ((Math.atan2(best.y, best.x) * 180) / Math.PI + 360) % 360;
    return { h, s: best.s / best.w };
  }

  // Reads the COVER'S OWN PALETTE (not one averaged colour): the main colours of the picture, with the middle of the picture
  // (the character: face, hair) counting more than the edges. Black and white are ignored, so a black + red cover gives red,
  // a pastel cover gives its soft blues / lavenders / pinks. amt = how colourful the cover really is (0 = white / grey, 1 = colourful).
  // Shared with Part 1 through window.__izuMain = { h, amt, pal: [{ h, s, l, w }, ...] } (main colour first).
  function extractPalette(data, W) {
    const bins = new Map();
    let total = 0, nonBlack = 0, chrom = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const px = i / 4, x = (px % W) / W - 0.5, y = Math.floor(px / W) / W - 0.45;
      const cw = 0.4 + 0.6 * Math.exp(-(x * x + y * y) / 0.12);          // the middle of the picture counts more
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      total += cw;
      if (l < 0.1) continue;                                             // black: ignored
      nonBlack += cw;
      if (s < 0.16 || l > 0.93) continue;                                // white / grey: ignored
      const w = cw * (0.7 + 0.6 * s) * Math.pow(0.2 + l, 2);   // bright, vivid colours (the gold glow) count more than dull dark ones
      chrom += cw;
      const key = Math.floor(h / 15);
      let bn = bins.get(key);
      if (!bn) bins.set(key, (bn = { w: 0, x: 0, y: 0, s: 0, l: 0 }));
      const rad = (h * Math.PI) / 180;
      bn.w += w; bn.x += Math.cos(rad) * w; bn.y += Math.sin(rad) * w; bn.s += s * w; bn.l += l * w;
    }
    if (!total || !nonBlack || !bins.size) return { h: null, amt: 0, pal: [] };
    // neighbouring hues are merged into one colour
    const cl = [];
    for (const bn of [...bins.values()].sort((p, q) => q.w - p.w)) {
      const hh = ((Math.atan2(bn.y, bn.x) * 180) / Math.PI + 360) % 360;
      const near = cl.find((c) => Math.abs(((c.h - hh + 540) % 360) - 180) < 20);
      if (near) { near.w += bn.w; near.x += bn.x; near.y += bn.y; near.s += bn.s; near.l += bn.l; near.h = ((Math.atan2(near.y, near.x) * 180) / Math.PI + 360) % 360; }
      else cl.push({ h: hh, w: bn.w, x: bn.x, y: bn.y, s: bn.s, l: bn.l });
    }
    cl.sort((p, q) => q.w - p.w);
    const wsum = cl.reduce((t, c) => t + c.w, 0);
    const softS = (v) => v + Math.max(0, 62 - v) * 0.55;                 // dusty low-saturation colours are lifted a little toward soft, dreamy pastels
    const pal = cl.filter((c, i) => i === 0 || c.w > wsum * 0.05).slice(0, 5).map((c) => ({
      h: Math.round(c.h), s: Math.round(softS((c.s / c.w) * 100)), l: Math.round((c.l / c.w) * 100), w: c.w / wsum,
    }));
    const frac = chrom / nonBlack, share = chrom / total;                 // how much of the (non black) picture is real colour
    const amt = Math.max(0, Math.min(1, (frac - 0.08) / 0.22)) * Math.max(0, Math.min(1, share / 0.03));
    return { h: pal[0].h, amt, pal };
  }
  try {
    const sm = JSON.parse(localStorage.getItem("izuMain2") || "null");
    if (sm && isFinite(sm.h) && Array.isArray(sm.pal)) window.__izuMain = sm;
  } catch (e) {}

  (function onyxLoop() {                       // follow the onyx level smoothly (only re-paints while it is changing)
    const t = Math.round((window.__izuOnyxK || 0) * 40) / 40;
    if (t !== onyxK) { onyxK = t; if (cur) { try { setCss(cur.h, cur.s); } catch (e) {} } }
    requestAnimationFrame(onyxLoop);
  })();

  const KEY = "izuTheme";
  let lastUrl = "", cur = null;
  try {                                       // remembered from last time, so the home page is coloured right after a reload
    const saved = (localStorage.getItem(KEY) || "").split(",").map(Number);
    if (saved.length === 2 && saved.every(isFinite)) { cur = { h: saved[0], s: saved[1] }; setCss(cur.h, cur.s); }
  } catch (e) {}

  function artUrl() {
    const md = navigator.mediaSession && navigator.mediaSession.metadata;
    if (md && md.artwork && md.artwork.length) return md.artwork[md.artwork.length - 1].src;
    const img = document.querySelector("ytmusic-player-bar img.image, ytmusic-player-page #song-image img, ytmusic-player-bar img");
    return img ? img.currentSrc || img.src : "";
  }

  function small(url) {
    if (/googleusercontent\.com|ggpht\.com/.test(url)) {
      if (/=w\d+-h\d+/.test(url)) return url.replace(/=w\d+-h\d+/, "=w96-h96");
      if (/=s\d+/.test(url)) return url.replace(/=s\d+/, "=s96");
    }
    return url;
  }

  function readCover(url) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 48;
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(img, 0, 0, 48, 48);
        const px = g.getImageData(0, 0, 48, 48).data;
        applyPx(px);
      } catch (e) {
        console.warn("[YTM built-in theme] could not read the cover colours:", e);
      }
    };
    img.src = small(url);
  }

  // the colours come from the picture applied here: the cover, or (better) the frame that is really playing
  let lastPx = null;
  const FIXED_MI = { h: 262, amt: 0.6, pal: [{ h: 262, s: 58, l: 64, w: 0.55 }, { h: 215, s: 52, l: 62, w: 0.28 }, { h: 300, s: 46, l: 64, w: 0.17 }] };   // calm violet-blue for "Song colours: off"
  window.addEventListener("izu-fx", () => { if (lastPx) applyPx(lastPx); });
  function applyPx(px) {
    lastPx = px;
    {
      try {
        const mi = FX.adapt ? extractPalette(px, 48) : FIXED_MI;
        const keepH = window.__izuMain ? window.__izuMain.h : 250;
        window.__izuMain = { h: mi.h == null ? keepH : mi.h, amt: mi.amt, pal: mi.pal };
        try { localStorage.setItem("izuMain2", JSON.stringify(window.__izuMain)); } catch (e) {}
        // page background: the cover's main colour, as strong as the cover is colourful (grey cover = grey page)
        const main = mi.pal[0];
        cur = main ? { h: main.h, s: Math.round(Math.max(NEUTRAL_SAT, Math.min(SAT_MAX, main.s * SAT_BOOST * mi.amt))) } : { h: cur ? cur.h : 250, s: NEUTRAL_SAT };
        setCss(cur.h, cur.s);
        try { localStorage.setItem(KEY, cur.h + "," + cur.s); } catch (e) {}
      } catch (e) {
        console.warn("[YTM built-in theme] could not read the cover colours:", e);
      }
    }
    return true;
  }

  // The thumbnail YouTube gives is not always what is on screen. A few seconds into the song the playing frame is read too
  // (when the browser allows it) and its colours win, so the page matches what you see. A dark intro frame is retried later.
  let frameTok = 0;
  function readFrame(tok, tries) {
    if (tok !== frameTok) return;
    try {
      const v = document.querySelector("ytmusic-player video, #movie_player video, video");
      if (!v || v.readyState < 2 || !v.videoWidth) throw 0;
      const c = document.createElement("canvas"); c.width = c.height = 48;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(v, 0, 0, 48, 48);
      const px = g.getImageData(0, 0, 48, 48).data;     // throws when the frame is protected
      const mi = extractPalette(px, 48);
      if (mi.h != null && mi.amt >= 0.12) applyPx(px);
      else if (tries < 2) setTimeout(() => readFrame(tok, tries + 1), 7000);
    } catch (e) { if (tries < 2) setTimeout(() => readFrame(tok, tries + 1), 4000); }
  }

  /* ================= WHEN TO SHOW IT ================= */
  function playerOpen() {
    const pg = document.querySelector("ytmusic-player-page");
    if (!pg) return false;
    const r = pg.getBoundingClientRect();
    return r.width > 120 && r.height > innerHeight * 0.35 && r.top < innerHeight * 0.45 && r.bottom > innerHeight * 0.4;
  }

  let sweepAt = 0;
  setInterval(() => {
    const url = artUrl();
    if (url && url !== lastUrl) { lastUrl = url; readCover(url); const tok = ++frameTok; setTimeout(() => readFrame(tok, 0), 3000); }
    const html = document.documentElement;
    const open = playerOpen();
    const on = !!cur && (open || THEME_HOME);
    if (on !== html.classList.contains("izu-theme")) {
      html.classList.toggle("izu-theme", on);
      if (!on) unsweep();
    }
    if (open !== html.classList.contains("izu-player")) html.classList.toggle("izu-player", open);
    if (on && performance.now() - sweepAt > 3000) { sweepAt = performance.now(); try { sweep(); hideGlow(); } catch (e) {} }
  }, 600);
  console.log("[YTM built-in theme] running");
})();

/* ==================================================================
   PART 3: galaxy bars (own volume bar, starry progress and volume bars)
   ================================================================== */
// Works together with "YTM all-in-one": it adds to the song block (#ytm-np) that script puts under the cover.
(function () {
  if (VANILLA) return;
  /* ================= SETTINGS ================= */
  const BAR_H = 10;          // thickness of the progress and volume bars (px)
  const STARS = 70;          // twinkling stars inside each bar
  const SHIMMER = true;      // a soft light that slides along the filled part

  /* ================= CSS ================= */
  // YouTube's own volume button and slider are hidden on the full player page (the slider showed up as a dark vertical block over the buttons).
  // Our own volume bar below the progress bar replaces them.
  const st = document.createElement("style");
  st.textContent = `
body.ytm-player-open ytmusic-player-bar #volume-slider,
body.ytm-player-open ytmusic-player-bar tp-yt-paper-slider#volume-slider,
body.ytm-player-open ytmusic-player-bar .volume-slider,
body.ytm-player-open ytmusic-player-bar .volume,
body.ytm-player-open ytmusic-player-bar #expand-volume,
body.ytm-player-open ytmusic-player-bar #expand-volume-slider,
body.ytm-player-open ytmusic-player-bar tp-yt-paper-icon-button.volume,
body.ytm-player-open [class*="MiniPlayerVolume" i]:not(#ytm-np *),
body.ytm-player-open [class*="MiniPlayerMute" i]:not(#ytm-np *),
body.ytm-player-open ytmusic-player-bar [aria-label*="olume" i]:not(#ytm-np *),
body.ytm-player-open ytmusic-player-bar [aria-label*="ute" i]:not(#ytm-np *) { display: none !important; }`;
  document.head.appendChild(st);

  /* ================= HELPERS ================= */
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const video = () => document.querySelector("video");

  // YouTube Music keeps its own volume and puts it back whenever the <video> volume is changed behind its back (that was the jump to 100%).
  // So the volume is set through YouTube's own player (movie_player) and only falls back to the <video> if that is missing.
  const ytPlayer = () => {
    const p = document.getElementById("movie_player");
    return p && typeof p.setVolume === "function" ? p : null;
  };
  function getVol() {
    const p = ytPlayer();
    if (p && typeof p.getVolume === "function") {
      const m = typeof p.isMuted === "function" && p.isMuted();
      return m ? 0 : clamp01(p.getVolume() / 100);
    }
    const v = video();
    return v ? (v.muted ? 0 : v.volume) : 0;
  }
  // The volume you set is remembered (also across refreshes): restored after YouTube Music loads, only changed by you via the volume bar.
  const VOL_KEY = "ytmAio_vol";
  const savedVol = () => { try { const x = parseFloat(localStorage.getItem(VOL_KEY)); return isFinite(x) ? clamp01(x) : null; } catch (e) { return null; } };
  const saveVol = (f) => { try { localStorage.setItem(VOL_KEY, String(Math.round(clamp01(f) * 100) / 100)); } catch (e) {} };
  // Keep forcing the saved volume until YOU change it in this page (bar, keys, wheel) - YouTube Music resets to 100 at several moments while loading / when playback starts.
  let volUser = false;
  const volTouch = () => { volUser = true; };
  window.addEventListener("keydown", (e) => { if (e.key === "ArrowUp" || e.key === "ArrowDown") volTouch(); }, true);
  window.addEventListener("wheel", (e) => { if (e.target && e.target.closest && e.target.closest("#volume-slider, tp-yt-paper-slider, #ytm-vol")) volTouch(); }, true);
  function volTick() {
    if (volUser) return;
    const p = ytPlayer();
    if (!p || typeof p.getVolume !== "function") return;
    const want = savedVol();
    if (want == null) return;
    if (Math.abs(p.getVolume() / 100 - want) > 0.015) { if (want > 0 && typeof p.isMuted === "function" && p.isMuted()) p.unMute(); p.setVolume(Math.round(want * 100)); }
  }
  setInterval(() => { try { volTick(); } catch (e) {} }, 400);
  function setVolume(f) {
    f = clamp01(f);
    volUser = true;
    saveVol(f);
    const p = ytPlayer();
    if (p) {
      if (typeof p.isMuted === "function" && p.isMuted()) p.unMute();
      p.setVolume(Math.round(f * 100));
      return;
    }
    const v = video();
    if (v) { v.muted = false; v.volume = f; }
  }
  function toggleMute() {
    const p = ytPlayer();
    if (p && typeof p.isMuted === "function") { if (p.isMuted()) p.unMute(); else p.mute(); return; }
    const v = video();
    if (v) v.muted = !v.muted;
  }

  // stars + shimmer drawn over the FILLED part of a bar
  function attachFx(track, fracFn) {
    track.style.position = "relative";
    const cv = document.createElement("canvas");
    cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;";
    track.appendChild(cv);
    const g = cv.getContext("2d");
    const stars = Array.from({ length: STARS }, () => ({
      u: Math.random(), v: Math.random(), r: 0.5 + Math.random() * 1.1, ph: Math.random() * 6.283, sp: 0.6 + Math.random() * 1.8,
    }));
    return (t) => {
      const w = track.clientWidth, h = track.clientHeight;
      if (w < 4 || h < 2) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const fw = w * clamp01(fracFn());
      if (fw < 2) return;
      g.save();
      g.beginPath();
      g.rect(0, 0, fw, h);
      g.clip();
      if (SHIMMER) {
        const sx = (((t * 0.00007) % 1.6) - 0.3) * w;
        const gr = g.createLinearGradient(sx - 50, 0, sx + 50, 0);
        gr.addColorStop(0, "rgba(255,255,255,0)");
        gr.addColorStop(0.5, "rgba(255,255,255,0.22)");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }
      g.fillStyle = "#f0f5ff";
      for (const s of stars) {
        const x = s.u * w;
        if (x > fw) continue;
        g.globalAlpha = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.001 * s.sp + s.ph), 2);
        g.beginPath();
        g.arc(x, s.v * h, s.r, 0, 6.2832);
        g.fill();
      }
      g.restore();
    };
  }

  /* ================= BUILD ================= */
  let np = null, npFill = null, volFill = null, drawProg = null, drawVol = null, built = false;
  let volRow = null, iconBtn = null, iconPath = null;
  let volMode = "bar";                                      // "bar" = volume bar under the progress bar. "icon" = only the mute icon, placed before shuffle
  try { if (localStorage.getItem("ytmAio_volmode") === "icon") volMode = "icon"; } catch (e) {}

  function build() {
    np = document.getElementById("ytm-np");
    if (!np || np.children.length < 4) return;
    const hit = np.children[2];
    const track = hit && hit.firstElementChild;
    npFill = track && track.firstElementChild;
    if (!track || !npFill) return;

    // thicker progress bar
    track.style.height = BAR_H + "px";
    track.style.borderRadius = BAR_H / 2 + "px";
    npFill.style.borderRadius = BAR_H / 2 + "px";
    drawProg = attachFx(track, () => parseFloat(npFill.style.width) / 100 || 0);

    // our own volume bar
    const row = document.createElement("div");
    row.style.cssText = "display:flex;align-items:center;gap:10px;margin-top:6px;";
    const NS = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(NS, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "20");
    icon.setAttribute("height", "20");
    icon.style.cssText = "flex:none;display:block;pointer-events:none;";
    const p = document.createElementNS(NS, "path");
    p.setAttribute("fill", "#fff");
    p.setAttribute("d", "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z");
    icon.appendChild(p);
    iconPath = p;

    iconBtn = document.createElement("div");               // no aria-label on purpose (a CSS rule hides anything called "mute" inside the player bar)
    iconBtn.title = "Mute / unmute";
    iconBtn.appendChild(icon);
    iconBtn.addEventListener("click", toggleMute);
    iconBtn.addEventListener("mouseenter", () => { if (volMode === "icon") iconBtn.style.background = "rgba(255,255,255,.14)"; });
    iconBtn.addEventListener("mouseleave", () => { iconBtn.style.background = "transparent"; });

    const vhit = document.createElement("div");
    vhit.style.cssText = "flex:1;padding:8px 0;cursor:pointer;touch-action:none;";
    const vtrack = document.createElement("div");
    vtrack.style.cssText = `position:relative;height:${BAR_H}px;border-radius:${BAR_H / 2}px;background:rgba(255,255,255,.26);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);`;
    volFill = document.createElement("div");
    volFill.style.cssText = `position:absolute;left:0;top:0;bottom:0;width:0;border-radius:${BAR_H / 2}px;`;
    vtrack.appendChild(volFill);
    vhit.appendChild(vtrack);
    volRow = row;
    row.append(iconBtn, vhit);
    np.appendChild(row);

    // switch in the small pill under the controls: volume bar under the progress bar, or only the mute icon next to shuffle
    const pill = document.getElementById("ytm-ptl-ui");
    if (pill && !document.getElementById("ytm-vol-mode")) {
      const sp = document.createElement("span"); sp.className = "sep";
      const mb = document.createElement("button"); mb.id = "ytm-vol-mode";
      const refresh = () => {
        mb.textContent = volMode === "bar" ? "\u266B Bar" : "\u266B Icon";
        mb.title = volMode === "bar" ? "Volume bar shown. Click: only the mute icon, next to shuffle" : "Only the mute icon. Click: show the volume bar again";
      };
      mb.addEventListener("click", () => {
        volMode = volMode === "bar" ? "icon" : "bar";
        try { localStorage.setItem("ytmAio_volmode", volMode); } catch (e) {}
        refresh();
      });
      refresh();
      pill.append(sp, mb);
    }

    drawVol = attachFx(vtrack, getVol);
    let dragging = false;
    const apply = (e) => { const r = vtrack.getBoundingClientRect(); setVolume((e.clientX - r.left) / r.width); };
    vhit.addEventListener("pointerdown", (e) => { dragging = true; try { vhit.setPointerCapture(e.pointerId); } catch (x) {} apply(e); e.preventDefault(); });
    vhit.addEventListener("pointermove", (e) => { if (dragging) apply(e); });
    const stop = () => { dragging = false; };
    vhit.addEventListener("pointerup", stop);
    vhit.addEventListener("pointercancel", stop);
    built = true;
  }

  /* ================= MUTE ICON PLACEMENT ================= */
  const PATH_ON = "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z";
  const PATH_OFF = "M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z";
  const SHUF = '[aria-label*="huffle" i], [class*="huffle" i], [id*="huffle" i]';
  let styledFor = "", mutedNow = null, placeAt = 0;

  function goHome() {                                       // player page closed: the icon goes back into our own block (never stays in YouTube's mini player)
    if (iconBtn && volRow && iconBtn.parentNode !== volRow) volRow.insertBefore(iconBtn, volRow.firstChild);
  }

  function placeIcon(now) {
    if (!iconBtn || !volRow) return;
    const mu = getVol() === 0;
    if (mu !== mutedNow) { mutedNow = mu; iconPath.setAttribute("d", mu ? PATH_OFF : PATH_ON); }
    if (styledFor !== volMode) {
      styledFor = volMode;
      iconBtn.style.cssText = volMode === "icon"
        ? "flex:none;cursor:pointer;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;opacity:.95;background:transparent;"
        : "flex:none;cursor:pointer;display:flex;align-items:center;opacity:.8;background:transparent;";
    }
    if (volMode !== "icon") {                               // bar mode: icon sits left of the volume bar, like before
      if (volRow.style.display === "none") volRow.style.display = "flex";
      if (iconBtn.parentNode !== volRow) volRow.insertBefore(iconBtn, volRow.firstChild);
      return;
    }
    volRow.style.display = "none";                          // icon mode: no volume bar, the icon moves in front of the shuffle button
    if (now - placeAt < 300) return;
    placeAt = now;
    const grp = document.querySelector("[data-ytm-play]");
    if (!grp) return;
    let ref = [...grp.querySelectorAll(SHUF)].find((e) => !iconBtn.contains(e)) || null;
    if (!ref) ref = [...grp.children].find((c) => c !== iconBtn) || null;
    if (!ref) return;
    while (ref.parentElement && ref.parentElement !== grp && ref.parentElement.children.length === 1) ref = ref.parentElement;
    if (ref === iconBtn || !ref.parentElement) return;
    const par = ref.parentElement;
    if (iconBtn.parentNode !== par || iconBtn.nextSibling !== ref) par.insertBefore(iconBtn, ref);
  }

  /* ================= LOOP ================= */
  let lastGrad = "";
  function frame(t) {
    try {
      if (!built || !np || !np.isConnected) { built = false; build(); }
      if (built && np.style.display !== "none") {
        // volume bar uses the same galaxy colours as the progress bar
        const gradNow = npFill.style.background + "|" + npFill.style.boxShadow;
        if (gradNow !== lastGrad) {
          lastGrad = gradNow;
          volFill.style.background = npFill.style.background;
          volFill.style.boxShadow = npFill.style.boxShadow;
        }
        volFill.style.width = (getVol() * 100).toFixed(1) + "%";
        drawProg(t);
        drawVol(t);
        placeIcon(t);
      } else if (built) goHome();
    } catch (e) {}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ================= UP-NEXT MARKS: songs skipped by the IZU:OAS limit, and the score of checked songs =================
     The helper script publishes the scores in the <html data-izu-q> attribute; here they are drawn on the covers of the queue. */
  (function queueMarks() {
    const nk = (t, a) => (t + "|" + a).toLowerCase().replace(/[\s\u3000]+/g, "");
    const hueOf = (v) => Math.round(140 + (Math.max(0, Math.min(100, v)) / 100) * 135);
    let lastRaw = null, data = { s: 0, m: {} };
    const mk = (css, txt) => { const e = document.createElement("div"); e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
    function readData() {
      const raw = document.documentElement.getAttribute("data-izu-q") || "";
      if (raw === lastRaw) return;
      lastRaw = raw;
      try { data = JSON.parse(raw) || { s: 0, m: {} }; } catch (e) { data = { s: 0, m: {} }; }
    }
    // the colours follow the song's cover palette, like the crystals and the galaxy bars
    function theme() {
      const M = window.__izuMain || { h: 250, amt: 0.5 }, P = M.pal && M.pal.length ? M.pal : null;
      const h = Math.round(M.h), h2 = (h + 10) % 360;        // one colour only: the song's main colour, the same one the liquid in the galaxy bar has
      const hc = h;                                          // one colour for every mark: the song's main colour; the marks differ only in light and deep shades
      return { h, h2, hc, k: Math.max(0, Math.min(1, M.amt == null ? 0.5 : M.amt)), sat: Math.round(92 * Math.max(0, Math.min(1, M.amt == null ? 0.5 : M.amt))) };   // k: how colourful the cover is; a grey cover gives grey marks, like the liquid and the progress bar
    }
    function build(item, host, state, v, prov, flip) {
      const T = theme(), w = host.getBoundingClientRect().width || 100, small = w < 70, H = T.h;
      const lim = data.s;
      if (state === "checked") {
        // pieces of the galaxy bar's triangle lattice: confirmed = a triangle pointing up, not confirmed yet (an estimate) = a triangle pointing down.
        // When an estimate becomes the real score the triangle flips over.
        const sc = small ? 1.2 : 1.45, Hc = T.hc, NS = "http://www.w3.org/2000/svg";
        const Wd = 25 * sc, Hh = Wd * 0.866;
        const gem = mk("position:absolute;left:" + (small ? 6 : 8) + "px;bottom:" + (small ? 5 : 7) + "px;width:" + Wd.toFixed(1) + "px;height:" + Hh.toFixed(1) + "px;z-index:5;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45));");
        gem.className = "izu-qmark"; gem.title = prov ? "IZU:OAS " + v + " (estimate; the final score is set when the song plays)" : "IZU:OAS " + v;
        if (!document.getElementById("izu-flip-css")) {
          const st = document.createElement("style"); st.id = "izu-flip-css";
          st.textContent = "@keyframes izuFlip{0%{transform:perspective(80px) rotateX(180deg) scale(.9)}60%{transform:perspective(80px) rotateX(-14deg) scale(1.12)}100%{transform:perspective(80px) rotateX(0) scale(1)}}" +
            "@keyframes izuFlipNum{0%,30%{opacity:0}75%,100%{opacity:1}}" +
            ".izu-flip{animation:izuFlip .95s cubic-bezier(.3,.9,.4,1) both;transform-origin:50% 55%}.izu-flip .izu-fn{animation:izuFlipNum .95s ease both}" +
            "@media (prefers-reduced-motion:reduce){.izu-flip,.izu-flip .izu-fn{animation:none}}";
          (document.head || document.documentElement).appendChild(st);
        }
        if (flip) gem.classList.add("izu-flip");
        const sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 " + Wd.toFixed(1) + " " + Hh.toFixed(1)); sv.setAttribute("width", Wd.toFixed(1)); sv.setAttribute("height", Hh.toFixed(1)); sv.style.cssText = "position:absolute;inset:0;overflow:visible;";
        const pg = document.createElementNS(NS, "polygon");
        pg.setAttribute("points", prov ? "0.4,0.4 " + (Wd - 0.4).toFixed(1) + ",0.4 " + (Wd / 2).toFixed(1) + "," + (Hh - 0.4).toFixed(1) : (Wd / 2).toFixed(1) + ",0.4 " + (Wd - 0.4).toFixed(1) + "," + (Hh - 0.4).toFixed(1) + " 0.4," + (Hh - 0.4).toFixed(1));
        pg.setAttribute("fill", prov ? "hsl(" + Hc + "," + Math.round(38 * T.k) + "%,32%)" : "hsl(" + Hc + "," + Math.round(Math.min(85, T.sat + 12 * T.k)) + "%,48%)"); pg.setAttribute("fill-opacity", prov ? ".85" : "1");
        pg.setAttribute("stroke", "rgba(255,255,255,.55)"); pg.setAttribute("stroke-width", ".7"); pg.setAttribute("stroke-linejoin", "round");
        sv.appendChild(pg); gem.appendChild(sv);
        const fillS = prov ? Math.round(38 * T.k) : Math.round(Math.min(85, T.sat + 12 * T.k)), fillL = prov ? 32 : 48;
        const lum = (() => { const f = (n) => { const k = (n + H / 30) % 12, a2 = (fillS / 100) * Math.min(fillL / 100, 1 - fillL / 100); return fillL / 100 - a2 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }, g = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)); return 0.2126 * g(f(0)) + 0.7152 * g(f(8)) + 0.0722 * g(f(4)); })();
        const ink = lum > 0.3 ? "hsl(" + H + "," + Math.round(70 * T.k) + "%,10%)" : "#fff", inkShadow = lum > 0.3 ? "none" : "0 1px 2px rgba(0,0,0,.55)";   // dark numbers on a light shade, white on a deep one
        const nm = mk("position:absolute;left:0;right:0;" + (prov ? "top:" + (2 * sc).toFixed(1) + "px;" : "bottom:" + (2 * sc).toFixed(1) + "px;") + "text-align:center;font:600 " + (v >= 100 ? 11 : small ? 12 : 13) + "px/1 'YouTube Sans',Roboto,sans-serif;color:" + ink + ";text-shadow:" + inkShadow + ";", String(v));
        nm.className = "izu-fn"; gem.appendChild(nm);
        return gem;
      }
      const ov = mk("position:absolute;inset:0;z-index:5;pointer-events:none;border-radius:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:" + (small ? 0 : 3) + "px;text-align:center;color:#fff;font:600 " + (small ? 7 : 9) + "px/1.25 'YouTube Sans',Roboto,sans-serif;letter-spacing:.16em;text-transform:uppercase;" +
        "background:repeating-linear-gradient(60deg,hsla(" + H + "," + Math.round(80 * T.k) + "%,90%,.1) 0 1px,transparent 1px 13px),repeating-linear-gradient(120deg,hsla(" + H + "," + Math.round(80 * T.k) + "%,90%,.08) 0 1px,transparent 1px 13px)," +
        "linear-gradient(180deg,hsla(" + H + "," + Math.round(T.sat * 0.55) + "%,10%,.88) 0%,hsla(" + H + "," + T.sat + "%,20%,.84) 55%,hsla(" + H + "," + Math.min(100, T.sat + 14) + "%,50%,.8) 100%);" +
        "-webkit-backdrop-filter:grayscale(.85) blur(1.4px);backdrop-filter:grayscale(.85) blur(1.4px);text-shadow:0 0 3px rgba(0,0,0,.9),0 1px 3px rgba(0,0,0,.8);" +
        "box-shadow:inset 0 0 0 1px hsla(" + H + "," + Math.round(90 * T.k) + "%,72%,.7),inset 0 -14px 22px hsla(" + H + "," + Math.round(100 * T.k) + "%,60%,.3);");
      ov.className = "izu-qmark";
      ov.title = (state === "maybe" ? "Over your limit, check incomplete; it will be re-checked before any skip" : state === "will" ? "Will be skipped" : "Skipped") + " because IZU:OAS " + (prov ? "est. " : "") + v + " reached your limit of " + lim + (prov ? " (estimate made ahead of time; the final score is set when the song plays)" : "");
      ov.appendChild(mk("font-size:" + (small ? 11 : 16) + "px;line-height:1;color:hsl(" + H + "," + Math.round(78 * T.k) + "%,80%);text-shadow:0 0 10px hsla(" + H + "," + Math.round(80 * T.k) + "%,60%,.8);letter-spacing:0;", "✦"));
      ov.appendChild(mk("", small ? String(v) : (state === "maybe" ? "Over limit" : state === "will" ? "Will skip" : "Skipped")));
      if (!small) ov.appendChild(mk("font-size:8px;font-weight:500;letter-spacing:.05em;text-transform:none;opacity:.78;", "IZU:OAS " + (prov ? "est. " : "") + v + " ≥ " + lim));
      return ov;
    }
    function tick() {
      readData();
      const items = document.querySelectorAll("ytmusic-player-queue-item");
      if (!items.length) return;
      let sel = -1;
      items.forEach((el, i) => { if (sel < 0 && (el.hasAttribute("selected") || el.selected === true)) sel = i; });
      items.forEach((el, i) => {
        const t = el.querySelector(".song-title"), b = el.querySelector(".byline");
        const e = t ? data.m[nk(t.textContent.replace(/\s+/g, " ").trim(), b ? b.textContent.replace(/\s+/g, " ").trim().split(/\s*[•·]\s*/)[0] : "")] : null;
        let state = "", v = 0, prov = false;
        if (e) { v = e[0]; const ahead = !!e[2]; prov = ahead && !e[1]; state = data.s && v >= data.s ? (!e[1] && !ahead ? "maybe" : sel >= 0 && i > sel ? "will" : "skipped") : "checked"; }   // only a check that could not settle (thin) is shown as an estimate; a solid check made ahead of time counts as confirmed
        const th = theme(), sig = state + "|" + v + "|" + (prov ? 1 : 0) + "|" + data.s + "|" + Math.round(th.h / 6) + "|" + Math.round(th.h2 / 6);
        if (el.dataset.izuQm === sig && el.querySelector(".izu-qmark") != null === !!state) return;
        const flip = state === "checked" && !prov && el.dataset.izuQp === "1" && el.dataset.izuQs === (t ? t.textContent : "");   // this song was an estimate a moment ago and is confirmed now: flip the triangle
        el.dataset.izuQp = state === "checked" && prov ? "1" : "0"; el.dataset.izuQs = t ? t.textContent : "";
        el.dataset.izuQm = sig;
        el.querySelectorAll(".izu-qmark").forEach((x) => x.remove());
        if (!state) return;
        const host = el.querySelector("ytmusic-thumbnail-renderer") || (el.querySelector("img") && el.querySelector("img").parentElement);
        if (!host) { delete el.dataset.izuQm; return; }
        if (getComputedStyle(host).position === "static") host.style.position = "relative";
        host.appendChild(build(el, host, state, v, prov, flip));
      });
    }
    setInterval(() => { try { tick(); } catch (e) {} }, 1200);
  })();

  console.log("[YTM galaxy bars] running");
})();
