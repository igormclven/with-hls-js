import type { MediaSourceInfo } from "@/lib/player/types";

export const DEMO_SOURCE: MediaSourceInfo = {
  id: "local-demo",
  title: "Señal de prueba",
  description:
    "Vídeo propio de 32 segundos en tres calidades, con dos pistas de audio y subtítulos en español e inglés.",
  url: "/hls/demo/master.m3u8",
  kind: "vod",
  origin: "local",
  poster: "/hls/demo/poster.jpg",
  badge: "Local · VOD",
  details: ["720p / 480p / 360p", "Audio ES / EN", "Subtítulos ES / EN"],
  credit: "Generado para este laboratorio con ffmpeg y espeak-ng.",
};

export const LIVE_SOURCE: MediaSourceInfo = {
  id: "local-live",
  title: "Directo sintético",
  description:
    "Señal simulada de 32 segundos que se repite con una ventana deslizante y permite retroceder dentro del DVR.",
  url: "/api/live/master.m3u8",
  kind: "live",
  origin: "local",
  badge: "Local · Directo",
  details: ["Ventana DVR de 32 s", "480p / 360p", "Playlist dinámica"],
  credit: "Generada por un Route Handler a partir de segmentos locales.",
};

export const EXTERNAL_SOURCES: MediaSourceInfo[] = [
  {
    id: "mux-bbb",
    title: "Mux · Big Buck Bunny",
    description: "VOD público de Mux con cinco niveles de calidad, desde 240p hasta 1080p.",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    kind: "vod",
    origin: "external",
    badge: "Público · Mux",
    details: ["Hasta 1080p", "MPEG-TS", "5 calidades"],
    credit: "Stream de pruebas público de Mux (test-streams.mux.dev).",
  },
  {
    id: "mux-tos",
    title: "Mux · Tears of Steel",
    description: "VOD público con subtítulos TTML (IMSC1) servidos como pista separada.",
    url: "https://test-streams.mux.dev/tos_ismc/main.m3u8",
    kind: "vod",
    origin: "external",
    badge: "Público · Mux",
    details: ["1080p", "TTML / IMSC1", "fMP4"],
    credit: "Stream de pruebas público de Mux (test-streams.mux.dev).",
  },
  {
    id: "apple-bipbop",
    title: "Apple · BipBop Advanced",
    description:
      "Ejemplo público de Apple en fMP4 con varias calidades, pistas de audio alternas y subtítulos.",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    kind: "vod",
    origin: "external",
    badge: "Público · Apple",
    details: ["Hasta 1080p60", "Varias pistas", "CC + WebVTT"],
    credit: "Ejemplo público de streaming de Apple (devstreaming-cdn.apple.com).",
  },
];

export const CATALOG_SOURCES: MediaSourceInfo[] = [DEMO_SOURCE, LIVE_SOURCE, ...EXTERNAL_SOURCES];
export const LOCAL_SOURCES: MediaSourceInfo[] = [DEMO_SOURCE, LIVE_SOURCE];

export function findCatalogSource(id: string | null | undefined): MediaSourceInfo | undefined {
  if (!id) return undefined;
  return CATALOG_SOURCES.find((source) => source.id === id);
}

export function isCatalogSource(id: string | null | undefined): boolean {
  return Boolean(findCatalogSource(id));
}
