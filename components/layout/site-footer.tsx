import Link from "next/link";

import { ArrowUpRightIcon } from "@/components/icons";
import { BrandMark } from "@/components/layout/brand-mark";
import { NAV_LINKS } from "@/lib/site";

const RESOURCE_LINKS = [
  { href: "https://github.com/video-dev/hls.js", label: "HLS.js en GitHub" },
  {
    href: "https://github.com/video-dev/hls.js/blob/v1.7.5/docs/API.md",
    label: "API de HLS.js 1.7.5",
  },
  {
    href: "https://developer.apple.com/documentation/http-live-streaming",
    label: "HTTP Live Streaming (Apple)",
  },
  {
    href: "https://developer.mozilla.org/es/docs/Web/API/Media_Source_Extensions_API",
    label: "MSE en MDN",
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.5fr_1fr_1fr] md:py-16">
        <div className="max-w-md">
          <BrandMark />
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Un laboratorio abierto para entender cómo se reproduce HLS en la web: calidad
            adaptativa, pistas, directo, errores y telemetría real en tu navegador.
          </p>
          <p className="mt-5 font-mono text-[0.68rem] uppercase tracking-[0.15em] text-muted">
            Demo educativa · sin cookies ni analítica
          </p>
        </div>

        <nav aria-label="Secciones del sitio">
          <h2 className="footer-title">Explorar</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="footer-link">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="footer-title">Referencias</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {RESOURCE_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  className="footer-link inline-flex items-start gap-1"
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{link.label}</span>
                  <ArrowUpRightIcon className="mt-0.5 size-3.5 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-5 font-mono text-[0.68rem] uppercase tracking-[0.13em] text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>HLS Player Lab · Next.js 16 · React 19 · HLS.js 1.7.5</span>
          <span>Construido para aprender · 2026</span>
        </div>
      </div>
    </footer>
  );
}
