import { Box, Grid, Heading, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import { data } from "react-router";
import { ArtImage } from "~/components/ArtImage";
import { StreetMap } from "~/components/StreetMap";
import { Wrap } from "~/components/Wrap";
import { EventLine } from "~/features/discovery/EventCard";
import { isLocale } from "~/i18n";
import { pageMeta } from "~/lib/seo";
import { getVenue, listEvents } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/venue";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const [venue, events] = await Promise.all([getVenue(locale, params.slug), listEvents(locale, { venue: params.slug })]);
  if (!venue) throw data(null, { status: 404 });
  return { venue, events, site: siteUrl(request), locale };
}
export function meta({ data: d }: Route.MetaArgs) {
  if (!d) return [];
  const { venue: v, site, locale } = d;
  return pageMeta({
    site,
    locale,
    path: `/venues/${v.slug}`,
    title: `${v.name} | HRAVER`,
    description: v.description,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "EventVenue",
      name: v.name,
      address: v.address,
      maximumAttendeeCapacity: v.capacity,
      geo: { "@type": "GeoCoordinates", latitude: v.lat, longitude: v.lng },
    },
  });
}

export default function VenuePage({ loaderData: { venue, events } }: Route.ComponentProps) {
  const { t } = useTranslation();
  return (
    <>
      <Box h={{ base: "150px", md: "300px" }}>
        <ArtImage art={venue.art} />
      </Box>
      <Wrap mt={{ base: 6, md: 10 }}>
        <Heading as="h1" fontSize="clamp(2rem, 6vw, 4.5rem)" lineHeight={1.03} letterSpacing="-0.035em">
          {venue.name}
        </Heading>
        <Text mt={4} fontSize={{ base: "lg", md: "xl" }} maxW="52ch">
          {venue.description}
        </Text>
        <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "minmax(0, 7fr) minmax(0, 4fr)" }} gap={{ base: 12, lg: 20 }} mt={{ base: 10, md: 14 }}>
          <Box as="section">
            <Heading as="h2" fontSize={{ base: "2xl", md: "3xl" }} mb={5}>
              {t("venue.upcoming")}
            </Heading>
            {events.length ? events.map((e) => <EventLine key={e.id} event={e} showVenue={false} />) : <Text>{t("venue.none")}</Text>}
          </Box>
          <Stack gap={8}>
            <SimpleGrid gap={3}>
              <StreetMap height="260px" label={t("venue.map", { name: venue.name })} places={[{ lat: venue.lat, lng: venue.lng, label: venue.name }]} />
              <Text>
                {venue.address}
                <br />
                {t("venue.capacity", { count: venue.capacity })}
              </Text>
              <Box asChild display="inline-flex" alignItems="center" gap={2} fontWeight={600} color="brand.fg">
                <a href={`https://www.openstreetmap.org/directions?to=${venue.lat}%2C${venue.lng}`} target="_blank" rel="noreferrer">
                  <MapPin size={18} aria-hidden />
                  {t("event.directions")}
                </a>
              </Box>
            </SimpleGrid>
            <Box as="section" bg="lilac" p={6} borderRadius="card">
              <Heading as="h2" fontSize="xl" mb={2}>
                {t("venue.access")}
              </Heading>
              <Text>{venue.accessibility}</Text>
            </Box>
          </Stack>
        </Grid>
      </Wrap>
    </>
  );
}
