"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

export const inputClass =
  "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-snow placeholder:text-muted/70 focus:border-gold focus:outline-none";

type Variant = "primary" | "secondary" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-gold text-ink hover:brightness-105 disabled:bg-raised disabled:text-muted",
  secondary: "border border-line text-snow hover:border-snow disabled:text-muted disabled:hover:border-line",
  ghost: "text-muted hover:text-snow disabled:opacity-50",
};

export function Button({ variant = "secondary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
    />
  );
}

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-medium">{label}</label>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input autoComplete="off" spellCheck={false} {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const t = useTranslations("common");
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      className="!px-1.5 !py-1"
      aria-label={label ?? t("copy")}
      title={copied ? t("copied") : t("copy")}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? <Check aria-hidden className="h-4 w-4 text-ok" /> : <Copy aria-hidden className="h-4 w-4" />}
    </Button>
  );
}

/** Cabecera compacta de un panel, como en un IDE: título en versalitas y acciones a la derecha. */
export function PanelHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-line px-3">
      <h2 className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{title}</h2>
      {children && <div className="flex items-center">{children}</div>}
    </div>
  );
}

/**
 * Borde que se arrastra para cambiar el tamaño de un panel. Informa cuánto se movió desde el aviso anterior;
 * con el teclado, las flechas lo mueven de 16 en 16 píxeles.
 */
export function ResizeHandle({
  orientation,
  label,
  onResize,
  onResizeEnd,
}: {
  orientation: "vertical" | "horizontal";
  label: string;
  onResize: (delta: number) => void;
  onResizeEnd?: () => void;
}) {
  const vertical = orientation === "vertical";
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      tabIndex={0}
      onPointerDown={(event) => {
        event.preventDefault();
        let last = vertical ? event.clientX : event.clientY;
        const target = event.currentTarget;
        target.setPointerCapture(event.pointerId);
        const move = (next: PointerEvent) => {
          const position = vertical ? next.clientX : next.clientY;
          onResize(position - last);
          last = position;
        };
        const up = () => {
          target.removeEventListener("pointermove", move);
          target.removeEventListener("pointerup", up);
          onResizeEnd?.();
        };
        target.addEventListener("pointermove", move);
        target.addEventListener("pointerup", up);
      }}
      onKeyDown={(event) => {
        const step = { ArrowLeft: -16, ArrowRight: 16, ArrowUp: -16, ArrowDown: 16 }[event.key];
        if (step === undefined) return;
        event.preventDefault();
        onResize(step);
        onResizeEnd?.();
      }}
      className={`group relative z-10 hidden shrink-0 lg:block ${vertical ? "-mx-[3px] w-[7px] cursor-col-resize" : "-my-[3px] h-[7px] cursor-row-resize"}`}
    >
      <span
        aria-hidden
        className={`absolute bg-transparent transition-colors group-hover:bg-gold/60 group-focus-visible:bg-gold group-active:bg-gold ${vertical ? "inset-y-0 left-[3px] w-px" : "inset-x-0 top-[3px] h-px"}`}
      />
    </div>
  );
}
