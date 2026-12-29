import { Button, Field, Input, Stack } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Select } from "~/components/Select";
import type { SearchValues } from "./filters";

interface Props {
  values: SearchValues;
  categories: { slug: string; name: string }[];
  venues: { slug: string; name: string }[];
  onChange: (key: string, value: string) => void;
  onClear: () => void;
  active: boolean;
}

/** Text that reaches the address a moment after typing stops. */
function DelayedInput({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void; type?: string; inputMode?: "numeric"; min?: number }) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const send = useRef(onChange);
  useEffect(() => {
    send.current = onChange;
  });
  if (seen !== value) {
    setSeen(value);
    setDraft(value);
  }
  useEffect(() => {
    if (draft === seen) return;
    const timer = setTimeout(() => send.current(draft), 400);
    return () => clearTimeout(timer);
  }, [draft, seen]);
  return (
    <Field.Root>
      <Field.Label>{label}</Field.Label>
      <Input value={draft} onChange={(e) => setDraft(e.target.value)} {...rest} />
    </Field.Root>
  );
}

export function FilterPanel({ values, categories, venues, onChange, onClear, active }: Props) {
  const { t } = useTranslation();
  const options = (any: string, list: { slug: string; name: string }[]) => [{ value: "", label: any }, ...list.map((x) => ({ value: x.slug, label: x.name }))];
  return (
    <Stack gap={5}>
      <DelayedInput label={t("events.search")} type="search" value={values.q ?? ""} onChange={(v) => onChange("q", v)} />
      <Select label={t("events.category")} value={values.category ?? ""} onChange={(v) => onChange("category", v)} options={options(t("events.anyCategory"), categories)} />
      <Select label={t("events.venue")} value={values.venue ?? ""} onChange={(v) => onChange("venue", v)} options={options(t("events.anyVenue"), venues)} />
      <Field.Root>
        <Field.Label>{t("events.from")}</Field.Label>
        <Input type="date" value={values.from ?? ""} max={values.to} onChange={(e) => onChange("from", e.target.value)} />
      </Field.Root>
      <Field.Root>
        <Field.Label>{t("events.to")}</Field.Label>
        <Input type="date" value={values.to ?? ""} min={values.from} onChange={(e) => onChange("to", e.target.value)} />
      </Field.Root>
      <DelayedInput
        label={t("events.maxPrice")}
        type="number"
        inputMode="numeric"
        min={0}
        value={values.maxPrice === undefined ? "" : String(values.maxPrice)}
        onChange={(v) => onChange("maxPrice", v)}
      />
      <Select
        label={t("events.sort")}
        value={values.sort}
        onChange={(v) => onChange("sort", v)}
        options={[
          { value: "date", label: t("events.byDate") },
          { value: "price", label: t("events.byPrice") },
        ]}
      />
      {active && (
        <Button variant="outline" borderColor="ink" onClick={onClear}>
          {t("events.clear")}
        </Button>
      )}
    </Stack>
  );
}
