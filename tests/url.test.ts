import { describe, expect, it } from "vitest";

import {
  STREAM_URL_MAX_LENGTH,
  redactUrl,
  sourceTitleFromUrl,
  validateStreamUrl,
} from "@/lib/player/url";

describe("URL de manifiesto", () => {
  it("acepta URLs http y https y recorta espacios", () => {
    const result = validateStreamUrl("  https://cdn.example.com/live/master.m3u8?token=abc  ");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.url).toBe("https://cdn.example.com/live/master.m3u8?token=abc");
      expect(result.warning).toBeNull();
    }
    expect(validateStreamUrl("http://localhost:8080/master.m3u8", "http:").ok).toBe(true);
  });

  it("rechaza vacías, demasiado largas, inválidas y protocolos no permitidos", () => {
    expect(validateStreamUrl("")).toMatchObject({ ok: false });
    expect(validateStreamUrl("   ")).toMatchObject({ ok: false });
    expect(validateStreamUrl("no-es-una-url")).toMatchObject({ ok: false });
    expect(validateStreamUrl("ftp://example.com/master.m3u8")).toMatchObject({ ok: false });
    expect(validateStreamUrl("javascript:alert(1)")).toMatchObject({ ok: false });
    expect(validateStreamUrl("data:text/plain,hola")).toMatchObject({ ok: false });
    expect(
      validateStreamUrl(`https://example.com/${"a".repeat(STREAM_URL_MAX_LENGTH)}`),
    ).toMatchObject({ ok: false });
  });

  it("rechaza credenciales embebidas", () => {
    expect(validateStreamUrl("https://user:pass@example.com/master.m3u8")).toEqual({
      ok: false,
      error: "La URL no puede incluir usuario ni contraseña.",
    });
    expect(validateStreamUrl("https://user@example.com/master.m3u8").ok).toBe(false);
  });

  it("avisa de contenido mixto cuando la página es HTTPS", () => {
    const result = validateStreamUrl("http://cdn.example.com/master.m3u8", "https:");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.warning).toContain("contenido mixto");
  });

  it("redacta query strings y credenciales en logs", () => {
    expect(redactUrl("https://cdn.example.com/a/b/master.m3u8?token=secreto&firma=xyz")).toBe(
      "https://cdn.example.com/a/b/master.m3u8?…",
    );
    expect(redactUrl("/hls/demo/master.m3u8")).toBe("/hls/demo/master.m3u8");
    expect(redactUrl("/hls/demo/master.m3u8?clave=1")).toBe("/hls/demo/master.m3u8?…");
    expect(redactUrl("https://user:pass@cdn.example.com/master.m3u8")).toBe(
      "https://cdn.example.com/master.m3u8",
    );
  });

  it("deriva un título legible a partir de la URL", () => {
    expect(sourceTitleFromUrl("https://cdn.example.com/videos/master.m3u8")).toBe(
      "cdn.example.com · master.m3u8",
    );
    expect(sourceTitleFromUrl("https://cdn.example.com")).toBe("cdn.example.com");
    expect(sourceTitleFromUrl("no-valida")).toBe("URL personalizada");
  });
});
