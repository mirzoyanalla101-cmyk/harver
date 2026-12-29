import { HStack } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { localeNames, locales } from "~/i18n";
import { CURRENCIES, type Currency } from "~/lib/format";
import { useCurrency, useLocale } from "~/lib/hooks";
import { useRoot } from "~/root";
import { Select } from "./Select";

export function Preferences({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { currency, setCurrency } = useCurrency();
  const rates = useRoot()?.rates;
  return (
    <HStack gap={2}>
      <Select
        hideLabel
        size="md"
        label={t("nav.language")}
        value={locale}
        options={locales.map((l) => ({ value: l, label: localeNames[l] }))}
        onChange={(l) => {
          onNavigate?.();
          void navigate(`/${l}${pathname.slice(3)}${search}`, { preventScrollReset: true });
        }}
      />
      {rates && (
        <Select
          hideLabel
          size="md"
          label={t("nav.currency")}
          value={currency}
          options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          onChange={(c) => setCurrency(c as Currency)}
        />
      )}
    </HStack>
  );
}
