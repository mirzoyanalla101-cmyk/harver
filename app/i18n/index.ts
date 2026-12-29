import i18next, { type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./en";
import { hy } from "./hy";
import { ru } from "./ru";

export const locales = ["hy", "en", "ru"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale, string> = { hy: "Հայերեն", en: "English", ru: "Русский" };

export const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale);

/** The first supported language the browser asks for; English for everyone else. */
export function preferredLocale(header: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}

const cache = new Map<Locale, i18n>();

/** One ready-to-use instance per language, so parallel requests never mix languages. */
export function i18nFor(locale: Locale): i18n {
  let instance = cache.get(locale);
  if (!instance) {
    instance = i18next.createInstance();
    void instance.use(initReactI18next).init({
      lng: locale,
      fallbackLng: "en",
      resources: { en: { translation: en }, hy: { translation: hy }, ru: { translation: ru } },
      interpolation: { escapeValue: false },
      initAsync: false,
      react: { useSuspense: false },
    });
    cache.set(locale, instance);
  }
  return instance;
}
