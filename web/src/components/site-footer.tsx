import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ConstelaMark } from "@/components/brand";
import { GithubMark } from "@/components/ide/github-dialog";
import { Link } from "@/i18n/navigation";

const REPO = "https://github.com/Gabrululu/Constela";

type FooterLink = { label: string; href: string; external?: boolean };

export function SiteFooter() {
  const t = useTranslations("footer");
  const common = useTranslations("common");

  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: t("product"),
      links: [
        { label: t("howItWorks"), href: "#pasos" },
        { label: t("templates"), href: "#plantillas" },
        { label: t("workshops"), href: "#talleres" },
      ],
    },
    {
      title: t("learn"),
      links: [
        { label: t("docs"), href: "https://developers.stellar.org/docs", external: true },
        { label: t("contracts"), href: "https://developers.stellar.org/docs/build/smart-contracts/overview", external: true },
        { label: t("explorer"), href: "https://stellar.expert/explorer/testnet", external: true },
      ],
    },
    {
      title: t("project"),
      links: [
        { label: t("source"), href: REPO, external: true },
        { label: t("issues"), href: `${REPO}/issues`, external: true },
        { label: t("license"), href: `${REPO}/blob/main/LICENSE`, external: true },
      ],
    },
  ];

  return (
    <footer className="border-t border-line bg-black">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-10 px-4 pb-12 pt-16 sm:px-6 md:grid-cols-3 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-8">
        <div className="col-span-2 max-w-sm md:col-span-3 lg:col-span-1">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-2xl">
            <ConstelaMark className="h-7 w-7 text-gold" />
            Constela
          </Link>
          <p className="mt-4 leading-relaxed text-muted">{t("tagline")}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs text-sand">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-gold" />
              {t("testnet")}
            </span>
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              aria-label={`${t("source")} ${t("external")}`}
              className="grid h-8 w-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-snow hover:text-snow"
            >
              <GithubMark className="h-4 w-4" />
            </a>
          </div>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-snow">{column.title}</h2>
            <ul className="mt-4 flex flex-col gap-1 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <FooterAnchor link={link} external={t("external")}>
                    {link.label}
                  </FooterAnchor>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 text-xs text-muted sm:px-6 md:flex-row md:items-start md:justify-between md:gap-10">
          <p className="max-w-2xl leading-relaxed">
            <span className="font-semibold text-snow">{common("builtOn")}</span>
            <span aria-hidden className="mx-2 text-line">/</span>
            {common("disclaimer")}
          </p>
          <p className="shrink-0">{t("rights", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}

function FooterAnchor({ link, external, children }: { link: FooterLink; external: string; children: ReactNode }) {
  // La flecha va pegada a la última palabra para que nunca quede sola en otra línea.
  const cut = link.label.lastIndexOf(" ");
  const head = cut === -1 ? "" : link.label.slice(0, cut + 1);
  const tail = cut === -1 ? link.label : link.label.slice(cut + 1);
  const className = "group inline-block py-1.5 text-muted transition-colors hover:text-snow";
  if (link.external) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={className}>
        {head}
        <span className="whitespace-nowrap">
          {tail}
          <ArrowUpRight aria-hidden className="ml-1 inline h-3.5 w-3.5 align-[-2px] opacity-50 transition-opacity group-hover:opacity-100" />
        </span>
        <span className="sr-only">{external}</span>
      </a>
    );
  }
  if (link.href.startsWith("#")) {
    return (
      <a href={link.href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={link.href} className={className}>
      {children}
    </Link>
  );
}
