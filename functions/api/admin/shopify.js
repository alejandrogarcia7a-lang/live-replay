// Lee un producto público de Shopify a partir de su link (nombre, precio, foto, variantes)
import { json, fail, parseProductUrl } from "../../../lib/util.js";

export async function onRequestGet({ request }) {
  const input = new URL(request.url).searchParams.get("url") || "";
  const parsed = parseProductUrl(input);
  if (!parsed) return fail("Pega el link completo del producto, el que tiene /products/ en la dirección.");

  let res;
  try {
    res = await fetch(`https://${parsed.dominio}/products/${encodeURIComponent(parsed.handle)}.js`, {
      headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (live-replay)" },
      redirect: "follow",
    });
  } catch {
    return fail("No pudimos conectarnos con la tienda. Revisa el link.", 502);
  }
  if (res.status === 404) return fail("La tienda respondió que ese producto no existe o no está publicado.", 404);
  if (!res.ok) return fail(`La tienda respondió con un error (${res.status}). Intenta de nuevo.`, 502);

  let p;
  try { p = await res.json(); } catch { return fail("El link no parece ser de una tienda Shopify.", 422); }
  const fix = (src) => (src ? (src.startsWith("//") ? "https:" + src : src) : "");
  const finalHost = new URL(res.url).host || parsed.dominio;

  return json({
    dominio: finalHost,
    handle: p.handle || parsed.handle,
    nombre: p.title || "",
    precio: Math.round((p.price || 0) / 100),
    antes: p.compare_at_price ? Math.round(p.compare_at_price / 100) : 0,
    foto: fix(p.featured_image || (p.images && p.images[0])),
    variantes: (p.variants || []).map((v) => ({
      id: String(v.id), titulo: v.public_title || v.title, precio: Math.round((v.price || 0) / 100), disponible: v.available !== false,
    })),
  });
}
