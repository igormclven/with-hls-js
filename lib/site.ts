export const SITE_NAME = "HLS Player Lab";
export const SITE_TAGLINE = "Laboratorio de streaming adaptativo";
export const SITE_DESCRIPTION =
  "Laboratorio en español para aprender a reproducir HLS con Next.js y HLS.js: calidad adaptativa, pistas de audio, subtítulos, directo con DVR, telemetría y recuperación de errores.";
export const DEFAULT_SITE_URL = "https://with-hls-js-one.vercel.app";
export const THEME_STORAGE_KEY = "hls-player-lab-theme";
export const THEME_EVENT = "hls-player-lab:theme-change";

export const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/laboratorio", label: "Laboratorio" },
  { href: "/recetas", label: "Recetas" },
  { href: "/guia", label: "Guía" },
] as const;

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;

  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return DEFAULT_SITE_URL;
    return url.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}
