"use client";

import { ChevronDown, ChevronUp, Terminal, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, type ReactNode } from "react";
import { useIde, type LogLevel } from "@/store/ide";
import { Button } from "./ui";

const COLORS: Record<LogLevel, string> = {
  info: "text-snow",
  success: "text-ok",
  warning: "text-gold",
  error: "text-danger",
  system: "text-muted",
  hint: "text-lilac",
};

const URL_PATTERN = /(https:\/\/[^\s"]+)/g;

function withLinks(message: string): ReactNode[] {
  return message.split(URL_PATTERN).map((part, index) =>
    part.startsWith("https://") ? (
      <a key={index} href={part} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:text-gold">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

export function ConsolePanel({ open = true, onToggle }: { open?: boolean; onToggle?: () => void }) {
  const t = useTranslations("console");
  const logs = useIde((state) => state.logs);
  const clearLogs = useIde((state) => state.clearLogs);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end" });
  }, [logs, open]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-black">
      <div className="flex h-8 shrink-0 items-stretch justify-between border-b border-line pl-1 pr-1">
        <button
          type="button"
          onClick={onToggle}
          disabled={!onToggle}
          className={`flex items-center gap-2 border-t-2 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] ${open ? "border-gold text-snow" : "border-transparent text-muted hover:text-snow"}`}
        >
          <Terminal aria-hidden strokeWidth={1.5} className="h-3.5 w-3.5" />
          {t("title")}
          {logs.length > 0 && <span className="rounded-full bg-raised px-1.5 font-mono text-[10px] font-normal text-muted">{logs.length}</span>}
        </button>
        <div className="flex items-center">
          {open && (
            <Button variant="ghost" className="!px-1.5 !py-1" onClick={clearLogs} aria-label={t("clear")} title={t("clear")}>
              <Trash2 aria-hidden strokeWidth={1.5} className="h-4 w-4" />
            </Button>
          )}
          {onToggle && (
            <Button
              variant="ghost"
              className="!px-1.5 !py-1"
              onClick={onToggle}
              aria-label={open ? t("collapse") : t("expand")}
              title={open ? t("collapse") : t("expand")}
            >
              {open ? <ChevronDown aria-hidden className="h-4 w-4" /> : <ChevronUp aria-hidden className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </div>
      {open && (
        <div role="log" aria-live="polite" className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 py-2 font-mono text-[13px] leading-relaxed">
          {logs.length === 0 && <p className="text-muted">{t("empty")}</p>}
          {logs.map((entry) => (
            <div key={entry.id} className="flex gap-3">
              <span className="hidden shrink-0 text-muted/70 sm:block">{entry.time}</span>
              <span className={`min-w-0 whitespace-pre-wrap break-words ${COLORS[entry.level]}`}>{withLinks(entry.message)}</span>
            </div>
          ))}
          <div ref={end} />
        </div>
      )}
    </div>
  );
}
