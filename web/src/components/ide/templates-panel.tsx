"use client";

import { ChevronRight, FileCode2, FileText, Folder, FolderOpen } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { AppLocale, CountryId } from "@/lib/countries";
import { useIde } from "@/store/ide";
import { renderTemplate, TEMPLATES, type TemplateCategory } from "@/templates/catalog";

const CATEGORIES: TemplateCategory[] = ["start", "latam", "contracts"];

/** Nombre de archivo que se muestra en el árbol y en la pestaña del editor. */
export function templateFileName(id: string, language: "rust" | "javascript") {
  return `${id}.${language === "rust" ? "rs" : "js"}`;
}

export function TemplatesPanel({ onPick, country }: { onPick: () => void; country: CountryId }) {
  const t = useTranslations("templates");
  const locale = useLocale() as AppLocale;
  const templateId = useIde((state) => state.templateId);
  const drafts = useIde((state) => state.drafts);
  const setTemplate = useIde((state) => state.setTemplate);
  const [closed, setClosed] = useState<Set<TemplateCategory>>(new Set());

  const toggle = (category: TemplateCategory) =>
    setClosed((current) => {
      const next = new Set(current);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });

  return (
    <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto py-1.5 text-[13px]">
      <p className="px-3 pb-2 text-xs text-muted">{t("hint")}</p>
      {CATEGORIES.map((category) => {
        const open = !closed.has(category);
        const FolderIcon = open ? FolderOpen : Folder;
        return (
          <section key={category}>
            <h3>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => toggle(category)}
                className="flex w-full items-center gap-1 px-2 py-1 text-left font-medium text-sand hover:bg-raised"
              >
                <ChevronRight aria-hidden className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${open ? "rotate-90" : ""}`} />
                <FolderIcon aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0 text-lilac" />
                <span className="truncate">{t(`categories.${category}`)}</span>
              </button>
            </h3>
            {open && (
              <ul>
                {TEMPLATES.filter((template) => template.category === category).map((template) => {
                  const view = renderTemplate(template, locale, country);
                  const active = templateId === template.id;
                  const isRust = template.language === "rust";
                  const Icon = isRust ? FileCode2 : FileText;
                  return (
                    <li key={template.id}>
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        title={view.description}
                        onClick={() => {
                          setTemplate(template.id);
                          onPick();
                        }}
                        className={`group flex w-full flex-col py-1 pl-8 pr-3 text-left transition-colors ${active ? "bg-gold/10 text-snow shadow-[inset_2px_0_0_var(--color-gold)]" : "text-snow/85 hover:bg-raised"}`}
                      >
                        <span className="flex w-full items-center gap-2">
                          <Icon aria-hidden strokeWidth={1.5} className={`h-4 w-4 shrink-0 ${isRust ? "text-[#f0a46a]" : "text-gold"}`} />
                          <span className={`min-w-0 flex-1 truncate ${active ? "text-gold" : ""}`}>{view.name}</span>
                          {drafts[template.id] !== undefined && (
                            <span aria-label={t("edited")} title={t("edited")} className="h-1.5 w-1.5 shrink-0 rounded-full bg-sand" />
                          )}
                        </span>
                        {active && <span className="mt-0.5 block pl-6 text-xs leading-snug text-muted">{view.description}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
