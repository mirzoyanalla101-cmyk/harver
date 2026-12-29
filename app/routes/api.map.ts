import { data } from "react-router";
import { isLocale } from "~/i18n";
import { getSeatMap } from "~/server/seats";
import type { Route } from "./+types/api.map";

export async function loader({ params }: Route.LoaderArgs) {
  const id = Number(params.dateId);
  if (!Number.isSafeInteger(id) || id > 2_147_483_647 || id < 1 || !isLocale(params.lang)) throw data(null, { status: 404 });
  const map = await getSeatMap(params.lang, id);
  if (!map) throw data(null, { status: 404 });
  return Response.json(map, { headers: { "Cache-Control": "public, max-age=60, s-maxage=600" } });
}
