import { data } from "react-router";
import { getTaken, tidySometimes } from "~/server/seats";
import type { Route } from "./+types/api.taken";

export async function loader({ params }: Route.LoaderArgs) {
  const id = Number(params.dateId);
  if (!Number.isSafeInteger(id) || id > 2_147_483_647 || id < 1) throw data(null, { status: 404 });
  await tidySometimes();
  // Everyone gets the same answer, so a crowd costs one database query every two seconds.
  return Response.json(await getTaken(id), { headers: { "Cache-Control": "public, max-age=0, s-maxage=2" } });
}
