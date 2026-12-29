import { Box, Flex, Grid, Heading, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { ArrowRight, MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { data } from "react-router";
import { ArtImage } from "~/components/ArtImage";
import { ButtonLink, TextLink } from "~/components/Link";
import { StreetMap } from "~/components/StreetMap";
import { Wrap } from "~/components/Wrap";
import { PriceFrom } from "~/features/discovery/PriceFrom";
import { availability, StatusTags } from "~/features/discovery/status";
import { isLocale } from "~/i18n";
import { artColors } from "~/lib/art";
import { formatDay, localTime, MAX_SEATS } from "~/lib/format";
import { useLocale, usePrice } from "~/lib/hooks";
import { pageMeta } from "~/lib/seo";
import { getEvent } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/event";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const event = await getEvent(locale, params.slug);
  if (!event) throw data(null, { status: 404 });
  return { event, now: Date.now(), site: siteUrl(request), locale };
}
export const headers = () => ({ "Cache-Control": "public, max-age=0, s-maxage=15, stale-while-revalidate=60" });

export function meta({ data: d }: Route.MetaArgs) {
  if (!d) return [];
  const { event, site, locale } = d;
  const path = `/events/${event.slug}`;
  return pageMeta({
    site,
    locale,
    path,
    title: `${event.title} | HRAVER`,
    description: event.summary,
    image: `/social/${event.slug}.png`,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": event.dates.map((date) => ({
        "@type": event.category.slug === "theatre" ? "TheaterEvent" : "MusicEvent",
        name: event.title,
        description: event.summary,
        image: `${site}/social/${event.slug}.png`,
        url: `${site}/${locale}${path}`,
        startDate: new Date(date.startsAt).toISOString(),
        doorTime: new Date(date.doorsAt).toISOString(),
        ...(event.minutes ? { endDate: new Date(date.startsAt + event.minutes * 60_000).toISOString() } : {}),
        eventStatus: `https://schema.org/${{ on_sale: "EventScheduled", cancelled: "EventCancelled", rescheduled: "EventRescheduled" }[event.status]}`,
        location: {
          "@type": "Place",
          name: event.venue.name,
          address: event.venueDetail.address,
          geo: { "@type": "GeoCoordinates", latitude: event.venue.lat, longitude: event.venue.lng },
        },
        performer: event.artists.map((a) => ({ "@type": "PerformingGroup", name: a.name })),
        organizer: { "@type": "Organization", name: event.organizer },
        ...(date.seated && event.status !== "cancelled"
          ? {
              offers: {
                "@type": "AggregateOffer",
                lowPrice: date.minPrice,
                highPrice: date.maxPrice,
                priceCurrency: "AMD",
                availability: `https://schema.org/${date.free > 0 ? "InStock" : "SoldOut"}`,
                url: `${site}/${locale}${path}`,
              },
            }
          : {}),
      })),
    },
  });
}

export default function EventPage({ loaderData }: Route.ComponentProps) {
  const { event, now } = loaderData;
  const { t } = useTranslation();
  const locale = useLocale();
  const price = usePrice();
  const bg = artColors[event.art.bg];
  const light = !["b", "k", "g"].includes(event.art.bg);
  const cancelled = event.status === "cancelled";
  const upcoming = event.dates.filter((d) => d.startsAt > now);
  const first = upcoming[0] ?? event.dates[0];
  const end = first && event.minutes ? localTime(first.startsAt + event.minutes * 60_000, "Asia/Yerevan").time : null;
  const directions = `https://www.openstreetmap.org/directions?to=${event.venue.lat}%2C${event.venue.lng}`;
  return (
    <>
      <Box style={{ background: bg }} color={light ? "ink" : "white"}>
        <Wrap py={{ base: 6, md: 12 }}>
          <Grid templateColumns={{ base: "1fr", md: "minmax(0, 4fr) minmax(0, 7fr)" }} gap={{ base: 6, md: 14 }} alignItems="end">
            <Box aspectRatio={{ base: 1, md: 5 / 7 }} borderRadius="card" overflow="hidden" borderWidth="3px" borderColor="white">
              <ArtImage art={event.art} />
            </Box>
            <Stack gap={4} align="start">
              <StatusTags event={event} dates={upcoming.length ? upcoming : event.dates} />
              <Heading as="h1" fontSize="clamp(2rem, 6.2vw, 5.25rem)" lineHeight={1.02} letterSpacing="-0.04em" hyphens="auto">
                {event.title}
              </Heading>
              <Text fontSize={{ base: "lg", md: "2xl" }} lineHeight={1.35} maxW="36ch">
                {event.summary}
              </Text>
              {first && (
                <Text fontWeight={650} fontSize="lg">
                  {formatDay(first.day, locale)}, {first.time}
                  <br />
                  <TextLink to={`/venues/${event.venue.slug}`} variant="underline">
                    {event.venue.name}
                  </TextLink>
                </Text>
              )}
            </Stack>
          </Grid>
        </Wrap>
      </Box>

      <Wrap mt={{ base: 10, md: 16 }}>
        <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 7fr) minmax(0, 4fr)" }} gap={{ base: 12, lg: 20 }}>
          <Stack gap={{ base: 12, md: 16 }}>
            <Box as="section" id="dates">
              <Heading as="h2" fontSize={{ base: "2xl", md: "3xl" }} mb={5}>
                {t("event.dates")}
              </Heading>
              {cancelled && (
                <Text bg="danger" color="white" p={5} borderRadius="card" fontWeight={600}>
                  {t("event.cancelledNote")}
                </Text>
              )}
              {event.status === "rescheduled" && (
                <Text bg="sun" p={5} mb={5} borderRadius="card" fontWeight={600}>
                  {t("event.rescheduledNote")}
                </Text>
              )}
              {!cancelled && upcoming.length === 0 && <Text>{t("event.past")}</Text>}
              {!cancelled &&
                upcoming.map((date) => {
                  const state = availability(event, [date]);
                  const tickets = event.tickets.filter((x) => x.dateId === date.id);
                  return (
                    <Box key={date.id} borderTopWidth="2px" borderColor="ink" py={5}>
                      <Flex justify="space-between" align="center" gap={4} wrap="wrap">
                        <Box>
                          <Text fontWeight={650} fontSize="xl">
                            {formatDay(date.day, locale)}, {date.time}
                          </Text>
                          <PriceFrom dates={[date]} />
                          {date.seated && date.free > 0 && (
                            <Text fontSize="sm" color={state === "few" ? "danger" : "fg.muted"} fontWeight={state === "few" ? 650 : 400}>
                              {t("event.left", { count: date.free })}
                            </Text>
                          )}
                        </Box>
                        {date.seated &&
                          (state === "soldOut" ? (
                            <Text fontWeight={650}>{t("status.soldOut")}</Text>
                          ) : (
                            <ButtonLink to={`/events/${event.slug}/seats/${date.id}`}>
                              {t("event.choose")}
                              <ArrowRight aria-hidden />
                            </ButtonLink>
                          ))}
                      </Flex>
                      {tickets.length > 0 && (
                        <Box mt={4} bg="lilac" borderRadius="card" p={5}>
                          {tickets.map((x) => (
                            <Flex key={x.name} justify="space-between" py={1}>
                              <Text>{x.name}</Text>
                              <Text fontWeight={650}>{price.amd(x.price)}</Text>
                            </Flex>
                          ))}
                          <Text mt={3} fontSize="sm">
                            {t("event.opening")}
                          </Text>
                        </Box>
                      )}
                    </Box>
                  );
                })}
            </Box>
            <Box as="section">
              <Heading as="h2" fontSize={{ base: "2xl", md: "3xl" }} mb={4}>
                {t("event.about")}
              </Heading>
              <Text fontSize="lg" maxW="62ch">
                {event.description}
              </Text>
            </Box>
            <Box as="section">
              <Heading as="h2" fontSize={{ base: "2xl", md: "3xl" }} mb={5}>
                {t("event.lineup")}
              </Heading>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={5}>
                {event.artists.map((a) => (
                  <Flex key={a.slug} gap={4} align="center" position="relative">
                    <Box w="84px" h="84px" flex="none" borderTopRadius="full" borderBottomRadius="control" overflow="hidden">
                      <ArtImage art={a.art} />
                    </Box>
                    <Box>
                      <TextLink to={`/artists/${a.slug}`} fontWeight={650} fontSize="lg" _before={{ content: '""', position: "absolute", inset: 0 }}>
                        {a.name}
                      </TextLink>
                      <Text fontSize="sm" color="fg.muted">
                        {a.role}
                      </Text>
                    </Box>
                  </Flex>
                ))}
              </SimpleGrid>
            </Box>
          </Stack>
          <Stack gap={10}>
            {first && !cancelled && (
              <Box as="section">
                <Heading as="h2" fontSize="xl" mb={3}>
                  {t("event.schedule")}
                </Heading>
                <Box as="dl">
                  {[[t("event.doors"), first.doorsTime], [t("event.starts"), first.time], ...(end ? [[t("event.ends"), end]] : [])].map(([name, time]) => (
                    <Flex key={name} justify="space-between" gap={4} py={2} borderTopWidth="1px">
                      <Box as="dt">{name}</Box>
                      <Box as="dd" fontWeight={650}>
                        {time}
                      </Box>
                    </Flex>
                  ))}
                </Box>
              </Box>
            )}
            <Box as="section">
              <Heading as="h2" fontSize="xl" mb={3}>
                {t("event.rules")}
              </Heading>
              <Stack as="ul" gap={2} ps={5} listStyleType="square">
                <li>{event.minAge ? t("event.ageRule", { age: event.minAge }) : t("event.allAges")}</li>
                <li>{t("event.refundRule", { count: event.refundDays })}</li>
                <li>{t("event.limitRule", { count: MAX_SEATS })}</li>
                <li>{t("event.organizer", { name: event.organizer })}</li>
              </Stack>
            </Box>
            <Box as="section">
              <Heading as="h2" fontSize="xl" mb={3}>
                {t("event.place")}
              </Heading>
              <StreetMap height="240px" label={t("venue.map", { name: event.venue.name })} places={[{ lat: event.venue.lat, lng: event.venue.lng, label: event.venue.name }]} />
              <Text mt={3}>
                <TextLink to={`/venues/${event.venue.slug}`} fontWeight={650} variant="underline">
                  {event.venue.name}
                </TextLink>
                <br />
                {event.venueDetail.address}
              </Text>
              <Box asChild mt={2} display="inline-flex" alignItems="center" gap={2} fontWeight={600} color="brand.fg">
                <a href={directions} target="_blank" rel="noreferrer">
                  <MapPin size={18} aria-hidden />
                  {t("event.directions")}
                </a>
              </Box>
            </Box>
          </Stack>
        </Grid>
      </Wrap>
      {!cancelled && upcoming.some((d) => d.seated && d.free > 0) && (
        <Flex hideFrom="lg" position="sticky" bottom={0} zIndex={10} mt={10} bg="white" borderTopWidth="1px" px={4} py={3} align="center" justify="space-between" gap={3}>
          <PriceFrom dates={upcoming} />
          <ButtonLink to={upcoming.length === 1 ? `/events/${event.slug}/seats/${upcoming[0]?.id}` : `/events/${event.slug}#dates`}>
            {upcoming.length === 1 ? t("event.choose") : t("event.seeDates")}
          </ButtonLink>
        </Flex>
      )}
    </>
  );
}
