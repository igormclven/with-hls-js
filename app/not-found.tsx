import Link from "next/link";

import { ArrowRightIcon, PlayIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface p-8 shadow-soft sm:p-12">
        <div
          className="control-grid pointer-events-none absolute inset-0 opacity-60"
          aria-hidden="true"
        />
        <div className="relative">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-accent">
            Error 404 · Señal perdida
          </p>
          <p className="mt-5 font-display text-7xl font-bold leading-none tracking-[-0.06em] text-ink sm:text-8xl">
            404
          </p>
          <h1 className="mt-5 font-display text-2xl font-bold tracking-[-0.02em] text-ink sm:text-3xl">
            Este canal no existe
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
            La ruta que buscas no está en la parrilla. Vuelve al inicio o entra al laboratorio para
            cargar una señal.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link href="/laboratorio" className="btn btn-primary">
              <PlayIcon className="size-4" />
              Abrir el laboratorio
            </Link>
            <Link href="/" className="btn btn-secondary">
              Volver al inicio
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
