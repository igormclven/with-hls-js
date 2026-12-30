import { Suspense } from "react";

import { LabWorkspace } from "@/components/lab/lab-workspace";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Laboratorio",
  description:
    "Reproductor HLS completo en el navegador: elige fuente, calidad, audio y subtítulos, prueba el directo sintético, ajusta HLS.js y observa la telemetría.",
  path: "/laboratorio",
});

function LabFallback() {
  return (
    <output className="panel block p-8 text-center" aria-live="polite">
      <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
        Preparando el laboratorio…
      </span>
    </output>
  );
}

export default function LaboratorioPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow">Monitor de señales</p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">
          Laboratorio HLS
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Un reproductor real con HLS.js 1.7.5. Carga una señal, cambia de calidad o de pista,
          observa cómo responde la telemetría y fuerza errores para ver cómo se recupera. Nada se
          descarga hasta que tú lo pides.
        </p>
      </header>

      <div className="mt-8">
        <Suspense fallback={<LabFallback />}>
          <LabWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
