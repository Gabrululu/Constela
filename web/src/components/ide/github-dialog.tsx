"use client";

import { Check, Copy, ExternalLink, FolderDown, LogOut, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AppLocale } from "@/lib/countries";
import { gistFiles, projectZip, type ProjectInput } from "@/lib/project";
import { Button } from "./ui";

type Session = { configured: boolean; login: string | null };

/** Logo de GitHub (marca de GitHub, usada para identificar el inicio de sesión con su servicio). */
export function GithubMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

function CopyLine({ text }: { text: string }) {
  const t = useTranslations("common");
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-black px-2 py-1">
      <code className="min-w-0 flex-1 truncate font-mono text-xs text-sand">{text}</code>
      <button
        type="button"
        aria-label={t("copy")}
        title={copied ? t("copied") : t("copy")}
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="text-muted hover:text-snow"
      >
        {copied ? <Check aria-hidden className="h-3.5 w-3.5 text-ok" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

export function GithubDialog({ open, onClose, project }: { open: boolean; onClose: () => void; project: Omit<ProjectInput, "locale"> }) {
  const t = useTranslations("github");
  const locale = useLocale() as AppLocale;
  const dialog = useRef<HTMLDialogElement>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isPublic, setIsPublic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gistUrl, setGistUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const input: ProjectInput = { ...project, locale };

  const loadSession = useCallback(async () => {
    try {
      const response = await fetch("/api/github/session", { cache: "no-store" });
      setSession(response.ok ? ((await response.json()) as Session) : { configured: false, login: null });
    } catch {
      setSession({ configured: false, login: null });
    }
  }, []);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      setGistUrl(null);
      setError(null);
      loadSession();
    } else if (!open && node.open) {
      node.close();
    }
  }, [open, loadSession]);

  const downloadZip = () => {
    const bytes = projectZip(input);
    const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: "application/zip" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${project.template.id}.zip`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const saveGist = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/github/gist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: `${project.title} · Constela`, public: isPublic, files: gistFiles(input) }),
      });
      const body = (await response.json()) as { url?: string; error?: string };
      if (response.ok && body.url) {
        setGistUrl(body.url);
      } else if (body.error === "not_signed_in") {
        setSession((current) => (current ? { ...current, login: null } : current));
        setError(t("errors.session"));
      } else {
        setError(t("errors.generic"));
      }
    } catch {
      setError(t("errors.generic"));
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/github/logout", { method: "POST" }).catch(() => undefined);
    setGistUrl(null);
    loadSession();
  };

  const loginHref = `/api/github/login?return=${encodeURIComponent(`${window.location.pathname}`)}`;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      aria-labelledby="github-title"
      className="m-auto w-[min(92vw,34rem)] rounded-xl border border-line bg-surface p-0 text-snow shadow-2xl backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 id="github-title" className="flex items-center gap-2 font-medium">
          <GithubMark className="h-4 w-4" />
          {t("title")}
        </h2>
        <Button variant="ghost" className="!p-1" onClick={onClose} aria-label={t("close")} title={t("close")}>
          <X aria-hidden className="h-4 w-4" />
        </Button>
      </div>

      <div className="scrollbar-thin flex max-h-[75vh] flex-col gap-6 overflow-y-auto px-5 py-4">
        <section className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-semibold">{t("zip.title")}</h3>
            <p className="mt-1 text-sm text-muted">{project.template.language === "rust" ? t("zip.rust") : t("zip.js")}</p>
          </div>
          <Button variant="primary" className="self-start" onClick={downloadZip}>
            <FolderDown aria-hidden strokeWidth={1.75} className="h-4 w-4" />
            {t("zip.download", { file: `${project.template.id}.zip` })}
          </Button>
          <details className="group rounded-lg border border-line bg-ink">
            <summary className="cursor-pointer select-none px-3 py-2 text-sm text-sand">{t("guide.title")}</summary>
            <ol className="flex list-decimal flex-col gap-2 py-2 pl-8 pr-3 text-sm text-muted">
              <li>{t("guide.unzip")}</li>
              <li>
                {t("guide.create")}{" "}
                <a href="https://github.com/new" target="_blank" rel="noreferrer noopener" className="text-snow underline underline-offset-2 hover:text-gold">
                  github.com/new
                </a>
              </li>
              <li className="flex flex-col gap-1.5">
                {t("guide.push")}
                <CopyLine text="git init" />
                <CopyLine text="git add ." />
                <CopyLine text={`git commit -m "${t("guide.message")}"`} />
                <CopyLine text="git branch -M main" />
                <CopyLine text={`git remote add origin https://github.com/${t("guide.user")}/${project.template.id}.git`} />
                <CopyLine text="git push -u origin main" />
              </li>
            </ol>
          </details>
        </section>

        {session?.configured && (
          <section className="flex flex-col gap-3 border-t border-line pt-5">
            <div>
              <h3 className="text-sm font-semibold">{t("gist.title")}</h3>
              <p className="mt-1 text-sm text-muted">{t("gist.body")}</p>
            </div>

            {!session.login ? (
              <>
                <a
                  href={loginHref}
                  className="inline-flex items-center gap-2 self-start rounded-lg border border-line px-3 py-2 text-sm font-medium transition-colors hover:border-snow"
                >
                  <GithubMark className="h-4 w-4" />
                  {t("gist.connect")}
                </a>
                <p className="text-xs text-muted">{t("gist.scope")}</p>
              </>
            ) : (
              <>
                <p className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted">
                    {t("gist.connectedAs")} <span className="font-medium text-snow">@{session.login}</span>
                  </span>
                  <Button variant="ghost" className="!px-1.5 !py-1 text-xs" onClick={logout}>
                    <LogOut aria-hidden strokeWidth={1.5} className="h-3.5 w-3.5" />
                    {t("gist.disconnect")}
                  </Button>
                </p>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} className="mt-0.5 accent-[var(--color-gold)]" />
                  <span>
                    {t("gist.public")}
                    <span className="block text-xs text-muted">{t("gist.publicHint")}</span>
                  </span>
                </label>
                <Button variant="primary" className="self-start" disabled={busy} onClick={saveGist}>
                  <GithubMark className="h-4 w-4" />
                  {busy ? t("gist.saving") : t("gist.save")}
                </Button>
              </>
            )}

            {gistUrl && (
              <div className="flex flex-col gap-1.5 rounded-lg border border-teal/40 bg-teal/10 p-3 text-sm">
                <p className="text-ok">{t("gist.saved")}</p>
                <CopyLine text={gistUrl} />
                <a href={gistUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 self-start text-xs underline underline-offset-2 hover:text-gold">
                  {t("gist.open")}
                  <ExternalLink aria-hidden className="h-3 w-3" />
                </a>
              </div>
            )}
            {error && <p className="text-sm text-danger">{error}</p>}
          </section>
        )}
      </div>
    </dialog>
  );
}
