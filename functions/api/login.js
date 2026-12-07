import { json, fail, makeSessionCookie, clearSessionCookie } from "../../lib/util.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) return fail("Falta configurar ADMIN_PASSWORD en Cloudflare.", 500);
  let body = {};
  try { body = await request.json(); } catch {}
  if (String(body.password || "") !== env.ADMIN_PASSWORD) {
    await new Promise((r) => setTimeout(r, 600)); // frena intentos repetidos
    return fail("Contraseña incorrecta.", 401);
  }
  return json({ ok: true }, 200, { "set-cookie": await makeSessionCookie(env) });
}

export async function onRequestDelete() {
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookie() });
}
