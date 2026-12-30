export type SourceKind = "vod" | "live";
export type SourceOrigin = "local" | "external" | "custom";

export interface MediaSourceInfo {
  id: string;
  title: string;
  description: string;
  url: string;
  kind: SourceKind;
  origin: SourceOrigin;
  poster?: string;
  badge: string;
  details: string[];
  credit?: string;
}

export type EngineKind = "hls" | "native";

export type PlayerStatus =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "buffering"
  | "ended"
  | "error"
  | "unsupported";

export interface QualityLevel {
  index: number;
  width: number;
  height: number;
  bitrate: number;
  name: string;
}

export interface AudioTrackInfo {
  index: number;
  name: string;
  lang: string;
}

export interface SubtitleTrackInfo {
  index: number;
  name: string;
  lang: string;
}

export interface PlayerConfig {
  capLevelToPlayerSize: boolean;
  maxBufferLength: number;
  /** `null` equivale a Infinity: HLS.js conserva todo el búfer de retroceso. */
  backBufferLength: number | null;
  enableWorker: boolean;
  lowLatencyMode: boolean;
  liveSyncDurationCount: number;
  liveMaxLatencyDurationCount: number;
}

export interface PlayerErrorInfo {
  title: string;
  detail: string;
  hint: string;
  type: string;
  fatal: boolean;
}

export interface PlayerTelemetry {
  bufferAhead: number;
  currentTime: number;
  duration: number;
  seekableStart: number;
  seekableEnd: number;
  liveLatency: number | null;
  liveSyncPosition: number | null;
  bandwidthEstimate: number | null;
  droppedFrames: number | null;
  totalFrames: number | null;
  videoWidth: number;
  videoHeight: number;
}

export type LogLevel = "info" | "warn" | "error";

export interface PlayerLogEntry {
  id: number;
  time: number;
  level: LogLevel;
  name: string;
  detail: string;
}

export interface LoadOptions {
  config?: PlayerConfig;
  resumeAt?: number;
  resumePlaying?: boolean;
  reason?: string;
}
