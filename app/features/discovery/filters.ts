import { z } from "zod";

const day = z.iso.date();
/** Reads filters from the address. Anything malformed is ignored rather than failing the page. */
export const Search = z.object({
  q: z.string().trim().max(80).min(1).optional().catch(undefined),
  category: z.string().max(40).min(1).optional().catch(undefined),
  venue: z.string().max(80).min(1).optional().catch(undefined),
  from: day.optional().catch(undefined),
  to: day.optional().catch(undefined),
  maxPrice: z.coerce.number().int().min(0).max(1_000_000).optional().catch(undefined),
  sort: z.enum(["date", "price"]).catch("date"),
  view: z.enum(["list", "calendar", "map"]).catch("list"),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
    .optional()
    .catch(undefined),
});
export type SearchValues = z.infer<typeof Search>;

export function readSearch(params: URLSearchParams): SearchValues {
  // An empty field means "not set", not zero.
  return Search.parse(Object.fromEntries([...params].filter(([, value]) => value.trim() !== "")));
}
