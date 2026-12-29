import { Box, HStack } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import type { EventCardData, EventDate } from "~/server/catalog";

export type Availability = "onSale" | "few" | "soldOut" | "free" | "cancelled" | "rescheduled";

export function availability(event: Pick<EventCardData, "status">, dates: EventDate[]): Availability {
  if (event.status === "cancelled") return "cancelled";
  const seated = dates.filter((d) => d.seated);
  if (seated.length > 0 && seated.length === dates.length) {
    const free = seated.reduce((s, d) => s + d.free, 0);
    const total = seated.reduce((s, d) => s + d.total, 0);
    if (free === 0) return "soldOut";
    if (free < total * 0.1) return "few";
  }
  if (event.status === "rescheduled") return "rescheduled";
  return dates.length > 0 && dates.every((d) => d.maxPrice === 0) ? "free" : "onSale";
}

const look: Record<Availability, { bg: string; color: string }> = {
  onSale: { bg: "lilac", color: "ink" },
  few: { bg: "tomato", color: "ink" },
  soldOut: { bg: "ink", color: "white" },
  free: { bg: "pine", color: "white" },
  cancelled: { bg: "danger", color: "white" },
  rescheduled: { bg: "sun", color: "ink" },
};

const Tag = ({ bg, color, children }: { bg: string; color: string; children: string }) => (
  <Box as="span" bg={bg} color={color} px={2.5} py={0.5} fontSize="sm" fontWeight={650} borderRadius="4px" whiteSpace="nowrap">
    {children}
  </Box>
);

/** Says only what is worth knowing: "on sale" is the normal case and stays quiet. */
export function StatusTags({ event, dates = event.dates }: { event: EventCardData; dates?: EventDate[] }) {
  const { t } = useTranslation();
  const state = availability(event, dates);
  const age = event.minAge !== null && event.minAge >= 18;
  if (state === "onSale" && !age) return null;
  return (
    <HStack gap={1.5} wrap="wrap">
      {state !== "onSale" && <Tag {...look[state]}>{t(`status.${state}`)}</Tag>}
      {age && (
        <Tag bg="white" color="ink">
          {t("status.age", { age: event.minAge })}
        </Tag>
      )}
    </HStack>
  );
}
