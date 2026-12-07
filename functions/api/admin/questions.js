// Preguntas que escribió la gente en un live (sirven para objeciones y nuevos guiones)
import { json, fail } from "../../../lib/util.js";

export async function onRequestGet({ request, env }) {
  const live = new URL(request.url).searchParams.get("live");
  if (!live) return fail("Falta el live.");
  const { results } = await env.DB.prepare(
    "SELECT text, ts FROM events WHERE live_id = ?1 AND type = 'question' ORDER BY ts DESC LIMIT 300"
  ).bind(live).all();
  return json(results);
}
