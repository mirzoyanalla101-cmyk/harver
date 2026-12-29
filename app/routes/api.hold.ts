import { data } from "react-router";
import { z } from "zod";
import { getHold, holdSeats, newToken, readToken, releaseHold, tokenCookie, withinLimit } from "~/server/seats";
import type { Route } from "./+types/api.hold";

const Body = z.object({ seats: z.array(z.number().int().positive().max(2_147_483_647)).max(50) });
const noStore = { "Cache-Control": "private, no-store" };

function dateIdOf(value: string) {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id > 2_147_483_647 || id < 1) throw data(null, { status: 404 });
  return id;
}

export async function loader({ params, request }: Route.LoaderArgs) {
  return Response.json(await getHold(dateIdOf(params.dateId), readToken(request)), { headers: noStore });
}

export async function action({ params, request }: Route.ActionArgs) {
  const dateId = dateIdOf(params.dateId);
  // Other websites may not hold or release seats on a visitor's behalf.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== host) return Response.json({ reason: "forbidden" }, { status: 403, headers: noStore });

  const token = readToken(request) ?? newToken();
  if (request.method === "DELETE") {
    await releaseHold(dateId, token);
    return Response.json(null, { headers: noStore });
  }
  if (request.method !== "POST") return Response.json({ reason: "method" }, { status: 405, headers: noStore });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ reason: "invalid" }, { status: 400, headers: noStore });
  if (!(await withinLimit(request, "hold", 40))) return Response.json({ reason: "busy" }, { status: 429, headers: noStore });

  const failure = await holdSeats(dateId, body.data.seats, token);
  if (failure) return Response.json(failure, { status: failure.reason === "taken" ? 409 : 422, headers: noStore });
  return Response.json(await getHold(dateId, token), { headers: { ...noStore, "Set-Cookie": tokenCookie(token, request) } });
}
