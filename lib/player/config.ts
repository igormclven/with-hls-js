import { z } from "zod";

import type { PlayerConfig } from "@/lib/player/types";

export type { PlayerConfig };

export type HlsWorkerPath = "/vendor/hls.worker.js";
export const HLS_WORKER_PATH: HlsWorkerPath = "/vendor/hls.worker.js";

export const DEFAULT_PLAYER_CONFIG: PlayerConfig = {
  capLevelToPlayerSize: false,
  maxBufferLength: 30,
  backBufferLength: null,
  enableWorker: true,
  lowLatencyMode: true,
  liveSyncDurationCount: 3,
  liveMaxLatencyDurationCount: 6,
};

export const playerConfigSchema = z
  .object({
    capLevelToPlayerSize: z.boolean(),
    maxBufferLength: z
      .number({ error: "El búfer máximo debe ser un número." })
      .int("Usa segundos enteros.")
      .min(10, "El búfer máximo debe ser de al menos 10 s.")
      .max(120, "El búfer máximo no puede superar 120 s."),
    backBufferLength: z
      .union([
        z.null(),
        z
          .number({ error: "El búfer de retroceso debe ser un número." })
          .int("Usa segundos enteros.")
          .min(0, "El búfer de retroceso no puede ser negativo.")
          .max(300, "El búfer de retroceso no puede superar 300 s."),
      ])
      .refine((value) => value === null || value === 0 || value >= 5, {
        message: "Usa 0 para desactivarlo o al menos 5 s.",
      }),
    enableWorker: z.boolean(),
    lowLatencyMode: z.boolean(),
    liveSyncDurationCount: z
      .number({ error: "Indica cuántos segmentos de latencia objetivo quieres." })
      .int("Usa segmentos enteros.")
      .min(1, "El objetivo de latencia debe ser de al menos 1 segmento.")
      .max(5, "El objetivo de latencia no puede superar 5 segmentos."),
    liveMaxLatencyDurationCount: z
      .number({ error: "Indica el máximo de segmentos de latencia." })
      .int("Usa segmentos enteros.")
      .min(2, "El máximo de latencia debe ser de al menos 2 segmentos.")
      .max(10, "El máximo de latencia no puede superar 10 segmentos."),
  })
  .superRefine((value, ctx) => {
    if (value.liveMaxLatencyDurationCount <= value.liveSyncDurationCount) {
      ctx.addIssue({
        code: "custom",
        path: ["liveMaxLatencyDurationCount"],
        message: "El máximo de latencia debe ser mayor que el objetivo de latencia.",
      });
    }
  });

export type ConfigParseResult =
  | { ok: true; config: PlayerConfig }
  | { ok: false; errors: Record<string, string> };

export function parsePlayerConfig(input: unknown): ConfigParseResult {
  const result = playerConfigSchema.safeParse(input);
  if (result.success) return { ok: true, config: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = typeof issue.path[0] === "string" ? issue.path[0] : "general";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}

/** Opciones que se pasan al constructor de HLS.js. */
export interface HlsJsConfigOptions {
  capLevelToPlayerSize: boolean;
  maxBufferLength: number;
  backBufferLength: number;
  enableWorker: boolean;
  liveSyncDurationCount: number;
  liveMaxLatencyDurationCount: number;
  lowLatencyMode: boolean;
  workerPath: string;
  startPosition?: number;
}

export function toHlsJsConfig(
  config: PlayerConfig,
  options: { startPosition?: number; workerPath?: string } = {},
): HlsJsConfigOptions {
  const workerPath = options.workerPath ?? HLS_WORKER_PATH;
  const result: HlsJsConfigOptions = {
    capLevelToPlayerSize: config.capLevelToPlayerSize,
    maxBufferLength: config.maxBufferLength,
    backBufferLength: config.backBufferLength ?? Infinity,
    enableWorker: config.enableWorker,
    liveSyncDurationCount: config.liveSyncDurationCount,
    liveMaxLatencyDurationCount: config.liveMaxLatencyDurationCount,
    lowLatencyMode: config.lowLatencyMode,
    workerPath,
  };
  if (
    options.startPosition !== undefined &&
    Number.isFinite(options.startPosition) &&
    options.startPosition > 0
  ) {
    result.startPosition = options.startPosition;
  }
  return result;
}
