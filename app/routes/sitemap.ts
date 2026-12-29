import { locales } from "~/i18n";
import { sitemapSlugs } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/sitemap";

export async function loader({ request }: Route.LoaderArgs) {
  const base = siteUrl(request);
  const paths = ["", "/events", "/venues", ...(await sitemapSlugs()).map((s) => `/${s.path}`)];
  const urls = paths.flatMap((path) => {
    const alternates = locales.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${base}/${l}${path}"/>`).join("");
    return locales.map((l) => `<url><loc>${base}/${l}${path}</loc>${alternates}</url>`);
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join("")}</urlset>`,
    { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=0, s-maxage=3600" } },
  );
}
