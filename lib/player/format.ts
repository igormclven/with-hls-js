import type { LogLevel, PlayerStatus, QualityLevel } from "@/lib/player/types";

export const DASH = "—";

export function formatBitrate(bitsPerSecond: number | null | undefined): string {
  if (bitsPerSecond === null || bitsPerSecond === undefined || !Number.isFinite(bitsPerSecond)) {
    return DASH;
  }
  if (bitsPerSecond <= 0) return DASH;
  if (bitsPerSecond >= 1_000_000) {
    return `${(bitsPerSecond / 1_000_000).toFixed(2)} Mbps`;
  }
  return `${Math.round(bitsPerSecond / 1000)} kbps`;
}

export function formatTime(
  seconds: number | null | undefined,
  options: { hours?: boolean } = {},
): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return DASH;
  }
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  if (options.hours || h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

export function formatSeconds(seconds: number | null | undefined, digits = 1): string {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return DASH;
  }
  return `${seconds.toFixed(digits)} s`;
}

export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number, length = 2) => String(value).padStart(length, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

export function formatRate(rate: number): string {
  const safe = Number.isFinite(rate) && rate > 0 ? rate : 1;
  return `${Number.isInteger(safe) ? safe : safe.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}×`;
}

export function formatResolution(
  width: number | null | undefined,
  height: number | null | undefined,
): string {
  if (!width || !height || width <= 0 || height <= 0) return DASH;
  return `${width} × ${height}`;
}

export function levelLabel(level: QualityLevel): string {
  const parts: string[] = [];
  if (level.height > 0) parts.push(`${level.height}p`);
  if (level.bitrate > 0) parts.push(formatBitrate(level.bitrate));
  if (parts.length === 0) return level.name || `Nivel ${level.index + 1}`;
  return parts.join(" · ");
}

export function compactLevelLabel(level: QualityLevel | null | undefined): string {
  if (!level) return DASH;
  return level.height > 0 ? `${level.height}p` : level.name || `Nivel ${level.index + 1}`;
}

/**
 * Segundos de vídeo reproducibles por delante del playhead.
 * Solo cuenta el primer tramo continuo: un hueco sin buffering no es reproducible.
 */
export function computeBufferAhead(
  buffered: TimeRanges | null | undefined,
  currentTime: number,
): number {
  if (!buffered || buffered.length === 0 || !Number.isFinite(currentTime)) return 0;

  let cursor = Math.max(0, currentTime);
  let ahead = 0;

  for (let index = 0; index < buffered.length; index += 1) {
    const start = buffered.start(index);
    const end = buffered.end(index);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= cursor + 0.05) continue;
    if (start > cursor + 0.35) break;
    ahead += Math.max(0, end - Math.max(cursor, start));
    cursor = end;
  }

  return Math.max(0, ahead);
}

export function getSeekableRange(seekable: TimeRanges | null | undefined): {
  start: number;
  end: number;
} {
  if (!seekable || seekable.length === 0) return { start: 0, end: 0 };
  const last = seekable.length - 1;
  const start = seekable.start(0);
  const end = seekable.end(last);
  return {
    start: Number.isFinite(start) ? start : 0,
    end: Number.isFinite(end) ? end : 0,
  };
}

export const STATUS_LABELS: Record<PlayerStatus, string> = {
  idle: "Sin cargar",
  loading: "Cargando",
  ready: "Listo",
  playing: "Reproduciendo",
  paused: "En pausa",
  buffering: "Cargando búfer",
  ended: "Finalizado",
  error: "Error",
  unsupported: "No compatible",
};

export const LOG_LEVEL_LABELS: Record<LogLevel, string> = {
  info: "Info",
  warn: "Aviso",
  error: "Error",
};

export function bufferPercent(bufferAhead: number, maxBufferLength: number): number {
  if (!Number.isFinite(bufferAhead) || !Number.isFinite(maxBufferLength) || maxBufferLength <= 0)
    return 0;
  return Math.max(0, Math.min(100, Math.round((bufferAhead / maxBufferLength) * 100)));
}
