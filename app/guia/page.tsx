import type { ReactNode } from "react";
import Link from "next/link";

import { ArrowUpRightIcon } from "@/components/icons";
import { CodeBlock } from "@/components/ui/code-block";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Guía",
  description:
    "Guía técnica de HLS con HLS.js y Next.js: manifiestos, MSE, ABR, configuración, errores, CORS, directo, LL-HLS, DRM, navegadores y checklist de producción.",
  path: "/guia",
});

const SECTIONS = [
  { id: "arquitectura", label: "HLS de un vistazo" },
  { id: "hlsjs", label: "Cómo reproduce HLS.js" },
  { id: "configuracion", label: "Configuración" },
  { id: "errores", label: "Errores y recuperación" },
  { id: "directo", label: "Directo, DVR y límites" },
  { id: "seguridad", label: "CORS, autenticación y seguridad" },
  { id: "navegadores", label: "Navegadores y fallback" },
  { id: "produccion", label: "Checklist de producción" },
  { id: "antes-despues", label: "Antes y después" },
  { id: "referencias", label: "Referencias" },
];

const MASTER_CODE = `#EXTM3U
#EXT-X-VERSION:7

# Pistas alternas: no son "calidades", son grupos EXT-X-MEDIA
#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="audio",NAME="Español",LANGUAGE="es",
  DEFAULT=YES,AUTOSELECT=YES,URI="audio/es/index.m3u8"
#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="subs",NAME="Español",LANGUAGE="es",
  DEFAULT=YES,AUTOSELECT=YES,URI="subs/es/index.m3u8"

# Cada EXT-X-STREAM-INF declara una variante de vídeo
#EXT-X-STREAM-INF:BANDWIDTH=884000,RESOLUTION=1280x720,
  CODECS="avc1.4d401f,mp4a.40.2",AUDIO="audio",SUBTITLES="subs"
video/720p/index.m3u8

# La playlist de cada variante enumera segmentos de 4 s
#EXTINF:4.000,
seg_000.m4s
#EXTINF:4.000,
seg_001.m4s
#EXT-X-ENDLIST`;

const LIFECYCLE_CODE = `// 1. El vídeo existe en el DOM y el componente es cliente.
const video = videoRef.current;

// 2. HLS.js se importa solo al pulsar "Cargar señal".
const { default: Hls } = await import("hls.js");

// 3. Si el componente se desmontó o cambió la fuente, se ignora.
if (cancelled) return;

// 4. Se crea el motor con la configuración validada.
const hls = new Hls({
  workerPath: "/vendor/hls.worker.js",
  enableWorker: true,
  maxBufferLength: 30,
});

// 5. Se registran eventos antes de cargar.
hls.on(Hls.Events.ERROR, handleError);
hls.on(Hls.Events.MANIFEST_PARSED, handleManifest);

// 6. Se carga el manifiesto y se enlaza con el elemento <video>.
hls.loadSource(source.url);
hls.attachMedia(video);

// 7. Cleanup: destruir libera XHR, timers, workers y MediaSource.
return () => {
  cancelled = true;
  hls.destroy();
  video.removeAttribute("src");
  video.load();
};`;

const ERROR_CODE = `hls.on(Hls.Events.ERROR, (_event, data) => {
  if (!data.fatal) {
    console.warn("HLS.js sigue recuperándose:", data.details);
    return;
  }

  if (data.type === Hls.ErrorTypes.MEDIA_ERROR && canRetryMedia()) {
    hls.recoverMediaError(); // como máximo una vez cada 5 s
    return;
  }

  if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
    // No reiniciar en bucle: HLS.js ya agotó sus reintentos.
    showError("Revisa la URL y CORS", data.response?.code);
    return;
  }

  hls.destroy();
  showError("Error no recuperable", data.details);
});`;

const LIVE_CODE = `hls.on(Hls.Events.LEVEL_LOADED, (_event, { details }) => {
  if (details.live) {
    console.log("Señal en directo", {
      targetLatency: hls.targetLatency,     // segundos
      latency: hls.latency,                 // segundos
      liveSyncPosition: hls.liveSyncPosition,
    });
  }
});

// La ventana DVR es el rango seekable que el navegador ya conoce.
const end = video.seekable.length
  ? video.seekable.end(video.seekable.length - 1)
  : 0;
const start = video.seekable.length ? video.seekable.start(0) : 0;
const dvrWindow = Math.max(0, end - start);`;

const OLD_PLAYER_CODE = `// components/video-player.js · 2022
useEffect(() => {
  const video = videoRef.current
  if (!video) return

  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = src
  } else if (Hls.isSupported()) {
    const hls = new Hls()
    hls.loadSource(src)
    hls.attachMedia(video)
    // Nunca se llama a hls.destroy()
    // No hay manejo de ERROR
  } else {
    console.error('Navegador antiguo')
  }
}, [src, videoRef])`;

const NEW_PLAYER_CODE = `// components/player/use-hls-player.ts · 2026
// - Import dinámico: HLS.js no entra en el bundle inicial
// - Token de sesión: ignora imports/cargas obsoletas
// - destroy() + limpieza del <video> en cada cambio y al desmontar
// - Estados: idle, loading, ready, playing, buffering, error...
// - Niveles, audio, subtítulos, velocidad y directo
// - Errores traducidos y recuperación de medios acotada
// - Telemetría y consola de eventos limitada a 200 entradas
const player = useHlsPlayer({ config });
player.load(source);`;

const CONFIG_ROWS = [
  [
    "capLevelToPlayerSize",
    "false",
    "Limita el nivel elegido por ABR al tamaño del reproductor.",
    "Recargar",
  ],
  [
    "maxBufferLength",
    "30 s",
    "Búfer objetivo por delante. Rango del laboratorio: 10–120 s.",
    "Recargar",
  ],
  [
    "backBufferLength",
    "Sin límite",
    "Búfer de retroceso; 0 lo desactiva, Infinity lo conserva todo.",
    "Recargar",
  ],
  [
    "enableWorker",
    "true",
    "Transmuxing en Web Worker. El build ESM necesita workerPath.",
    "Recargar",
  ],
  [
    "lowLatencyMode",
    "true",
    "Activa partes y recarga bloqueante en playlists LL-HLS reales.",
    "Recargar",
  ],
  ["liveSyncDurationCount", "3", "Segmentos de latencia objetivo en directo.", "Recargar"],
  [
    "liveMaxLatencyDurationCount",
    "6",
    "Máximo de segmentos de latencia; debe superar al objetivo.",
    "Recargar",
  ],
];

const ERROR_ROWS = [
  [
    "NETWORK_ERROR",
    "Manifiesto, playlist, clave o segmento inaccesible.",
    "Tras agotar reintentos: parar y ofrecer Reintentar manual.",
  ],
  [
    "MEDIA_ERROR",
    "Fallo de decodificación o de append al MediaSource.",
    "recoverMediaError() una vez cada 5 s; si persiste, parar.",
  ],
  [
    "KEY_SYSTEM_ERROR",
    "DRM/EME sin licencia o CDM no disponible.",
    "No recuperable en la demo; explicar y parar.",
  ],
  [
    "MUX_ERROR",
    "Problema al empaquetar/transmutar el contenido.",
    "Destruir motor y ofrecer otra fuente.",
  ],
  ["OTHER_ERROR", "Errores no clasificados de HLS.js.", "Destruir motor y mostrar detalle."],
];

const BROWSER_ROWS = [
  ["Chrome / Edge (escritorio y Android)", "Sí (MSE)", "No", "HLS.js"],
  ["Firefox (escritorio y Android)", "Sí (MSE)", "No", "HLS.js"],
  ["Safari macOS", "Sí (MSE)", "Sí", "HLS.js (preferido para API uniforme)"],
  [
    "Safari iOS / iPadOS 17.1+",
    "ManagedMediaSource",
    "Sí",
    "HLS.js o nativo según Hls.isSupported()",
  ],
  ["iOS / iPadOS antiguos", "No", "Sí", "HLS nativo (controles avanzados desactivados)"],
];

function Section({
  id,
  kicker,
  title,
  children,
}: {
  id: string;
  kicker: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="guide-section panel scroll-mt-24 overflow-hidden">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">{kicker}</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-[1.7rem]">
            {title}
          </h2>
        </div>
      </div>
      <div className="guide-prose p-5 sm:p-7">{children}</div>
    </section>
  );
}

export default function GuiaPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow">Documentación técnica</p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">
          Guía HLS.js + Next.js
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Lo que hay debajo del reproductor: cómo viaja un stream HLS, cómo lo interpreta HLS.js,
          qué configuración importa, cómo se recuperan los errores y qué límites conviene conocer
          antes de llevar HLS a producción.
        </p>
        <p className="mt-4 font-mono text-[0.68rem] uppercase tracking-[0.13em] text-muted">
          HLS.js 1.7.5 · Next.js 16.5.3 · React 19.3.1 · TypeScript 7.1.2
        </p>
      </header>

      <div className="mt-10 grid gap-6 xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-start">
        <nav aria-label="Contenido de la guía" className="panel p-4 xl:sticky xl:top-24">
          <p className="panel-kicker">Contenido</p>
          <div className="guide-toc mt-3 space-y-1">
            {SECTIONS.map((section) => (
              <a key={section.id} href={`#${section.id}`}>
                {section.label}
              </a>
            ))}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          <Section id="arquitectura" kicker="01 · Protocolo" title="HLS de un vistazo">
            <p>
              HTTP Live Streaming (HLS) trocea el vídeo en archivos pequeños y los describe con
              listas de reproducción <code>.m3u8</code>. El reproductor no descarga un archivo
              gigante: pide un <strong>manifiesto maestro</strong>, elige una variante y va
              solicitando segmentos según su estado de red y de búfer.
            </p>
            <ul>
              <li>
                <strong>Manifiesto maestro:</strong> declara variantes con{" "}
                <code>EXT-X-STREAM-INF</code> (resolución, bitrate, códecs, grupo de audio y
                subtítulos) y pistas alternas con <code>EXT-X-MEDIA</code>.
              </li>
              <li>
                <strong>Playlist de medios:</strong> enumera segmentos con <code>EXTINF</code>, su
                duración y, si aplica, <code>EXT-X-MAP</code> para el init segment fMP4. En VOD
                termina con <code>EXT-X-ENDLIST</code>.
              </li>
              <li>
                <strong>Segmentos:</strong> MPEG-2 TS o fMP4 (CMAF). HLS.js transmuxa TS a fMP4
                antes de entregarlo al navegador; fMP4 viaja prácticamente tal cual.
              </li>
              <li>
                <strong>Pistas:</strong> audio alterno, subtítulos WebVTT/TTML y subtítulos cerrados
                CEA-608/708 se declaran aparte de las calidades de vídeo.
              </li>
              <li>
                <strong>Cifrado:</strong> AES-128, AES-256 o SAMPLE-AES para contenido; DRM con EME
                es otra capa distinta que exige servidor de licencias.
              </li>
            </ul>
            <div className="mt-6">
              <CodeBlock
                code={MASTER_CODE}
                label="anatomía-de-un-manifiesto.m3u8"
                language="m3u8"
              />
            </div>
            <p>
              El laboratorio genera un VOD propio de 32 segundos con tres variantes (720p, 480p y
              360p), dos pistas de audio y subtítulos en español e inglés. El manifiesto maestro
              está en <code>/hls/demo/master.m3u8</code> y se puede inspeccionar desde las
              herramientas de red del navegador.
            </p>
          </Section>

          <Section id="hlsjs" kicker="02 · Motor" title="Cómo reproduce HLS.js">
            <p>
              HLS.js implementa el cliente HLS en JavaScript. Descarga manifiestos y segmentos con{" "}
              <code>fetch</code>/XHR, transmuxa MPEG-TS a fMP4 en un Web Worker y alimenta un{" "}
              <code>MediaSource</code> para que el elemento <code>&lt;video&gt;</code> haga lo que
              mejor sabe hacer: decodificar y pintar. Cuando <code>MediaSource</code> no existe pero
              sí <code>ManagedMediaSource</code> (Safari en iOS 17.1+), HLS.js 1.7 puede usarlo como
              alternativa.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface-2 p-4">
                <p className="font-mono text-[0.62rem] uppercase tracking-[0.13em] text-accent">
                  Servidor
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  Manifiesto, playlists y segmentos. Debe permitir CORS si vive en otro origen.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-2 p-4">
                <p className="font-mono text-[0.62rem] uppercase tracking-[0.13em] text-accent">
                  Navegador
                </p>
                <p className="mt-1 text-sm text-ink-soft">
                  HLS.js decide calidad, pide segmentos, los transmuxa y los añade al búfer del{" "}
                  <code>&lt;video&gt;</code>.
                </p>
              </div>
            </div>
            <h3 className="mt-7 font-display text-lg font-bold text-ink">
              Ciclo de vida en Next.js
            </h3>
            <p>
              El componente que usa HLS.js es un Client Component. Aun así, la importación es
              dinámica: HLS.js y su worker solo se descargan cuando la persona pulsa «Cargar señal».
              Un token de sesión descarta resultados de importaciones o cargas que lleguen tarde.
            </p>
            <div className="mt-4">
              <CodeBlock code={LIFECYCLE_CODE} label="ciclo-de-vida.ts" />
            </div>
            <h3 className="mt-7 font-display text-lg font-bold text-ink">
              Por qué hace falta el worker
            </h3>
            <p>
              El paquete ESM de HLS.js (<code>hls.mjs</code>) no incrusta el worker. Si no se indica{" "}
              <code>workerPath</code>, el transmuxing TS → fMP4 ocurre en el hilo principal y puede
              provocar tirones. Este proyecto copia <code>hls.worker.js</code> de la versión
              instalada a <code>public/vendor/hls.worker.js</code> con un script que se ejecuta en
              instalación, desarrollo y build. El build <strong>light</strong> deja fuera audio
              alterno, subtítulos, EME y otras funciones, por eso aquí se usa el build completo.
            </p>
            <h3 className="mt-7 font-display text-lg font-bold text-ink">ABR en una frase</h3>
            <p>
              HLS.js estima el ancho de banda disponible, compara el coste de cada nivel y elige uno
              que quepa en su presupuesto de búfer. <code>startLevel</code>,{" "}
              <code>capLevelToPlayerSize</code> y los factores EWMA permiten ajustar esa decisión.
              En el laboratorio puedes ver la estimación y el nivel activo, pero la decisión final
              siempre es del motor.
            </p>
          </Section>

          <Section id="configuracion" kicker="03 · Ajustes" title="Configuración que importa">
            <p>
              El panel de ajustes del laboratorio expone una selección pequeña y validada con Zod.
              Cambiar cualquiera de estas opciones destruye el motor y lo recrea con la nueva
              configuración; en VOD se conserva la posición y, si estaba reproduciendo, se reanuda.
              En directo se vuelve al borde en vivo.
            </p>
            <div className="prose-table-wrap mt-5">
              <table className="prose-table">
                <thead>
                  <tr>
                    <th scope="col">Opción</th>
                    <th scope="col">Valor por defecto</th>
                    <th scope="col">Qué hace</th>
                    <th scope="col">Aplicación</th>
                  </tr>
                </thead>
                <tbody>
                  {CONFIG_ROWS.map(([option, defaultValue, effect, application]) => (
                    <tr key={option}>
                      <td>
                        <code>{option}</code>
                      </td>
                      <td>{defaultValue}</td>
                      <td>{effect}</td>
                      <td>{application}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Hay muchas más opciones en <code>HlsConfig</code>: tiempos de espera, políticas de
              carga y reintento (<code>manifestLoadPolicy</code>, <code>fragLoadPolicy</code>…),
              factores ABR, <code>startLevel</code>, <code>testBandwidth</code> y un largo etcétera.
              No todas se pueden cambiar en caliente: ante la duda, destruye y recrea el motor.
            </p>
          </Section>

          <Section id="errores" kicker="04 · Resiliencia" title="Errores y recuperación">
            <p>
              Todos los errores de HLS.js llegan por <code>Hls.Events.ERROR</code> con un tipo, un
              detalle y la marca <code>fatal</code>. Un error no fatal significa que el motor sigue
              trabajando; uno fatal implica que sus mecanismos internos ya no pueden continuar. La
              UI no debe reaccionar a cada aviso, pero tampoco puede ignorar un fatal.
            </p>
            <div className="prose-table-wrap mt-5">
              <table className="prose-table">
                <thead>
                  <tr>
                    <th scope="col">Tipo</th>
                    <th scope="col">Ejemplos</th>
                    <th scope="col">Política del laboratorio</th>
                  </tr>
                </thead>
                <tbody>
                  {ERROR_ROWS.map(([type, examples, policy]) => (
                    <tr key={type}>
                      <td>
                        <code>{type}</code>
                      </td>
                      <td>{examples}</td>
                      <td>{policy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-5">
              <CodeBlock code={ERROR_CODE} label="recuperacion-controlada.ts" />
            </div>
            <p>
              ¿Por qué no reintentar automáticamente un error de red? Porque HLS.js ya aplica su
              propia política de reintentos con espera exponencial antes de marcarlo como fatal.
              Volver a llamar a <code>startLoad()</code> en bucle solo consume red y batería. En el
              laboratorio, el botón «Reintentar» reconstruye el motor y conserva la posición en VOD.
            </p>
            <p>
              Los fallos más frecuentes al cargar una URL propia no son de HLS.js: son CORS,
              contenido mixto (HTTPS → HTTP), un 404 en el manifiesto o una URL firmada caducada. El
              panel de error muestra el código HTTP y una pista concreta para cada caso.
            </p>
          </Section>

          <Section id="directo" kicker="05 · Directo" title="Directo, DVR, LL-HLS y DRM">
            <p>
              En una playlist en directo no hay <code>EXT-X-ENDLIST</code>: la lista se actualiza
              periódicamente y los segmentos antiguos salen de la ventana. El reproductor persigue
              el borde en vivo sin alcanzarlo del todo; <code>hls.latency</code> mide esa distancia
              y <code>hls.liveSyncPosition</code> ofrece una posición estable cerca del borde. La
              ventana <code>seekable</code> del vídeo define hasta dónde se puede retroceder (DVR).
            </p>
            <div className="mt-4">
              <CodeBlock code={LIVE_CODE} label="directo-y-dvr.ts" />
            </div>
            <p>
              <strong>El directo del laboratorio es sintético.</strong> Un Route Handler de Next.js
              calcula la secuencia a partir del reloj, sirve una ventana deslizante de ocho
              segmentos locales de 4 segundos y reutiliza los archivos cíclicamente marcando
              discontinuidades. No hay ingesta ni servidor de medios: es una forma reproducible de
              observar secuencia, DVR, latencia y discontinuidades sin depender de un stream público
              que puede caerse.
            </p>
            <p>
              <strong>LL-HLS</strong> (Low-Latency HLS) añade partes de segmento (
              <code>EXT-X-PART</code>), recarga bloqueante y delta updates para reducir la latencia
              a unos pocos segundos. Se activa con <code>lowLatencyMode</code>, pero solo tiene
              efecto si el manifiesto incluye esas etiquetas. Activar la casilla en el directo
              sintético no lo convierte en LL-HLS.
            </p>
            <p>
              <strong>DRM/EME</strong> requiere un CDM en el navegador, un servidor de licencias y
              configuración de certificados (FairPlay, Widevine, PlayReady). HLS.js puede integrarse
              con EME, pero esta demo no configura licencias ni claves: si un stream devuelve un
              error de sistema de claves, verás un mensaje explicativo.
            </p>
          </Section>

          <Section id="seguridad" kicker="06 · Seguridad" title="CORS, autenticación y seguridad">
            <p>
              El navegador solo puede leer respuestas de otro origen si el servidor de medios lo
              permite. Tu CDN debe enviar <code>Access-Control-Allow-Origin</code> para el origen de
              la aplicación en manifiestos, playlists, segmentos, claves y subtítulos. Si usas
              cookies, el origen debe ser exacto (no <code>*</code>) y hace falta{" "}
              <code>Access-Control-Allow-Credentials: true</code>.
            </p>
            <ul>
              <li>
                <strong>Contenido mixto:</strong> una página HTTPS no puede pedir manifiestos o
                segmentos HTTP. El formulario de URL propia avisa antes de intentarlo.
              </li>
              <li>
                <strong>URLs firmadas:</strong> mejor tokens de corta duración emitidos por tu
                backend que secretos de larga vida embebidos en el cliente. El laboratorio no
                persiste la URL personalizada y redacta la query string en logs.
              </li>
              <li>
                <strong>Sin proxy:</strong> esta demo no descarga streams desde el servidor. Un
                proxy introduciría SSRF, consumo de ancho de banda y problemas legales; el navegador
                debe hablar directamente con el CDN.
              </li>
              <li>
                <strong>Tokens y cabeceras:</strong> cualquier token que use el reproductor es
                visible para quien controle el dispositivo. Si la protección es crítica, usa DRM o
                URLs firmadas de vida muy corta.
              </li>
              <li>
                <strong>Cabeceras y CSP:</strong> la app envía <code>nosniff</code>,{" "}
                <code>X-Frame-Options: DENY</code>, <code>Referrer-Policy</code> y{" "}
                <code>Permissions-Policy</code>. No se fija una CSP estricta porque las URLs
                personalizadas pueden apuntar a cualquier CDN y HLS.js usa workers y blobs; una CSP
                cerrada rompería esa flexibilidad.
              </li>
              <li>
                <strong>Privacidad:</strong> la carga inicial no hace peticiones a terceros, no usa
                cookies ni analítica. Las fuentes públicas de Mux y Apple solo se contactan si las
                seleccionas.
              </li>
            </ul>
          </Section>

          <Section
            id="navegadores"
            kicker="07 · Compatibilidad"
            title="Navegadores y fallback nativo"
          >
            <p>
              El orden recomendado es: usar HLS.js si <code>Hls.isSupported()</code> devuelve{" "}
              <code>true</code> y, solo si no es así, recurrir a HLS nativo con{" "}
              <code>video.canPlayType(&quot;application/vnd.apple.mpegurl&quot;)</code>. Así tienes
              la misma API de niveles, pistas y eventos en todos los navegadores donde HLS.js
              funciona, incluido Safari de escritorio.
            </p>
            <div className="prose-table-wrap mt-5">
              <table className="prose-table">
                <thead>
                  <tr>
                    <th scope="col">Navegador</th>
                    <th scope="col">MSE / MMS</th>
                    <th scope="col">HLS nativo</th>
                    <th scope="col">Motor en esta demo</th>
                  </tr>
                </thead>
                <tbody>
                  {BROWSER_ROWS.map(([browser, mse, native, engine]) => (
                    <tr key={browser}>
                      <td>{browser}</td>
                      <td>{mse}</td>
                      <td>{native}</td>
                      <td>{engine}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              En el motor nativo no existen <code>hls.levels</code>, <code>hls.audioTracks</code> ni
              la telemetría de HLS.js. El laboratorio lo indica y desactiva los selectores que
              dependen de esa API. Los códecs también dependen del sistema: H.264/AAC es la apuesta
              más segura; HEVC, AV1, VP9, AC-3 o EC-3 pueden funcionar en fMP4 según navegador y
              hardware.
            </p>
            <p>
              La suite E2E se ejecuta con Chromium, Firefox y WebKit de Playwright usando el fixture
              local. WebKit de Playwright no es Safari real: antes de publicar conviene probar en un
              iPhone y en un Mac con Safari.
            </p>
          </Section>

          <Section id="produccion" kicker="08 · Producción" title="Checklist antes de publicar">
            <ul>
              <li>
                <strong>HLS.js bajo demanda:</strong> import dinámico y ningún segmento descargado
                antes de una acción explícita. Sin autoplay, el gasto de datos inicial es cero.
              </li>
              <li>
                <strong>Caché correcta:</strong> segmentos VOD y VOD completos con caché larga e
                inmutable; playlists en directo con <code>no-store</code> o TTL muy corto;
                manifiestos maestros con TTL corto.
              </li>
              <li>
                <strong>Escalera ABR y audio:</strong> niveles con keyframes alineados con los
                segmentos, códecs declarados en <code>CODECS</code> y pistas de audio con el mismo
                idioma etiquetado correctamente.
              </li>
              <li>
                <strong>Accesibilidad:</strong> subtítulos cuando existan, controles nativos o
                propios accesibles, foco visible, contraste AA, respeto de{" "}
                <code>prefers-reduced-motion</code> y estados anunciados.
              </li>
              <li>
                <strong>Errores observables:</strong> registra tipo, detalle y código HTTP sin
                tokens; distingue errores de red, decodificación y DRM; evita reintentos infinitos.
              </li>
              <li>
                <strong>Presupuesto:</strong> en este proyecto, las cuatro rutas mantienen la
                transferencia inicial por debajo de 500 KB en móvil, sin contar HLS.js ni los
                medios, que se cargan bajo demanda.
              </li>
              <li>
                <strong>Pruebas:</strong> unitarias para validación, errores, formato y playlist en
                directo; componentes con motor simulado; E2E con reproducción real del fixture
                local, interceptación de red, axe-core y tres motores de navegador.
              </li>
              <li>
                <strong>Límites documentados:</strong> sin DRM real, sin LL-HLS real, sin proxy de
                streams y sin backend de autenticación.
              </li>
            </ul>
          </Section>

          <Section id="antes-despues" kicker="09 · Migración" title="Antes y después">
            <p>
              El repositorio original era un único componente con una URL fija de Mux, sin limpieza
              ni manejo de errores. Esta versión separa el motor de HLS.js del controlador de React
              y de la interfaz, y añade estados, trazas y pruebas alrededor de cada transición.
            </p>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] text-muted">
                  2022
                </p>
                <CodeBlock code={OLD_PLAYER_CODE} label="video-player.js" compact />
              </div>
              <div>
                <p className="mb-2 font-mono text-[0.62rem] uppercase tracking-[0.13em] text-muted">
                  2026
                </p>
                <CodeBlock code={NEW_PLAYER_CODE} label="use-hls-player.ts" compact />
              </div>
            </div>
            <p>
              Puedes ver el comportamiento nuevo en vivo en el{" "}
              <Link href="/laboratorio" className="text-link">
                laboratorio
              </Link>{" "}
              y copiar los patrones en las{" "}
              <Link href="/recetas" className="text-link">
                recetas
              </Link>
              .
            </p>
          </Section>

          <Section id="referencias" kicker="10 · Fuentes" title="Referencias">
            <ul className="not-prose">
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://github.com/video-dev/hls.js/blob/v1.7.5/docs/API.md"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Documentación de la API de HLS.js 1.7.5
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://github.com/video-dev/hls.js"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Repositorio de HLS.js
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://developer.apple.com/documentation/http-live-streaming"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  HTTP Live Streaming · Apple Developer
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://datatracker.ietf.org/doc/html/draft-pantos-hls-rfc8216bis"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Borrador del protocolo HLS (IETF)
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://developer.mozilla.org/es/docs/Web/API/Media_Source_Extensions_API"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Media Source Extensions API · MDN
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
              <li>
                <a
                  className="text-link inline-flex items-center gap-1.5"
                  href="https://nextjs.org/docs/app/guides/lazy-loading"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Lazy loading en Next.js
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              </li>
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
