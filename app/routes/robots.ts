import { isLive, siteUrl } from "~/server/site";
import type { Route } from "./+types/robots";

export function loader({ request }: Route.LoaderArgs) {
  // While the site shows sample data, search engines are asked to stay out.
  const body = isLive() ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${siteUrl(request)}/sitemap.xml\n` : "User-agent: *\nDisallow: /\n";
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
