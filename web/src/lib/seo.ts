import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

/**
 * URL canónica de la página y sus versiones en cada idioma. `x-default` apunta a la ruta
 * sin idioma, que el middleware redirige según el idioma del navegador.
 */
export function alternatesFor(locale: string, path = ""): Metadata["alternates"] {
  const languages: Record<string, string> = Object.fromEntries(routing.locales.map((item) => [item, `/${item}${path}`]));
  languages["x-default"] = path || "/";
  return { canonical: `/${locale}${path}`, languages };
}
