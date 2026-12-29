import "@fontsource-variable/noto-sans/wght.css";
import "@fontsource-variable/noto-sans-armenian/wght.css";
import "@fontsource-variable/unbounded/wght.css";
import { ChakraProvider } from "@chakra-ui/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation, useRouteLoaderData } from "react-router";
import { ErrorScreen } from "~/components/ErrorScreen";
import { i18nFor, isLocale } from "~/i18n";
import { databaseUrl } from "~/server/db";
import { getRates } from "~/server/rates";
import { isLive, siteUrl } from "~/server/site";
import { system } from "~/theme/system";
import type { Route } from "./+types/root";

export async function loader({ request }: Route.LoaderArgs) {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return {
    // Both values are public by design; no table can be read with them.
    realtime: url && key ? { url, key } : null,
    rates: await getRates(),
    live: isLive(),
    site: siteUrl(request),
    ready: Boolean(databaseUrl()) || !process.env.VERCEL,
  };
}
export const shouldRevalidate = () => false;

export const links: Route.LinksFunction = () => [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }];

export function useRoot() {
  return useRouteLoaderData<typeof loader>("root");
}

export function Layout({ children }: { children: ReactNode }) {
  const segment = useLocation().pathname.split("/")[1];
  const locale = isLocale(segment) ? segment : "en";
  const live = useRoot()?.live ?? false;
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 2 } } }));
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#FFB0D0" />
        {!live && <meta name="robots" content="noindex" />}
        <Meta />
        <Links />
      </head>
      <body>
        <QueryClientProvider client={client}>
          <I18nextProvider i18n={i18nFor(locale)}>
            <ChakraProvider value={system}>{children}</ChakraProvider>
          </I18nextProvider>
        </QueryClientProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return loaderData.ready ? <Outlet /> : <ErrorScreen kind="setup" />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const ready = useRoot()?.ready ?? true;
  if (!ready) return <ErrorScreen kind="setup" />;
  return <ErrorScreen kind={isRouteErrorResponse(error) && error.status === 404 ? "notFound" : "broken"} />;
}
