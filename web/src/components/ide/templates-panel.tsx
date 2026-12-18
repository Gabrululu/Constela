"use client";

import { ChevronRight, FileCode2, FileText, Folder, FolderOpen, Plus } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import type { AppLocale, CountryId } from "@/lib/countries";
import { useIde } from "@/store/ide";
import { renderTemplate, TEMPLATES, type TemplateCategory } from "@/templates/catalog";

const CATEGORIES: TemplateCategory[] = ["start", "latam", "contracts"];
/** Contrato en blanco que se abre con "Nuevo contrato". */
export const OWN_CONTRACT = "my-contract";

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
      <OwnContract
        active={templateId === OWN_CONTRACT}
        edited={drafts[OWN_CONTRACT] !== undefined}
        onOpen={() => {
          setTemplate(OWN_CONTRACT);
          onPick();
        }}
      />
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

/**
 * Acceso al contrato propio. Sin cambios ofrece empezar uno nuevo; con cambios lo muestra
 * como "Mi contrato" para volver a él.
 */
function OwnContract({ active, edited, onOpen }: { active: boolean; edited: boolean; onOpen: () => void }) {
  const t = useTranslations("templates");
  const locale = useLocale() as AppLocale;
  const own = TEMPLATES.find((template) => template.id === OWN_CONTRACT);
  if (!own) return null;
  const name = own.copy[locale].name;

  if (!edited) {
    return (
      <div className="px-3 pb-3 pt-1.5">
        <button
          type="button"
          onClick={onOpen}
          aria-current={active ? "true" : undefined}
          className={`flex w-full items-center justify-center gap-2 rounded-md border border-dashed px-3 py-2 font-medium transition-colors ${active ? "border-gold text-gold" : "border-line text-sand hover:border-gold hover:text-snow"}`}
        >
          <Plus aria-hidden strokeWidth={1.75} className="h-4 w-4" />
          {t("newContract")}
        </button>
        <p className="mt-1.5 text-center text-xs text-muted">{t("newContractHint")}</p>
      </div>
    );
  }

  return (
    <div className="pb-2">
      <h3 className="px-3 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{t("own")}</h3>
      <button
        type="button"
        aria-current={active ? "true" : undefined}
        onClick={onOpen}
        className={`flex w-full items-center gap-2 py-1 pl-4 pr-3 text-left transition-colors ${active ? "bg-gold/10 text-gold shadow-[inset_2px_0_0_var(--color-gold)]" : "text-snow/85 hover:bg-raised"}`}
      >
        <FileCode2 aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0 text-[#f0a46a]" />
        <span className="min-w-0 flex-1 truncate">{name}</span>
        <span aria-label={t("edited")} title={t("edited")} className="h-1.5 w-1.5 shrink-0 rounded-full bg-sand" />
      </button>
    </div>
  );
}
