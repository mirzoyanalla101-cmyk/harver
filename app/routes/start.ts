import { redirect } from "react-router";
import { preferredLocale } from "~/i18n";
import type { Route } from "./+types/start";

export function loader({ request }: Route.LoaderArgs) {
  return redirect(`/${preferredLocale(request.headers.get("accept-language"))}`, { headers: { Vary: "Accept-Language" } });
}
