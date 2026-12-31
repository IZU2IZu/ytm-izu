// Fetches for the page scripts (the page itself may not call other websites). Answers {status,statusText,responseText,finalUrl}.
const api = typeof browser !== "undefined" ? browser : chrome;
api.runtime.onMessage.addListener((msg, _s, send) => {
  if (!msg || msg.type !== "xhr") return;
  const r = msg.req || {}, ac = new AbortController(), t = setTimeout(() => ac.abort(), r.timeout || 30000);
  fetch(r.url, { method: r.method || "GET", headers: r.headers || {}, body: r.method === "POST" || r.method === "PUT" ? r.data : undefined, credentials: "omit", signal: ac.signal, redirect: "follow" })
    .then(async (res) => { clearTimeout(t); send({ ok: 1, status: res.status, statusText: res.statusText, responseText: await res.text(), finalUrl: res.url }); })
    .catch((e) => { clearTimeout(t); send({ ok: 0, timeout: e && e.name === "AbortError", error: String(e) }); });
  return true;
});
