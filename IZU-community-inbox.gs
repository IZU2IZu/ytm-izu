/**
 * IZU community inbox (Google Apps Script)
 * A PUBLIC web app that collects reports from the userscripts ("this channel is AI / human", with evidence),
 * checks every report by itself, groups them per channel and serves the accepted ones as JSON.
 *
 * Setup: use a NEW Apps Script project (not your private log project) -> paste this as the ONLY file -> run setup() once
 * -> Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone -> copy the link into the helper (INBOX_URL).
 * Review: open the "Candidates" sheet; the "review" column (approved / rejected) is for you. Anything marked "review" or "conflict" waits for it.
 */
var INBOX = "Inbox", CANDS = "Candidates";
var INBOX_HEAD = ["time", "type", "channelId", "name", "song", "videoId", "score", "src", "evidence", "device", "client", "check"];
var CAND_HEAD = ["channelId", "name", "type", "aiReports", "humanReports", "devices", "avgScore", "sources", "evidence", "status", "review", "updated"];
var LIMITS = { perDevicePerDay: 40, globalPerDay: 3000, humanDevicesAuto: 5, aiDevicesLabelAuto: 2, aiDevicesReview: 3 };

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create("IZU community inbox");
  head_(ss, INBOX, INBOX_HEAD); var c = head_(ss, CANDS, CAND_HEAD);
  c.getRange(2, 11, 998, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["approved", "rejected"], true).setAllowInvalid(true).build());
  Logger.log("ready: " + ss.getUrl());
}
function head_(ss, name, cols) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight("bold"); sh.setFrozenRows(1); }
  return sh;
}

// ---------- one report from a script ----------
function validate_(o) {
  if (!o || typeof o !== "object") return "no data";
  if (o.type !== "ai" && o.type !== "human") return "type";
  if (!/^UC[0-9A-Za-z_-]{22}$/.test(String(o.cid || ""))) return "channelId";
  if (!/^[a-z0-9]{10,32}$/.test(String(o.dev || ""))) return "device";
  var sc = Number(o.score); if (!isFinite(sc) || sc < 0 || sc > 100) return "score";
  if (o.type === "human" && sc > 60) return "score does not fit human";
  if (o.type === "ai" && sc < 70) return "score does not fit ai";
  var ev = clean_(o.ev, 400); if (ev.length < 20 || !/[A-Za-z\u00C0-\u1FFF\u3040-\u9FFF]{4}/.test(ev)) return "evidence too short";
  if (/(https?:\/\/\S+.*){3,}/.test(ev)) return "too many links";
  if (!clean_(o.name, 80)) return "name";
  return "";
}
function clean_(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n); }
function sheetSafe_(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }   // no formulas from strangers

function doPost(e) {
  try {
    var o = JSON.parse((e && e.postData && e.postData.contents) || "null");
    var bad = validate_(o); if (bad) return text_("rejected: " + bad);
    var cache = CacheService.getScriptCache(), day = Utilities.formatDate(new Date(), "UTC", "yyyyMMdd");
    var kd = "d" + day + o.dev, kg = "g" + day;
    var nd = Number(cache.get(kd) || 0), ng = Number(cache.get(kg) || 0);
    if (nd >= LIMITS.perDevicePerDay || ng >= LIMITS.globalPerDay) return text_("rejected: limit");
    cache.put(kd, String(nd + 1), 90000); cache.put(kg, String(ng + 1), 90000);
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(INBOX); if (!sh) { setup(); sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(INBOX); }
      sh.appendRow([new Date(), o.type, o.cid, sheetSafe_(clean_(o.name, 80)), sheetSafe_(clean_(o.song, 120)), clean_(o.vid, 16), Math.round(Number(o.score)), clean_(o.src, 12), sheetSafe_(clean_(o.ev, 400)), o.dev, clean_(o.ver, 12), "ok"]);
      aggregate_(o.cid);
    } finally { lock.releaseLock(); }
    return text_("ok");
  } catch (err) { return text_("error"); }
}
function text_(t) { return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT); }

// ---------- group the reports of one channel ----------
function aggregate_(cid) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), inbox = ss.getSheetByName(INBOX), cands = ss.getSheetByName(CANDS);
  var rows = inbox.getDataRange().getValues().slice(1).filter(function (r) { return r[2] === cid && r[11] === "ok"; });
  if (!rows.length) return;
  var devAI = {}, devHU = {}, sum = 0, srcs = {}, best = "", name = rows[rows.length - 1][3];
  rows.forEach(function (r) { (r[1] === "ai" ? devAI : devHU)[r[9]] = 1; sum += Number(r[6]) || 0; srcs[r[7]] = 1; if (String(r[8]).length > best.length) best = String(r[8]); });
  var nAI = Object.keys(devAI).length, nHU = Object.keys(devHU).length, type = nAI >= nHU ? "ai" : "human", n = Math.max(nAI, nHU);
  var status;
  if (nAI > 0 && nHU > 0) status = "conflict";                                                   // people disagree: a person decides
  else if (type === "human") status = n >= LIMITS.humanDevicesAuto ? "auto" : "pending";
  else status = ((srcs.label || srcs.disclosed) && n >= LIMITS.aiDevicesLabelAuto) ? "auto" : n >= LIMITS.aiDevicesReview ? "review" : "pending";   // an AI label can hurt a real artist: only the channel's own admission or YouTube's label may pass without a person
  var vals = cands.getDataRange().getValues(), at = -1;
  for (var i = 1; i < vals.length; i++) if (vals[i][0] === cid) { at = i + 1; break; }
  var review = at > 0 ? vals[at - 1][10] : "";
  var row = [cid, name, type, nAI, nHU, nAI + nHU > 0 ? Object.keys(devAI).concat(Object.keys(devHU)).filter(function (v, k, a) { return a.indexOf(v) === k; }).length : 0, Math.round(sum / rows.length), Object.keys(srcs).join(","), best, status, review, new Date()];
  if (at > 0) cands.getRange(at, 1, 1, row.length).setValues([row]); else cands.appendRow(row);
  var rg = at > 0 ? at : cands.getLastRow();
  cands.getRange(rg, 1, 1, row.length).setBackground(status === "conflict" ? "#f4c7c3" : status === "review" ? "#fce8b2" : status === "auto" ? "#d9ead3" : null);
}

// ---------- what the scripts download ----------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.export) return json_({ updated: new Date().toISOString().slice(0, 10), entries: exportEntries_() });
  return text_("IZU community inbox: ok");
}
function exportEntries_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CANDS); if (!sh) return [];
  var out = [];
  sh.getDataRange().getValues().slice(1).forEach(function (r) {
    var review = String(r[10]);
    if (review === "rejected") return;
    if (review === "approved" || (r[9] === "auto" && review === "")) out.push({ type: r[2], channelId: r[0], name: r[1], evidence: String(r[8]).slice(0, 300), reports: Number(r[5]) });
  });
  return out;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ---------- check it works: run once after pasting ----------
function selfTest() {
  var good = { type: "human", cid: "UC" + "a".repeat(22), name: "Test Artist", song: "t", vid: "x", score: 12, src: "check", ev: "Probably human: found on 10 services, proven by an independent check", dev: "abcdef123456", ver: "t" };
  Logger.log("good: " + validate_(good));
  Logger.log("bad type: " + validate_(Object.assign({}, good, { type: "x" })));
  Logger.log("bad score: " + validate_(Object.assign({}, good, { score: 90 })));
  Logger.log("short evidence: " + validate_(Object.assign({}, good, { ev: "ok" })));
}
