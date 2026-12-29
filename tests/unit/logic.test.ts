import { describe, expect, it } from "vitest";
import { readSearch } from "~/features/discovery/filters";
import { bestSeats } from "~/features/seating/best";
import type { Seat } from "~/features/seating/types";
import { en } from "~/i18n/en";
import { hy } from "~/i18n/hy";
import { i18nFor, locales, preferredLocale } from "~/i18n";
import { ru } from "~/i18n/ru";
import { addDays, dayParts, formatAmd, formatApprox, formatDay, localTime, quote } from "~/lib/format";

const seat = (id: number, row: string, number: number, extra: Partial<Seat> = {}): Seat => ({
  id,
  row,
  number,
  x: number * 20,
  y: Number(row) * 20,
  section: 0,
  zone: 0,
  accessible: false,
  ...extra,
});

describe("prices", () => {
  it("adds the service fee, rounded to 10 AMD", () => {
    expect(quote([14000, 14000])).toEqual({ subtotal: 28000, fee: 1400, total: 29400 });
    expect(quote([4500, 4500, 4500])).toEqual({ subtotal: 13500, fee: 680, total: 14180 });
    expect(quote([0])).toEqual({ subtotal: 0, fee: 0, total: 0 });
  });
  it("writes amounts per language", () => {
    expect(formatAmd(18000, "en")).toBe("18,000\u00a0AMD");
    expect(formatAmd(18000, "hy")).toBe("18\u00a0000\u00a0֏");
  });
  it("only shows another currency when a rate is known", () => {
    expect(formatApprox(10000, "USD", null, "en")).toBeNull();
    expect(formatApprox(10000, "USD", { USD: 0.0026, EUR: 0.0023 }, "en")).toBe("$26");
  });
});

describe("dates", () => {
  it("uses the venue's time zone", () => {
    expect(localTime(Date.UTC(2027, 0, 4, 21, 30), "Asia/Yerevan")).toEqual({ day: "2027-01-05", time: "01:30" });
  });
  it("moves across months and knows weekdays", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(dayParts("2027-01-04").weekday).toBe(0);
    expect(formatDay("2027-01-04", "en")).toBe("Mon, 4 January");
  });
});

describe("filters from the address", () => {
  it("ignores malformed values instead of failing", () => {
    expect(readSearch(new URLSearchParams("from=yesterday&maxPrice=abc&view=spiral&q=  &category=theatre"))).toMatchObject({
      from: undefined,
      maxPrice: undefined,
      view: "list",
      category: "theatre",
    });
    expect(readSearch(new URLSearchParams("q=  ")).q).toBeUndefined();
  });
  it("does not read an empty price as zero", () => {
    expect(readSearch(new URLSearchParams("maxPrice=")).maxPrice).toBeUndefined();
    expect(readSearch(new URLSearchParams("maxPrice=0")).maxPrice).toBe(0);
  });
});

describe("bestSeats", () => {
  const seats = [1, 2, 3, 4, 5].flatMap((n) => [seat(n, "1", n), seat(10 + n, "2", n)]).sort((a, b) => a.id - b.id);
  const target = { x: 60, y: 0 };
  const free =
    (...taken: number[]) =>
    (id: number) =>
      !taken.includes(id);
  it("takes the front middle", () => {
    expect(bestSeats({ seats, count: 3, target, isFree: free() })?.map((s) => s.id)).toEqual([2, 3, 4]);
  });
  it("never jumps over a taken seat or into another row", () => {
    expect(bestSeats({ seats, count: 3, target, isFree: free(3) })?.map((s) => s.id)).toEqual([12, 13, 14]);
    expect(bestSeats({ seats, count: 5, target, isFree: free(3, 13) })).toBeNull();
  });
  it("respects the zone and keeps accessible seats for those who ask", () => {
    const mixed = [seat(1, "1", 1, { accessible: true }), seat(2, "1", 2), seat(3, "1", 3, { zone: 1 })];
    expect(bestSeats({ seats: mixed, count: 1, target, isFree: free(), zone: 0 })?.map((s) => s.id)).toEqual([2]);
    expect(bestSeats({ seats: mixed, count: 2, target, isFree: free(), zone: 0 })).toBeNull();
  });
});

describe("languages", () => {
  type Tree = { [key: string]: string | Tree };
  const flat = (tree: Tree, path = ""): [string, string][] =>
    Object.entries(tree).flatMap(([k, v]) => (typeof v === "string" ? [[path + k, v] as [string, string]] : flat(v, `${path}${k}.`)));
  const holes = (text: string) => (text.match(/{{\w+}}/g) ?? []).sort().join();
  const source = new Map(flat(en));
  it.each([
    ["hy", hy],
    ["ru", ru],
  ] as const)("%s has every text, with the same blanks", (_, dictionary) => {
    const other = new Map(flat(dictionary as unknown as Tree));
    for (const [key, text] of source) {
      expect(other.get(key), key).toBeTruthy();
      expect(holes(other.get(key) ?? ""), key).toBe(holes(text));
    }
  });
  it("counts correctly in Russian", () => {
    const { t } = i18nFor("ru");
    expect([1, 3, 5, 21].map((count) => t("events.results", { count }))).toEqual(["1 событие", "3 события", "5 событий", "21 событие"]);
  });
  it("picks the visitor's language", () => {
    expect(preferredLocale("de-DE,ru;q=0.8,en;q=0.5")).toBe("ru");
    expect(preferredLocale("es-ES")).toBe("en");
    expect(locales).toHaveLength(3);
  });
});
