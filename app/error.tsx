"use client";

import Link from "next/link";

import { RefreshIcon } from "@/components/icons";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-surface p-8 shadow-soft sm:p-12">
        <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-danger">
          Interferencias
        </p>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.025em] text-ink sm:text-4xl">
          Algo ha interrumpido la señal
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
          La página no ha podido terminar de cargarse. Puedes intentarlo de nuevo; si el problema
          continúa, vuelve al inicio.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button type="button" className="btn btn-primary" onClick={reset}>
            <RefreshIcon className="size-4" />
            Reintentar
          </button>
          <Link href="/" className="btn btn-secondary">
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
