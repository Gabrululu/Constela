"use client";

import { Code2, FileCode, FolderTree, Home, PanelRight, Search, Send, Terminal, UserRound, type LucideIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ConstelaMark } from "@/components/brand";
import { LocaleSwitch } from "@/components/locale-switch";
import { Link } from "@/i18n/navigation";
import { COUNTRIES, defaultCountry, type AppLocale, type CountryId } from "@/lib/countries";
import { useIde, type SideView } from "@/store/ide";
import { getTemplate, TEMPLATES } from "@/templates/catalog";
import { AccountPanel } from "./account-panel";
import { ConsolePanel } from "./console-panel";
import { TemplatesPanel } from "./templates-panel";
import { PanelHeader, ResizeHandle } from "./ui";

const loading = () => <div className="h-full animate-pulse bg-surface" />;
const EditorTab = dynamic(() => import("./editor-tab").then((mod) => mod.EditorTab), { ssr: false, loading });
const TransactionsTab = dynamic(() => import("./transactions-tab").then((mod) => mod.TransactionsTab), { ssr: false, loading });
const ContractsTab = dynamic(() => import("./contracts-tab").then((mod) => mod.ContractsTab), { ssr: false, loading });
const ExplorerTab = dynamic(() => import("./explorer-tab").then((mod) => mod.ExplorerTab), { ssr: false, loading });

const VIEWS: Array<[SideView, LucideIcon]> = [
  ["files", FolderTree],
  ["contracts", FileCode],
  ["transactions", Send],
  ["explorer", Search],
];

/** En pantallas chicas se ve un panel a la vez y la barra de actividades pasa abajo. */
type MobilePanel = "side" | "code" | "account" | "console";

const SIDE = { min: 240, max: 640 };
const CONSOLE = { min: 96, max: 640 };
const clamp = (value: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, value));

function shortKey(key: string) {
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

export function IdeShell() {
  const t = useTranslations("ide");
  const locale = useLocale() as AppLocale;
  const view = useIde((state) => state.view);
  const sideOpen = useIde((state) => state.sideOpen);
  const accountOpen = useIde((state) => state.accountOpen);
  const consoleOpen = useIde((state) => state.consoleOpen);
  const sideWidth = useIde((state) => state.sideWidth);
  const consoleHeight = useIde((state) => state.consoleHeight);
  const toggleView = useIde((state) => state.toggleView);
  const showView = useIde((state) => state.showView);
  const setLayout = useIde((state) => state.setLayout);
  const country = useIde((state) => state.country);
  const setCountry = useIde((state) => state.setCountry);
  const wallet = useIde((state) => state.wallet);
  const templateId = useIde((state) => state.templateId);
  const [hydrated, setHydrated] = useState(false);
  const [mobile, setMobile] = useState<MobilePanel>("code");

  useEffect(() => {
    Promise.resolve(useIde.persist.rehydrate()).finally(() => {
      // Enlaces de la landing: /ide?plantilla=remittance abre esa plantilla. Va después de
      // recuperar el estado guardado para que no lo pise.
      const url = new URL(window.location.href);
      const requested = url.searchParams.get("plantilla");
      if (requested !== null) {
        if (getTemplate(requested)) {
          useIde.getState().setTemplate(requested);
          setMobile("code");
        }
        url.searchParams.delete("plantilla");
        window.history.replaceState(window.history.state, "", url);
      }
      setHydrated(true);
    });
  }, []);

  const activeCountry = country ?? defaultCountry(locale);
  const template = getTemplate(templateId) ?? TEMPLATES[0];
  const viewTitle = (id: SideView) => (id === "files" ? t("panels.templates") : t(`tabs.${id}`));

  const openOnMobile = (id: SideView) => {
    showView(id);
    setMobile("side");
  };

  const sideContent = (
    <>
      {view === "files" && <TemplatesPanel onPick={() => setMobile("code")} country={activeCountry} />}
      {view === "contracts" && <ContractsTab />}
      {view === "transactions" && <TransactionsTab />}
      {view === "explorer" && <ExplorerTab />}
    </>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink text-snow">
      {/* Barra superior */}
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-black px-3 sm:gap-3">
        <Link href="/" title={t("home")} className="flex items-center gap-2 font-serif text-[17px]">
          <ConstelaMark className="h-5 w-5 text-gold" />
          <span className="hidden sm:inline">Constela</span>
        </Link>

        <div className="flex items-center gap-0.5 rounded-md border border-line p-0.5 text-[11px] font-medium">
          <span className="flex items-center gap-1.5 rounded bg-teal/15 px-2 py-0.5 text-ok">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ok" />
            {t("network.testnet")}
          </span>
          <span title={t("network.mainnetSoon")} aria-disabled="true" className="hidden cursor-not-allowed px-2 py-0.5 text-muted/60 sm:inline">
            {t("network.mainnet")}
          </span>
        </div>

        <p className="hidden min-w-0 flex-1 truncate text-center text-xs text-muted md:block">
          <span className="text-muted/70">{viewTitle("files")} / </span>
          <span className="text-sand">{template.id}</span>
        </p>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          <label className="sr-only" htmlFor="country">{t("country")}</label>
          <select
            id="country"
            title={t("country")}
            value={activeCountry}
            onChange={(event) => setCountry(event.target.value as CountryId)}
            className="max-w-32 rounded-md border border-line bg-ink px-2 py-1 text-xs sm:max-w-36"
          >
            {COUNTRIES.map((item) => (
              <option key={item.id} value={item.id}>{item.name[locale]}</option>
            ))}
          </select>
          <LocaleSwitch />
          <button
            type="button"
            aria-pressed={accountOpen}
            title={t("toggleAccount")}
            aria-label={t("toggleAccount")}
            onClick={() => setLayout({ accountOpen: !accountOpen })}
            className={`hidden rounded-md p-1.5 transition-colors lg:block ${accountOpen ? "bg-raised text-gold" : "text-muted hover:text-snow"}`}
          >
            <PanelRight aria-hidden strokeWidth={1.5} className="h-4 w-4" />
          </button>
        </div>
      </header>

      {hydrated ? (
        <div className="flex min-h-0 flex-1">
          {/* Barra de actividades */}
          <nav aria-label={t("activity")} className="hidden w-20 shrink-0 flex-col items-stretch border-r border-line bg-black py-1 lg:flex">
            {VIEWS.map(([id, Icon]) => {
              const active = sideOpen && view === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  title={viewTitle(id)}
                  onClick={() => toggleView(id)}
                  className={`relative flex flex-col items-center gap-1 px-0.5 py-2 text-[10px] leading-none tracking-tight transition-colors ${active ? "text-gold" : "text-muted hover:text-snow"}`}
                >
                  {active && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-r bg-gold" />}
                  <Icon aria-hidden strokeWidth={1.5} className="h-5 w-5" />
                  <span className="max-w-full truncate">{viewTitle(id)}</span>
                </button>
              );
            })}
            <Link
              href="/"
              title={t("home")}
              className="mt-auto flex flex-col items-center gap-1 px-1 py-2 text-[10px] leading-none text-muted transition-colors hover:text-snow"
            >
              <Home aria-hidden strokeWidth={1.5} className="h-5 w-5" />
              {t("home")}
            </Link>
          </nav>

          {/* Panel lateral */}
          <aside
            style={{ "--side-w": `${sideWidth}px` } as React.CSSProperties}
            className={`${mobile === "side" ? "flex" : "hidden"} ${sideOpen ? "lg:flex" : "lg:hidden"} w-full min-w-0 shrink-0 flex-col bg-surface lg:w-[var(--side-w)] lg:border-r lg:border-line`}
          >
            <PanelHeader title={viewTitle(view)} />
            {sideContent}
          </aside>
          {sideOpen && (
            <ResizeHandle
              orientation="vertical"
              label={t("resizeSide")}
              onResize={(delta) => setLayout({ sideWidth: clamp(useIde.getState().sideWidth + delta, SIDE) })}
            />
          )}

          {/* Editor y consola */}
          <div className={`${mobile === "code" || mobile === "console" ? "flex" : "hidden lg:flex"} min-w-0 flex-1 flex-col`}>
            <main className={`${mobile === "code" ? "flex" : "hidden lg:flex"} min-h-0 flex-1 flex-col`}>
              <EditorTab country={activeCountry} onRan={() => setMobile("console")} onDeploy={() => setMobile("side")} />
            </main>
            {consoleOpen && (
              <ResizeHandle
                orientation="horizontal"
                label={t("resizeConsole")}
                onResize={(delta) => setLayout({ consoleHeight: clamp(useIde.getState().consoleHeight - delta, CONSOLE) })}
              />
            )}
            <section
              style={{ "--console-h": `${consoleHeight}px` } as React.CSSProperties}
              className={`${mobile === "console" ? "flex flex-1" : "hidden lg:flex"} min-h-0 shrink-0 flex-col border-t border-line ${consoleOpen ? "lg:h-[var(--console-h)] lg:flex-none" : "lg:h-8 lg:flex-none"}`}
            >
              <ConsolePanel open={consoleOpen || mobile === "console"} onToggle={() => setLayout({ consoleOpen: !consoleOpen })} />
            </section>
          </div>

          {/* Cuenta */}
          <aside
            className={`${mobile === "account" ? "flex" : "hidden"} ${accountOpen ? "lg:flex" : "lg:hidden"} w-full shrink-0 flex-col bg-surface lg:w-72 lg:border-l lg:border-line`}
          >
            <PanelHeader title={t("panels.account")} />
            <AccountPanel />
          </aside>
        </div>
      ) : (
        <div className="flex-1 animate-pulse bg-surface" />
      )}

      {/* Barra de estado */}
      <footer className="hidden h-6 shrink-0 items-center gap-4 border-t border-line bg-black px-3 text-[11px] text-muted lg:flex">
        <span className="flex items-center gap-1.5 text-ok">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ok" />
          {t("network.testnet")}
        </span>
        <button
          type="button"
          onClick={() => setLayout({ accountOpen: true })}
          className="flex items-center gap-1.5 transition-colors hover:text-snow"
        >
          <UserRound aria-hidden strokeWidth={1.5} className="h-3.5 w-3.5" />
          {wallet ? (
            <span className="font-mono">{shortKey(wallet.publicKey)}</span>
          ) : (
            t("status.noAccount")
          )}
        </button>
        <span className="ml-auto">{template.language === "rust" ? t("status.rust") : t("status.javascript")}</span>
        <span>{COUNTRIES.find((item) => item.id === activeCountry)?.name[locale]}</span>
        <span className="text-muted/70">{t("network.mainnetSoon")}</span>
      </footer>

      {/* Navegación en pantallas chicas */}
      <nav className="flex shrink-0 border-t border-line bg-black lg:hidden" aria-label={t("activity")}>
        {VIEWS.map(([id, Icon]) => (
          <MobileButton key={id} icon={Icon} label={id === "transactions" ? t("tabs.transactionsShort") : viewTitle(id)} title={viewTitle(id)} active={mobile === "side" && view === id} onClick={() => openOnMobile(id)} />
        ))}
        <MobileButton icon={Code2} label={t("panels.code")} active={mobile === "code"} onClick={() => setMobile("code")} />
        <MobileButton icon={UserRound} label={t("panels.account")} active={mobile === "account"} onClick={() => setMobile("account")} />
        <MobileButton icon={Terminal} label={t("panels.console")} active={mobile === "console"} onClick={() => setMobile("console")} />
      </nav>
    </div>
  );
}

function MobileButton({ icon: Icon, label, title, active, onClick }: { icon: LucideIcon; label: string; title?: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-current={active ? "page" : undefined}
      aria-label={title}
      title={title}
      onClick={onClick}
      className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2 text-[10px] tracking-tight ${active ? "text-gold" : "text-muted"}`}
    >
      <Icon aria-hidden strokeWidth={1.5} className="h-5 w-5" />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
