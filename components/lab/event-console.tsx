"use client";

import { useId, useState } from "react";

import { PauseIcon, PlayIcon, RefreshIcon } from "@/components/icons";
import { LOG_LEVEL_LABELS, formatClock } from "@/lib/player/format";
import type { PlayerLogEntry } from "@/lib/player/types";

type LogFilter = "all" | "warnings" | "errors";

interface EventConsoleProps {
  logs: PlayerLogEntry[];
  onClear: () => void;
}

function matchesFilter(entry: PlayerLogEntry, filter: LogFilter): boolean {
  if (filter === "all") return true;
  if (filter === "errors") return entry.level === "error";
  return entry.level === "warn" || entry.level === "error";
}

export function EventConsole({ logs, onClear }: EventConsoleProps) {
  const filterId = useId();
  const [filter, setFilter] = useState<LogFilter>("all");
  const [frozen, setFrozen] = useState<PlayerLogEntry[] | null>(null);
  const paused = frozen !== null;
  const sourceLogs = paused ? frozen : logs;
  const visible = sourceLogs
    .filter((entry) => matchesFilter(entry, filter))
    .slice()
    .reverse();

  return (
    <section className="panel" aria-labelledby="eventos-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Diagnóstico</p>
          <h2 id="eventos-title" className="panel-title">
            Consola de eventos
          </h2>
        </div>
        <span
          className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted"
          aria-live="polite"
        >
          {logs.length} / 200
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-[8.5rem] flex-1">
          <label htmlFor={filterId} className="metric-label">
            Filtrar
          </label>
          <select
            id={filterId}
            className="field-select mt-1.5 !py-1.5 text-xs"
            value={filter}
            onChange={(event) => setFilter(event.target.value as LogFilter)}
          >
            <option value="all">Todos los eventos</option>
            <option value="warnings">Avisos y errores</option>
            <option value="errors">Solo errores</option>
          </select>
        </div>
        <button
          type="button"
          className="btn btn-quiet !px-2.5 !py-1.5 text-xs"
          onClick={() => setFrozen(paused ? null : [...logs])}
          aria-pressed={paused}
        >
          {paused ? <PlayIcon className="size-3.5" /> : <PauseIcon className="size-3.5" />}
          {paused ? "Reanudar" : "Pausar"}
        </button>
        <button
          type="button"
          className="btn btn-quiet !px-2.5 !py-1.5 text-xs"
          onClick={() => {
            setFrozen(null);
            onClear();
          }}
        >
          <RefreshIcon className="size-3.5" />
          Limpiar
        </button>
      </div>

      <section
        className="event-scroll"
        tabIndex={0}
        aria-label="Registro de eventos del reproductor"
      >
        {visible.length === 0 ? (
          <p className="p-4 text-sm text-muted sm:p-5">
            {sourceLogs.length === 0
              ? "Sin eventos todavía. Carga una señal para ver el manifiesto, los cambios de calidad y los errores."
              : "No hay eventos con este filtro."}
          </p>
        ) : (
          <ol className="divide-y divide-line">
            {visible.map((entry) => (
              <li
                key={entry.id}
                className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-4 py-2.5 sm:px-5"
              >
                <time
                  className="font-mono text-[0.66rem] leading-5 tabular-nums text-muted"
                  dateTime={new Date(entry.time).toISOString()}
                >
                  {formatClock(entry.time)}
                </time>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={`log-level log-level-${entry.level}`}>
                      {LOG_LEVEL_LABELS[entry.level]}
                    </span>
                    <span className="font-semibold text-ink">{entry.name}</span>
                  </p>
                  <p className="mt-0.5 break-words font-mono text-[0.68rem] leading-relaxed text-muted">
                    {entry.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      {paused ? (
        <p className="border-t border-line px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-warning sm:px-5">
          Consola pausada · mostrando una instantánea
        </p>
      ) : null}
    </section>
  );
}
