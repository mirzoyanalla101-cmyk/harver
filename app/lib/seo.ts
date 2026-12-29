import type { MetaDescriptor } from "react-router";
import { locales, type Locale } from "~/i18n";

interface Options {
  site: string;
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image?: string;
  jsonLd?: object;
}

export function pageMeta({ site, locale, path, title, description, image = "/social/hraver.png", jsonLd }: Options): MetaDescriptor[] {
  const url = `${site}/${locale}${path}`;
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: url },
    ...locales.map((l) => ({ tagName: "link", rel: "alternate", hrefLang: l, href: `${site}/${l}${path}` })),
    { tagName: "link", rel: "alternate", hrefLang: "x-default", href: `${site}/en${path}` },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "HRAVER" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    { property: "og:image", content: `${site}${image}` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:locale", content: { hy: "hy_AM", en: "en_US", ru: "ru_RU" }[locale] },
    { name: "twitter:card", content: "summary_large_image" },
    ...(jsonLd ? [{ "script:ld+json": jsonLd as { [k: string]: string } }] : []),
  ];
}
