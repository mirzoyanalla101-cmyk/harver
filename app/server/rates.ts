import { z } from "zod";
import type { Rates } from "~/lib/format";

const Answer = z.object({ result: z.literal("success"), rates: z.object({ USD: z.number().positive(), EUR: z.number().positive() }) });
let cached: { rates: Rates; until: number } | undefined;

/** Reference rates for one dram, refreshed twice a day. Null when unknown: then only AMD is shown. */
export async function getRates(): Promise<Rates> {
  if (cached && cached.until > Date.now()) return cached.rates;
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/AMD", { signal: AbortSignal.timeout(1500) });
    const { rates } = Answer.parse(await response.json());
    cached = { rates: { USD: rates.USD, EUR: rates.EUR }, until: Date.now() + 12 * 3600_000 };
  } catch {
    // Keep the last known rates; try again in ten minutes.
    cached = { rates: cached?.rates ?? null, until: Date.now() + 600_000 };
  }
  return cached.rates;
}
