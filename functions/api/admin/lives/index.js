// Lista de lives (con métricas) y creación de un live nuevo
import { json, fail, uid, slugify, defaultLive, metricsFor } from "../../../../lib/util.js";

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare("SELECT id, slug, data, published, updated_at FROM lives ORDER BY updated_at DESC").all();
  const metrics = await metricsFor(env);
  return json(results.map((r) => {
    const d = JSON.parse(r.data);
    return {
      id: r.id, slug: r.slug, published: !!r.published, updated_at: r.updated_at,
      tienda: d.tienda.nombre, producto: d.producto.nombre, foto: d.producto.foto, precio: d.producto.precio,
      tieneVideo: !!d.video.key,
      metricas: metrics[r.id] || { vistas: 0, compradores: 0, clics: 0, likes: 0, preguntas: 0, vistoPromedio: 0 },
    };
  }));
}

export async function onRequestPost({ request, env }) {
  let body = {};
  try { body = await request.json(); } catch {}
  const nombre = String(body.nombre || "").trim() || "Live nuevo";
  let slug = slugify(body.slug || nombre) || "live";
  const exists = await env.DB.prepare("SELECT 1 FROM lives WHERE slug = ?1").bind(slug).first();
  if (exists) slug = `${slug}-${uid(4)}`;

  const data = defaultLive();
  data.producto.nombre = nombre;
  const id = uid(12), now = Date.now();
  await env.DB.prepare("INSERT INTO lives (id, slug, data, published, created_at, updated_at) VALUES (?1, ?2, ?3, 0, ?4, ?4)")
    .bind(id, slug, JSON.stringify(data), now).run();
  return json({ id, slug }, 201);
}
