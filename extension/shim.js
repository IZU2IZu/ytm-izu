// The small set of userscript functions (GM_*) that the IZU scripts use, built on the page's storage and the background fetch.
(() => {
  const P = "izuGM:", pend = new Map(); let n = 0;
  window.unsafeWindow = window;
  window.GM_getValue = (k, d) => { try { const v = localStorage.getItem(P + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  window.GM_setValue = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} };
  window.GM_deleteValue = (k) => { try { localStorage.removeItem(P + k); } catch (e) {} };
  window.GM_registerMenuCommand = () => {};
  window.GM_addStyle = (css) => { const s = document.createElement("style"); s.textContent = css; (document.head || document.documentElement).appendChild(s); return s; };
  window.GM_xmlhttpRequest = (o) => {
    const id = ++n; pend.set(id, o);
    window.postMessage({ izuXhr: 1, id, req: { method: o.method, url: o.url, headers: o.headers, data: typeof o.data === "string" ? o.data : undefined, timeout: o.timeout } }, "*");
    return { abort() { pend.delete(id); } };
  };
  window.addEventListener("message", (e) => {
    const d = e.data; if (e.source !== window || !d || !d.izuRes) return;
    const o = pend.get(d.id); if (!o) return; pend.delete(d.id);
    const r = d.res || {};
    try {
      if (r.ok) o.onload && o.onload({ status: r.status, statusText: r.statusText, responseText: r.responseText, response: r.responseText, finalUrl: r.finalUrl, responseHeaders: "" });
      else if (r.timeout) (o.ontimeout || o.onerror) && (o.ontimeout || o.onerror)({ error: "timeout" });
      else o.onerror && o.onerror({ error: r.error || "failed" });
    } catch (err) { console.error("[IZU]", err); }
  });
})();
