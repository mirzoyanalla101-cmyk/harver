import { useCallback, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import { useRoot } from "~/root";
import { isLocale, type Locale } from "~/i18n";
import { CURRENCIES, formatAmd, formatApprox, type Currency } from "./format";

export function useLocale(): Locale {
  const { lang } = useParams();
  return isLocale(lang) ? lang : "en";
}

const KEY = "hraver:currency";
const listeners = new Set<() => void>();
let memory: Currency = "AMD";
const read = (): Currency => {
  try {
    const value = localStorage.getItem(KEY) as Currency | null;
    return value && CURRENCIES.includes(value) ? value : memory;
  } catch {
    return memory; // storage blocked
  }
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function useCurrency() {
  const currency = useSyncExternalStore(subscribe, read, () => "AMD" as const);
  const setCurrency = useCallback((value: Currency) => {
    memory = value;
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // Remembered for this visit only.
    }
    listeners.forEach((fn) => fn());
  }, []);
  return { currency, setCurrency };
}

/** Prices are always charged in AMD; another currency is only added as a guide. */
export function usePrice() {
  const locale = useLocale();
  const { t } = useTranslation();
  const { currency } = useCurrency();
  const rates = useRoot()?.rates ?? null;
  return {
    amd: (amount: number) => (amount === 0 ? t("price.free") : formatAmd(amount, locale)),
    money: (amount: number) => formatAmd(amount, locale),
    approx: (amount: number) => {
      const value = formatApprox(amount, currency, rates, locale);
      return value ? t("price.approx", { price: value }) : null;
    },
  };
}
