// Ver, guardar y borrar un live
import { json, fail, slugify, defaultLive, metricsFor } from "../../../../lib/util.js";

const getRow = (env, id) => env.DB.prepare("SELECT * FROM lives WHERE id = ?1").bind(id).first();

export async function onRequestGet({ env, params }) {
  const row = await getRow(env, params.id);
  if (!row) return fail("Este live no existe.", 404);
  return json({
    id: row.id, slug: row.slug, published: !!row.published,
    data: { ...defaultLive(), ...JSON.parse(row.data) },
    metricas: await metricsFor(env, row.id),
  });
}

const str = (v, n = 200) => String(v ?? "").trim().slice(0, n);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

function clean(d) {
  const base = defaultLive();
  const t = d.tienda || {}, p = d.producto || {}, v = d.video || {}, o = d.oferta || {}, b = d.banner || {};
  return {
    tienda: { nombre: str(t.nombre, 60), iniciales: str(t.iniciales, 3).toUpperCase(), subtitulo: str(t.subtitulo, 60) },
    producto: {
      dominio: str(p.dominio, 120).replace(/^https?:\/\//, "").replace(/\/.*$/, ""),
      handle: str(p.handle, 200), variante: str(p.variante, 30).replace(/\D/g, ""),
      nombre: str(p.nombre, 90), detalle: str(p.detalle, 120),
      precio: num(p.precio), antes: num(p.antes), foto: str(p.foto, 500),
      incluye: (Array.isArray(p.incluye) ? p.incluye : []).map((x) => str(x, 24)).filter(Boolean).slice(0, 8),
    },
    video: { key: str(v.key, 300), nombre: str(v.nombre, 200), duracion: num(v.duracion) },
    oferta: { texto: str(o.texto, 60), cupon: str(o.cupon, 40), terminaEl: str(o.terminaEl, 40) },
    banner: {
      cadaSegundos: Math.max(5, num(b.cadaSegundos) || base.banner.cadaSegundos),
      duracionSegundos: Math.max(2, num(b.duracionSegundos) || base.banner.duracionSegundos),
      mensajes: (Array.isArray(b.mensajes) ? b.mensajes : [])
        .map((m) => ({ titulo: str(m.titulo, 50), sub: str(m.sub, 70) })).filter((m) => m.titulo).slice(0, 6),
    },
    preguntas: (Array.isArray(d.preguntas) ? d.preguntas : [])
      .map((q) => ({ t: Math.max(0, Math.round(num(q.t))), nombre: str(q.nombre, 30), texto: str(q.texto, 150), tienda: !!q.tienda }))
      .filter((q) => q.texto).sort((a, b) => a.t - b.t).slice(0, 200),
    vistasBase: Math.max(0, Math.round(num(d.vistasBase))),
    pixelId: str(d.pixelId, 20).replace(/\D/g, ""),
    modoCompra: d.modoCompra === "carrito" ? "carrito" : "checkout",
  };
}

export async function onRequestPut({ request, env, params }) {
  const row = await getRow(env, params.id);
  if (!row) return fail("Este live no existe.", 404);
  let body;
  try { body = await request.json(); } catch { return fail("Formato inválido."); }

  const slug = slugify(body.slug) || row.slug;
  if (slug !== row.slug) {
    const taken = await env.DB.prepare("SELECT 1 FROM lives WHERE slug = ?1 AND id != ?2").bind(slug, row.id).first();
    if (taken) return fail(`El link /l/${slug} ya lo usa otro live. Escoge otro.`, 409);
  }
  const data = clean(body.data || {});
  const published = body.published ? 1 : 0;
  if (published && !data.video.key) return fail("Sube el video antes de publicar.");
  if (published && !(data.producto.dominio && (data.producto.variante || data.producto.handle))) return fail("Conecta el producto de Shopify antes de publicar.");

  // si cambió el video, borra el anterior para no pagar almacenamiento de más
  const old = JSON.parse(row.data);
  if (old.video?.key && old.video.key !== data.video.key) await env.VIDEOS.delete(old.video.key).catch(() => {});

  await env.DB.prepare("UPDATE lives SET slug = ?1, data = ?2, published = ?3, updated_at = ?4 WHERE id = ?5")
    .bind(slug, JSON.stringify(data), published, Date.now(), row.id).run();
  return json({ ok: true, slug, published: !!published, data });
}

export async function onRequestDelete({ env, params }) {
  const row = await getRow(env, params.id);
  if (!row) return fail("Este live no existe.", 404);
  const d = JSON.parse(row.data);
  if (d.video?.key) await env.VIDEOS.delete(d.video.key).catch(() => {});
  await env.DB.batch([
    env.DB.prepare("DELETE FROM events WHERE live_id = ?1").bind(row.id),
    env.DB.prepare("DELETE FROM lives WHERE id = ?1").bind(row.id),
  ]);
  return json({ ok: true });
}
