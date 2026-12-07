// Ayudas compartidas del panel
export const $ = (s, el = document) => el.querySelector(s);
export const fmt = (n) => "$" + Number(n || 0).toLocaleString("es-CO");
export const num = (n) => Number(n || 0).toLocaleString("es-CO");
export const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
export const parseTime = (v) => { const p = String(v).trim().split(":").map(Number); if (p.some(isNaN)) return 0; return p.reduce((a, b) => a * 60 + b, 0); };
export const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 + "%" : "—");

export async function api(path, opts = {}) {
  const r = await fetch(path, {
    ...opts,
    headers: opts.body && !(opts.body instanceof ArrayBuffer) && !(opts.body instanceof Blob) ? { "content-type": "application/json", ...(opts.headers || {}) } : opts.headers,
  });
  if (r.status === 401) { location.href = "/admin/login?next=" + encodeURIComponent(location.pathname + location.search); throw new Error("Sesión terminada"); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || `Algo falló (${r.status}). Intenta de nuevo.`);
  return d;
}

let toastT;
export function toast(msg, bad = false) {
  let el = document.querySelector(".toast");
  if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
  el.textContent = msg; el.classList.toggle("bad", bad); el.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("show"), bad ? 4500 : 2200);
}

export async function logout() {
  await fetch("/api/login", { method: "DELETE" }).catch(() => {});
  location.href = "/admin/login";
}
