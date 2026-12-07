# Notas del proyecto para Claude Code

- App de lives grabados con compra directa en Shopify. Dueño: Alejo (Endesoft Commerce). Hablar en español informal.
- Stack: Cloudflare Pages (estáticos en `public/`, API en `functions/`), D1 (`DB`, esquema en `schema.sql`), R2 (`VIDEOS`). Sin framework ni build.
- `public/player.html` = página pública del live (lee `/api/live/:slug`). `public/admin/*` = panel (protegido por cookie firmada con `ADMIN_PASSWORD`, ver `functions/_middleware.js`).
- Videos: subida por partes de 20 MB (`/api/admin/upload`), servidos con Range en `/v/videos/...`.
- Métricas: tabla `events` (view, watch, buy, like, question, banner, sound, sheet). Resumen en `lib/util.js → metricsFor`.
- Reglas de producto: etiqueta honesta ("Repetición del live"), contador de vistas = vistas reales + base real declarada, preguntas reales. No agregar contadores inventados ni comentarios falsos.
- Probar local: `npm run db:init:local && npm run dev` (puerto 8788).
