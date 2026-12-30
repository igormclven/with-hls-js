"use client";

import { useMemo, useState, type FormEvent } from "react";

import { CheckIcon, RefreshIcon, SlidersIcon } from "@/components/icons";
import { DEFAULT_PLAYER_CONFIG, parsePlayerConfig } from "@/lib/player/config";
import type { PlayerConfig } from "@/lib/player/types";

interface ConfigPanelProps {
  applied: PlayerConfig;
  hasSource: boolean;
  onApply: (config: PlayerConfig) => void;
}

interface Draft {
  capLevelToPlayerSize: boolean;
  enableWorker: boolean;
  lowLatencyMode: boolean;
  maxBufferLength: string;
  backBufferUnlimited: boolean;
  backBufferLength: string;
  liveSyncDurationCount: string;
  liveMaxLatencyDurationCount: string;
}

function toDraft(config: PlayerConfig): Draft {
  return {
    capLevelToPlayerSize: config.capLevelToPlayerSize,
    enableWorker: config.enableWorker,
    lowLatencyMode: config.lowLatencyMode,
    maxBufferLength: String(config.maxBufferLength),
    backBufferUnlimited: config.backBufferLength === null,
    backBufferLength: String(config.backBufferLength ?? 30),
    liveSyncDurationCount: String(config.liveSyncDurationCount),
    liveMaxLatencyDurationCount: String(config.liveMaxLatencyDurationCount),
  };
}

function toPayload(draft: Draft): PlayerConfig {
  return {
    capLevelToPlayerSize: draft.capLevelToPlayerSize,
    enableWorker: draft.enableWorker,
    lowLatencyMode: draft.lowLatencyMode,
    maxBufferLength:
      draft.maxBufferLength.trim() === "" ? Number.NaN : Number(draft.maxBufferLength),
    backBufferLength: draft.backBufferUnlimited
      ? null
      : draft.backBufferLength.trim() === ""
        ? Number.NaN
        : Number(draft.backBufferLength),
    liveSyncDurationCount:
      draft.liveSyncDurationCount.trim() === "" ? Number.NaN : Number(draft.liveSyncDurationCount),
    liveMaxLatencyDurationCount:
      draft.liveMaxLatencyDurationCount.trim() === ""
        ? Number.NaN
        : Number(draft.liveMaxLatencyDurationCount),
  };
}

function normalized(config: PlayerConfig): string {
  return JSON.stringify({
    capLevelToPlayerSize: config.capLevelToPlayerSize,
    maxBufferLength: config.maxBufferLength,
    backBufferLength: config.backBufferLength,
    enableWorker: config.enableWorker,
    lowLatencyMode: config.lowLatencyMode,
    liveSyncDurationCount: config.liveSyncDurationCount,
    liveMaxLatencyDurationCount: config.liveMaxLatencyDurationCount,
  });
}

const LIVE_SYNC_OPTIONS = [1, 2, 3, 4, 5];
const LIVE_MAX_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export function ConfigPanel({ applied, hasSource, onApply }: ConfigPanelProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(applied));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const payload = useMemo(() => toPayload(draft), [draft]);
  const dirty = normalized(payload) !== normalized(applied);
  const isDefault = normalized(applied) === normalized(DEFAULT_PLAYER_CONFIG);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!(key in previous)) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setNotice(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parsePlayerConfig(payload);
    if (!parsed.ok) {
      setErrors(parsed.errors);
      setNotice(null);
      return;
    }
    setErrors({});
    setDraft(toDraft(parsed.config));
    onApply(parsed.config);
    setNotice(
      hasSource
        ? "Configuración aplicada. El motor se ha recreado con los nuevos ajustes."
        : "Configuración guardada. Se usará al cargar la próxima señal.",
    );
  }

  function handleReset() {
    setErrors({});
    setDraft(toDraft(DEFAULT_PLAYER_CONFIG));
    onApply(DEFAULT_PLAYER_CONFIG);
    setNotice(
      hasSource
        ? "Ajustes restablecidos. El motor se ha recreado con los valores por defecto."
        : "Ajustes restablecidos a los valores por defecto.",
    );
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <section className="panel" aria-labelledby="ajustes-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Motor HLS.js</p>
          <h2 id="ajustes-title" className="panel-title">
            Ajustes de configuración
          </h2>
        </div>
        {dirty ? (
          <span className="rounded-full bg-warning-soft px-2.5 py-1 font-mono text-[0.62rem] uppercase tracking-[0.1em] text-warning">
            Sin aplicar
          </span>
        ) : (
          <span className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
            Sincronizado
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-4 sm:p-5">
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
          <div className="space-y-4">
            <p className="field-group-label">Búfer y calidad</p>

            <div className="flex items-start gap-3">
              <input
                id="cfg-cap-level"
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                checked={draft.capLevelToPlayerSize}
                onChange={(event) => update("capLevelToPlayerSize", event.target.checked)}
              />
              <div>
                <label
                  htmlFor="cfg-cap-level"
                  className="block cursor-pointer text-sm font-semibold text-ink"
                >
                  Limitar calidad al tamaño del reproductor
                </label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  `capLevelToPlayerSize`: evita descargar 1080p en un reproductor pequeño.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="cfg-max-buffer" className="field-label">
                Búfer máximo (s)
              </label>
              <input
                id="cfg-max-buffer"
                type="number"
                inputMode="numeric"
                min={10}
                max={120}
                step={5}
                className="field-input mt-1.5 max-w-40"
                value={draft.maxBufferLength}
                onChange={(event) => update("maxBufferLength", event.target.value)}
                aria-invalid={errors.maxBufferLength ? true : undefined}
                aria-describedby={
                  errors.maxBufferLength ? "cfg-max-buffer-error" : "cfg-max-buffer-help"
                }
              />
              <p id="cfg-max-buffer-help" className="mt-1.5 text-xs leading-relaxed text-muted">
                Entre 10 y 120 s. Cuánto vídeo intenta mantener HLS.js por delante.
              </p>
              {errors.maxBufferLength ? (
                <p id="cfg-max-buffer-error" className="field-error">
                  {errors.maxBufferLength}
                </p>
              ) : null}
            </div>

            <div>
              <label htmlFor="cfg-back-buffer" className="field-label">
                Búfer de retroceso (s)
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  id="cfg-back-buffer"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={300}
                  step={5}
                  className="field-input max-w-40"
                  value={draft.backBufferLength}
                  onChange={(event) => update("backBufferLength", event.target.value)}
                  disabled={draft.backBufferUnlimited}
                  aria-invalid={errors.backBufferLength ? true : undefined}
                  aria-describedby={errors.backBufferLength ? "cfg-back-buffer-error" : undefined}
                />
                <label
                  htmlFor="cfg-back-unlimited"
                  className="inline-flex items-center gap-2 text-sm text-ink"
                >
                  <input
                    id="cfg-back-unlimited"
                    type="checkbox"
                    checked={draft.backBufferUnlimited}
                    onChange={(event) => update("backBufferUnlimited", event.target.checked)}
                  />
                  Sin límite (`Infinity`)
                </label>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                `0` desactiva el búfer de retroceso; los valores distintos de cero empiezan en 5 s.
              </p>
              {errors.backBufferLength ? (
                <p id="cfg-back-buffer-error" className="field-error">
                  {errors.backBufferLength}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-4">
            <p className="field-group-label">Directo y motor</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-live-sync" className="field-label">
                  Latencia objetivo
                </label>
                <select
                  id="cfg-live-sync"
                  className="field-select mt-1.5"
                  value={draft.liveSyncDurationCount}
                  onChange={(event) => update("liveSyncDurationCount", event.target.value)}
                  aria-invalid={errors.liveSyncDurationCount ? true : undefined}
                >
                  {LIVE_SYNC_OPTIONS.map((value) => (
                    <option key={value} value={String(value)}>
                      {value} {value === 1 ? "segmento" : "segmentos"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cfg-live-max" className="field-label">
                  Latencia máxima
                </label>
                <select
                  id="cfg-live-max"
                  className="field-select mt-1.5"
                  value={draft.liveMaxLatencyDurationCount}
                  onChange={(event) => update("liveMaxLatencyDurationCount", event.target.value)}
                  aria-invalid={errors.liveMaxLatencyDurationCount ? true : undefined}
                  aria-describedby={
                    errors.liveMaxLatencyDurationCount ? "cfg-live-max-error" : undefined
                  }
                >
                  {LIVE_MAX_OPTIONS.map((value) => (
                    <option key={value} value={String(value)}>
                      {value} segmentos
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {errors.liveSyncDurationCount ? (
              <p className="field-error">{errors.liveSyncDurationCount}</p>
            ) : null}
            {errors.liveMaxLatencyDurationCount ? (
              <p id="cfg-live-max-error" className="field-error">
                {errors.liveMaxLatencyDurationCount}
              </p>
            ) : null}
            <p className="text-xs leading-relaxed text-muted">
              `liveSyncDurationCount` y `liveMaxLatencyDurationCount` solo afectan a fuentes en
              directo. El máximo debe superar al objetivo.
            </p>

            <div className="flex items-start gap-3">
              <input
                id="cfg-low-latency"
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                checked={draft.lowLatencyMode}
                onChange={(event) => update("lowLatencyMode", event.target.checked)}
              />
              <div>
                <label
                  htmlFor="cfg-low-latency"
                  className="block cursor-pointer text-sm font-semibold text-ink"
                >
                  Modo de baja latencia (LL-HLS)
                </label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Solo tiene efecto con playlists que incluyan partes LL-HLS; no acelera el directo
                  sintético.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <input
                id="cfg-worker"
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 accent-[var(--accent)]"
                checked={draft.enableWorker}
                onChange={(event) => update("enableWorker", event.target.checked)}
              />
              <div>
                <label
                  htmlFor="cfg-worker"
                  className="block cursor-pointer text-sm font-semibold text-ink"
                >
                  Usar Web Worker para el transmuxing
                </label>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  Usa `/vendor/hls.worker.js`, sincronizado con la versión instalada de HLS.js.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
          <button type="submit" className="btn btn-primary" disabled={!dirty && !hasErrors}>
            <SlidersIcon className="size-4" />
            {hasSource ? "Aplicar y recargar" : "Aplicar ajustes"}
          </button>
          <button
            type="button"
            className="btn btn-quiet"
            onClick={handleReset}
            disabled={isDefault && !dirty}
          >
            <RefreshIcon className="size-4" />
            Restablecer
          </button>
          <p className="ml-auto max-w-md text-xs leading-relaxed text-muted">
            Aplicar recrea el motor de HLS.js y conserva la posición en VOD o vuelve al directo.
          </p>
        </div>

        <div aria-live="polite" className="min-h-6">
          {hasErrors ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-danger">
              Revisa los campos marcados antes de aplicar.
            </p>
          ) : notice ? (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-success">
              <CheckIcon className="size-4" />
              {notice}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
