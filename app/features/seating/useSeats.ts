import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { HoldState } from "~/server/seats";
import type { Locale } from "~/i18n";
import { useRoot } from "~/root";
import { toSeat, type SeatMapData, type SeatState } from "./types";

interface Taken {
  sold: number[];
  held: number[];
}
export type MyHold = HoldState & { /** Server clock minus this device's clock. */ offset: number };

export class HoldError extends Error {
  constructor(
    readonly reason: string,
    readonly seats: number[] = [],
  ) {
    super(reason);
  }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}`);
  return (await response.json()) as T;
}
const stamp = (hold: HoldState | null): MyHold | null => hold && { ...hold, offset: hold.now - Date.now() };

export function useSeats(dateId: number, locale: Locale) {
  const client = useQueryClient();
  const realtime = useRoot()?.realtime ?? null;
  const [connected, setConnected] = useState(false);
  const takenKey = useMemo(() => ["taken", dateId], [dateId]);
  const holdKey = useMemo(() => ["hold", dateId], [dateId]);

  const map = useQuery({
    queryKey: ["map", dateId, locale],
    staleTime: Infinity,
    queryFn: async () => {
      const data = await getJson<SeatMapData>(`/api/dates/${dateId}/map/${locale}`);
      return { ...data, seats: data.seats.map(toSeat) };
    },
  });
  // With live messages the regular refresh is only a safety net.
  const taken = useQuery({ queryKey: takenKey, queryFn: () => getJson<Taken>(`/api/dates/${dateId}/taken`), refetchInterval: connected ? 20_000 : 3_000, staleTime: 0 });
  const hold = useQuery({ queryKey: holdKey, queryFn: async () => stamp(await getJson<HoldState | null>(`/api/dates/${dateId}/hold`)), staleTime: 0 });

  useEffect(() => {
    if (!realtime) return;
    let stop = () => {};
    let gone = false;
    void import("@supabase/supabase-js").then(({ createClient }) => {
      if (gone) return;
      const supabase = createClient(realtime.url, realtime.key, { auth: { persistSession: false, autoRefreshToken: false } });
      const channel = supabase
        .channel(`seats:${dateId}`)
        .on("broadcast", { event: "seats" }, ({ payload }) => {
          const { seats, status } = payload as { seats?: unknown; status?: unknown };
          if (!Array.isArray(seats) || (status !== "held" && status !== "free")) return;
          client.setQueryData<Taken>(takenKey, (old) => {
            if (!old) return old;
            const changed = new Set(seats as number[]);
            const held = old.held.filter((id) => !changed.has(id));
            return { ...old, held: status === "held" ? [...held, ...changed] : held };
          });
        })
        .subscribe((state) => setConnected(state === "SUBSCRIBED"));
      stop = () => void supabase.removeChannel(channel);
    });
    return () => {
      gone = true;
      setConnected(false);
      stop();
    };
  }, [realtime, dateId, client, takenKey]);

  const place = useMutation({
    mutationFn: async (seats: number[]) => {
      const response = await fetch(`/api/dates/${dateId}/hold`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seats }) });
      const body = (await response.json().catch(() => null)) as (HoldState & { reason?: string }) | null;
      if (!response.ok || !body) throw new HoldError(body?.reason ?? "failed", body?.seats);
      return stamp(body);
    },
    onSuccess: (data) => client.setQueryData(holdKey, data),
    onError: (error) => {
      if (!(error instanceof HoldError) || error.reason !== "taken") return;
      client.setQueryData<Taken>(takenKey, (old) => old && { ...old, held: [...new Set([...old.held, ...error.seats])] });
    },
    onSettled: () => client.invalidateQueries({ queryKey: takenKey }),
  });
  const release = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/dates/${dateId}/hold`, { method: "DELETE" });
      if (!response.ok) throw new HoldError("failed");
    },
    onSuccess: () => {
      const mine = new Set(client.getQueryData<MyHold | null>(holdKey)?.seats);
      client.setQueryData<Taken>(takenKey, (old) => old && { ...old, held: old.held.filter((id) => !mine.has(id)) });
      client.setQueryData(holdKey, null);
    },
  });

  // The seats are free again from this second; the shared answer may lag two seconds behind.
  const expire = () => {
    const mine = new Set(client.getQueryData<MyHold | null>(holdKey)?.seats);
    void client.cancelQueries({ queryKey: takenKey });
    client.setQueryData<Taken>(takenKey, (old) => old && { ...old, held: old.held.filter((id) => !mine.has(id)) });
    client.setQueryData(holdKey, null);
  };

  const states = useMemo(() => {
    const all = new Map<number, SeatState>();
    taken.data?.held.forEach((id) => all.set(id, "held"));
    taken.data?.sold.forEach((id) => all.set(id, "sold"));
    hold.data?.seats.forEach((id) => all.set(id, "free")); // held, but by this visitor
    return all;
  }, [taken.data, hold.data]);

  return { map, taken, hold: hold.data ?? null, holdReady: hold.isFetched, states, place, release, expire };
}
