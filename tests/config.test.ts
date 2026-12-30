import { describe, expect, it } from "vitest";

import { buildIntegrationSnippet } from "@/lib/player/codegen";
import {
  DEFAULT_PLAYER_CONFIG,
  HLS_WORKER_PATH,
  parsePlayerConfig,
  toHlsJsConfig,
} from "@/lib/player/config";

describe("configuración del reproductor", () => {
  it("acepta la configuración por defecto", () => {
    const result = parsePlayerConfig(DEFAULT_PLAYER_CONFIG);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.config).toEqual(DEFAULT_PLAYER_CONFIG);
  });

  it("valida rangos de búfer y relaciones de directo", () => {
    const shortBuffer = parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, maxBufferLength: 5 });
    expect(shortBuffer.ok).toBe(false);
    if (!shortBuffer.ok) expect(shortBuffer.errors.maxBufferLength).toContain("10");

    const longBuffer = parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, maxBufferLength: 121 });
    expect(longBuffer.ok).toBe(false);

    const invalidBackBuffer = parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, backBufferLength: 3 });
    expect(invalidBackBuffer.ok).toBe(false);
    if (!invalidBackBuffer.ok) expect(invalidBackBuffer.errors.backBufferLength).toContain("5 s");

    const invalidLive = parsePlayerConfig({
      ...DEFAULT_PLAYER_CONFIG,
      liveSyncDurationCount: 4,
      liveMaxLatencyDurationCount: 4,
    });
    expect(invalidLive.ok).toBe(false);
    if (!invalidLive.ok) {
      expect(invalidLive.errors.liveMaxLatencyDurationCount).toContain("mayor");
    }
  });

  it("acepta búfer de retroceso desactivado, acotado o infinito", () => {
    for (const backBufferLength of [null, 0, 5, 300]) {
      expect(parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, backBufferLength }).ok).toBe(true);
    }
    expect(parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, backBufferLength: -1 }).ok).toBe(false);
    expect(parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, backBufferLength: 301 }).ok).toBe(false);
  });

  it("rechaza NaN con mensajes claros", () => {
    const result = parsePlayerConfig({ ...DEFAULT_PLAYER_CONFIG, maxBufferLength: Number.NaN });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.maxBufferLength).toMatch(/número/i);
  });

  it("traduce la configuración a opciones de HLS.js", () => {
    const options = toHlsJsConfig(DEFAULT_PLAYER_CONFIG, { startPosition: 12.5 });
    expect(options).toMatchObject({
      capLevelToPlayerSize: false,
      maxBufferLength: 30,
      backBufferLength: Number.POSITIVE_INFINITY,
      enableWorker: true,
      lowLatencyMode: true,
      liveSyncDurationCount: 3,
      liveMaxLatencyDurationCount: 6,
      workerPath: HLS_WORKER_PATH,
      startPosition: 12.5,
    });

    const finite = toHlsJsConfig({ ...DEFAULT_PLAYER_CONFIG, backBufferLength: 0 });
    expect(finite.backBufferLength).toBe(0);
    expect(finite.startPosition).toBeUndefined();

    const noStart = toHlsJsConfig(DEFAULT_PLAYER_CONFIG, { startPosition: 0 });
    expect(noStart.startPosition).toBeUndefined();
  });

  it("genera un fragmento de integración fiel a la configuración", () => {
    const config = {
      ...DEFAULT_PLAYER_CONFIG,
      maxBufferLength: 45,
      backBufferLength: 60,
      capLevelToPlayerSize: true,
    };
    const vod = buildIntegrationSnippet(config);
    expect(vod).toContain('import Hls from "hls.js";');
    expect(vod).toContain("maxBufferLength: 45");
    expect(vod).toContain("backBufferLength: 60");
    expect(vod).toContain("capLevelToPlayerSize: true");
    expect(vod).toContain('workerPath: "/vendor/hls.worker.js"');
    expect(vod).not.toContain("liveSyncDurationCount");
    expect(vod).not.toContain("?token=");

    const live = buildIntegrationSnippet({ ...config, enableWorker: false }, { live: true });
    expect(live).toContain("enableWorker: false");
    expect(live).not.toContain("workerPath");
    expect(live).toContain("liveSyncDurationCount: 3");
    expect(live).toContain("liveMaxLatencyDurationCount: 6");
    expect(buildIntegrationSnippet(DEFAULT_PLAYER_CONFIG)).toContain("backBufferLength: Infinity");
  });
});
