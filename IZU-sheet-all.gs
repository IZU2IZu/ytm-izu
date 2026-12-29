// Google Apps Script for the IZU shared sheet (fixed version).
// Sheet -> Extensions -> Apps Script -> replace the code in Code.gs with this -> Deploy -> Manage deployments -> Edit -> New version -> Deploy.
// Execute as: Me.  Who has access: Anyone.  The /exec URL stays the same.
// Needs Supervisor.gs in the same project (it provides Supervisor_handle and Supervisor_cleanRows).
const HEAD = ["videoId","title","artist","channel","channelId","score","verdict","year","sourcesFound","helper","firstSeen","lastSeen","checks","avgScore","sure"];       // sure = 1 a solid check, 0 a thin one (few sources answered): kept, but marked
const clean = (v, n) => { v = String(v == null ? "" : v).slice(0, n); return /^[=+\-@]/.test(v) ? "'" + v : v; };   // stops formula injection
const numOrBlank = (v) => (v === "" || v == null || !isFinite(+v)) ? "" : Math.round(+v);                          // unknown stays EMPTY, never 0
function sheet_() { const s = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]; if (s.getLastRow() === 0) s.appendRow(HEAD); else if (s.getRange(1, 15).getValue() === "") s.getRange(1, 15).setValue("sure"); return s; }

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents), s = sheet_(), last = s.getLastRow();
    const ids = last > 1 ? s.getRange(2, 1, last - 1, 1).getValues().map(r => r[0]) : [];
    const idx = new Map(ids.map((v, i) => [v, i + 2]));
    const rows = Supervisor_cleanRows((body.rows || []).slice(0, 200));                // rows that can never be right are thrown out here
    for (const r of rows) {
      const id = String(r[0] || ""); if (!/^[\w-]{11}$/.test(id)) continue;
      const score = Math.max(0, Math.min(100, Math.round(+r[5]) || 0)), now = new Date(), row = idx.get(id);
      const year = numOrBlank(r[7]), found = numOrBlank(r[8]), sure = r[10] === 0 || r[10] === "0" ? 0 : 1;
      if (row) {
        if (sure === 0 && +s.getRange(row, 15).getValue() === 1) continue;             // a thin check never replaces a solid one
        const cur = s.getRange(row, 13, 1, 2).getValues()[0], n = +cur[0] || 1, avg = ((+cur[1] || score) * n + score) / (n + 1);
        s.getRange(row, 6, 1, 2).setValues([[score, clean(r[6], 20)]]);
        if (year !== "") s.getRange(row, 8).setValue(year);                            // a later check can fill in what an earlier one did not know
        if (found !== "") s.getRange(row, 9).setValue(found);
        if (r[9]) s.getRange(row, 10).setValue(clean(r[9], 10));
        s.getRange(row, 12, 1, 3).setValues([[now, n + 1, Math.round(avg)]]); s.getRange(row, 15).setValue(sure);
      } else {
        const line = [id, clean(r[1], 200), clean(r[2], 120), clean(r[3], 120), clean(r[4], 40), score, clean(r[6], 20), year, found, clean(r[9], 10), now, now, 1, score, sure];
        if (s.getLastRow() < 2) s.appendRow(line);
        else {                                                                          // newest on top: the new song goes in as row 2
          s.insertRowBefore(2); s.getRange(2, 1, 1, 15).setValues([line]); s.getRange(2, 1, 1, 15).setBackground(null).setFontWeight("normal"); s.getRange(2, 11, 1, 2).setNumberFormat("dd/MM/yyyy HH:mm:ss");
          for (const [k, v] of idx) idx.set(k, v + 1);                                  // everything below moved down by one
        }
        idx.set(id, 2);
      }
    }
  } finally { lock.releaseLock(); }
  return ContentService.createTextOutput("ok");
}

function doGet(e) {                                                                   // note: (e) is needed, the supervisor reads it
  const sup = Supervisor_handle(e); if (sup) return sup;
  const s = sheet_(), last = s.getLastRow(), out = {};
  if (last > 1) for (const r of s.getRange(2, 1, last - 1, 14).getValues()) out[r[0]] = [r[13], r[12]];   // id -> [average score, checks]
  return ContentService.createTextOutput(JSON.stringify({ rows: out })).setMimeType(ContentService.MimeType.JSON);
}

/** Run this by hand (function dropdown > selfTest > Run) to see whether saving works. It writes one test row, reads it back and removes it. */
function selfTest() {
  const id = "TESTTESTTE1", row = [id, "selfTest song", "selfTest", "selfTest", "UC" + "a".repeat(22), 55, "unclear", 2024, 2, "selftest"];
  const res = doPost({ postData: { contents: JSON.stringify({ rows: [row] }) } }).getContent();
  const s = sheet_(), last = s.getLastRow(), ids = last > 1 ? s.getRange(2, 1, last - 1, 1).getValues().map(r => r[0]) : [], at = ids.indexOf(id);
  Logger.log("doPost answered: " + res + "; the row " + (at >= 0 ? "was saved in row " + (at + 2) : "was NOT saved"));
  if (at >= 0) s.deleteRow(at + 2);
}

/** Run this once by hand to put the rows that are already in the sheet in the same order: newest first. */
function sortNewestFirst() {
  const s = sheet_(), n = s.getLastRow(); if (n < 3) return;
  s.getRange(2, 1, n - 1, Math.max(15, s.getLastColumn())).sort({ column: 11, ascending: false });     // column K = firstSeen
}


// ================= Supervisor (audits the sheet every hour) =================
/**
 * IZU supervisor: watches the shared sheet so bad rows (a score of 0 that is really "unknown", a wrong verdict, a missing year ...) are caught.
 * Add this as a NEW file (Supervisor.gs) in the same Apps Script project as your web app. It changes nothing in your existing code.
 *
 * One-time set-up:  open Supervisor.gs, pick the function  installSupervisor  in the toolbar and press Run (allow the permissions).
 * That creates a trigger that audits the sheet every hour. You can also run  auditNow  by hand at any time.
 *
 * What it does
 *  - writes every problem it finds to a sheet called "Supervisor" (row, reason, severity, when) and colours the row in the main sheet
 *    (red = wrong, yellow = suspicious; rows that are fine lose the colour again)
 *  - keeps a short status that the "YTM IZU - shared sheet" userscript fetches and shows as a notification inside YouTube Music
 *  - optional: call  Supervisor_cleanRows(rows)  at the top of your doPost to throw out rows that can never be right
 */
var SUP = {
  MAIN_SHEET: "",                       // name of the data sheet; "" = the first sheet
  LOG_SHEET: "Supervisor",
  LATEST_CLIENT: 2.5,                   // the newest "shared-x.y" helper label; older ones are marked as an old client
  FOUND_FROM: 1.9,                      // clients from this version on send the real found-count (older ones always sent 0)
  DRIFT: 30                             // average and last score further apart than this = unstable
};

/** The rules. One row (an object with the column names as keys) in, a list of {sev:"red"|"yellow", why:"..."} out. Pure, no sheet access. */
function checkRow_(r, nowYear) {
  r = r || {}; nowYear = nowYear || new Date().getFullYear();
  var out = [], num = function (v) { return v === "" || v === null || v === undefined ? NaN : Number(v); };
  var score = num(r.score), avg = num(r.avgScore), checks = num(r.checks), found = num(r.sourcesFound), year = num(r.year);
  var verdict = String(r.verdict || "").toLowerCase();
  if (!(score >= 0 && score <= 100) || score !== Math.round(score)) out.push({ sev: "red", why: "score is not a whole number 0-100: " + r.score });
  else {
    var want = score < 20 ? "human" : score < 40 ? "likely human" : score < 60 ? "unclear" : score < 80 ? "likely ai" : "ai";
    var alt = score < 20 ? "human" : score < 40 ? "likely human" : score < 60 ? "uncertain" : score < 80 ? "likely ai" : "ai";
    if (verdict && verdict !== want && verdict !== alt) out.push({ sev: "red", why: "verdict '" + r.verdict + "' does not match score " + score });
  }
  if (r.videoId !== undefined && r.videoId !== "" && !/^[\w-]{11}$/.test(String(r.videoId))) out.push({ sev: "red", why: "videoId is not 11 characters" });
  if (r.channelId !== undefined && r.channelId !== "" && !/^UC[\w-]{22}$/.test(String(r.channelId))) out.push({ sev: "yellow", why: "channelId looks wrong" });
  if (r.title !== undefined && String(r.title).trim() === "") out.push({ sev: "red", why: "empty title" });
  var ver = parseFloat(String(r.helper || "").replace(/[^0-9.]/g, ""));
  if (isFinite(ver)) {
    if (ver < SUP.LATEST_CLIENT) out.push({ sev: "yellow", why: "old client (" + r.helper + ")" });
    if (ver >= SUP.FOUND_FROM && found === 0 && score !== 0 && score !== 100) out.push({ sev: "yellow", why: "sourcesFound is 0 although the client reports it (a real 0 is possible, but check)" });
    if (ver < SUP.FOUND_FROM && found === 0) out.push({ sev: "yellow", why: "sourcesFound 0 from a client that did not report it: unknown, not zero" });
  }
  if (String(r.sure) === "0") out.push({ sev: "yellow", why: "thin check: few sources answered, the score may move" });
  if (!(year >= 1950 && year <= nowYear + 1)) out.push({ sev: "yellow", why: "year missing or impossible: " + (r.year === "" ? "(empty)" : r.year) });
  if (isFinite(avg) && isFinite(score) && isFinite(checks) && checks >= 2 && Math.abs(avg - score) > SUP.DRIFT) out.push({ sev: "yellow", why: "unstable: average " + avg + " vs score " + score + " over " + checks + " checks" });
  if (isFinite(checks) && checks < 1) out.push({ sev: "red", why: "checks is below 1" });
  return out;
}

/** For your doPost: returns only the rows that can possibly be right. rows = the array your script receives (arrays in the client's column order). */
function Supervisor_cleanRows(rows) {
  var yr = new Date().getFullYear();
  return rows.filter(function (a) {
    var o = { videoId: a[0], title: a[1], score: a[5], year: a[7] };
    return !checkRow_(o, yr).some(function (p) { return p.sev === "red"; });
  });
}

function auditNow() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = SUP.MAIN_SHEET ? ss.getSheetByName(SUP.MAIN_SHEET) : ss.getSheets()[0];
  var n = sh.getLastRow(), m = sh.getLastColumn(); if (n < 2) return;
  var head = sh.getRange(1, 1, 1, m).getValues()[0].map(function (h) { return String(h).trim(); });
  var data = sh.getRange(2, 1, n - 1, m).getValues(), yr = new Date().getFullYear();
  var logSh = ss.getSheetByName(SUP.LOG_SHEET) || ss.insertSheet(SUP.LOG_SHEET);
  if (logSh.getLastRow() === 0) { logSh.appendRow(["when", "row", "severity", "why", "videoId", "title"]); logSh.setFrozenRows(1); }
  var known = {}; if (logSh.getLastRow() > 1) logSh.getRange(2, 4, logSh.getLastRow() - 1, 2).getValues().forEach(function (v) { known[v[1] + "|" + v[0]] = 1; });   // known problems are remembered by song, not by row (rows move now: newest on top)
  var colours = [], fresh = [], now = new Date(), seen = {}, red = 0, yellow = 0;
  data.forEach(function (row, i) {
    var o = {}; head.forEach(function (h, c) { o[h] = row[c]; });
    var probs = checkRow_(o, yr);
    if (o.videoId) { if (seen[o.videoId]) probs.push({ sev: "yellow", why: "duplicate videoId (also row " + seen[o.videoId] + ")" }); else seen[o.videoId] = i + 2; }
    var sev = probs.some(function (p) { return p.sev === "red"; }) ? "red" : probs.length ? "yellow" : "";
    if (sev === "red") red++; else if (sev === "yellow") yellow++;
    colours.push(new Array(m).fill(sev === "red" ? "#f4c7c3" : sev === "yellow" ? "#fff2cc" : null));
    probs.forEach(function (p) { var k = (o.videoId || (i + 2)) + "|" + p.why; if (!known[k]) { known[k] = 1; fresh.push([now, i + 2, p.sev, p.why, o.videoId || "", o.title || ""]); } });
  });
  sh.getRange(2, 1, colours.length, m).setBackgrounds(colours);
  if (fresh.length) logSh.getRange(logSh.getLastRow() + 1, 1, fresh.length, 6).setValues(fresh);
  var all = []; var yr2 = yr;
  data.forEach(function (row, i) { var o = {}; head.forEach(function (h, c) { o[h] = row[c]; }); checkRow_(o, yr2).forEach(function (p) { all.push({ row: i + 2, sev: p.sev, why: p.why, title: String(o.title || "") }); }); });
  all.sort(function (a, b) { return (a.sev === "red" ? 0 : 1) - (b.sev === "red" ? 0 : 1); });
  var sigSrc = all.filter(function (p) { return p.sev === "red"; }).map(function (p) { return p.row + p.why; }).join("|"), h = 0;
  for (var k = 0; k < sigSrc.length; k++) h = (h * 31 + sigSrc.charCodeAt(k)) | 0;
  PropertiesService.getScriptProperties().setProperty("izuSup", JSON.stringify({ at: now.getTime(), rows: data.length, red: red, yellow: yellow, sig: String(h), url: ss.getUrl(),
    items: all.slice(0, 4).map(function (p) { return "row " + p.row + ": " + p.why; }) }));
  Logger.log("audited " + data.length + " rows: " + red + " red, " + yellow + " yellow, " + fresh.length + " new log lines");
}

function installSupervisor() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "auditNow") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("auditNow").timeBased().everyHours(1).create();
  auditNow();
}

/**
 * For your doGet: the userscript asks  ...exec?supervisor=1  and gets the latest audit.
 * Put these two lines at the very top of your doGet(e):
 *     var sup = Supervisor_handle(e); if (sup) return sup;
 */
function Supervisor_handle(e) {
  if (!e || !e.parameter || !e.parameter.supervisor) return null;
  var raw = PropertiesService.getScriptProperties().getProperty("izuSup") || JSON.stringify({ at: 0, red: 0, yellow: 0, sig: "", items: [] });
  return ContentService.createTextOutput(raw).setMimeType(ContentService.MimeType.JSON);
}
