"use client";

import { AlertIcon, InfoIcon, PlayIcon, RefreshIcon } from "@/components/icons";
import type { HlsPlayerController } from "@/components/player/use-hls-player";
import type { MediaSourceInfo } from "@/lib/player/types";

interface PlayerViewportProps {
  player: HlsPlayerController;
  source: MediaSourceInfo;
  onActivate: () => void;
  activateLabel?: string;
  idleNote?: string;
  compact?: boolean;
}

export function PlayerViewport({
  player,
  source,
  onActivate,
  activateLabel = "Cargar señal",
  idleNote = "HLS.js se descarga solo al pulsar. Sin autoplay ni peticiones previas.",
  compact = false,
}: PlayerViewportProps) {
  const { status, error, currentSource } = player;
  const poster =
    (status === "idle" ? source.poster : (currentSource?.poster ?? source.poster)) ?? undefined;
  const isIdle = status === "idle";
  const isLoading = status === "loading";
  const failed = status === "error" || status === "unsupported";
  const showReadyChip = status === "ready" || status === "paused" || status === "ended";
  const showLiveChip =
    (status === "playing" || status === "buffering") && currentSource?.kind === "live";

  return (
    <div className="player-shell">
      <div className={`player-frame ${compact ? "player-frame-compact" : ""}`}>
        {/* oxlint-disable-next-line jsx-a11y/media-has-caption -- HLS.js añade las pistas de subtítulos como textTracks dinámicos */}
        <video
          ref={player.videoRef}
          className="player-video"
          controls
          playsInline
          preload="none"
          poster={poster}
          aria-label={
            status === "idle"
              ? `Reproductor HLS en espera: ${source.title}`
              : `Reproductor HLS: ${currentSource?.title ?? source.title}`
          }
        />

        {isIdle ? (
          <div className="player-overlay player-overlay-idle">
            <button type="button" className="btn btn-primary btn-large" onClick={onActivate}>
              <PlayIcon className="size-4" />
              {activateLabel}
            </button>
            {!compact ? (
              <p className="mt-3 max-w-sm text-center text-xs leading-relaxed text-[#c4d2ce]">
                {idleNote}
              </p>
            ) : null}
          </div>
        ) : null}

        {isLoading ? (
          <output className="player-overlay player-overlay-loading" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#e8f0ed]">
              Cargando manifiesto…
            </span>
          </output>
        ) : null}

        {status === "buffering" ? (
          <output className="player-chip player-chip-buffering" aria-live="polite">
            <span className="spinner spinner-small" aria-hidden="true" />
            Cargando búfer…
          </output>
        ) : null}

        {showReadyChip ? (
          <div className="player-chip" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-[#7ce5b8]" />
            {status === "ended" ? "Fin de la señal" : "Señal lista"}
          </div>
        ) : null}

        {showLiveChip ? (
          <div className="player-chip player-chip-live" aria-hidden="true">
            <span className="live-dot" />
            EN DIRECTO
          </div>
        ) : null}
      </div>

      {failed && error ? (
        <div className="player-error" role="alert">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-danger-soft text-danger">
              {status === "unsupported" ? (
                <InfoIcon className="size-5" />
              ) : (
                <AlertIcon className="size-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-bold text-ink">{error.title}</h2>
              {!compact ? (
                <p className="mt-1 text-sm leading-relaxed text-muted">{error.hint}</p>
              ) : null}
              <p className="mt-2 break-words font-mono text-[0.68rem] uppercase tracking-[0.08em] text-muted">
                {error.detail}
              </p>
            </div>
            {status === "error" ? (
              <button type="button" className="btn btn-secondary shrink-0" onClick={player.retry}>
                <RefreshIcon className="size-4" />
                Reintentar
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
