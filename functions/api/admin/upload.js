// Subida de videos largos por partes a R2 (sin límite práctico de tamaño ni de duración)
import { json, fail, uid, slugify } from "../../../lib/util.js";

// POST ?action=create  { filename, type }       -> { key, uploadId }
// PUT  ?action=part&key=&uploadId=&part=N        -> { partNumber, etag }   (cuerpo = pedazo del archivo)
// POST ?action=complete { key, uploadId, parts }  -> { key, size }
// POST ?action=abort    { key, uploadId }
export async function onRequest({ request, env }) {
  const q = new URL(request.url).searchParams;
  const action = q.get("action");

  if (request.method === "PUT" && action === "part") {
    const key = q.get("key"), uploadId = q.get("uploadId"), part = Number(q.get("part"));
    if (!key || !uploadId || !(part >= 1 && part <= 10000)) return fail("Datos de la parte incompletos.");
    const up = env.VIDEOS.resumeMultipartUpload(key, uploadId);
    const buf = await request.arrayBuffer();
    if (!buf.byteLength) return fail("La parte llegó vacía.");
    const r = await up.uploadPart(part, buf);
    return json({ partNumber: r.partNumber, etag: r.etag });
  }

  if (request.method !== "POST") return fail("Método no permitido.", 405);
  let body = {};
  try { body = await request.json(); } catch {}

  if (action === "create") {
    const type = String(body.type || "video/mp4");
    if (!type.startsWith("video/")) return fail("Solo se pueden subir videos.");
    const ext = (String(body.filename || "").match(/\.(mp4|mov|webm|m4v)$/i)?.[1] || "mp4").toLowerCase();
    const name = slugify(String(body.filename || "video").replace(/\.[^.]+$/, "")) || "video";
    const key = `videos/${uid(8)}-${name}.${ext}`;
    const up = await env.VIDEOS.createMultipartUpload(key, {
      httpMetadata: { contentType: type === "video/quicktime" ? "video/mp4" : type, cacheControl: "public, max-age=31536000, immutable" },
    });
    return json({ key, uploadId: up.uploadId });
  }

  if (action === "complete") {
    const { key, uploadId, parts } = body;
    if (!key || !uploadId || !Array.isArray(parts) || !parts.length) return fail("Datos incompletos para terminar la subida.");
    const up = env.VIDEOS.resumeMultipartUpload(key, uploadId);
    const obj = await up.complete(parts.map((p) => ({ partNumber: Number(p.partNumber), etag: String(p.etag) })));
    return json({ key, size: obj.size });
  }

  if (action === "abort") {
    if (body.key && body.uploadId) await env.VIDEOS.resumeMultipartUpload(body.key, body.uploadId).abort().catch(() => {});
    return json({ ok: true });
  }

  return fail("Acción desconocida.");
}
