# HLS Player Lab · with-hls-js

Laboratorio en español para aprender a reproducir HLS en la web con Next.js y HLS.js. Incluye un reproductor real, una señal de prueba propia con varias calidades, pistas de audio y subtítulos, un directo sintético con ventana DVR, telemetría, consola de eventos, recuperación de errores y una guía técnica completa.

Sitio de producción: [https://with-hls-js-one.vercel.app](https://with-hls-js-one.vercel.app)

## Stack

| Tecnología               | Versión          | Uso                                                                       |
| ------------------------ | ---------------- | ------------------------------------------------------------------------- |
| Node.js / npm            | 26.15.1 / 12.2.3 | Entorno fijado en `.nvmrc`, `.node-version`, `engines` y `packageManager` |
| Next.js                  | 16.5.3           | App Router, Turbopack, rutas tipadas y Route Handlers                     |
| React                    | 19.3.1           | Componentes cliente para el reproductor; páginas en servidor              |
| TypeScript               | 7.1.2            | Modo estricto con `noUncheckedIndexedAccess`                              |
| HLS.js                   | 1.7.5            | Build completo, importación dinámica y Web Worker                         |
| Tailwind CSS             | 4.3.5            | CSS-first, tokens semánticos y tema claro/oscuro                          |
| Zod                      | 4.6.7            | Validación de URLs, configuración y parámetros                            |
| Oxlint / Oxfmt           | 1.100.0 / 0.85.0 | Lint y formato                                                            |
| Vitest + Testing Library | 5.1.2 / 16.3.3   | Unitarias y componentes con jsdom                                         |
| Playwright + axe-core    | 1.66.1 / 4.14.1  | E2E en Chromium, Firefox, WebKit y móvil; accesibilidad                   |

## Rutas

- **`/`** — portada con demo local bajo demanda, arquitectura, features y accesos al resto del laboratorio.
- **`/laboratorio`** — reproductor con catálogo de fuentes, URL propia, calidad, audio, subtítulos, velocidad, directo con DVR, ajustes de HLS.js, código de integración, telemetría y consola de eventos.
- **`/recetas`** — ocho patrones comentados y copiables: carga SSR-segura, ABR, pistas, errores, directo, seguridad, fallback nativo y telemetría.
- **`/guia`** — documentación técnica de HLS, MSE, worker, configuración, errores, CORS, DRM, navegadores, producción y comparación antes/después.
- **404** y páginas de error con la identidad del laboratorio.

## Qué demuestra el laboratorio

- **Importación bajo demanda:** HLS.js y su worker solo se descargan al pulsar «Cargar señal». Las páginas no hacen peticiones a terceros ni descargan medios al cargarse.
- **Motor automático:** usa HLS.js si `Hls.isSupported()` es verdadero (MSE o `ManagedMediaSource`) y recurre al HLS nativo cuando no lo es. El motor nativo desactiva los selectores que HLS.js no puede ofrecer.
- **Calidad:** selector `Automático` o nivel fijo. La selección manual usa `currentLevel` para aplicar el cambio de inmediato; la automática vuelve a `-1`.
- **Pistas:** audio alterno y subtítulos WebVTT/TTML con opción de desactivarlos. En el fixture local los subtítulos en español se activan automáticamente.
- **Directo sintético:** Route Handler que sirve una ventana deslizante de ocho segmentos de 4 s, con secuencia mediática, discontinuidades y DVR de 32 s. No es un directo externo ni LL-HLS real.
- **Configuración:** `capLevelToPlayerSize`, `maxBufferLength`, `backBufferLength`, `enableWorker`, `lowLatencyMode`, `liveSyncDurationCount` y `liveMaxLatencyDurationCount`, validados con Zod. Aplicar recrea el motor y conserva la posición en VOD.
- **Errores:** los no fatales solo se registran; un `MEDIA_ERROR` fatal se recupera una vez cada 5 s; un `NETWORK_ERROR` fatal o cualquier otro error no recuperable destruye el motor y muestra un panel con causa y reintento manual. Nunca hay bucles de reintento.
- **URL propia:** solo `http(s)`, sin credenciales embebidas y con aviso de contenido mixto. No se persiste ni se envía a un servidor propio; el navegador la pide directamente al CDN. Las query strings se redactan en la consola.
- **Telemetría real:** estado, motor, calidad activa, resolución, bitrate, banda estimada, búfer por delante, posición, latencia en directo, frames descartados/totales y nivel activo.
- **Accesibilidad:** controles nativos de `<video>`, etiquetas asociadas, foco visible, regiones desplazables enfocables, `prefers-reduced-motion`, tema claro/oscuro y cero violaciones axe-core en las pruebas.

## Medios locales

Los medios versionados en `public/hls` ocupan unos 6 MB y se generan con `npm run media:generate` (requiere `ffmpeg`, `espeak-ng`, `python3` y fuentes DejaVu). El build no necesita esas herramientas.

- **VOD propio (32 s):** señal de prueba original en 720p, 480p y 360p; audio AAC narrado en español e inglés; subtítulos WebVTT en español e inglés; póster propio.
- **Directo sintético:** dos calidades (480p y 360p) con audio incluido y ocho segmentos reutilizables. El Route Handler `/api/live/master.m3u8` genera las playlists.
- **Fuentes públicas opcionales:** Mux `x36xhzz`, Mux `tos_ismc` (TTML) y Apple BipBop Advanced fMP4. Solo se contactan si se eligen en el catálogo. Se comprobaron manualmente el 29 de diciembre de 2026 (CORS y reproducción); no se usan en las pruebas automatizadas.

Más detalles en [`public/hls/README.md`](public/hls/README.md).

## Puesta en marcha

Requisitos: Node.js 26 y npm 12.

```bash
nvm use
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). No hace falta configurar ninguna variable de entorno.

### Variables de entorno

Copia `.env.example` a `.env.local` solo si quieres cambiar la URL canónica:

| Variable               | Obligatoria | Descripción                                                                          |
| ---------------------- | ----------- | ------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL` | No          | URL canónica para SEO y metadatos. Por defecto `https://with-hls-js-one.vercel.app`. |

Es una variable pública: Next.js la incrusta en el cliente. No pongas secretos en `NEXT_PUBLIC_*`.

## Scripts

| Comando                  | Descripción                                                     |
| ------------------------ | --------------------------------------------------------------- |
| `npm run dev`            | Servidor de desarrollo con Turbopack                            |
| `npm run build`          | Build de producción                                             |
| `npm run start`          | Servidor de producción                                          |
| `npm run lint`           | Oxlint                                                          |
| `npm run format`         | Oxfmt en modo escritura                                         |
| `npm run format:check`   | Comprobación de formato                                         |
| `npm run typecheck`      | `next typegen` y TypeScript estricto                            |
| `npm test`               | Vitest (unitarias y componentes)                                |
| `npm run test:watch`     | Vitest en modo observación                                      |
| `npm run test:e2e`       | Playwright contra `next build` + `next start` en el puerto 3210 |
| `npm run audit`          | `npm audit --audit-level=moderate`                              |
| `npm run check`          | Formato, lint, tipos, unitarias y build                         |
| `npm run media:generate` | Regenera los medios de `public/hls` (no se ejecuta en el build) |

`postinstall`, `predev` y `prebuild` ejecutan `scripts/sync-hls-worker.mjs`, que copia `hls.worker.js` de la versión instalada de HLS.js a `public/vendor/hls.worker.js` (archivo generado, ignorado por Git).

## Arquitectura

```text
app/
  layout.tsx, page.tsx, globals.css
  laboratorio/page.tsx
  recetas/page.tsx
  guia/page.tsx
  not-found.tsx, error.tsx, global-error.tsx
  api/live/[file]/route.ts        Playlists del directo sintético
  robots.ts, sitemap.ts, manifest.ts, icon.svg, apple-icon.png
components/
  layout/                         Cabecera con dialog móvil, pie, tema, marca
  player/                         useHlsPlayer, PlayerViewport, estado
  lab/                            Workspace, fuentes, controles, directo, ajustes, telemetría, consola, código
  home/                           Demo de portada
  ui/                             CodeBlock, CopyButton, SectionHeading
lib/
  player/                         Tipos, config, fuentes, errores, formato, URL, codegen
  live/playlist.ts                Generador puro de playlists del directo
  content/recipes.ts              Recetas
  site.ts, theme.ts, seo.ts
public/
  hls/demo, hls/live              Medios locales (ver public/hls/README.md)
  icon-192.png, icon-512.png, og-image.png
scripts/
  sync-hls-worker.mjs             Sincroniza el worker de HLS.js
  generate-media.sh               Genera los medios con ffmpeg/espeak-ng
  generate-art.mjs                Genera la imagen OG y los iconos PNG
tests/                            Vitest
e2e/                              Playwright + axe-core
```

### Flujo del reproductor

`useHlsPlayer` es el núcleo reutilizable:

1. `load(source)` incrementa un token de sesión, destruye cualquier motor anterior, limpia el `<video>` y resetea el estado visible.
2. Importa `hls.js` dinámicamente y, si el token sigue vigente, crea la instancia con `workerPath: "/vendor/hls.worker.js"` y la configuración validada.
3. Registra los eventos de manifiesto, calidad, pistas y errores antes de llamar a `loadSource` y `attachMedia`.
4. Al desmontar, el cleanup captura el elemento `<video>` y llama a `disposeEngine(video)`; así `destroy()`, `removeAttribute("src")` y `load()` se ejecutan aunque React ya haya puesto la ref a `null`.
5. Las importaciones dinámicas que terminan tarde se ignoran. Cambiar de fuente o aplicar configuración reinicia el ciclo y conserva la posición cuando la fuente es VOD.

**Subtítulos en WebKit:** HLS.js puede revertir a `-1` un subtítulo activado justo al crearse los `textTracks` por su polling interno. El hook aplica la selección y la refuerza 120 ms después; la UI mantiene el índice elegido como fuente de verdad.

### Configuración expuesta

| Opción                        | Defecto    | Efecto                                                           |
| ----------------------------- | ---------- | ---------------------------------------------------------------- |
| `capLevelToPlayerSize`        | `false`    | Limita el nivel ABR al tamaño del reproductor                    |
| `maxBufferLength`             | `30` s     | Búfer objetivo por delante (10–120 s)                            |
| `backBufferLength`            | Sin límite | Búfer de retroceso (`null` → `Infinity`, `0` lo desactiva)       |
| `enableWorker`                | `true`     | Transmuxing en Web Worker                                        |
| `lowLatencyMode`              | `true`     | Habilita partes/recarga bloqueante solo si la playlist es LL-HLS |
| `liveSyncDurationCount`       | `3`        | Segmentos de latencia objetivo en directo (1–5)                  |
| `liveMaxLatencyDurationCount` | `6`        | Máximo de latencia en segmentos (2–10, debe superar al objetivo) |

Los cambios se aplican al recrear el motor. El fragmento de integración de la interfaz se genera con la configuración aplicada y sin incluir la URL de la fuente.

### Directo sintético

`GET /api/live/master.m3u8` devuelve el manifiesto maestro y `GET /api/live/medium.m3u8` o `/api/live/low.m3u8` generan la playlist con:

- `EXT-X-MEDIA-SEQUENCE` creciente según el reloj.
- Ventana de 8 segmentos de 4 s.
- `EXT-X-DISCONTINUITY` al cruzar el ciclo de 8 segmentos y `EXT-X-DISCONTINUITY-SEQUENCE` coherente.
- `EXT-X-MAP` hacia `/hls/live/{medium,low}/init.mp4` y segmentos estáticos reutilizados.
- `Cache-Control: no-store`.

No es un directo real ni LL-HLS: no hay ingesta, partes ni recarga bloqueante. El botón «Ir al directo» usa `hls.liveSyncPosition`.

## Seguridad y privacidad

- Sin cookies, analítica ni peticiones a terceros en la carga inicial.
- La URL personalizada no se guarda, no se registra completa y no se envía al servidor de la app. Las query strings se redactan (`?…`) en la consola de eventos.
- No hay proxy de streams: evita SSRF y consumo de ancho de banda en el servidor.
- Cabeceras `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` y HSTS en producción; sin `X-Powered-By`.
- No se fija CSP estricta porque las URLs personalizadas pueden apuntar a cualquier CDN y HLS.js usa workers y blobs; una política cerrada rompería esa flexibilidad.
- El panel de URL propia rechaza protocolos distintos de `http(s)` y credenciales embebidas, y avisa de contenido mixto.
- Repositorio sin archivo `LICENSE` nuevo; las licencias de terceros se documentan abajo.

## Pruebas y verificación

```bash
npm run check        # formato, lint, tipos, 65 unitarias/componentes y build
npm run test:e2e     # 42 pruebas Playwright (ver abajo)
npm run audit
```

- **Vitest:** 65 pruebas en 9 archivos.
  - Configuración y Zod, generación de código, URLs y redacción, formatos y búfer.
  - Errores, política de recuperación y mensajes nativos.
  - Playlists del directo sintético: ventana, secuencia, ciclos y discontinuidades.
  - Tema y acceso seguro a `localStorage`.
  - Activos locales: número de segmentos, pistas, subtítulos, presupuesto ≤ 12 MB y worker.
  - `useHlsPlayer` con HLS.js simulado: importación bajo demanda, manifiesto, pistas, calidad, errores, reintento, recuperación de medios, motor nativo, incompatible, recarga, límite de 200 logs y limpieza.
  - Componentes: `ConfigPanel`, `SourcePicker`, `EventConsole` y `CopyButton`.
- **Playwright:** 42 ejecuciones.
  - Chromium: 20 (incluye privacidad, presupuesto de transferencia, configuración, URL propia, fallback incompatible y axe en claro/oscuro).
  - Firefox y WebKit: 9 pruebas `@cross` cada uno con reproducción real del fixture local, controles, directo DVR, error 404 + reintento, sitio y axe básico.
  - Móvil (Pixel 7): 4 pruebas `@mobile` de desbordamiento, `dialog`, reproducción y axe.
- **Transferencia inicial medida en móvil:** 322 KB (`/`), 298 KB (`/laboratorio`), 304 KB (`/recetas`) y 307 KB (`/guia`), por debajo del presupuesto de 500 KB y sin contar HLS.js ni medios, que se cargan al pulsar.
- **Verificación manual:** los tres streams públicos del catálogo se probaron en Chromium con CORS y reproducción correctos el 29/12/2026. No se incluyen en la suite para evitar dependencias de red.
- **Limitaciones de la verificación:** Playwright WebKit no sustituye a Safari/iOS reales; antes de publicar conviene probar en un iPhone y en Safari de escritorio. El `play()` de WebKit puede dejar la promesa pendiente aunque la reproducción arranque; los tests esperan por `currentTime` en lugar de por esa promesa.

## Navegadores

| Navegador                                 | Motor en esta demo                                           |
| ----------------------------------------- | ------------------------------------------------------------ |
| Chrome / Edge / Firefox                   | HLS.js sobre MSE                                             |
| Safari macOS                              | HLS.js sobre MSE (API uniforme de niveles y pistas)          |
| Safari iOS / iPadOS 17.1+                 | HLS.js con `ManagedMediaSource` cuando está disponible       |
| Navegadores sin MSE ni ManagedMediaSource | HLS nativo si `canPlayType` lo permite; si no, aviso visible |

## Decisiones y límites

- **Sin DRM/EME real:** un error de sistema de claves se explica, pero no hay servidor de licencias ni configuración FairPlay/Widevine/PlayReady.
- **Sin LL-HLS real:** `lowLatencyMode` está expuesto y documentado; solo actúa sobre playlists con partes LL-HLS.
- **Sin backend de autenticación ni proxy:** la receta de URLs firmadas/cookies/cabeceras es orientativa.
- **Sin service worker ni caché offline:** el worker de HLS.js es el único worker y se sirve desde `public/vendor`.
- **Fuentes locales:** Space Grotesk, Instrument Sans y JetBrains Mono en WOFF2 con licencias OFL en `app/fonts/licenses`.
- **Arte e imagen OG:** generados con `scripts/generate-art.mjs` a partir de HTML/SVG propios.

## Despliegue

### Vercel

El proyecto se despliega como app Next.js (`vercel.json`). No requiere variables obligatorias. Opcionalmente define `NEXT_PUBLIC_SITE_URL` con el dominio final. Las únicas funciones serverless son los Route Handlers de `/api/live/*`; páginas, medios y resto de assets son estáticos.

### Docker standalone

```bash
docker build -t hls-player-lab \
  --build-arg NEXT_PUBLIC_SITE_URL=https://with-hls-js-one.vercel.app .
docker run --rm -p 3000:3000 hls-player-lab
```

El Dockerfile es multi-stage sobre `node:26-bookworm-slim`, activa `BUILD_STANDALONE=1` en el build y sirve `.next/standalone/server.js` con un usuario sin privilegios.

Para generar y probar la salida standalone localmente sin Docker:

```bash
BUILD_STANDALONE=1 npm run build
cp -r public .next/standalone/public
cp -r .next/static .next/standalone/.next/static
PORT=3103 HOSTNAME=127.0.0.1 node .next/standalone/server.js
```

## Créditos y licencias

- Proyecto basado en el ejemplo `with-hls-js` de Vercel/Next.js (2022), reconstruido y ampliado en 2026.
- [HLS.js](https://github.com/video-dev/hls.js) 1.7.5 · Apache License 2.0.
- [Next.js](https://nextjs.org) y [React](https://react.dev) · MIT.
- Space Grotesk, Instrument Sans y JetBrains Mono · SIL Open Font License 1.1 (`app/fonts/licenses`).
- Señal de prueba, narraciones sintéticas (espeak-ng), póster, lecho sonoro, iconos e imagen OG: material original generado para este laboratorio.
- Streams públicos de Mux y Apple: enlaces de demostración de sus respectivos propietarios; no se distribuyen copias.
- No se añade un archivo `LICENSE` nuevo al repositorio.
