// Protege el panel (/admin) y su API (/api/admin) con la sesión del administrador
import { isAdmin, json } from "../lib/util.js";

const PUBLIC_ADMIN = new Set(["/admin/login", "/admin/login.html", "/admin/admin.css"]);

export async function onRequest(ctx) {
  const { pathname, search } = new URL(ctx.request.url);
  const isPanel = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname.startsWith("/api/admin/");

  if ((isPanel && !PUBLIC_ADMIN.has(pathname)) || isAdminApi) {
    if (!ctx.env.ADMIN_PASSWORD) {
      return new Response("Falta configurar ADMIN_PASSWORD en Cloudflare (Variables y secretos).", { status: 500 });
    }
    if (!(await isAdmin(ctx.request, ctx.env))) {
      if (isAdminApi) return json({ error: "Tu sesión terminó. Vuelve a entrar al panel." }, 401);
      return Response.redirect(new URL("/admin/login?next=" + encodeURIComponent(pathname + search), ctx.request.url), 302);
    }
  }

  const res = await ctx.next();
  if (isPanel || isAdminApi) {
    const r = new Response(res.body, res);
    r.headers.set("cache-control", "no-store");
    r.headers.set("x-robots-tag", "noindex");
    return r;
  }
  return res;
}
