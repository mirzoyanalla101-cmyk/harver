import { Box, Button, CloseButton, Drawer, Flex, Grid, Heading, Portal, SegmentGroup, SimpleGrid, Text } from "@chakra-ui/react";
import { SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigation, useSearchParams } from "react-router";
import { StreetMap } from "~/components/StreetMap";
import { Wrap } from "~/components/Wrap";
import { Calendar } from "~/features/discovery/Calendar";
import { EventCard, EventLine } from "~/features/discovery/EventCard";
import { FilterPanel } from "~/features/discovery/FilterPanel";
import { readSearch } from "~/features/discovery/filters";
import { i18nFor, isLocale } from "~/i18n";
import { localTime } from "~/lib/format";
import { useLocale } from "~/lib/hooks";
import { pageMeta } from "~/lib/seo";
import { listEvents, listVenues } from "~/server/catalog";
import { siteUrl } from "~/server/site";
import type { Route } from "./+types/events";

export async function loader({ params, request }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const search = readSearch(new URL(request.url).searchParams);
  const [events, venues] = await Promise.all([listEvents(locale, search), listVenues(locale)]);
  return {
    events,
    venues: venues.map(({ slug, name }) => ({ slug, name })),
    search,
    thisMonth: localTime(Date.now(), "Asia/Yerevan").day.slice(0, 7),
    site: siteUrl(request),
    locale,
  };
}
export const headers = () => ({ "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=120" });

export function meta({ data }: Route.MetaArgs) {
  if (!data) return [];
  const { t } = i18nFor(data.locale);
  return pageMeta({ site: data.site, locale: data.locale, path: "/events", title: `${t("meta.eventsTitle")} | HRAVER`, description: t("meta.eventsDescription") });
}

export default function Events({ loaderData }: Route.ComponentProps) {
  const { events, venues, search, thisMonth } = loaderData;
  const { t } = useTranslation();
  const locale = useLocale();
  const [params, setParams] = useSearchParams();
  const loading = useNavigation().state === "loading";
  const set = (key: string, value: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        if (value && !(key === "sort" && value === "date") && !(key === "view" && value === "list")) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { preventScrollReset: true, replace: key === "q" || key === "maxPrice" },
    );
  const filterKeys = ["q", "category", "venue", "from", "to", "maxPrice"];
  const active = filterKeys.filter((k) => params.get(k)).length;
  const clear = () =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        filterKeys.forEach((k) => next.delete(k));
        return next;
      },
      { preventScrollReset: true },
    );
  const categories = [
    { slug: "concerts", name: t("nav.concerts") },
    { slug: "theatre", name: t("nav.theatre") },
  ];
  const panel = <FilterPanel values={search} categories={categories} venues={venues} onChange={set} onClear={clear} active={active > 0} />;
  const places = [...new Map(events.map((e) => [e.venue.slug, e.venue])).values()];
  const firstMonth = events[0]?.dates[0]?.day.slice(0, 7) ?? thisMonth;

  return (
    <Wrap pt={{ base: 8, md: 12 }}>
      <Heading as="h1" fontSize="clamp(2rem, 6vw, 4rem)" lineHeight={1.05} letterSpacing="-0.035em">
        {categories.find((c) => c.slug === search.category)?.name ?? t("events.title")}
      </Heading>
      <Flex mt={{ base: 5, md: 8 }} mb={6} justify="space-between" align="center" gap={3} wrap="wrap">
        <Text role="status" fontWeight={600}>
          {t("events.results", { count: events.length })}
        </Text>
        <Flex gap={2} align="center" wrap="wrap">
          <Drawer.Root placement="bottom">
            <Drawer.Trigger asChild>
              <Button hideFrom="lg" variant="outline" borderColor="ink" size="md">
                <SlidersHorizontal aria-hidden />
                {t("events.filters")}
                {active > 0 && ` (${active})`}
              </Button>
            </Drawer.Trigger>
            <Portal>
              <Drawer.Backdrop />
              <Drawer.Positioner>
                <Drawer.Content bg="white" borderTopRadius="card" maxH="88dvh">
                  <Drawer.Header>
                    <Drawer.Title>{t("events.filters")}</Drawer.Title>
                  </Drawer.Header>
                  <Drawer.Body>{panel}</Drawer.Body>
                  <Drawer.Footer>
                    <Drawer.ActionTrigger asChild>
                      <Button w="full">{t("events.results", { count: events.length })}</Button>
                    </Drawer.ActionTrigger>
                  </Drawer.Footer>
                  <Drawer.CloseTrigger asChild>
                    <CloseButton aria-label={t("nav.close")} />
                  </Drawer.CloseTrigger>
                </Drawer.Content>
              </Drawer.Positioner>
            </Portal>
          </Drawer.Root>
          <SegmentGroup.Root value={search.view} onValueChange={(e) => set("view", e.value ?? "list")} size="md" aria-label={t("events.view")} bg="lilac" borderRadius="control">
            <SegmentGroup.Indicator bg="white" borderRadius="control" />
            {(["list", "calendar", "map"] as const).map((v) => (
              <SegmentGroup.Item key={v} value={v}>
                <SegmentGroup.ItemText>{t(`events.${v}`)}</SegmentGroup.ItemText>
                <SegmentGroup.ItemHiddenInput />
              </SegmentGroup.Item>
            ))}
          </SegmentGroup.Root>
        </Flex>
      </Flex>
      <Grid templateColumns={{ base: "minmax(0, 1fr)", lg: "260px minmax(0, 1fr)" }} gap={12} alignItems="start">
        <Box hideBelow="lg" position="sticky" top="92px">
          {panel}
        </Box>
        <Box opacity={loading ? 0.55 : 1} transition="opacity .15s" aria-busy={loading}>
          {events.length === 0 && search.view !== "calendar" ? (
            <Box bg="lilac" borderRadius="card" p={{ base: 6, md: 10 }}>
              <Heading as="h2" fontSize="2xl">
                {t("events.empty")}
              </Heading>
              <Text mt={2} mb={active ? 5 : 0}>
                {t("events.emptyHelp")}
              </Text>
              {active > 0 && <Button onClick={clear}>{t("events.clear")}</Button>}
            </Box>
          ) : search.view === "calendar" ? (
            <Calendar events={events} month={search.month ?? firstMonth} onMonth={(m) => set("month", m)} />
          ) : search.view === "map" ? (
            <Box>
              <StreetMap
                height={{ base: "360px", md: "480px" }}
                label={t("events.mapHelp")}
                places={places.map((p) => ({
                  lat: p.lat,
                  lng: p.lng,
                  label: `${p.name} (${events.filter((e) => e.venue.slug === p.slug).length})`,
                  href: `/${locale}/venues/${p.slug}`,
                }))}
              />
              <Box mt={6}>
                {events.map((e) => (
                  <EventLine key={e.id} event={e} />
                ))}
              </Box>
            </Box>
          ) : (
            <SimpleGrid columns={{ base: 2, md: 3 }} columnGap={{ base: 4, md: 6 }} rowGap={{ base: 8, md: 12 }}>
              {events.map((e) => (
                <EventCard key={e.id} event={e} />
              ))}
            </SimpleGrid>
          )}
        </Box>
      </Grid>
    </Wrap>
  );
}
