"use client";

import type { HlsPlayerController } from "@/components/player/use-hls-player";
import {
  DASH,
  STATUS_LABELS,
  bufferPercent,
  compactLevelLabel,
  formatBitrate,
  formatRate,
  formatResolution,
  formatSeconds,
  formatTime,
  levelLabel,
} from "@/lib/player/format";

interface TelemetryPanelProps {
  player: HlsPlayerController;
  maxBufferLength: number;
}

export function TelemetryPanel({ player, maxBufferLength }: TelemetryPanelProps) {
  const { telemetry, currentSource } = player;
  const activeLevel =
    player.activeLevel !== null
      ? player.levels.find((level) => level.index === player.activeLevel)
      : undefined;
  const engineLabel =
    player.engine === "hls" ? "HLS.js 1.7.5" : player.engine === "native" ? "HLS nativo" : DASH;
  const isLive = currentSource?.kind === "live";
  const loaded = player.engine !== null;

  const qualityLabel = !loaded
    ? DASH
    : player.engine === "native"
      ? "Nativo"
      : activeLevel
        ? `${compactLevelLabel(activeLevel)} · ${player.selectedLevel === null ? "auto" : "manual"}`
        : DASH;

  const bufferPct = bufferPercent(telemetry.bufferAhead, maxBufferLength);
  const framesLabel =
    telemetry.totalFrames === null || telemetry.droppedFrames === null
      ? DASH
      : `${telemetry.droppedFrames} / ${telemetry.totalFrames}`;

  return (
    <section className="panel" aria-labelledby="telemetria-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Instrumentación</p>
          <h2 id="telemetria-title" className="panel-title">
            Telemetría
          </h2>
        </div>
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
          En vivo
        </span>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:p-5">
        <div>
          <p className="metric-label">Estado</p>
          <p className="metric-value text-[1.05rem]">{STATUS_LABELS[player.status]}</p>
        </div>
        <div>
          <p className="metric-label">Motor</p>
          <p className="metric-value text-[1.05rem]">{engineLabel}</p>
        </div>
        <div>
          <p className="metric-label">Calidad activa</p>
          <p className="metric-value text-[1.05rem]">{qualityLabel}</p>
        </div>
        <div>
          <p className="metric-label">Resolución de vídeo</p>
          <p className="metric-value text-[1.05rem] tabular-nums">
            {formatResolution(telemetry.videoWidth, telemetry.videoHeight)}
          </p>
        </div>
        <div>
          <p className="metric-label">Bitrate del nivel</p>
          <p className="metric-value text-[1.05rem] tabular-nums">
            {formatBitrate(activeLevel?.bitrate)}
          </p>
        </div>
        <div>
          <p className="metric-label">Banda estimada</p>
          <p className="metric-value text-[1.05rem] tabular-nums">
            {formatBitrate(telemetry.bandwidthEstimate)}
          </p>
        </div>

        <div className="col-span-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="metric-label">Búfer por delante</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-ink">
              {formatSeconds(telemetry.bufferAhead)}
            </p>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-strong"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-500"
              style={{ width: `${bufferPct}%` }}
            />
          </div>
        </div>

        <div>
          <p className="metric-label">Posición</p>
          <p className="metric-value text-[1.05rem] tabular-nums">
            {formatTime(telemetry.currentTime)}
            <span className="ml-1 font-mono text-xs font-normal text-muted">
              / {isLive ? "EN VIVO" : formatTime(telemetry.duration, { hours: true })}
            </span>
          </p>
        </div>
        <div>
          <p className="metric-label">{isLive ? "Latencia en directo" : "Velocidad"}</p>
          <p className="metric-value text-[1.05rem] tabular-nums">
            {isLive ? formatSeconds(telemetry.liveLatency) : formatRate(player.rate)}
          </p>
        </div>
        <div>
          <p className="metric-label">Frames descartados / totales</p>
          <p className="metric-value text-[1.05rem] tabular-nums">{framesLabel}</p>
        </div>
        <div>
          <p className="metric-label">Nivel activo</p>
          <p className="metric-value text-[1.05rem]">
            {activeLevel ? levelLabel(activeLevel) : DASH}
          </p>
        </div>
      </div>
    </section>
  );
}
