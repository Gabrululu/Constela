import type { Metadata } from "next";
import { ArrowRight, FileCode2, FileText, FlaskConical, GitBranch, Laptop, Puzzle } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { use } from "react";
import { ConstelaMark, Constellation } from "@/components/brand";
import { LocaleSwitch } from "@/components/locale-switch";
import { SiteFooter } from "@/components/site-footer";
import { Link } from "@/i18n/navigation";
import { COUNTRIES, type AppLocale } from "@/lib/countries";
import { alternatesFor } from "@/lib/seo";
import { renderTemplate, TEMPLATES, type TemplateCategory } from "@/templates/catalog";

const STEPS = ["account", "code", "run", "deploy"] as const;
const WORKSHOP = [
  ["ready", Laptop],
  ["safe", FlaskConical],
  ["open", Puzzle],
  ["github", GitBranch],
] as const;
const CATEGORIES: TemplateCategory[] = ["start", "latam", "contracts"];

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: alternatesFor(locale) };
}

export default function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations("landing");
  const common = useTranslations("common");
  const categories = useTranslations("templates.categories");
  const footer = useTranslations("footer");
  const appLocale = locale as AppLocale;
  const countries = COUNTRIES.filter((country) => country.id !== "latam");

  return (
    <div className="min-h-dvh overflow-x-clip">
      {/* overflow-x-clip y no hidden: hidden crea un contenedor de scroll y la cabecera dejaría de quedar fija. */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-ink/80 backdrop-blur-md supports-[backdrop-filter]:bg-ink/65">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-serif text-xl">
            <ConstelaMark className="h-6 w-6 text-gold" />
            Constela
          </Link>
          <nav aria-label={t("nav.label")} className="hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#pasos" className="transition-colors hover:text-snow">{footer("howItWorks")}</a>
            <a href="#plantillas" className="transition-colors hover:text-snow">{t("nav.templates")}</a>
            <a href="#talleres" className="transition-colors hover:text-snow">{footer("workshops")}</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-3">
            <LocaleSwitch />
            <Link
              href="/ide"
              className="group inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-2 text-sm font-semibold text-ink shadow-[0_0_24px_-6px_rgba(253,218,36,0.6)] transition-transform active:scale-[0.98] sm:px-4"
            >
              {t("nav.open")}
              <ArrowRight aria-hidden className="hidden h-4 w-4 transition-transform group-hover:translate-x-0.5 sm:block" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div>
            <p className="mb-5 text-sm font-medium text-lilac">{t("eyebrow")}</p>
            <h1 className="max-w-[16ch] font-serif text-5xl leading-[1.06] tracking-tight text-balance sm:text-6xl lg:text-7xl">{t("title")}</h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-sand">{t("lead")}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/ide" className="group inline-flex items-center gap-3 rounded-full bg-gold py-3 pl-6 pr-4 font-semibold text-ink transition-transform active:scale-[0.98]">
                {t("cta")}
                <ArrowRight aria-hidden className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <a href="#pasos" className="rounded-full border border-line px-6 py-3 transition-colors hover:border-snow">
                {t("ctaSecondary")}
              </a>
            </div>
            <p className="mt-5 text-sm text-muted">{common("testnetOnly")}</p>
          </div>
          <Constellation
            className="mx-auto w-full max-w-md lg:max-w-none"
            cities={countries.map((country) => ({ id: country.id, label: country.name[appLocale] }))}
          />
        </section>

        <section aria-labelledby="vista" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
            <h2 id="vista" className="max-w-xl font-serif text-4xl tracking-tight">{t("previewTitle")}</h2>
            <p className="max-w-md leading-relaxed text-muted">{t("previewBody")}</p>
          </div>
          <div className="mt-10 overflow-hidden rounded-xl border border-line bg-black shadow-[0_40px_120px_-40px_rgba(253,218,36,0.25)]">
            <Image
              src={`/screenshots/ide-${appLocale}.png`}
              alt={t("previewAlt")}
              width={1280}
              height={800}
              sizes="(min-width: 1152px) 1104px, 100vw"
              className="h-auto w-full"
            />
          </div>
        </section>

        <section id="pasos" className="border-t border-line bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="max-w-2xl font-serif text-4xl tracking-tight">{t("stepsTitle")}</h2>
            <ol className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step} className="bg-surface p-6">
                  <span className="font-mono text-sm text-gold">0{index + 1}</span>
                  <h3 className="mt-6 text-lg font-semibold">{t(`steps.${step}.title`)}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{t(`steps.${step}.body`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="plantillas" className="border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-10">
              <h2 className="font-serif text-4xl tracking-tight">{t("templatesTitle")}</h2>
              <p className="max-w-md leading-relaxed text-muted">{t("templatesBody")}</p>
            </div>
            <div className="mt-12 grid gap-10 md:grid-cols-3">
              {CATEGORIES.map((category) => (
                <div key={category}>
                  <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-snow">{categories(category)}</h3>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {TEMPLATES.filter((template) => template.category === category).map((template) => {
                      const Icon = template.language === "rust" ? FileCode2 : FileText;
                      return (
                        <li key={template.id}>
                          <Link
                            href={{ pathname: "/ide", query: { plantilla: template.id } }}
                            className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm text-sand transition-colors hover:border-gold hover:text-snow"
                          >
                            <Icon aria-hidden className={`h-3.5 w-3.5 ${template.language === "rust" ? "text-[#f0a46a]" : "text-gold"}`} />
                            {renderTemplate(template, appLocale, "latam").name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <Link href="/ide" className="mt-10 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-snow">
              {t("templatesCta")}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section id="talleres" className="border-b border-line">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className="font-serif text-4xl tracking-tight">{t("workshopTitle")}</h2>
            <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {WORKSHOP.map(([key, Icon]) => (
                <div key={key}>
                  <Icon aria-hidden strokeWidth={1.25} className="h-8 w-8 text-snow" />
                  <h3 className="mt-5 text-lg font-semibold">{t(`workshop.${key}.title`)}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{t(`workshop.${key}.body`)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden">
          <div aria-hidden className="halftone absolute inset-y-0 right-0 w-1/2 opacity-30 [mask-image:linear-gradient(to_left,black,transparent)]" />
          <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-24 sm:px-6">
            <h2 className="max-w-2xl font-serif text-4xl tracking-tight text-balance sm:text-5xl">{t("closingTitle")}</h2>
            <Link href="/ide" className="inline-flex items-center gap-3 rounded-full bg-gold py-3 pl-6 pr-4 font-semibold text-ink transition-transform active:scale-[0.98]">
              {t("closingCta")}
              <ArrowRight aria-hidden className="h-5 w-5" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
