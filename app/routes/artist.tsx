import { Box, Grid, Heading, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { data } from "react-router";
import { ArtImage } from "~/components/ArtImage";
import { Wrap } from "~/components/Wrap";
import { EventLine } from "~/features/discovery/EventCard";
import { isLocale } from "~/i18n";
import { pageMeta } from "~/lib/seo";
import { getArtist, listEvents } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/artist";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const [artist, events] = await Promise.all([getArtist(locale, params.slug), listEvents(locale, { artist: params.slug })]);
  if (!artist) throw data(null, { status: 404 });
  return { artist, events, site: siteUrl(request), locale };
}
export function meta({ data: d }: Route.MetaArgs) {
  if (!d) return [];
  return pageMeta({
    site: d.site,
    locale: d.locale,
    path: `/artists/${d.artist.slug}`,
    title: `${d.artist.name} | HRAVER`,
    description: d.artist.bio,
    jsonLd: { "@context": "https://schema.org", "@type": "PerformingGroup", name: d.artist.name, description: d.artist.bio },
  });
}

export default function ArtistPage({ loaderData: { artist, events } }: Route.ComponentProps) {
  const { t } = useTranslation();
  return (
    <Wrap pt={{ base: 8, md: 14 }}>
      <Grid templateColumns={{ base: "minmax(0, 1fr)", md: "minmax(0, 4fr) minmax(0, 7fr)" }} gap={{ base: 6, md: 14 }}>
        <Box aspectRatio={{ base: 1.3, md: 4 / 5 }} borderTopRadius="full" borderBottomRadius="card" overflow="hidden" alignSelf="start">
          <ArtImage art={artist.art} />
        </Box>
        <Box>
          <Heading as="h1" fontSize="clamp(1.9rem, 5.4vw, 4.25rem)" lineHeight={1.05} letterSpacing="-0.035em">
            {artist.name}
          </Heading>
          <Heading as="h2" fontSize="2xl" mt={{ base: 8, md: 12 }} mb={4}>
            {t("artist.upcoming")}
          </Heading>
          {events.length ? events.map((e) => <EventLine key={e.id} event={e} />) : <Text>{t("artist.none")}</Text>}
          <Text mt={8} fontSize="lg" maxW="56ch">
            {artist.bio}
          </Text>
        </Box>
      </Grid>
    </Wrap>
  );
}
