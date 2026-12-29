import { Box, chakra, Heading, SimpleGrid, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { ArtImage } from "~/components/ArtImage";
import { TextLink } from "~/components/Link";
import { StreetMap } from "~/components/StreetMap";
import { Wrap } from "~/components/Wrap";
import { i18nFor, isLocale } from "~/i18n";
import { useLocale } from "~/lib/hooks";
import { pageMeta } from "~/lib/seo";
import { listVenues } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/venues";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  return { venues: await listVenues(locale), site: siteUrl(request), locale };
}
export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  const { t } = i18nFor(data.locale);
  return pageMeta({ site: data.site, locale: data.locale, path: "/venues", title: `${t("meta.venuesTitle")} | HRAVER`, description: t("meta.venuesDescription") });
}

export default function Venues({ loaderData: { venues } }: Route.ComponentProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <Wrap pt={{ base: 8, md: 12 }}>
      <Heading as="h1" fontSize="clamp(2rem, 6vw, 4rem)" lineHeight={1.05} letterSpacing="-0.035em" mb={{ base: 6, md: 10 }}>
        {t("venue.title")}
      </Heading>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={{ base: 8, md: 10 }}>
        {venues.map((v) => (
          <chakra.article key={v.slug} position="relative">
            <Box aspectRatio={2} borderRadius="card" overflow="hidden">
              <ArtImage art={v.art} />
            </Box>
            <Heading as="h2" fontSize="2xl" mt={4}>
              <TextLink to={`/venues/${v.slug}`} fontFamily="heading" _before={{ content: '""', position: "absolute", inset: 0 }}>
                {v.name}
              </TextLink>
            </Heading>
            <Text color="fg.muted">
              {v.address}. {t("venue.capacity", { count: v.capacity })}
            </Text>
            <Text mt={2} maxW="56ch">
              {v.description}
            </Text>
          </chakra.article>
        ))}
      </SimpleGrid>
      <Box mt={{ base: 10, md: 16 }}>
        <StreetMap
          height={{ base: "340px", md: "460px" }}
          label={t("venue.title")}
          places={venues.map((v) => ({ lat: v.lat, lng: v.lng, label: v.name, href: `/${locale}/venues/${v.slug}` }))}
        />
      </Box>
    </Wrap>
  );
}
