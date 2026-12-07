# Live Replay (MVP)

App para mostrar videos largos grabados con formato de live (chat, corazones, banner) y botón de compra directo al checkout de Shopify.

- **Panel privado:** `tudominio.com/admin`. Ahí creas lives, subes el video (sin límite de duración), conectas el producto de Shopify, marcas las preguntas en el segundo exacto y ves los resultados.
- **Página pública de cada live:** `tudominio.com/l/nombre-del-live`. Ese es el link que va en los anuncios.
- **Resultados por live:** vistas, tiempo visto promedio, personas que tocaron Comprar, % de vistas a Comprar, likes y las preguntas que escribe la gente.
- **Pixel de Meta por live:** envía PageView, ViewContent e InitiateCheckout. Las ventas llegan a Shopify con la etiqueta `live-nombre-del-live`.

Todo corre en Cloudflare: Pages para la app, D1 para la base de datos y R2 para los videos.

---

## Publicarla (una sola vez)

### 1. Crear la base de datos y el espacio para videos en Cloudflare
1. Entra a **dash.cloudflare.com**.
2. Menú **Storage & Databases → D1 SQL Database → Create**. Nombre: `live-db`. Crear.
3. Dentro de la base, entra a **Console**, pega todo el contenido del archivo `schema.sql` y dale **Execute**.
4. Copia el **Database ID**, que es un código largo con guiones.
5. Menú **R2 Object Storage → Create bucket**. Nombre: `live-videos`. Crear. Cloudflare puede pedirte una tarjeta para activar R2; el plan gratis incluye 10 GB de almacenamiento y no cobra por el tráfico de video.

### 2. Subir el código a GitHub
1. En **github.com**, dale a **New repository**. Nombre: `live-replay`, privado, y **Create repository**.
2. Toca el link **uploading an existing file**.
3. Arrastra **todo el contenido** de esta carpeta (las carpetas `functions`, `lib`, `public` y los archivos sueltos) y dale **Commit changes**.
4. Abre el archivo `wrangler.toml` en GitHub, toca el lápiz para editar y cambia `PON-AQUI-EL-ID-DE-TU-BASE-D1` por el Database ID del paso 1. Dale **Commit changes**.

### 3. Conectar Cloudflare con GitHub
1. En Cloudflare, ve a **Workers & Pages → Create → pestaña Pages → Connect to Git**.
2. Autoriza GitHub y escoge el repositorio `live-replay`.
3. **Framework preset:** None. **Build command:** vacío. **Build output directory:** `public`. Dale **Save and Deploy**.
4. Cuando termine, ve al proyecto: **Settings → Variables and Secrets → Add**. Nombre: `ADMIN_PASSWORD`, tipo **Secret**, y como valor la contraseña que quieras para el panel. Guarda.
5. Ve a **Deployments** y dale **Retry deployment** a la última, para que tome la contraseña.

### 4. Tu dominio
1. En el proyecto: **Custom domains → Set up a custom domain** y escribe por ejemplo `live.tudominio.com`.
2. Si tu dominio está en Cloudflare, se configura solo. Si está en otro lado (GoDaddy, Hostinger…), agrega en su DNS un registro **CNAME** con nombre `live` que apunte a `tu-proyecto.pages.dev`.
3. Entra a `https://live.tudominio.com/admin` con tu contraseña.

Cada vez que se cambie algo en GitHub, Cloudflare publica la versión nueva sola.

---

## Usarla
1. **Nuevo live** → ponle nombre.
2. **Video:** súbelo en MP4 vertical. Si lo exportas a 720p, carga más rápido en celular.
3. **Producto:** pega el link del producto de Shopify y toca **Traer producto**.
4. **Preguntas:** dale play al video, pausa donde la presentadora responde y toca **Agregar en este segundo**. Usa preguntas reales de clientes.
5. **Banner, oferta, tienda, link y Pixel.**
6. Marca **Publicado**, toca **Copiar link** y úsalo en tus anuncios.

## Probar en tu computador (opcional)
Necesitas Node 20 o más reciente.
```
npm install
cp .dev.vars.example .dev.vars        # pon una contraseña
npm run db:init:local
npm run dev                           # abre http://localhost:8788/admin
```
