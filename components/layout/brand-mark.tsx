import { BrandGlyph } from "@/components/icons";

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className = "" }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandGlyph className="brand-glyph size-9 shrink-0" />
      <span className="flex min-w-0 flex-col leading-none">
        <span className="font-display text-[1.02rem] font-bold tracking-tight text-ink">
          HLS Player Lab
        </span>
        {!compact ? (
          <span className="mt-1 hidden font-mono text-[0.6rem] uppercase tracking-[0.18em] text-muted sm:block">
            Next.js + HLS.js
          </span>
        ) : null}
      </span>
    </span>
  );
}
