export interface Recipe {
  slug: string;
  order: string;
  title: string;
  summary: string;
  problem: string;
  solution: string;
  code: string;
  notes: string[];
  labHref?: string;
  labLabel?: string;
  tags: string[];
}

export const RECIPES: Recipe[] = [
  {
    slug: "carga-segura",
    order: "01",
    title: "Carga SSR-segura y limpieza",
    summary:
      "Importa HLS.js solo en el cliente y destruye la instancia cuando cambie la fuente o se desmonte el componente.",
    problem:
      "HLS.js necesita APIs del navegador (MediaSource, Worker, XHR). Si se importa en el servidor o se crea una instancia por render, aparecen errores de SSR, motores duplicados y memoria que no se libera.",
    solution:
      "Mantén el vídeo en un Client Component, importa HLS.js dinámicamente dentro de useEffect y usa una bandera de cancelación para ignorar la importación si el efecto ya se limpió. En StrictMode el primer efecto se destruye y se vuelve a crear: la limpieza debe ser idempotente.",
    code: `"use client";

import type HlsType from "hls.js";
import { useEffect, useRef } from "react";

export function HlsVideo({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let hls: HlsType | null = null;

    void import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !Hls.isSupported()) return;
      hls = new Hls({ workerPath: "/vendor/hls.worker.js" });
      hls.loadSource(src);
      hls.attachMedia(video);
    });

    return () => {
      cancelled = true;
      hls?.destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);

  return <video ref={videoRef} controls playsInline preload="none" />;
}`,
    notes: [
      "No uses ssr: false con next/dynamic en Server Components: en App Router, el componente que usa el hook debe ser cliente.",
      "Si cambias de fuente con frecuencia, destruye y crea un motor nuevo en lugar de reutilizar el anterior.",
      "El worker se sirve desde /vendor/hls.worker.js; en este repo se sincroniza con la versión instalada de hls.js.",
    ],
    tags: ["React 19", "SSR", "Cleanup"],
    labHref: "/laboratorio",
    labLabel: "Probar en el laboratorio",
  },
  {
    slug: "calidad-adaptativa",
    order: "02",
    title: "Calidad adaptativa y selección manual",
    summary:
      "Lee la escalera de niveles del manifiesto y alterna entre ABR automático y un nivel fijo.",
    problem:
      "Un manifiesto maestro declara varias representaciones. El usuario debe poder ver qué resoluciones existen y forzar una sin dejar el reproductor en un estado inconsistente.",
    solution:
      "El evento MANIFEST_PARSED expone hls.levels. Deja que HLS.js elija con hls.nextLevel = -1 o fija un índice concreto. LEVEL_SWITCHED confirma qué nivel está cargando realmente y evita mostrar como activo el nivel solicitado antes de que se aplique.",
    code: `hls.on(Hls.Events.MANIFEST_PARSED, () => {
  setLevels(
    hls.levels.map((level, index) => ({
      index,
      height: level.height ?? 0,
      bitrate: level.bitrate ?? 0,
    })),
  );
});

hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
  setActiveLevel(data.level);
});

function selectQuality(index: number | null) {
  // null = automático; un número = nivel fijo.
  hls.nextLevel = index ?? -1;
  setSelectedLevel(index);
}`,
    notes: [
      "nextLevel cambia la calidad sin vaciar el búfer actual; currentLevel fuerza el cambio de inmediato y provoca un breve corte.",
      "capLevelToPlayerSize: true evita descargar niveles muy superiores al tamaño visible del reproductor.",
      "Si el manifiesto solo tiene un nivel, desactiva el selector en lugar de mostrar una lista con una sola opción.",
    ],
    tags: ["ABR", "Levels", "Eventos"],
    labHref: "/laboratorio",
    labLabel: "Cambiar calidad en el laboratorio",
  },
  {
    slug: "audio-y-subtitulos",
    order: "03",
    title: "Pistas de audio y subtítulos",
    summary:
      "Cambia pistas alternas y controla la renderización de subtítulos integrados en el manifiesto.",
    problem:
      "Los grupos EXT-X-MEDIA de audio y subtítulos no forman parte de los niveles de vídeo. Además, los subtítulos segmentados pueden ser WebVTT o TTML/IMSC1, y no todos los streams traen las mismas pistas.",
    solution:
      "Tras MANIFEST_PARSED, hls.audioTracks y hls.subtitleTracks contienen las pistas disponibles. Asigna hls.audioTrack y, para subtítulos, hls.subtitleDisplay junto con hls.subtitleTrack. Usa -1 para desactivarlos y actualiza la UI con los eventos de cambio.",
    code: `hls.on(Hls.Events.MANIFEST_PARSED, () => {
  setAudioTracks(hls.audioTracks.map((track, index) => ({
    index,
    name: track.name ?? "Pista " + (index + 1),
    lang: track.lang ?? "",
  })));

  setSubtitleTracks(hls.subtitleTracks.map((track, index) => ({
    index,
    name: track.name ?? "Subtítulos " + (index + 1),
    lang: track.lang ?? "",
  })));

  // Subtítulos en español activados por defecto, si existen.
  const spanish = hls.subtitleTracks.findIndex((track) =>
    (track.lang ?? "").toLowerCase().startsWith("es"),
  );
  hls.subtitleDisplay = spanish >= 0;
  hls.subtitleTrack = spanish;
});

function changeAudio(index: number) {
  hls.audioTrack = index;
}

function changeSubtitle(index: number) {
  hls.subtitleDisplay = index >= 0;
  hls.subtitleTrack = index; // -1 desactiva todos
}`,
    notes: [
      "Escucha AUDIO_TRACKS_UPDATED y SUBTITLE_TRACKS_UPDATED: algunas pistas aparecen cuando se carga la playlist de medios.",
      "El build light de HLS.js no incluye audio alterno, subtítulos, EME ni intersticiales. Usa el build completo.",
      "HLS.js añade las pistas WebVTT al elemento <video>; puedes estilizar los cues con ::cue.",
    ],
    tags: ["Audio", "Subtítulos", "Accesibilidad"],
    labHref: "/laboratorio?fuente=apple-bipbop",
    labLabel: "Probar con BipBop Advanced",
  },
  {
    slug: "errores-fatales",
    order: "04",
    title: "Errores fatales y recuperación controlada",
    summary: "Distingue errores recuperables de fallos definitivos y evita bucles de reintento.",
    problem:
      "Un error de red fatal no se arregla llamando a startLoad() en bucle: HLS.js ya agotó sus reintentos. Los errores de medios, en cambio, a veces se recuperan regenerando el MediaSource una sola vez.",
    solution:
      "Escucha Hls.Events.ERROR. Si no es fatal, solo regístralo. Si es MEDIA_ERROR, llama a recoverMediaError() como máximo una vez cada pocos segundos. Para NETWORK_ERROR fatales, detén la carga y pide al usuario que reintente; para el resto, destruye el motor y muestra el diagnóstico.",
    code: `let lastMediaRecovery = 0;

hls.on(Hls.Events.ERROR, (_event, data) => {
  if (!data.fatal) {
    logWarning(data.details);
    return;
  }

  if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
    const now = Date.now();
    if (now - lastMediaRecovery > 5000) {
      lastMediaRecovery = now;
      hls.recoverMediaError(); // una sola vez
      return;
    }
    fail("Error de decodificación persistente");
    return;
  }

  if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
    // HLS.js ya agotó sus reintentos: no reinicies en bucle.
    stopAndShowRetry("Comprueba la URL y CORS");
    return;
  }

  hls.destroy();
  stopAndShowRetry("Error no recuperable: " + data.details);
});`,
    notes: [
      "Un HTTP 403 suele indicar URL firmada caducada o falta de autorización; un 404, una ruta incorrecta. Ninguno se arregla reintentando.",
      "Muestra siempre la URL sin query string en logs y mensajes: puede contener tokens.",
      "Los errores no fatales son informativos; HLS.js suele resolverlos con sus propias políticas de reintento.",
    ],
    tags: ["Errores", "Recuperación", "UX"],
    labHref: "/laboratorio",
    labLabel: "Ver consola de eventos",
  },
  {
    slug: "directo-dvr-baja-latencia",
    order: "05",
    title: "Directo, DVR y baja latencia",
    summary:
      "Detecta si una fuente es en directo, muestra la latencia y permite saltar al borde en vivo.",
    problem:
      "En directo, duration es Infinity y currentTime depende del borde móvil de la playlist. Retroceder demasiado puede sacar al usuario de la ventana DVR, y pausar mucho tiempo deja la reproducción obsoleta.",
    solution:
      "Usa hls.latency y hls.liveSyncPosition. Determina la ventana disponible con video.seekable y ofrece un botón para volver al borde en vivo. Activa lowLatencyMode solo si esperas playlists LL-HLS con partes y recarga bloqueante.",
    code: `hls.on(Hls.Events.LEVEL_LOADED, (_event, data) => {
  if (data.details.live) setLive(true);
});

function liveStats() {
  const seekable = video.seekable;
  const start = seekable.length ? seekable.start(0) : 0;
  const end = seekable.length ? seekable.end(seekable.length - 1) : 0;
  return {
    latency: hls.latency,               // segundos respecto al borde en vivo
    dvrWindow: Math.max(0, end - start),
    behindLive: Math.max(0, end - video.currentTime),
  };
}

function jumpToLive() {
  const target = hls.liveSyncPosition;   // posición estable cerca del borde
  if (typeof target === "number" && Number.isFinite(target)) {
    video.currentTime = target;
  }
  void video.play().catch(() => undefined);
}`,
    notes: [
      "Un HLS estándar no es un stream LL-HLS: lowLatencyMode no reduce mágicamente la latencia si la playlist no tiene EXT-X-PART.",
      "Fija liveSyncDurationCount y liveMaxLatencyDurationCount según los segmentos de tu playlist; el máximo debe superar al objetivo.",
      "En el laboratorio, el directo sintético tiene una ventana DVR de 32 s y documenta que no es LL-HLS real.",
    ],
    tags: ["Directo", "DVR", "LL-HLS"],
    labHref: "/laboratorio?fuente=local-live",
    labLabel: "Abrir el directo sintético",
  },
  {
    slug: "urls-firmadas-y-cabeceras",
    order: "06",
    title: "URLs firmadas, cookies y cabeceras",
    summary:
      "Cómo proteger manifiestos y segmentos sin filtrar credenciales de larga duración en el navegador.",
    problem:
      "Todo lo que llega al navegador es visible para quien lo controle. Un token de larga duración en NEXT_PUBLIC_* o en una URL compartida acaba filtrado en logs, historial o capturas.",
    solution:
      "Prefiere cookies HttpOnly emitidas por tu backend para el dominio del CDN, o URLs firmadas de corta duración generadas por petición. Si el CDN exige cabeceras personalizadas, usa xhrSetup o fetchSetup, pero asume que cualquier persona con el dispositivo puede extraerlas.",
    code: `// Opción A (recomendada): cookie HttpOnly emitida por tu backend.
// El CDN debe responder con:
//   Access-Control-Allow-Origin: https://tu-app.example
//   Access-Control-Allow-Credentials: true
//   Vary: Origin

const hls = new Hls({
  xhrSetup(xhr, url) {
    // Opción B: credenciales por cookie solo hacia tu CDN, nunca a terceros.
    if (url.startsWith("https://media.tu-dominio.example/")) {
      xhr.withCredentials = true;
    }
  },
});

// Opción C: URL firmada de vida corta, generada por tu servidor.
// GET /api/playback-token -> { masterUrl, expiresAt } (nunca la clave)
fetch("/api/playback-token", { method: "POST" })
  .then((response) => response.json())
  .then(({ masterUrl }: { masterUrl: string }) => {
    hls.loadSource(masterUrl);
    hls.attachMedia(video);
  });`,
    notes: [
      "La receta es una guía: el laboratorio no incluye backend, proxy ni emisión de tokens.",
      "No guardes URLs firmadas en localStorage ni las escribas completas en logs de cliente o de servidor.",
      "Con credenciales y CORS, Access-Control-Allow-Origin no puede ser *; debe ser tu origen exacto.",
    ],
    tags: ["Seguridad", "CORS", "Cookies"],
  },
  {
    slug: "fallback-nativo",
    order: "07",
    title: "Fallback nativo y soporte por navegador",
    summary:
      "Elige HLS.js cuando hay MSE/ManagedMediaSource y recurre al HLS nativo cuando no está disponible.",
    problem:
      "Safari y algunos WebViews reproducen HLS de forma nativa, mientras que Chrome y Firefox necesitan MSE. Al revés, en Safari conviene HLS.js si quieres una API uniforme de niveles y telemetría.",
    solution:
      "Comprueba primero Hls.isSupported() y usa HLS.js en todos los navegadores donde funcione, incluido Safari con MSE o ManagedMediaSource. Si no, recurre a canPlayType('application/vnd.apple.mpegurl') y asigna video.src. Si ninguna opción sirve, muestra un aviso visible.",
    code: `async function attachHls(video: HTMLVideoElement, src: string) {
  const { default: Hls } = await import("hls.js");
  const nativeSupported = video.canPlayType(
    "application/vnd.apple.mpegurl",
  ) !== "";

  if (Hls.isSupported()) {
    const hls = new Hls({ workerPath: "/vendor/hls.worker.js" });
    hls.loadSource(src);
    hls.attachMedia(video);
    return { engine: "hls" as const, hls };
  }

  if (nativeSupported) {
    // Safari antiguo o WebView sin MSE: API nativa, sin niveles ni ABR propio.
    video.src = src;
    return { engine: "native" as const, hls: null };
  }

  throw new Error("Este navegador no puede reproducir HLS");
}`,
    notes: [
      "HLS.js 1.7 usa ManagedMediaSource cuando no existe MediaSource (por ejemplo, iPhone con iOS 17.1 o posterior).",
      "Con el motor nativo no tienes hls.levels ni hls.audioTracks; la UI debe desactivar esos controles y explicarlo.",
      "Playwright WebKit sirve para detectar regresiones, pero no sustituye una prueba manual en Safari y iOS reales.",
    ],
    tags: ["Safari", "MSE", "Fallback"],
    labHref: "/guia#navegadores",
    labLabel: "Ver matriz de navegadores",
  },
  {
    slug: "telemetria",
    order: "08",
    title: "Telemetría y diagnóstico",
    summary:
      "Mide buffer, banda, frames descartados y latencia con APIs del navegador y de HLS.js.",
    problem:
      "Cuando un stream se entrecorta no basta con saber que hay un error. Necesitas distinguir falta de ancho de banda, un búfer mal dimensionado, un códec lento o una playlist que dejó de actualizarse.",
    solution:
      "Combina hls.bandwidthEstimate, hls.latency y los eventos de HLS.js con las APIs del elemento <video>: buffered, seekable, playbackQuality y currentTime. Actualiza con un intervalo corto, limpia el temporizador al desmontar y limita el registro de eventos.",
    code: `function bufferAhead(video: HTMLVideoElement): number {
  const { buffered, currentTime } = video;
  for (let i = 0; i < buffered.length; i += 1) {
    const start = buffered.start(i);
    const end = buffered.end(i);
    if (end > currentTime + 0.05 && start <= currentTime + 0.35) {
      return Math.max(0, end - currentTime);
    }
  }
  return 0;
}

const timer = setInterval(() => {
  const quality = video.getVideoPlaybackQuality?.();
  telemetry.update({
    bandwidth: hls.bandwidthEstimate,
    buffer: bufferAhead(video),
    dropped: quality?.droppedVideoFrames ?? null,
    total: quality?.totalVideoFrames ?? null,
    latency: hls.latency,
    width: video.videoWidth,
    height: video.videoHeight,
  });
}, 1000);

return () => clearInterval(timer);`,
    notes: [
      "Un búfer por delante de 10–30 s es razonable en VOD; en directo compite con la latencia objetivo.",
      "getVideoPlaybackQuality no está en todos los navegadores: muestra un guion en lugar de inventar un cero.",
      "Registra solo eventos significativos y limita la consola a unas 200 entradas para no degradar la página.",
    ],
    tags: ["Métricas", "Diagnóstico", "Rendimiento"],
    labHref: "/laboratorio",
    labLabel: "Ver telemetría real",
  },
];
