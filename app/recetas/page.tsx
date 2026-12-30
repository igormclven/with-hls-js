import type { Route } from "next";
import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";
import { CodeBlock } from "@/components/ui/code-block";
import { RECIPES } from "@/lib/content/recipes";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Recetas",
  description:
    "Ocho patrones reutilizables para integrar HLS.js con React y Next.js: carga segura, ABR, pistas, errores, directo, seguridad, fallback nativo y telemetría.",
  path: "/recetas",
});

export default function RecetasPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <header className="max-w-3xl">
        <p className="eyebrow">Patrones de integración</p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-ink sm:text-5xl">
          Recetas HLS.js
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Ocho piezas pequeñas y comentadas que resuelven los problemas concretos de integrar HLS.js
          en una aplicación React 19 con Next.js. Cada una explica el problema, la estrategia y lo
          que conviene vigilar.
        </p>
      </header>

      <nav
        aria-label="Índice de recetas"
        className="mt-8 rounded-xl border border-line bg-surface p-4 sm:p-5"
      >
        <p className="font-mono text-[0.64rem] uppercase tracking-[0.14em] text-muted">
          En esta página
        </p>
        <ul className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {RECIPES.map((recipe) => (
            <li key={recipe.slug}>
              <a href={`#${recipe.slug}`} className="text-link text-sm">
                <span className="mr-2 font-mono text-xs text-muted">{recipe.order}</span>
                {recipe.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-10 space-y-8">
        {RECIPES.map((recipe) => (
          <article
            key={recipe.slug}
            id={recipe.slug}
            className="panel guide-section overflow-hidden"
          >
            <div className="panel-heading">
              <div className="min-w-0">
                <p className="panel-kicker">
                  Receta {recipe.order} · {recipe.tags.join(" / ")}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
                  {recipe.title}
                </h2>
              </div>
              <span
                className="hidden font-mono text-3xl font-bold text-muted sm:block"
                aria-hidden="true"
              >
                {recipe.order}
              </span>
            </div>

            <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10">
              <div className="min-w-0">
                <p className="text-base font-semibold leading-relaxed text-ink">{recipe.summary}</p>
                <div className="mt-5 space-y-4 text-sm leading-relaxed text-ink-soft">
                  <div>
                    <h3 className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-accent">
                      El problema
                    </h3>
                    <p className="mt-1.5">{recipe.problem}</p>
                  </div>
                  <div>
                    <h3 className="font-mono text-[0.64rem] font-semibold uppercase tracking-[0.14em] text-accent">
                      La estrategia
                    </h3>
                    <p className="mt-1.5">{recipe.solution}</p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2 border-t border-line pt-4">
                  {recipe.notes.map((note) => (
                    <li key={note} className="flex gap-2.5 text-xs leading-relaxed text-muted">
                      <span
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>

                {recipe.labHref ? (
                  <Link href={recipe.labHref as Route} className="btn btn-secondary mt-6">
                    {recipe.labLabel ?? "Probar en el laboratorio"}
                    <ArrowRightIcon className="size-4" />
                  </Link>
                ) : null}
              </div>

              <div className="min-w-0">
                <CodeBlock code={recipe.code} label={`receta-${recipe.order}.tsx`} />
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
