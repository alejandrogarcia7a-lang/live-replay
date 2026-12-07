// /l/:slug muestra la página del live (el reproductor lee los datos desde /api/live/:slug)
export async function onRequestGet({ request, env }) {
  const res = await env.ASSETS.fetch(new URL("/player.html", request.url));
  const r = new Response(res.body, res);
  r.headers.set("cache-control", "public, max-age=60");
  r.headers.set("x-robots-tag", "noindex");
  return r;
}
