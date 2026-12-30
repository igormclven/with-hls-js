import Link from "next/link";

import { DemoPlayerCard } from "@/components/home/demo-player-card";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookIcon,
  CaptionsIcon,
  LayersIcon,
  PulseIcon,
  RadioIcon,
  SlidersIcon,
} from "@/components/icons";
import { CodeBlock } from "@/components/ui/code-block";
import { SectionHeading } from "@/components/ui/section-heading";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "HLS Player Lab · Streaming adaptativo con HLS.js",
  path: "/",
  absoluteTitle: true,
});

const QUICKSTART_CODE = `"use client";

import { useEffect, useRef } from "react";

export function HlsPlayer({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let hls: import("hls.js").default | null = null;
    let cancelled = false;

    void import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !Hls.isSupported()) return;
      hls = new Hls({ workerPath: "/vendor/hls.worker.js" });
      hls.loadSource(src);
      hls.attachMedia(videoRef.current!);
    });

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [src]);

  return <video ref={videoRef} controls playsInline preload="none" />;
}`;

const FEATURES = [
  {
    number: "01",
    icon: LayersIcon,
    title: "Calidad y ABR",
    text: "Observa la escalera de niveles, deja que HLS.js elija o fija una resolución y comprueba cuándo entra en vigor.",
  },
  {
    number: "02",
    icon: CaptionsIcon,
    title: "Audio y subtítulos",
    text: "Cambia pistas alternas y activa subtítulos WebVTT o TTML sin salir del reproductor.",
  },
  {
    number: "03",
    icon: RadioIcon,
    title: "Directo con DVR",
    text: "Una señal sintética con ventana deslizante para entender latencia, borde en vivo y retroceso.",
  },
  {
    number: "04",
    icon: PulseIcon,
    title: "Errores y telemetría",
    text: "Búfer, banda estimada, frames descartados, consola de eventos y recuperación controlada de fallos.",
  },
];

const ROUTES = [
  {
    href: "/laboratorio",
    label: "Laboratorio",
    icon: SlidersIcon,
    title: "Toca la señal",
    text: "Reproductor, fuentes, URL propia, ajustes de HLS.js, telemetría y consola en una sola pantalla.",
    cta: "Abrir laboratorio",
  },
  {
    href: "/recetas",
    label: "Recetas",
    icon: CaptionsIcon,
    title: "Ocho patrones listos",
    text: "Fragmentos comentados para carga SSR-segura, ABR, pistas, errores, DVR, seguridad y métricas.",
    cta: "Ver recetas",
  },
  {
    href: "/guia",
    label: "Guía",
    icon: BookIcon,
    title: "Entiende el porqué",
    text: "HLS, MSE, CORS, ciclo de vida, matriz de navegadores, DRM y una checklist para producción.",
    cta: "Leer la guía",
  },
] as const;

const PIPELINE = [
  {
    step: "01",
    title: "Manifiesto",
    text: "Playlist maestra .m3u8 con variantes, audio y subtítulos.",
  },
  {
    step: "02",
    title: "HLS.js + Worker",
    text: "Descarga playlists y segmentos; transmuxa TS a fMP4.",
  },
  {
    step: "03",
    title: "MSE / MMS",
    text: "Media Source Extensions recibe los datos en el navegador.",
  },
  { step: "04", title: "<video>", text: "El elemento nativo decodifica y reproduce el resultado." },
];

export default function HomePage() {
  return (
    <>
      <section className="control-grid relative overflow-hidden border-b border-line">
        <div className="container-page grid gap-12 py-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:py-20">
          <div className="min-w-0">
            <p className="eyebrow">Streaming adaptativo · HLS.js 1.7.5</p>
            <h1 className="hero-title mt-5">
              Tu stream,
              <br />
              <em>bajo control.</em>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
              Un laboratorio práctico para ver cómo HLS.js convierte un manifiesto en vídeo: calidad
              adaptativa, pistas de audio, subtítulos, directo y diagnóstico en tiempo real. Todo
              ocurre en tu navegador.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/laboratorio" className="btn btn-primary btn-large">
                Abrir el laboratorio
                <ArrowRightIcon className="size-4" />
              </Link>
              <Link href="/guia" className="btn btn-secondary btn-large">
                Leer la guía
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[0.68rem] uppercase tracking-[0.12em] text-muted">
              <li>Señal local incluida</li>
              <li aria-hidden="true">·</li>
              <li>Código en cada receta</li>
              <li aria-hidden="true">·</li>
              <li>Sin cookies ni analítica</li>
            </ul>
          </div>

          <div className="min-w-0">
            <DemoPlayerCard />
          </div>
        </div>
      </section>

      <section aria-label="Datos del stack" className="ticker-strip">
        <div className="ticker-cell">
          <span className="ticker-value">HLS.js 1.7.5</span>
          <span className="ticker-label">Cliente HLS en el navegador</span>
        </div>
        <div className="ticker-cell">
          <span className="ticker-value">Next.js 16.5</span>
          <span className="ticker-label">App Router + Turbopack</span>
        </div>
        <div className="ticker-cell">
          <span className="ticker-value">React 19.3</span>
          <span className="ticker-label">TypeScript 7.1 estricto</span>
        </div>
        <div className="ticker-cell">
          <span className="ticker-value">0 peticiones</span>
          <span className="ticker-label">a terceros al cargar la página</span>
        </div>
      </section>

      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Qué puedes hacer"
          title="Un reproductor, muchas preguntas resueltas"
          description="Cada control del laboratorio existe para hacer visible una parte del protocolo o del motor que normalmente queda oculta."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.number} className="feature-card">
                <div className="flex items-start justify-between gap-4">
                  <span className="icon-tile">
                    <Icon className="size-5" />
                  </span>
                  <span className="font-mono text-[0.68rem] tracking-[0.14em] text-muted">
                    {feature.number}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold tracking-[-0.015em] text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{feature.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-line bg-surface-2/70">
        <div className="container-page grid gap-12 py-16 sm:py-24 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <SectionHeading
              eyebrow="Arquitectura"
              title="Del manifiesto al píxel"
              description="HLS no es un vídeo que se descarga de golpe: es una receta de segmentos. HLS.js pide la receta, descarga los trozos y los entrega al navegador mediante MSE."
            />
            <div className="pipeline mt-8">
              {PIPELINE.map((node) => (
                <div key={node.step} className="pipeline-node">
                  <span className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-accent">
                    {node.step}
                  </span>
                  <p className="mt-1.5 font-display text-sm font-bold text-ink">{node.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{node.text}</p>
                </div>
              ))}
            </div>
            <Link
              href="/guia#arquitectura"
              className="text-link mt-7 inline-flex items-center gap-1.5 text-sm font-semibold"
            >
              Ver el recorrido completo
              <ArrowUpRightIcon className="size-4" />
            </Link>
          </div>
          <div className="min-w-0">
            <CodeBlock code={QUICKSTART_CODE} label="Integración mínima · React 19" />
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-24">
        <SectionHeading
          eyebrow="Rutas del laboratorio"
          title="Elige por dónde entrar"
          description="Puedes empezar tocando controles, copiando un patrón concreto o leyendo la explicación técnica de principio a fin."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {ROUTES.map((route) => {
            const Icon = route.icon;
            return (
              <Link key={route.href} href={route.href} className="feature-card group flex flex-col">
                <div className="flex items-center justify-between gap-3">
                  <span className="icon-tile">
                    <Icon className="size-5" />
                  </span>
                  <span className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-muted">
                    {route.label}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold tracking-[-0.02em] text-ink">
                  {route.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{route.text}</p>
                <span className="text-link mt-5 inline-flex items-center gap-1.5 text-sm font-semibold">
                  {route.cta}
                  <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="container-page pb-16 sm:pb-24">
        <div className="control-grid relative overflow-hidden rounded-2xl border border-[#234042] bg-[#071011] px-6 py-10 text-[#f0f4ee] sm:px-10 sm:py-14">
          <div className="max-w-2xl">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-[#ff9b70]">
              Sin instalar nada · sin claves
            </p>
            <h2 className="mt-4 font-display text-3xl font-bold leading-tight tracking-[-0.03em] sm:text-4xl">
              ¿Listo para tocar la señal?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#b8c8c4] sm:text-base">
              El laboratorio arranca con una señal de prueba propia de 32 segundos. Si quieres ir
              más allá, carga un manifiesto público o pega la URL de tu propio stream.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/laboratorio" className="btn btn-primary btn-large">
                Entrar al laboratorio
                <ArrowRightIcon className="size-4" />
              </Link>
              <Link
                href="/recetas"
                className="btn btn-large border-[#365558] bg-transparent text-[#f0f4ee] hover:bg-[#102224]"
              >
                Ver las 8 recetas
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
