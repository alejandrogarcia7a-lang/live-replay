// Recibe lo que pasa en la página: vistas, segundos vistos, likes, clics en comprar, preguntas
import { json, fail } from "../../lib/util.js";

const TYPES = new Set(["view", "watch", "buy", "like", "question", "banner", "sound", "sheet"]);

export async function onRequestPost({ request, env }) {
  let body;
  try { body = JSON.parse(await request.text()); } catch { return fail("Formato inválido."); }

  const slug = String(body.slug || "");
  const session = String(body.session || "").slice(0, 40);
  const events = (Array.isArray(body.events) ? body.events : [body]).slice(0, 20);
  if (!slug || !session) return fail("Faltan datos.");

  const live = await env.DB.prepare("SELECT id FROM lives WHERE slug = ?1").bind(slug).first();
  if (!live) return fail("Live no encontrado.", 404);

  const now = Date.now();
  const stmts = [];
  for (const e of events) {
    const type = String(e.type || "");
    if (!TYPES.has(type)) continue;
    let value = Number(e.value);
    value = Number.isFinite(value) ? Math.max(0, Math.min(value, 1e6)) : null;
    const text = type === "question" ? String(e.text || "").trim().slice(0, 150) : null;
    if (type === "question" && !text) continue;
    if (type === "like" && !value) continue;
    stmts.push(
      env.DB.prepare("INSERT INTO events (live_id, type, session, value, text, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)")
        .bind(live.id, type, session, value, text, now)
    );
  }
  if (stmts.length) await env.DB.batch(stmts);
  return json({ ok: true, saved: stmts.length });
}
