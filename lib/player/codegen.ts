import { HLS_WORKER_PATH } from "@/lib/player/config";
import type { PlayerConfig } from "@/lib/player/types";

function bool(value: boolean): string {
  return value ? "true" : "false";
}

function backBuffer(value: number | null): string {
  return value === null ? "Infinity" : String(value);
}

/**
 * Genera un fragmento de integración con Hls.js a partir de la configuración aplicada.
 * No incluye la URL de la fuente para no filtrar tokens de URLs firmadas.
 */
export function buildIntegrationSnippet(
  config: PlayerConfig,
  options: { live?: boolean; workerPath?: string } = {},
): string {
  const workerPath = options.workerPath ?? HLS_WORKER_PATH;
  const lines = [
    'import Hls from "hls.js";',
    "",
    "const hls = new Hls({",
    `  capLevelToPlayerSize: ${bool(config.capLevelToPlayerSize)},`,
    `  maxBufferLength: ${config.maxBufferLength},`,
    `  backBufferLength: ${backBuffer(config.backBufferLength)},`,
    `  enableWorker: ${bool(config.enableWorker)},`,
    `  lowLatencyMode: ${bool(config.lowLatencyMode)},`,
  ];

  if (config.enableWorker) {
    lines.push(`  workerPath: "${workerPath}",`);
  }

  if (options.live) {
    lines.push(
      `  liveSyncDurationCount: ${config.liveSyncDurationCount},`,
      `  liveMaxLatencyDurationCount: ${config.liveMaxLatencyDurationCount},`,
    );
  }

  lines.push(
    "});",
    "",
    'hls.loadSource("https://tu-cdn.example/master.m3u8");',
    "hls.attachMedia(video);",
    "",
    "// Al desmontar o cambiar de fuente:",
    "return () => hls.destroy();",
    "",
  );

  return lines.join("\n");
}
