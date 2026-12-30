"use client";

import { useId, useState, type FormEvent } from "react";

import { ArrowRightIcon, CheckIcon } from "@/components/icons";
import { EXTERNAL_SOURCES, LOCAL_SOURCES } from "@/lib/player/sources";
import type { MediaSourceInfo } from "@/lib/player/types";
import { sourceTitleFromUrl, validateStreamUrl } from "@/lib/player/url";

interface SourcePickerProps {
  selectedSource: MediaSourceInfo | null;
  loadedSourceId: string | null;
  onSelectCatalog: (source: MediaSourceInfo) => void;
  onLoadCustom: (source: MediaSourceInfo) => void;
}

interface SourceRadioProps {
  source: MediaSourceInfo;
  checked: boolean;
  loaded: boolean;
  onChange: () => void;
}

function SourceRadio({ source, checked, loaded, onChange }: SourceRadioProps) {
  return (
    <label className={`source-card ${checked ? "source-card-checked" : ""}`}>
      <input
        type="radio"
        name="lab-source"
        className="sr-only"
        checked={checked}
        onChange={onChange}
      />
      <span className="flex items-start justify-between gap-2">
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-accent">
          {source.badge}
        </span>
        {loaded ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-success">
            <CheckIcon className="size-3" />
            En reproductor
          </span>
        ) : null}
      </span>
      <span className="mt-2 block font-display text-[0.98rem] font-bold leading-snug text-ink">
        {source.title}
      </span>
      <span className="mt-1 block text-xs leading-relaxed text-muted">{source.description}</span>
      <span className="mt-2.5 flex flex-wrap gap-1.5">
        {source.details.map((detail) => (
          <span key={detail} className="mini-chip">
            {detail}
          </span>
        ))}
      </span>
    </label>
  );
}

export function SourcePicker({
  selectedSource,
  loadedSourceId,
  onSelectCatalog,
  onLoadCustom,
}: SourcePickerProps) {
  const inputId = useId();
  const helpId = useId();
  const errorId = useId();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const customSelected = selectedSource?.origin === "custom";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pageProtocol = typeof window === "undefined" ? "https:" : window.location.protocol;
    const result = validateStreamUrl(url, pageProtocol);
    if (!result.ok) {
      setError(result.error);
      setWarning(null);
      return;
    }

    setError(null);
    setWarning(result.warning);

    const customSource: MediaSourceInfo = {
      id: "custom-url",
      title: sourceTitleFromUrl(result.url),
      description: "Manifiesto HLS introducido manualmente. La URL solo vive en esta pestaña.",
      url: result.url,
      kind: "vod",
      origin: "custom",
      badge: "URL propia",
      details: ["Sesión única", "Sin proxy"],
    };
    onLoadCustom(customSource);
  }

  return (
    <section className="panel" aria-labelledby="fuentes-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Entrada de señal</p>
          <h2 id="fuentes-title" className="panel-title">
            Fuentes
          </h2>
        </div>
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
          {loadedSourceId ? "1 activa" : "En espera"}
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <fieldset>
          <legend className="sr-only">Señales locales</legend>
          <p className="field-group-label">Locales · sin terceros</p>
          <div className="mt-2 space-y-2">
            {LOCAL_SOURCES.map((source) => (
              <SourceRadio
                key={source.id}
                source={source}
                checked={selectedSource?.id === source.id}
                loaded={loadedSourceId === source.id}
                onChange={() => onSelectCatalog(source)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="sr-only">Señales públicas de terceros</legend>
          <p className="field-group-label">Públicas · se cargan solo si las eliges</p>
          <div className="mt-2 space-y-2">
            {EXTERNAL_SOURCES.map((source) => (
              <SourceRadio
                key={source.id}
                source={source}
                checked={selectedSource?.id === source.id}
                loaded={loadedSourceId === source.id}
                onChange={() => onSelectCatalog(source)}
              />
            ))}
          </div>
        </fieldset>

        <form className="mt-6 border-t border-line pt-5" onSubmit={handleSubmit} noValidate>
          <p className="field-group-label">URL propia de manifiesto</p>
          <label htmlFor={inputId} className="mt-2 block text-sm font-semibold text-ink">
            URL del manifiesto .m3u8
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id={inputId}
              name="manifest-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://cdn.ejemplo.com/master.m3u8"
              className="field-input min-w-0 flex-1"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                if (error) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${helpId} ${errorId}` : helpId}
            />
            <button type="submit" className="btn btn-secondary shrink-0">
              Cargar URL
              <ArrowRightIcon className="size-4" />
            </button>
          </div>
          <p id={helpId} className="mt-2 text-xs leading-relaxed text-muted">
            Solo http(s), sin credenciales embebidas. La URL no se guarda ni se envía a nuestro
            servidor; tu navegador la pide directamente al CDN, que debe permitir CORS.
          </p>
          {error ? (
            <p id={errorId} role="alert" className="field-error">
              {error}
            </p>
          ) : null}
          {warning && !error ? <output className="field-warning block">{warning}</output> : null}
          {customSelected && !error ? (
            <output className="mt-2 block text-xs font-semibold text-success">
              URL personalizada cargada en el reproductor.
            </output>
          ) : null}
        </form>
      </div>
    </section>
  );
}
