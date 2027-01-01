/**
 * IZU community inbox on Cloudflare Workers + D1 (free).
 *  - POST  /                public: a report from the userscripts (checked automatically, rate limited)
 *  - GET   /?export=1       public: accepted entries as JSON (what the scripts download)
 *  - GET   /                public, view only: the accepted list with evidence (transparency page)
 *  - GET   /admin           admin: review page (needs the admin key, a Worker secret)
 * Setup: see CLOUDFLARE-SETUP.md
 */
const LIM = { devDay: 40, ipDay: 80, globalDay: 5000, humanAuto: 5, aiLabelAuto: 2, aiReview: 3, badKeyPerHour: 10 };

// ---------------- helpers ----------------
const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const txt = (t, status = 200) => new Response(t, { status, headers: { "content-type": "text/plain;charset=utf-8", "access-control-allow-origin": "*" } });
const json = (o, cache) => new Response(JSON.stringify(o), { headers: { "content-type": "application/json;charset=utf-8", "access-control-allow-origin": "*", "cache-control": cache || "no-store" } });
const html = (h) => new Response(h, { headers: { "content-type": "text/html;charset=utf-8", "cache-control": "no-store", "x-frame-options": "DENY", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'" } });
async function sha(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 10).map((x) => x.toString(16).padStart(2, "0")).join(""); }
function same(a, b) { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
const today = () => new Date().toISOString().slice(0, 10);

async function bump(db, k, max) {                                  // a counter per day; false when the limit is reached
  const day = today();
  const r = await db.prepare("SELECT n, day FROM limits WHERE k = ?").bind(k).first();
  const n = r && r.day === day ? r.n : 0;
  if (n >= max) return false;
  await db.prepare("INSERT INTO limits (k, n, day) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET n = ?, day = ?").bind(k, n + 1, day, n + 1, day).run();
  return true;
}

function validate(o) {
  if (!o || typeof o !== "object") return "no data";
  if (o.type !== "ai" && o.type !== "human") return "type";
  if (!/^UC[0-9A-Za-z_-]{22}$/.test(String(o.cid || ""))) return "channelId";
  if (!/^[a-z0-9]{10,32}$/.test(String(o.dev || ""))) return "device";
  const sc = Number(o.score); if (!isFinite(sc) || sc < 0 || sc > 100) return "score";
  if (o.src !== "user" && o.type === "human" && sc > 60) return "score does not fit human";
  if (o.src !== "user" && o.type === "ai" && sc < 70) return "score does not fit ai";
  const ev = clean(o.ev, 400); if (ev.length < 20 || !/[A-Za-z\u00C0-\u1FFF\u3040-\u9FFF]{4}/.test(ev)) return "evidence too short";
  if (/(https?:\/\/\S+.*){3,}/.test(ev)) return "too many links";
  if (!clean(o.name, 80)) return "name";
  return "";
}

// ---------------- grouping the reports of one channel ----------------
async function aggregate(db, cid) {
  const rows = (await db.prepare("SELECT type, name, score, src, ev, dev FROM reports WHERE cid = ? AND removed = 0 ORDER BY id").bind(cid).all()).results || [];
  if (!rows.length) { await db.prepare("DELETE FROM candidates WHERE cid = ?").bind(cid).run(); return; }
  const ai = new Set(), hu = new Set(), all = new Set(), srcs = new Set(); let sum = 0, best = "";
  for (const r of rows) { (r.type === "ai" ? ai : hu).add(r.dev); all.add(r.dev); sum += r.score || 0; srcs.add(r.src); if ((r.ev || "").length > best.length) best = r.ev; }
  const type = ai.size >= hu.size ? "ai" : "human", n = Math.max(ai.size, hu.size);
  let status;
  if (ai.size && hu.size) status = "conflict";
  else if ([...srcs].every((x) => x === "user")) status = n >= LIM.aiReview ? "review" : "pending";   // listener taps alone never go live by themselves
  else if (type === "human") status = n >= LIM.humanAuto ? "auto" : "pending";
  else status = (srcs.has("label") || srcs.has("disclosed")) && n >= LIM.aiLabelAuto ? "auto" : n >= LIM.aiReview ? "review" : "pending";
  await db.prepare("INSERT INTO candidates (cid, name, type, ai_n, human_n, devices, avg, srcs, ev, status, review, updated) VALUES (?,?,?,?,?,?,?,?,?,?,'',?) ON CONFLICT(cid) DO UPDATE SET name=?, type=?, ai_n=?, human_n=?, devices=?, avg=?, srcs=?, ev=?, status=?, updated=?")
    .bind(cid, rows[rows.length - 1].name, type, ai.size, hu.size, all.size, Math.round(sum / rows.length), [...srcs].join(","), best, status, Date.now(),
      rows[rows.length - 1].name, type, ai.size, hu.size, all.size, Math.round(sum / rows.length), [...srcs].join(","), best, status, Date.now()).run();
}
const accepted = "(review = 'approved' OR (status = 'auto' AND review = ''))";
async function acceptedList(db) { return ((await db.prepare("SELECT cid, name, type, devices, ev, updated FROM candidates WHERE " + accepted + " ORDER BY updated DESC").all()).results) || []; }

// ---------------- the public page (view only) ----------------
async function publicPage(db) {
  const list = await acceptedList(db);
  const c = (await db.prepare("SELECT status, COUNT(*) n FROM candidates WHERE NOT " + accepted + " GROUP BY status").all()).results || [];
  const waiting = c.reduce((t, r) => t + r.n, 0);
  const rows = list.map((r) => "<tr><td class='" + esc(r.type) + "'>" + (r.type === "ai" ? "AI" : "Human") + "</td><td>" + esc(r.name) + "</td><td><code>" + esc(r.cid) + "</code></td><td>" + esc(r.ev) + "</td><td>" + esc(r.devices) + "</td><td>" + new Date(r.updated).toISOString().slice(0, 10) + "</td></tr>").join("");
  return html(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>IZU community list</title>
<style>body{margin:0;background:#101018;color:#eee;font:15px/1.5 system-ui,sans-serif}main{max-width:1000px;margin:auto;padding:28px 18px}h1{font-weight:600;margin:0 0 6px}p{opacity:.75}
table{width:100%;border-collapse:collapse;margin-top:18px}th,td{text-align:left;padding:9px 10px;border-bottom:1px solid #ffffff1a;vertical-align:top}th{font-size:12px;letter-spacing:1.5px;text-transform:uppercase;opacity:.6}
.ai{color:#ff9a8a;font-weight:600}.human{color:#8ae6b4;font-weight:600}code{font-size:12px;opacity:.7}.wrap{overflow-x:auto}</style>
<main><h1>IZU community list</h1><p>Channels and artists reported as AI or human, with evidence. Read only. ${list.length} accepted, ${waiting} waiting for more reports or a review. A label is a hint, not a verdict: to ask for a correction or removal, open an issue on GitHub.</p>
<div class=wrap><table><tr><th>Type</th><th>Name</th><th>Channel</th><th>Evidence</th><th>Devices</th><th>Updated</th></tr>${rows || "<tr><td colspan=6>Nothing accepted yet.</td></tr>"}</table></div></main>`);
}

// ---------------- the admin page ----------------
function adminPage() {
  return html(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>IZU admin</title>
<style>body{margin:0;background:#14141c;color:#eee;font:14px/1.45 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:20px}input,select,button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #ffffff33;background:#222233;color:#eee}
button{cursor:pointer}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{padding:7px 8px;border-bottom:1px solid #ffffff1a;text-align:left;vertical-align:top}th{font-size:11px;letter-spacing:1.4px;text-transform:uppercase;opacity:.6}
tr.conflict{background:#5a2a2a55}tr.review{background:#5a4a1a55}tr.auto{background:#1f4a2f55}.ai{color:#ff9a8a}.human{color:#8ae6b4}code{font-size:11px;opacity:.7}</style>
<main><h1>IZU admin</h1><div id=login><input id=key type=password placeholder="admin key" size=36> <button id=go>Open</button> <span id=msg></span></div>
<div id=app style="display:none"><select id=flt><option value="todo">Needs a decision</option><option value="all">Everything</option><option value="accepted">Accepted</option><option value="sug">Suggestions</option></select> <button id=ref>Refresh</button> <span id=cnt></span>
<table id=t></table></div></main>
<script>
const $=(i)=>document.getElementById(i);let K=sessionStorage.getItem('izuk')||'';
const E=(s)=>String(s==null?'':s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(p,b){const r=await fetch(p,{method:b?'POST':'GET',headers:{authorization:'Bearer '+K,'content-type':'application/json'},body:b?JSON.stringify(b):undefined});if(r.status===401){$('login').style.display='';$('app').style.display='none';$('msg').textContent='wrong key';sessionStorage.removeItem('izuk');throw 0}return r.json()}
async function load(){$('login').style.display='none';$('app').style.display='';const f=$('flt').value;
if(f==='sug'){const q=await api('/admin/api/suggestions');$('cnt').textContent=q.rows.length+' shown';$('t').innerHTML='<tr><th>When</th><th>Suggestion</th><th>Contact</th></tr>'+q.rows.map((r)=>'<tr><td>'+E(new Date(r.ts).toISOString().slice(0,16).replace('T',' '))+'</td><td>'+E(r.text)+'</td><td>'+E(r.contact||'-')+'</td></tr>').join('');return}
const d=await api('/admin/api/list');
const acc=(r)=>r.review==='approved'||(r.status==='auto'&&r.review==='');const rows=d.rows.filter((r)=>f==='all'||(f==='accepted'?acc(r):(!acc(r)&&r.review!=='rejected')));
$('cnt').textContent=rows.length+' shown';
$('t').innerHTML='<tr><th>Status</th><th>Type</th><th>Name</th><th>Channel</th><th>Devices</th><th>Score</th><th>Evidence</th><th>Review</th></tr>'+rows.map((r)=>'<tr class="'+E(r.status)+'"><td>'+E(r.status)+'</td><td class="'+E(r.type)+'">'+E(r.type)+' ('+r.ai_n+' ai / '+r.human_n+' human)</td><td>'+E(r.name)+'</td><td><code>'+E(r.cid)+'</code></td><td>'+r.devices+'</td><td>'+r.avg+'</td><td>'+E(r.ev)+'</td><td>'+E(r.review||'-')+'<br><button data-c="'+E(r.cid)+'" data-v="approved">approve</button> <button data-c="'+E(r.cid)+'" data-v="rejected">reject</button> <button data-c="'+E(r.cid)+'" data-v="">clear</button> <button data-c="'+E(r.cid)+'" data-v="delete">delete reports</button></td></tr>').join('')}
$('t').addEventListener('click',async(e)=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='delete'&&!confirm('Remove all reports of this channel?'))return;await api('/admin/api/review',{cid:b.dataset.c,v:b.dataset.v});load()});
$('go').onclick=()=>{K=$('key').value;sessionStorage.setItem('izuk',K);load().catch(()=>{})};$('ref').onclick=load;$('flt').onchange=load;if(K)load().catch(()=>{});
</script>`);
}

async function adminAuth(req, env, db) {
  const ip = req.headers.get("cf-connecting-ip") || "";
  const ipk = "bad:" + (await sha(ip + (env.SALT || "")));
  const r = await db.prepare("SELECT n, day FROM limits WHERE k = ?").bind(ipk).first();
  if (r && r.day === today() && r.n >= LIM.badKeyPerHour) return false;
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (env.ADMIN_KEY && given && same(given, env.ADMIN_KEY)) return true;
  await bump(db, ipk, 1000);
  return false;
}

// ---------------- routes ----------------
export default {
  async fetch(req, env) {
    const db = env.DB, url = new URL(req.url);
    try {
      if (req.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST", "access-control-allow-headers": "content-type" } });
      if (url.pathname === "/suggest" && req.method === "POST") {
        let o = null; try { o = JSON.parse(await req.text()); } catch (e) {}
        const msg = clean(o && o.text, 600), contact = clean(o && o.contact, 120);
        if (o && o.website) return txt("ok");                                   // honeypot
        if (msg.length < 5) return txt("rejected: too short", 400);
        const ipH = await sha((req.headers.get("cf-connecting-ip") || "") + (env.SALT || ""));
        if (!(await bump(db, "sg:" + today(), 300)) || !(await bump(db, "sg:" + ipH, 5))) return txt("rejected: limit", 429);
        await db.prepare("INSERT INTO suggestions (ts, text, contact, iph) VALUES (?,?,?,?)").bind(Date.now(), msg, contact, ipH).run();
        return txt("ok");
      }
      if (url.pathname === "/admin" && req.method === "GET") return adminPage();
      if (url.pathname.startsWith("/admin/api/")) {
        if (!(await adminAuth(req, env, db))) return new Response("unauthorized", { status: 401 });
        if (url.pathname === "/admin/api/list") return json({ rows: ((await db.prepare("SELECT * FROM candidates ORDER BY CASE status WHEN 'conflict' THEN 0 WHEN 'review' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END, updated DESC LIMIT 1000").all()).results) || [] });
        if (url.pathname === "/admin/api/suggestions") return json({ rows: ((await db.prepare("SELECT id, ts, text, contact FROM suggestions ORDER BY ts DESC LIMIT 200").all()).results) || [] });
        if (url.pathname === "/admin/api/review" && req.method === "POST") {
          const b = await req.json(), cid = String(b.cid || "");
          if (!/^UC[0-9A-Za-z_-]{22}$/.test(cid)) return txt("bad", 400);
          if (b.v === "delete") { await db.prepare("UPDATE reports SET removed = 1 WHERE cid = ?").bind(cid).run(); await aggregate(db, cid); return json({ ok: 1 }); }
          if (!["approved", "rejected", ""].includes(b.v)) return txt("bad", 400);
          await db.prepare("UPDATE candidates SET review = ? WHERE cid = ?").bind(b.v, cid).run(); return json({ ok: 1 });
        }
        return txt("not found", 404);
      }
      if (req.method === "GET") {
        if (url.searchParams.get("export")) {
          const list = await acceptedList(db);
          return json({ updated: today(), entries: list.map((r) => ({ type: r.type, channelId: r.cid, name: r.name, evidence: String(r.ev || "").slice(0, 300), reports: r.devices })) }, "public, max-age=300");
        }
        return publicPage(db);
      }
      if (req.method === "POST") {
        let o = null; try { o = JSON.parse(await req.text()); } catch (e) {}
        const bad = validate(o); if (bad) return txt("rejected: " + bad);
        const ipH = await sha((req.headers.get("cf-connecting-ip") || "") + (env.SALT || ""));
        const day = today();
        if (!(await bump(db, "g:" + day, LIM.globalDay)) || !(await bump(db, "d:" + o.dev, LIM.devDay)) || !(await bump(db, "i:" + ipH, LIM.ipDay))) return txt("rejected: limit");
        await db.prepare("INSERT INTO reports (ts, type, cid, name, song, vid, score, src, ev, dev, iph, ver) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
          .bind(Date.now(), o.type, o.cid, clean(o.name, 80), clean(o.song, 120), clean(o.vid, 16), Math.round(Number(o.score)), clean(o.src, 12), clean(o.ev, 400), o.dev, ipH, clean(o.ver, 12)).run();
        await aggregate(db, o.cid);
        return txt("ok");
      }
      return txt("not found", 404);
    } catch (e) { return txt("error", 500); }
  },
};
