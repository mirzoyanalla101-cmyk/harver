import { Box, chakra, Flex, Heading, IconButton, SimpleGrid, Text } from "@chakra-ui/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { addDays, dayParts, formatDay, monthTitle, weekdayNames } from "~/lib/format";
import { useLocale } from "~/lib/hooks";
import type { EventCardData } from "~/server/catalog";

const Entry = chakra(RouterLink);

export function Calendar({ events, month, onMonth }: { events: EventCardData[]; month: string; onMonth: (month: string) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const first = `${month}-01`;
  const { year, month: m, weekday } = dayParts(first);
  const next = addDays(first, 32).slice(0, 7);
  const length = dayParts(addDays(`${next}-01`, -1)).date;
  const days = Array.from({ length }, (_, i) => addDays(first, i));
  const byDay = new Map<string, { event: EventCardData; time: string; id: number }[]>();
  for (const event of events) for (const d of event.dates) byDay.set(d.day, [...(byDay.get(d.day) ?? []), { event, time: d.time, id: d.id }]);
  return (
    <Box>
      <Flex align="center" gap={2} mb={5}>
        <IconButton aria-label={t("events.prevMonth")} variant="outline" borderColor="slate" size="md" onClick={() => onMonth(addDays(first, -1).slice(0, 7))}>
          <ChevronLeft />
        </IconButton>
        <IconButton aria-label={t("events.nextMonth")} variant="outline" borderColor="slate" size="md" onClick={() => onMonth(next)}>
          <ChevronRight />
        </IconButton>
        <Heading as="h2" fontSize={{ base: "lg", md: "2xl" }} ms={2} aria-live="polite">
          {monthTitle(year, m, locale)}
        </Heading>
      </Flex>
      <SimpleGrid columns={7} hideBelow="md" borderTopWidth="2px" borderColor="ink" aria-hidden>
        {weekdayNames(locale).map((d) => (
          <Text key={d} fontSize="sm" fontWeight={600} py={2}>
            {d}
          </Text>
        ))}
      </SimpleGrid>
      {/* On phones the empty days disappear and the month reads as a list. */}
      <Box as="ol" listStyleType="none" display={{ base: "block", md: "grid" }} gridTemplateColumns="repeat(7, minmax(0, 1fr))">
        {days.map((day, i) => {
          const entries = byDay.get(day) ?? [];
          return (
            <Box
              as="li"
              key={day}
              display={{ base: entries.length ? "block" : "none", md: "block" }}
              gridColumnStart={i === 0 ? weekday + 1 : undefined}
              borderTopWidth="1px"
              borderColor="line"
              minH={{ md: "120px" }}
              py={2}
              pe={2}
            >
              <Text fontWeight={650} fontSize="sm" color={entries.length ? "ink" : "slate"}>
                <Box as="span" hideFrom="md">
                  {formatDay(day, locale)}
                </Box>
                <Box as="span" hideBelow="md">
                  {dayParts(day).date}
                </Box>
              </Text>
              {entries.map(({ event, time, id }) => (
                <Entry
                  key={id}
                  to={`/${locale}/events/${event.slug}`}
                  display="block"
                  mt={1.5}
                  px={2}
                  py={1.5}
                  borderRadius="control"
                  fontSize={{ base: "md", md: "sm" }}
                  lineHeight={1.3}
                  bg={event.category.slug === "theatre" ? "pink" : "sun"}
                  textDecoration={event.status === "cancelled" ? "line-through" : undefined}
                  _hover={{ bg: "ink", color: "white" }}
                >
                  <Box as="span" fontWeight={650}>
                    {time}
                  </Box>{" "}
                  {event.title}
                  {event.status === "cancelled" && <Box srOnly>{t("status.cancelled")}</Box>}
                </Entry>
              ))}
            </Box>
          );
        })}
      </Box>
      {days.every((d) => !byDay.has(d)) && <Text hideFrom="md">{t("home.noEvents")}</Text>}
    </Box>
  );
}
