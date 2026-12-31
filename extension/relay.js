// Passes requests from the page scripts to the background and back.
const api = typeof browser !== "undefined" ? browser : chrome;
window.addEventListener("message", (e) => {
  const d = e.data; if (e.source !== window || !d || !d.izuXhr) return;
  api.runtime.sendMessage({ type: "xhr", req: d.req }, (res) => { window.postMessage({ izuRes: 1, id: d.id, res: res || { ok: 0, error: "no answer" } }, "*"); });
});
