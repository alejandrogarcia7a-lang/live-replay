// Sirve los videos desde R2 con soporte de "Range" (necesario para que el video arranque rápido y se pueda adelantar)
export async function onRequest({ request, env, params }) {
  if (!["GET", "HEAD"].includes(request.method)) return new Response("Método no permitido", { status: 405 });
  const key = (params.path || []).join("/");
  if (!key.startsWith("videos/")) return new Response("No encontrado", { status: 404 });

  const rangeHeader = request.headers.get("range");
  let range;
  if (rangeHeader) {
    const m = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      if (m[1] === "" && m[2] !== "") range = { suffix: Number(m[2]) };
      else if (m[1] !== "") range = m[2] !== "" ? { offset: Number(m[1]), length: Number(m[2]) - Number(m[1]) + 1 } : { offset: Number(m[1]) };
    }
  }

  const obj = request.method === "HEAD" ? await env.VIDEOS.head(key) : await env.VIDEOS.get(key, range ? { range } : {});
  if (!obj) return new Response("No encontrado", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("accept-ranges", "bytes");
  if (!headers.get("cache-control")) headers.set("cache-control", "public, max-age=31536000, immutable");
  if (!headers.get("content-type")) headers.set("content-type", "video/mp4");

  if (request.method === "HEAD") {
    headers.set("content-length", String(obj.size));
    return new Response(null, { status: 200, headers });
  }
  if (range && obj.range) {
    const start = obj.range.offset ?? obj.size - obj.range.suffix;
    const length = obj.range.length ?? obj.size - start;
    headers.set("content-range", `bytes ${start}-${start + length - 1}/${obj.size}`);
    headers.set("content-length", String(length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("content-length", String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}
