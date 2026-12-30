import { z } from "zod";

export const STREAM_URL_MAX_LENGTH = 2048;

export type StreamUrlResult =
  | { ok: true; url: string; warning: string | null }
  | { ok: false; error: string };

const streamUrlSchema = z
  .string({ error: "Escribe una URL de manifiesto .m3u8." })
  .trim()
  .min(1, "Escribe una URL de manifiesto .m3u8.")
  .max(STREAM_URL_MAX_LENGTH, `La URL no puede superar ${STREAM_URL_MAX_LENGTH} caracteres.`);

/**
 * Valida una URL de manifiesto HLS introducida por la persona usuaria.
 * No hace peticiones de red: solo comprueba forma y protocolo.
 */
export function validateStreamUrl(input: string, pageProtocol: string = "https:"): StreamUrlResult {
  const parsedInput = streamUrlSchema.safeParse(input);
  if (!parsedInput.success) {
    return { ok: false, error: parsedInput.error.issues[0]?.message ?? "La URL no es válida." };
  }

  let url: URL;
  try {
    url = new URL(parsedInput.data);
  } catch {
    return { ok: false, error: "La URL no es válida. Debe empezar por http:// o https://." };
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return { ok: false, error: "Solo se admiten URLs http:// o https://." };
  }
  if (url.username || url.password) {
    return { ok: false, error: "La URL no puede incluir usuario ni contraseña." };
  }
  if (!url.hostname) {
    return { ok: false, error: "La URL debe incluir un dominio." };
  }

  let warning: string | null = null;
  if (pageProtocol === "https:" && url.protocol === "http:") {
    warning =
      "Esta página usa HTTPS y la URL usa HTTP: el navegador bloqueará el contenido mixto. Usa una URL https://.";
  }

  return { ok: true, url: url.toString(), warning };
}

/**
 * Oculta query y credenciales para logs y mensajes.
 * Las URLs firmadas pueden llevar tokens en la query string.
 */
export function redactUrl(url: string): string {
  try {
    const parsed = new URL(url, "https://local.invalid");
    const query = parsed.search ? "?…" : "";
    if (url.startsWith("/")) return `${parsed.pathname}${query}`;
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}${query}`;
  } catch {
    return "[URL no válida]";
  }
}

export function sourceTitleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const file = parsed.pathname.split("/").filter(Boolean).pop();
    return file ? `${parsed.hostname} · ${file}` : parsed.hostname;
  } catch {
    return "URL personalizada";
  }
}
