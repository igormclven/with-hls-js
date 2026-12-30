import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { CATALOG_SOURCES, LIVE_SOURCE } from "@/lib/player/sources";

const publicDir = join(process.cwd(), "public");

function totalBytes(dir: string): number {
  return readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    const full = join(dir, entry.name);
    return total + (entry.isDirectory() ? totalBytes(full) : statSync(full).size);
  }, 0);
}

describe("medios locales", () => {
  it("el catálogo tiene identificadores únicos y los locales apuntan a rutas propias", () => {
    const ids = CATALOG_SOURCES.map((source) => source.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const source of CATALOG_SOURCES.filter((item) => item.origin === "local")) {
      expect(source.url.startsWith("/")).toBe(true);
    }
    for (const source of CATALOG_SOURCES.filter((item) => item.origin === "external")) {
      expect(source.url.startsWith("https://")).toBe(true);
    }
    expect(CATALOG_SOURCES[0]?.id).toBe("local-demo");
    expect(LIVE_SOURCE.kind).toBe("live");
  });

  it("el fixture VOD contiene 3 calidades, 2 audios, 2 subtítulos y 8 segmentos por pista", () => {
    const demo = join(publicDir, "hls", "demo");
    const master = readFileSync(join(demo, "master.m3u8"), "utf8");
    expect(master.match(/EXT-X-STREAM-INF/g)).toHaveLength(3);
    expect(master.match(/TYPE=AUDIO/g)).toHaveLength(2);
    expect(master.match(/TYPE=SUBTITLES/g)).toHaveLength(2);

    for (const variant of ["720p", "480p", "360p"]) {
      const folder = join(demo, "video", variant);
      const playlist = readFileSync(join(folder, "index.m3u8"), "utf8");
      expect(playlist.match(/#EXTINF/g)).toHaveLength(8);
      expect(playlist).toContain('URI="init.mp4"');
      expect(statSync(join(folder, "init.mp4")).size).toBeGreaterThan(100);
    }

    for (const audio of ["es", "en"]) {
      const folder = join(demo, "audio", audio);
      const playlist = readFileSync(join(folder, "index.m3u8"), "utf8");
      expect(playlist.match(/#EXTINF/g)?.length).toBeGreaterThanOrEqual(8);
      expect(statSync(join(folder, "init.mp4")).size).toBeGreaterThan(100);
    }

    for (const sub of ["es", "en"]) {
      const folder = join(demo, "subs", sub);
      const playlist = readFileSync(join(folder, "index.m3u8"), "utf8");
      expect(playlist.match(/#EXTINF/g)).toHaveLength(8);
      const segment = readFileSync(join(folder, "seg_000.vtt"), "utf8");
      expect(segment).toContain("X-TIMESTAMP-MAP=MPEGTS:0");
      expect(segment).toContain(
        sub === "es" ? "Bienvenido a HLS Player Lab." : "Welcome to HLS Player Lab.",
      );
    }
    expect(statSync(join(demo, "poster.jpg")).size).toBeGreaterThan(1000);
  });

  it("el directo sintético tiene init y 8 segmentos por calidad", () => {
    for (const rendition of ["medium", "low"]) {
      const folder = join(publicDir, "hls", "live", rendition);
      expect(statSync(join(folder, "init.mp4")).size).toBeGreaterThan(100);
      for (let index = 0; index < 8; index += 1) {
        const segment = join(folder, `seg_${String(index).padStart(3, "0")}.m4s`);
        expect(statSync(segment).size).toBeGreaterThan(1000);
      }
      expect(() => statSync(join(folder, "index.m3u8"))).toThrow();
    }
  });

  it("los medios no superan el presupuesto de 12 MB y el worker está sincronizado", () => {
    expect(totalBytes(join(publicDir, "hls"))).toBeLessThan(12 * 1024 * 1024);
    const worker = join(publicDir, "vendor", "hls.worker.js");
    expect(statSync(worker).size).toBeGreaterThan(10_000);
    expect(readFileSync(worker, "utf8")).toContain("hls");
  });
});
