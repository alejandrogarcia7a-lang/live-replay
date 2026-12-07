// Utilidades compartidas por las funciones de la API

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });

export const fail = (message, status = 400) => json({ error: message }, status);

export const uid = (n = 10) => {
  const a = "abcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(n));
  return [...b].map((x) => a[x % a.length]).join("");
};

export const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/* ---------- sesión del panel (cookie firmada con la contraseña) ---------- */
const COOKIE = "adm";
const enc = new TextEncoder();

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" }[c]));
}

export async function makeSessionCookie(env, days = 30) {
  const exp = Date.now() + days * 864e5;
  const sig = await hmac(env.ADMIN_PASSWORD, "admin." + exp);
  return `${COOKIE}=${exp}.${sig}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${days * 86400}`;
}

export const clearSessionCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export async function isAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const m = (request.headers.get("cookie") || "").match(/(?:^|;\s*)adm=(\d+)\.([\w-]+)/);
  if (!m) return false;
  if (Number(m[1]) < Date.now()) return false;
  return (await hmac(env.ADMIN_PASSWORD, "admin." + m[1])) === m[2];
}

/* ---------- Shopify ---------- */
export function parseProductUrl(input) {
  let u;
  try { u = new URL(String(input).trim()); } catch { return null; }
  const m = u.pathname.match(/\/products\/([^/?#]+)/);
  if (!m) return null;
  return { dominio: u.host, handle: decodeURIComponent(m[1]).replace(/\.js$/, "") };
}

/* ---------- valores por defecto de un live nuevo ---------- */
export const defaultLive = () => ({
  tienda: { nombre: "", iniciales: "", subtitulo: "Repetición del live" },
  producto: { dominio: "", handle: "", variante: "", nombre: "", detalle: "", precio: 0, antes: 0, foto: "", incluye: [] },
  video: { key: "", nombre: "", duracion: 0 },
  oferta: { texto: "Pagas al recibir", cupon: "", terminaEl: "" },
  banner: { cadaSegundos: 10, duracionSegundos: 4, mensajes: [] },
  preguntas: [],
  vistasBase: 0,
  pixelId: "",
  modoCompra: "checkout",
});

/* ---------- métricas ---------- */
export async function metricsFor(env, liveId) {
  const where = liveId ? "WHERE live_id = ?1" : "";
  const bind = (st) => (liveId ? st.bind(liveId) : st);
  const [totals, watch] = await env.DB.batch([
    bind(env.DB.prepare(`
      SELECT live_id,
        COUNT(DISTINCT CASE WHEN type='view' THEN session END) AS vistas,
        COUNT(DISTINCT CASE WHEN type='buy' THEN session END) AS compradores,
        SUM(CASE WHEN type='buy' THEN 1 ELSE 0 END) AS clics,
        SUM(CASE WHEN type='like' THEN value ELSE 0 END) AS likes,
        SUM(CASE WHEN type='question' THEN 1 ELSE 0 END) AS preguntas
      FROM events ${where} GROUP BY live_id`)),
    bind(env.DB.prepare(`
      SELECT live_id, AVG(m) AS promedio, COUNT(*) AS sesiones FROM (
        SELECT live_id, session, MAX(value) AS m FROM events
        WHERE type='watch' ${liveId ? "AND live_id = ?1" : ""} GROUP BY live_id, session
      ) GROUP BY live_id`)),
  ]);
  const out = {};
  for (const r of totals.results) out[r.live_id] = { vistas: r.vistas || 0, compradores: r.compradores || 0, clics: r.clics || 0, likes: r.likes || 0, preguntas: r.preguntas || 0, vistoPromedio: 0 };
  for (const r of watch.results) (out[r.live_id] ||= { vistas: 0, compradores: 0, clics: 0, likes: 0, preguntas: 0 }).vistoPromedio = Math.round(r.promedio || 0);
  return liveId ? out[liveId] || { vistas: 0, compradores: 0, clics: 0, likes: 0, preguntas: 0, vistoPromedio: 0 } : out;
}
