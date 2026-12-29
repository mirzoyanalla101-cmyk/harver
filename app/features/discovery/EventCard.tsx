import { Box, chakra, Flex, Heading, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { ArtImage } from "~/components/ArtImage";
import { dayParts, formatDay, weekdayName } from "~/lib/format";
import { useLocale } from "~/lib/hooks";
import type { EventCardData } from "~/server/catalog";
import { PriceFrom } from "./PriceFrom";
import { availability, StatusTags } from "./status";

const Cover = chakra(RouterLink);
/** Makes the whole card clickable while the link text stays just the title. */
const stretched = { content: '""', position: "absolute", inset: 0, zIndex: 1 } as const;

export function EventCard({ event }: { event: EventCardData }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const first = event.dates[0];
  return (
    <Box as="article" position="relative" className="group">
      <Box aspectRatio={5 / 7} borderRadius="card" overflow="hidden" position="relative" transition="transform .25s" _groupHover={{ transform: "translateY(-6px)" }}>
        <ArtImage art={event.art} />
        <Box position="absolute" left={3} top={3}>
          <StatusTags event={event} />
        </Box>
      </Box>
      <Stack gap={1} mt={3}>
        {first && (
          <Text fontSize="sm" fontWeight={600}>
            {formatDay(first.day, locale)}, {first.time}
            {event.dates.length > 1 && (
              <Box as="span" color="fg.muted" fontWeight={400}>
                {" "}
                · {t("events.more", { count: event.dates.length - 1 })}
              </Box>
            )}
          </Text>
        )}
        <Heading as="h3" fontSize={{ base: "md", md: "lg" }} lineHeight={1.25}>
          <Cover
            to={`/${locale}/events/${event.slug}`}
            prefetch="intent"
            _before={stretched}
            _groupHover={{ textDecoration: "underline", textDecorationThickness: "2px", textUnderlineOffset: "4px" }}
          >
            {event.title}
          </Cover>
        </Heading>
        <Text fontSize="sm" color="fg.muted">
          {event.venue.name}
        </Text>
        {availability(event, event.dates) !== "cancelled" && <PriceFrom dates={event.dates} />}
      </Stack>
    </Box>
  );
}

/** One line of a playbill: the date first, then what is on. */
export function EventLine({ event, showVenue = true }: { event: EventCardData; showVenue?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const first = event.dates[0];
  if (!first) return null;
  return (
    <Flex as="article" position="relative" className="group" align="center" gap={{ base: 4, md: 8 }} py={{ base: 4, md: 5 }} borderTopWidth="2px" borderColor="currentColor">
      <Box w={{ base: "52px", md: "84px" }} flex="none" textAlign="center">
        <Text fontFamily="heading" fontWeight={700} fontSize={{ base: "2xl", md: "4xl" }} lineHeight={1}>
          {dayParts(first.day).date}
        </Text>
        <Text fontSize="sm" mt={1}>
          {weekdayName(first.day, locale)} {first.time}
        </Text>
      </Box>
      <Stack flex="1" minW={0} gap={1}>
        <Heading as="h3" fontSize={{ base: "md", md: "2xl" }} lineHeight={1.2}>
          <Cover
            to={`/${locale}/events/${event.slug}`}
            prefetch="intent"
            _before={stretched}
            _groupHover={{ textDecoration: "underline", textDecorationThickness: "2px", textUnderlineOffset: "4px" }}
          >
            {event.title}
          </Cover>
        </Heading>
        <Text fontSize="sm">{[showVenue && event.venue.name, event.dates.length > 1 && t("events.more", { count: event.dates.length - 1 })].filter(Boolean).join(" · ")}</Text>
        <Flex gap={3} align="center" wrap="wrap">
          <StatusTags event={event} />
          {!["cancelled", "free"].includes(availability(event, event.dates)) && <PriceFrom dates={event.dates} />}
        </Flex>
      </Stack>
      <Box
        w={{ base: "56px", md: "80px" }}
        aspectRatio={5 / 7}
        flex="none"
        borderRadius="control"
        overflow="hidden"
        transition="transform .25s"
        _groupHover={{ transform: "rotate(-3deg) scale(1.06)" }}
      >
        <ArtImage art={event.art} />
      </Box>
    </Flex>
  );
}
