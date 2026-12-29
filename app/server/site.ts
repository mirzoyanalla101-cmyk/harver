/** Set SITE_LIVE=true when real events replace the sample data. Until then nothing is indexed. */
export const isLive = () => process.env.SITE_LIVE === "true";

/** SITE_URL, or the address Vercel gives the project, or the current one in development. */
export function siteUrl(request: Request) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return new URL(request.url).origin;
}
