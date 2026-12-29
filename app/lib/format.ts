import type { Locale } from "~/i18n";

export const CURRENCIES = ["AMD", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];
export type Rates = { USD: number; EUR: number } | null;

export const SERVICE_FEE_PERCENT = 5;
export const MAX_SEATS = 8;
export const HOLD_MINUTES = 10;

export interface Quote {
  subtotal: number;
  fee: number;
  total: number;
}

/** Service fee rounded to the nearest 10 AMD, the smallest coin in use. */
export function quote(prices: number[]): Quote {
  const subtotal = prices.reduce((sum, p) => sum + p, 0);
  const fee = Math.round((subtotal * SERVICE_FEE_PERCENT) / 1000) * 10;
  return { subtotal, fee, total: subtotal + fee };
}

// Built by hand rather than with Intl: servers and phones do not always carry
// the same Armenian data, and a mismatch would make the page flicker.
export function groupDigits(n: number, locale: Locale) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, locale === "en" ? "," : "\u00a0");
}

export function formatAmd(amount: number, locale: Locale) {
  const n = groupDigits(amount, locale);
  return locale === "hy" ? `${n}\u00a0֏` : `${n}\u00a0AMD`;
}

export function formatApprox(amount: number, currency: Currency, rates: Rates, locale: Locale) {
  if (currency === "AMD" || !rates || amount === 0) return null;
  const value = amount * rates[currency];
  return `${currency === "USD" ? "$" : "€"}${value < 10 ? value.toFixed(1) : groupDigits(value, locale)}`;
}

const months: Record<Locale, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
  hy: ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"],
};
const monthTitles: Record<Locale, string[]> = {
  en: months.en,
  ru: ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"],
  hy: ["Հունվար", "Փետրվար", "Մարտ", "Ապրիլ", "Մայիս", "Հունիս", "Հուլիս", "Օգոստոս", "Սեպտեմբեր", "Հոկտեմբեր", "Նոյեմբեր", "Դեկտեմբեր"],
};
/** Monday first. */
const weekdays: Record<Locale, string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  hy: ["Երկ", "Երք", "Չրք", "Հնգ", "Ուրբ", "Շբթ", "Կիր"],
};

export interface LocalTime {
  /** YYYY-MM-DD in the venue's time zone. */
  day: string;
  time: string;
}

export function localTime(epoch: number, timeZone: string): LocalTime {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(epoch);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function dayParts(day: string) {
  const [year = 1970, month = 1, date = 1] = day.split("-").map(Number);
  const weekday = (new Date(Date.UTC(year, month - 1, date)).getUTCDay() + 6) % 7;
  return { year, month, date, weekday };
}

export function addDays(day: string, count: number) {
  const { year, month, date } = dayParts(day);
  return new Date(Date.UTC(year, month - 1, date + count)).toISOString().slice(0, 10);
}

export const weekdayName = (day: string, locale: Locale) => weekdays[locale][dayParts(day).weekday] ?? "";
export const weekdayNames = (locale: Locale) => weekdays[locale];
export const monthTitle = (year: number, month: number, locale: Locale) => `${monthTitles[locale][month - 1]} ${year}`;

export function formatDay(day: string, locale: Locale) {
  const { month, date } = dayParts(day);
  const m = months[locale][month - 1];
  return locale === "hy" ? `${weekdayName(day, locale)}, ${m} ${date}` : `${weekdayName(day, locale)}, ${date} ${m}`;
}
