"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { ConfigPanel } from "@/components/lab/config-panel";
import { EventConsole } from "@/components/lab/event-console";
import { SourcePicker } from "@/components/lab/source-picker";
import { SnippetPanel } from "@/components/lab/snippet-panel";
import { TelemetryPanel } from "@/components/lab/telemetry-panel";
import { LivePanel, TrackControls } from "@/components/lab/track-controls";
import { PlayerViewport } from "@/components/player/player-viewport";
import { PlayerStatusBadge } from "@/components/player/status-badge";
import { useHlsPlayer } from "@/components/player/use-hls-player";
import { DEFAULT_PLAYER_CONFIG } from "@/lib/player/config";
import { DEMO_SOURCE, findCatalogSource } from "@/lib/player/sources";
import type { MediaSourceInfo, PlayerConfig } from "@/lib/player/types";

export function LabWorkspace() {
  const searchParams = useSearchParams();
  const [selectedSource, setSelectedSource] = useState<MediaSourceInfo>(
    () => findCatalogSource(searchParams.get("fuente")) ?? DEMO_SOURCE,
  );
  const [appliedConfig, setAppliedConfig] = useState<PlayerConfig>(DEFAULT_PLAYER_CONFIG);
  const player = useHlsPlayer({ config: appliedConfig });
  const hasSource = player.currentSource !== null;

  const selectCatalog = useCallback(
    (source: MediaSourceInfo) => {
      setSelectedSource(source);
      if (player.currentSource !== null) player.load(source);
    },
    [player],
  );

  const loadCustom = useCallback(
    (source: MediaSourceInfo) => {
      setSelectedSource(source);
      player.load(source);
    },
    [player],
  );

  const activate = useCallback(() => {
    player.load(selectedSource);
  }, [player, selectedSource]);

  const applyConfig = useCallback(
    (config: PlayerConfig) => {
      setAppliedConfig(config);
      if (player.currentSource !== null) {
        player.reload(config, "Aplicando configuración:");
      }
    },
    [player],
  );

  const liveContext = (player.currentSource ?? selectedSource).kind === "live";
  const sourceForViewport = player.currentSource ?? selectedSource;
  const credit = sourceForViewport.credit;

  return (
    <div className="grid gap-5 xl:grid-cols-12 xl:items-start">
      <div className="min-w-0 space-y-5 xl:col-span-8">
        <section className="panel overflow-hidden" aria-labelledby="monitor-title">
          <div className="panel-heading">
            <div className="min-w-0">
              <p className="panel-kicker">Monitor principal</p>
              <h2 id="monitor-title" className="panel-title truncate">
                {sourceForViewport.title}
              </h2>
            </div>
            <PlayerStatusBadge status={player.status} />
          </div>
          <div className="bg-[#050b0c] p-3 sm:p-4">
            <PlayerViewport
              player={player}
              source={selectedSource}
              onActivate={activate}
              activateLabel={player.currentSource ? "Recargar señal" : "Cargar señal"}
              idleNote="Elige una fuente y pulsa Cargar señal. HLS.js se descarga solo en ese momento; no hay autoplay ni peticiones previas."
            />
          </div>
          <div className="flex flex-col gap-2 border-t border-line px-4 py-3.5 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p>
              <span className="font-mono uppercase tracking-[0.12em] text-ink">
                {sourceForViewport.badge}
              </span>
              {" · "}
              {sourceForViewport.description}
            </p>
            {credit ? <p className="shrink-0 sm:max-w-xs sm:text-right">{credit}</p> : null}
          </div>
        </section>

        <TrackControls player={player} />
        <LivePanel player={player} />
        <ConfigPanel applied={appliedConfig} hasSource={hasSource} onApply={applyConfig} />
        <SnippetPanel config={appliedConfig} live={liveContext} />
      </div>

      <aside className="min-w-0 space-y-5 xl:col-span-4" aria-label="Fuentes y diagnóstico">
        <SourcePicker
          selectedSource={selectedSource}
          loadedSourceId={player.currentSource?.id ?? null}
          onSelectCatalog={selectCatalog}
          onLoadCustom={loadCustom}
        />
        <TelemetryPanel player={player} maxBufferLength={appliedConfig.maxBufferLength} />
        <EventConsole logs={player.logs} onClear={player.clearLogs} />
      </aside>
    </div>
  );
}
