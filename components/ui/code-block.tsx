import { CopyButton } from "@/components/ui/copy-button";

interface CodeBlockProps {
  code: string;
  label?: string;
  language?: string;
  compact?: boolean;
}

export function CodeBlock({ code, label, language = "tsx", compact = false }: CodeBlockProps) {
  return (
    <div className="code-window">
      <div className="code-window-bar">
        <span className="flex min-w-0 items-center gap-2">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2 rounded-full bg-[#ff6b35]/80" />
            <span className="size-2 rounded-full bg-[#ffc14d]/70" />
            <span className="size-2 rounded-full bg-[#7ce5b8]/60" />
          </span>
          <span className="truncate font-mono text-[0.68rem] uppercase tracking-[0.14em] text-[#93a8a3]">
            {label ?? language}
          </span>
        </span>
        <CopyButton text={code} />
      </div>
      <pre
        className={`code-pre ${compact ? "code-pre-compact" : ""}`}
        tabIndex={0}
        aria-label={label ?? "Fragmento de código"}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
