"use client";

import { CaptionsIcon, GaugeIcon, LayersIcon, PulseIcon, RadioIcon } from "@/components/icons";
import type { HlsPlayerController } from "@/components/player/use-hls-player";
import { LIVE_SEGMENT_DURATION_SECONDS, LIVE_WINDOW_SEGMENTS } from "@/lib/live/playlist";
import { compactLevelLabel, formatSeconds, formatTime, levelLabel } from "@/lib/player/format";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function TrackControls({ player }: { player: HlsPlayerController }) {
  const hlsReady = player.engine === "hls";
  const loaded = player.engine !== null;
  const hasLevels = player.levels.length > 0;
  const active =
    player.activeLevel !== null
      ? player.levels.find((level) => level.index === player.activeLevel)
      : undefined;
  const activeAudio = player.audioTracks.find((track) => track.index === player.audioTrackIndex);
  const activeSubtitle =
    player.subtitleTrackIndex >= 0
      ? player.subtitleTracks.find((track) => track.index === player.subtitleTrackIndex)
      : undefined;

  const qualityDisabled = !hlsReady || !hasLevels;
  const audioDisabled = !hlsReady || player.audioTracks.length === 0;
  const subtitleDisabled = !hlsReady || player.subtitleTracks.length === 0;

  return (
    <section className="panel" aria-labelledby="controles-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Control de reproducción</p>
          <h2 id="controles-title" className="panel-title">
            Calidad, pistas y velocidad
          </h2>
        </div>
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
          {hlsReady ? "HLS.js" : player.engine === "native" ? "Nativo" : "En espera"}
        </span>
      </div>

      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
        <div>
          <label htmlFor="quality-select" className="field-label inline-flex items-center gap-1.5">
            <LayersIcon className="size-3.5 text-accent" />
            Calidad
          </label>
          <select
            id="quality-select"
            className="field-select mt-2"
            value={player.selectedLevel === null ? "auto" : String(player.selectedLevel)}
            onChange={(event) => {
              const value = event.target.value;
              player.setQuality(value === "auto" ? null : Number(value));
            }}
            disabled={qualityDisabled}
          >
            <option value="auto">
              Automático{active ? ` · ${compactLevelLabel(active)}` : ""}
            </option>
            {player.levels.map((level) => (
              <option key={level.index} value={String(level.index)}>
                {levelLabel(level)}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            {!hlsReady
              ? player.engine === "native"
                ? "El motor nativo no expone niveles."
                : "Carga una señal para elegir calidad."
              : active
                ? `Activo: ${levelLabel(active)} · ${player.selectedLevel === null ? "automático" : "manual"}`
                : "Sin niveles disponibles en este manifiesto."}
          </p>
        </div>

        <div>
          <label htmlFor="audio-select" className="field-label inline-flex items-center gap-1.5">
            <RadioIcon className="size-3.5 text-accent" />
            Pista de audio
          </label>
          <select
            id="audio-select"
            className="field-select mt-2"
            value={player.audioTrackIndex >= 0 ? String(player.audioTrackIndex) : ""}
            onChange={(event) => player.setAudioTrack(Number(event.target.value))}
            disabled={audioDisabled}
          >
            {player.audioTracks.length === 0 ? <option value="">Sin pistas alternas</option> : null}
            {player.audioTracks.map((track) => (
              <option key={track.index} value={String(track.index)}>
                {track.name}
                {track.lang ? ` (${track.lang})` : ""}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            {activeAudio
              ? `Sonando: ${activeAudio.name}`
              : "Disponible solo con pistas alternas y HLS.js."}
          </p>
        </div>

        <div>
          <label htmlFor="subtitle-select" className="field-label inline-flex items-center gap-1.5">
            <CaptionsIcon className="size-3.5 text-accent" />
            Subtítulos
          </label>
          <select
            id="subtitle-select"
            className="field-select mt-2"
            value={player.subtitleTrackIndex >= 0 ? String(player.subtitleTrackIndex) : "off"}
            onChange={(event) =>
              player.setSubtitleTrack(
                event.target.value === "off" ? -1 : Number(event.target.value),
              )
            }
            disabled={subtitleDisabled}
          >
            <option value="off">Desactivados</option>
            {player.subtitleTracks.map((track) => (
              <option key={track.index} value={String(track.index)}>
                {track.name}
                {track.lang ? ` (${track.lang})` : ""}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">
            {activeSubtitle ? `Mostrando: ${activeSubtitle.name}` : "Sin subtítulos activos."}
          </p>
        </div>

        <div>
          <label htmlFor="speed-select" className="field-label inline-flex items-center gap-1.5">
            <GaugeIcon className="size-3.5 text-accent" />
            Velocidad
          </label>
          <select
            id="speed-select"
            className="field-select mt-2"
            value={String(player.rate)}
            onChange={(event) => player.setPlaybackRate(Number(event.target.value))}
            disabled={!loaded}
          >
            {SPEEDS.map((speed) => (
              <option key={speed} value={String(speed)}>
                {speed.toLocaleString("es-ES")}×
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-muted">Controla `video.playbackRate`.</p>
        </div>
      </div>

      {player.engine === "native" ? (
        <div className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted sm:px-5">
          <PulseIcon className="mr-1.5 inline size-3.5 text-warning" />
          Motor nativo activo: el navegador controla calidad, audio y subtítulos. Los selectores
          avanzados se activan cuando HLS.js está disponible.
        </div>
      ) : null}
    </section>
  );
}

export function LivePanel({ player }: { player: HlsPlayerController }) {
  if (player.currentSource?.kind !== "live") return null;

  const { telemetry } = player;
  // La ventana de la playlist es de 8 segmentos; HLS.js puede conservar
  // rangos seekable anteriores, así que acotamos la métrica a la ventana real.
  const rawWindow = Math.max(0, telemetry.seekableEnd - telemetry.seekableStart);
  const dvrWindow = Math.min(rawWindow, LIVE_WINDOW_SEGMENTS * LIVE_SEGMENT_DURATION_SECONDS);
  const behindLive = Math.max(0, telemetry.seekableEnd - telemetry.currentTime);
  const canSeek =
    player.engine === "hls" && player.status !== "error" && player.status !== "loading";

  return (
    <section className="panel panel-live" aria-labelledby="directo-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Señal en directo</p>
          <h2 id="directo-title" className="panel-title">
            Directo y ventana DVR
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-accent">
          <span className="live-dot" aria-hidden="true" />
          Sintético
        </span>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center sm:p-5">
        <div>
          <p className="metric-label">Latencia actual</p>
          <p className="metric-value tabular-nums">{formatSeconds(telemetry.liveLatency)}</p>
        </div>
        <div>
          <p className="metric-label">Ventana DVR</p>
          <p className="metric-value tabular-nums">{formatSeconds(dvrWindow, 0)}</p>
        </div>
        <div>
          <p className="metric-label">Retraso respecto al borde</p>
          <p className="metric-value tabular-nums">
            {formatSeconds(behindLive, 0)}
            <span className="ml-2 font-mono text-[0.68rem] font-normal normal-case tracking-normal text-muted">
              {formatTime(telemetry.currentTime)} / {formatTime(telemetry.seekableEnd)}
            </span>
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary sm:justify-self-end"
          onClick={player.seekToLive}
          disabled={!canSeek}
        >
          Ir al directo
        </button>
      </div>
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted sm:px-5">
        Señal generada por un Route Handler local que reutiliza ocho segmentos de 4 s. No es un
        directo externo ni un stream LL-HLS: el modo de baja latencia se puede activar en Ajustes,
        pero solo tiene efecto con playlists que incluyan partes LL-HLS.
      </p>
    </section>
  );
}
