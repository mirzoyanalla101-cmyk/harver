import { data, Outlet, redirect } from "react-router";
import { isLocale } from "~/i18n";
import type { Route } from "./+types/locale";

export function loader({ params, request }: Route.LoaderArgs) {
  if (isLocale(params.lang)) return { locale: params.lang };
  const url = new URL(request.url);
  // Addresses without a language, such as /events, go to the English page.
  if (/^\/(events|venues|artists)(\/|$)/.test(url.pathname)) throw redirect(`/en${url.pathname}${url.search}`);
  throw data(null, { status: 404 });
}

export default function LocaleLayout() {
  return <Outlet />;
}
