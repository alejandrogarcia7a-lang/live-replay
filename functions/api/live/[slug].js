// Datos públicos de un live (lo que lee la página /l/:slug)
import { json, fail, isAdmin } from "../../../lib/util.js";

export async function onRequestGet({ request, env, params }) {
  const row = await env.DB.prepare("SELECT id, slug, data, published FROM lives WHERE slug = ?1").bind(params.slug).first();
  if (!row) return fail("Este live no existe.", 404);
  const preview = new URL(request.url).searchParams.has("preview");
  if (!row.published && !(preview && (await isAdmin(request, env)))) return fail("Este live no está publicado.", 404);

  const data = JSON.parse(row.data);
  const v = await env.DB.prepare(
    "SELECT COUNT(DISTINCT session) AS n FROM events WHERE live_id = ?1 AND type = 'view'"
  ).bind(row.id).first();

  return json({
    slug: row.slug,
    tienda: data.tienda,
    producto: data.producto,
    video: data.video.key ? { url: "/v/" + data.video.key, duracion: data.video.duracion } : null,
    oferta: data.oferta,
    banner: data.banner,
    preguntas: (data.preguntas || []).slice().sort((a, b) => a.t - b.t),
    vistas: (Number(data.vistasBase) || 0) + (v?.n || 0),
    pixelId: data.pixelId || "",
    modoCompra: data.modoCompra || "checkout",
  }, 200, { "cache-control": "public, max-age=30" });
}
