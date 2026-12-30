"use client";

import Link from "next/link";

import { ArrowRightIcon, RadioIcon } from "@/components/icons";
import { PlayerViewport } from "@/components/player/player-viewport";
import { PlayerStatusBadge } from "@/components/player/status-badge";
import { useHlsPlayer } from "@/components/player/use-hls-player";
import { DEFAULT_PLAYER_CONFIG } from "@/lib/player/config";
import { DEMO_SOURCE } from "@/lib/player/sources";

export function DemoPlayerCard() {
  const player = useHlsPlayer({ config: DEFAULT_PLAYER_CONFIG });

  return (
    <div className="monitor-card">
      <div className="monitor-bar">
        <span className="flex items-center gap-2 whitespace-nowrap font-mono text-[0.68rem] uppercase tracking-[0.16em] text-muted">
          <RadioIcon className="size-4 shrink-0 text-accent" />
          <span className="sm:hidden">Monitor 01</span>
          <span className="hidden sm:inline">Monitor 01 · Señal local</span>
        </span>
        <PlayerStatusBadge status={player.status} />
      </div>

      <div className="p-3 sm:p-4">
        <PlayerViewport
          player={player}
          source={DEMO_SOURCE}
          onActivate={() => player.load(DEMO_SOURCE)}
          activateLabel="Cargar demo local"
          compact
        />
      </div>

      <div className="monitor-foot">
        <p className="text-xs leading-relaxed text-muted">
          Señal propia: 3 calidades, 2 pistas de audio y subtítulos. Sin peticiones externas.
        </p>
        <Link
          href="/laboratorio"
          className="text-link inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold"
        >
          Abrir laboratorio
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    </div>
  );
}
