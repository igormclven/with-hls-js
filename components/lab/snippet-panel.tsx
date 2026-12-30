import { CodeBlock } from "@/components/ui/code-block";
import { buildIntegrationSnippet } from "@/lib/player/codegen";
import type { PlayerConfig } from "@/lib/player/types";

interface SnippetPanelProps {
  config: PlayerConfig;
  live: boolean;
}

export function SnippetPanel({ config, live }: SnippetPanelProps) {
  const code = buildIntegrationSnippet(config, { live });

  return (
    <section className="panel" aria-labelledby="codigo-title">
      <div className="panel-heading">
        <div>
          <p className="panel-kicker">Para llevar</p>
          <h2 id="codigo-title" className="panel-title">
            Código de integración
          </h2>
        </div>
        <span className="font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted">
          {live ? "Directo" : "VOD"}
        </span>
      </div>
      <div className="p-4 sm:p-5">
        <p className="mb-3 text-sm leading-relaxed text-muted">
          Fragmento generado con la configuración aplicada. Sustituye la URL por la de tu manifiesto
          y destruye siempre la instancia al desmontar o cambiar de fuente.
        </p>
        <CodeBlock code={code} label="integrar-hls.ts" compact />
      </div>
    </section>
  );
}
