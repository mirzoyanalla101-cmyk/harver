import { Box, Button, chakra, Flex, Grid, Heading, Input, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import { ArrowRight, Search } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Form } from "react-router";
import { ArtImage } from "~/components/ArtImage";
import { ButtonLink, TextLink } from "~/components/Link";
import { Wrap } from "~/components/Wrap";
import { DaySeats } from "~/features/discovery/DaySeats";
import { EventCard, EventLine } from "~/features/discovery/EventCard";
import { PriceFrom } from "~/features/discovery/PriceFrom";
import { StatusTags } from "~/features/discovery/status";
import { i18nFor, isLocale } from "~/i18n";
import { addDays, dayParts, formatDay, localTime } from "~/lib/format";
import { useLocale } from "~/lib/hooks";
import { pageMeta } from "~/lib/seo";
import { listEvents, listVenues } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/home";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const [events, venues] = await Promise.all([listEvents(locale), listVenues(locale)]);
  const today = localTime(Date.now(), "Asia/Yerevan").day;
  const active = events.filter((e) => e.status !== "cancelled");
  const days = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(today, i);
    return { day, count: active.filter((e) => e.dates.some((d) => d.day === day)).length };
  });
  return { events: active, venues, days, today, site: siteUrl(request), locale };
}
export const headers = () => ({ "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=120" });

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  const { t } = i18nFor(data.locale);
  return pageMeta({
    site: data.site,
    locale: data.locale,
    path: "",
    title: t("meta.homeTitle"),
    description: t("meta.homeDescription"),
    jsonLd: { "@context": "https://schema.org", "@type": "WebSite", name: "HRAVER", url: `${data.site}/${data.locale}` },
  });
}

function SectionTitle({ children, to, label }: { children: ReactNode; to: string; label: string }) {
  return (
    <Flex justify="space-between" align="baseline" gap={4} mb={{ base: 5, md: 8 }} wrap="wrap">
      <Heading as="h2" fontSize={{ base: "2xl", md: "4xl" }} lineHeight={1.1}>
        {children}
      </Heading>
      <TextLink to={to} fontWeight={600} variant="underline">
        {label}
      </TextLink>
    </Flex>
  );
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { events, venues, days, today } = loaderData;
  const { t } = useTranslation();
  const locale = useLocale();
  // The next Saturday and Sunday, or what is left of this weekend.
  const weekday = dayParts(today).weekday;
  const weekend = [Math.max(5, weekday), 6].map((d) => addDays(today, d - weekday));
  const onWeekend = events.flatMap((e) => {
    const dates = e.dates.filter((d) => weekend.includes(d.day));
    return dates.length ? [{ ...e, dates }] : [];
  });
  const main = events.find((e) => e.slug === "seventeen-pianos") ?? events.find((e) => e.featured) ?? events[0];
  const rest = events.filter((e) => e !== main);
  const concerts = rest.filter((e) => e.category.slug === "concerts").slice(0, 4);
  const theatre = rest.filter((e) => e.category.slug === "theatre").slice(0, 5);
  const mainDate = main?.dates[0];
  return (
    <>
      <Box bg="pink" pt={{ base: 10, md: 16 }} overflow="hidden">
        <Wrap>
          <Heading as="h1" fontSize="clamp(2.1rem, 7.2vw, 6rem)" lineHeight={1} letterSpacing="-0.045em" maxW="15ch">
            {t("home.title")}
          </Heading>
          <Form action={`/${locale}/events`} role="search">
            <Flex mt={{ base: 7, md: 10 }} mb={{ base: 10, md: 14 }} maxW="620px" gap={2}>
              <Input
                name="q"
                type="search"
                aria-label={t("home.search")}
                placeholder={t("home.search")}
                h="54px"
                fontSize="md"
                borderWidth="2px"
                borderColor="ink"
                _placeholder={{ color: "slate" }}
              />
              <Button type="submit" h="54px" px={{ base: 4, md: 7 }} aria-label={t("home.searchButton")}>
                <Search aria-hidden />
                <Box as="span" hideBelow="md">
                  {t("home.searchButton")}
                </Box>
              </Button>
            </Flex>
          </Form>
        </Wrap>
        <DaySeats days={days} />
      </Box>

      {main && mainDate && (
        <Wrap mt={{ base: 14, md: 24 }}>
          <Grid templateColumns={{ base: "1fr", md: "5fr 7fr" }} gap={{ base: 6, md: 14 }} alignItems="center">
            <Box aspectRatio={{ base: 1, md: 5 / 6 }} borderRadius="card" overflow="hidden">
              <ArtImage art={main.art} />
            </Box>
            <Stack gap={4} align="start">
              <Text fontWeight={650}>{t("home.featured")}</Text>
              <Heading as="h2" fontSize="clamp(1.9rem, 5vw, 4.25rem)" lineHeight={1.02} letterSpacing="-0.035em">
                {main.title}
              </Heading>
              <Text fontSize={{ base: "lg", md: "xl" }} maxW="38ch">
                {main.summary}
              </Text>
              <Text fontWeight={600}>
                {formatDay(mainDate.day, locale)}, {mainDate.time}. {main.venue.name}
              </Text>
              <StatusTags event={main} />
              <Flex align="center" gap={5} mt={2} wrap="wrap">
                <ButtonLink to={`/events/${main.slug}`}>
                  {t("event.seeDates")}
                  <ArrowRight aria-hidden />
                </ButtonLink>
                <PriceFrom dates={main.dates} />
              </Flex>
            </Stack>
          </Grid>
        </Wrap>
      )}

      {onWeekend.length > 0 && (
        <Wrap mt={{ base: 14, md: 24 }}>
          <SectionTitle to={`/events?from=${weekend[0]}&to=${weekend[1]}`} label={t("home.all")}>
            {t("home.weekend")}
          </SectionTitle>
          <SimpleGrid columns={{ base: 1, lg: 2 }} columnGap={12}>
            {onWeekend.slice(0, 4).map((e) => (
              <EventLine key={e.id} event={e} />
            ))}
          </SimpleGrid>
        </Wrap>
      )}

      {concerts.length > 0 && (
        <Wrap mt={{ base: 14, md: 24 }}>
          <SectionTitle to="/events?category=concerts" label={t("home.all")}>
            {t("home.concerts")}
          </SectionTitle>
          <SimpleGrid columns={{ base: 2, lg: 4 }} columnGap={{ base: 4, md: 6 }} rowGap={8}>
            {concerts.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </SimpleGrid>
        </Wrap>
      )}

      {theatre.length > 0 && (
        <Box bg="sun" mt={{ base: 14, md: 24 }} py={{ base: 12, md: 20 }}>
          <Wrap>
            <SectionTitle to="/events?category=theatre" label={t("home.all")}>
              {t("home.theatre")}
            </SectionTitle>
            {theatre.map((e) => (
              <EventLine key={e.id} event={e} />
            ))}
          </Wrap>
        </Box>
      )}

      <Wrap mt={{ base: 14, md: 24 }}>
        <SectionTitle to="/venues" label={t("home.all")}>
          {t("home.venues")}
        </SectionTitle>
        <SimpleGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={{ base: 4, md: 6 }}>
          {venues.slice(0, 4).map((v) => (
            <chakra.article key={v.slug} position="relative">
              <Box aspectRatio={2} borderRadius="card" overflow="hidden">
                <ArtImage art={v.art} />
              </Box>
              <Heading as="h3" fontSize="lg" mt={3}>
                <TextLink to={`/venues/${v.slug}`} fontFamily="heading" _before={{ content: '""', position: "absolute", inset: 0 }}>
                  {v.name}
                </TextLink>
              </Heading>
              <Text fontSize="sm" color="fg.muted">
                {v.address}
              </Text>
            </chakra.article>
          ))}
        </SimpleGrid>
      </Wrap>
    </>
  );
}
