import { Box, Button, Flex, Heading, HStack, IconButton, SegmentGroup, Skeleton, Stack, Text } from "@chakra-ui/react";
import { ArrowLeft, Minus, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { data } from "react-router";
import { TextLink } from "~/components/Link";
import { Logo } from "~/components/Logo";
import { Select } from "~/components/Select";
import { bestSeats } from "~/features/seating/best";
import { Countdown } from "~/features/seating/Countdown";
import { Legend } from "~/features/seating/Legend";
import { SeatCanvas } from "~/features/seating/SeatCanvas";
import { SeatList } from "~/features/seating/SeatList";
import type { Seat } from "~/features/seating/types";
import { HoldError, useSeats } from "~/features/seating/useSeats";
import { i18nFor, isLocale } from "~/i18n";
import { formatDay, HOLD_MINUTES, MAX_SEATS, quote, SERVICE_FEE_PERCENT } from "~/lib/format";
import { useLocale, usePrice } from "~/lib/hooks";
import { listEvents } from "~/server/catalog";
import type { Route } from "./+types/seats";

export async function loader({ params }: Route.LoaderArgs) {
  const locale = isLocale(params.lang) ? params.lang : "en";
  const [event] = await listEvents(locale, { slug: params.slug });
  const date = event?.dates.find((d) => d.id === Number(params.dateId));
  if (!event || !date?.seated) throw data(null, { status: 404 });
  return { title: event.title, slug: event.slug, venue: event.venue.name, status: event.status, date, onSale: event.status !== "cancelled" && date.startsAt > Date.now(), locale };
}

export function meta({ data: d }: Route.MetaArgs) {
  return d ? [{ title: `${i18nFor(d.locale).t("meta.seatsTitle", { title: d.title })} | HRAVER` }, { name: "robots", content: "noindex" }] : [];
}

type Notice = { tone: "bad" | "info"; text: string; lost?: Seat[] };

export default function Seats({ loaderData }: Route.ComponentProps) {
  const { title, slug, venue, date, onSale } = loaderData;
  const { t } = useTranslation();
  const locale = useLocale();
  const price = usePrice();
  const { map, taken, hold, holdReady, states, place, release, expire } = useSeats(date.id, locale);
  const [draft, setDraft] = useState<number[] | null>(null);
  const [mode, setMode] = useState("map");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [people, setPeople] = useState(2);
  const [zone, setZone] = useState("");
  const [focus, setFocus] = useState<{ key: number; seats: Seat[] } | null>(null);

  const byId = useMemo(() => new Map(map.data?.seats.map((s) => [s.id, s])), [map.data]);
  // Until the visitor changes something, the selection is whatever they already hold.
  const wanted = draft ?? hold?.seats ?? [];
  const chosen = wanted.flatMap((id) => {
    const seat = byId.get(id);
    return seat && (states.get(id) ?? "free") === "free" ? [seat] : [];
  });
  const lostNow = wanted.flatMap((id) => {
    const seat = byId.get(id);
    return seat && (states.get(id) ?? "free") !== "free" ? [seat] : [];
  });
  const selected = useMemo(() => new Set(chosen.map((s) => s.id)), [chosen]);
  const seatName = (s: Seat) => t("seats.seat", { row: s.row, number: s.number });
  const sums = quote(chosen.map((s) => map.data?.zones[s.zone]?.price ?? 0));
  const changed = hold !== null && (hold.seats.length !== chosen.length || hold.seats.some((id) => !selected.has(id)));
  const ids = chosen.map((s) => s.id);
  // Someone took a seat between choosing and holding: say so straight away.
  const shownNotice: Notice | null = lostNow.length ? { tone: "bad", text: t("seats.taken", { seats: lostNow.map(seatName).join("; ") }), lost: lostNow } : notice;

  const toggle = (seat: Seat) => {
    if (!onSale || !holdReady) return;
    if (selected.has(seat.id)) setDraft(ids.filter((id) => id !== seat.id));
    else if ((states.get(seat.id) ?? "free") !== "free") return;
    else if (ids.length >= MAX_SEATS) {
      setNotice({ tone: "info", text: t("seats.max", { count: MAX_SEATS }) });
      return;
    } else setDraft([...ids, seat.id]);
    setNotice(null);
  };

  const suggest = (count: number, near?: Seat[], keep: number[] = []) => {
    if (!map.data) return;
    const target = near?.length
      ? { x: near.reduce((s, r) => s + r.x, 0) / near.length, y: near.reduce((s, r) => s + r.y, 0) / near.length }
      : { x: map.data.stage.x + map.data.stage.width / 2, y: map.data.stage.y + map.data.stage.height };
    const found = bestSeats({
      seats: map.data.seats,
      count,
      target,
      zone: near || zone === "" ? undefined : Number(zone),
      isFree: (id) => (states.get(id) ?? "free") === "free" && !keep.includes(id),
    });
    if (!found) {
      setDraft(keep.length || hold ? keep : null);
      setNotice({ tone: "info", text: t("seats.notFound", { count }) });
      return;
    }
    setDraft([...keep, ...found.map((s) => s.id)]);
    setNotice(null);
    setFocus((f) => ({ key: (f?.key ?? 0) + 1, seats: found }));
  };

  const submit = () => {
    setNotice(null);
    place.mutate(ids, {
      onSuccess: () => setDraft(null),
      onError: (error) => {
        const reason = error instanceof HoldError ? error.reason : "failed";
        if (reason === "taken") return; // shown through lostNow
        setNotice({ tone: "bad", text: reason === "busy" ? t("seats.busy") : reason === "not_on_sale" ? t("seats.notOnSale") : t("seats.failed") });
      },
    });
  };
  const letGo = () =>
    release.mutate(undefined, {
      onSuccess: () => {
        setDraft(null);
        setNotice({ tone: "info", text: t("seats.released") });
      },
      onError: () => setNotice({ tone: "bad", text: t("seats.failed") }),
    });
  const timeUp = () => {
    setDraft(hold?.seats ?? null);
    expire();
    setNotice({ tone: "bad", text: t("seats.expired") });
  };

  const busy = place.isPending || release.isPending;
  const holding = hold !== null && !changed;
  return (
    <Flex direction="column" h="100dvh" bg="white">
      <Flex as="header" align="center" gap={{ base: 3, md: 6 }} px={{ base: 3, md: 6 }} h={{ base: "60px", md: "72px" }} flex="none" borderBottomWidth="1px">
        <TextLink to={`/events/${slug}`} aria-label={t("seats.back")} p={2}>
          <ArrowLeft aria-hidden />
        </TextLink>
        <Box flex="1" minW={0}>
          <Heading as="h1" fontSize={{ base: "sm", md: "lg" }} lineHeight={1.2} truncate>
            {title}
          </Heading>
          <Text fontSize={{ base: "xs", md: "sm" }} truncate>
            {formatDay(date.day, locale)}, {date.time}. {venue}
          </Text>
        </Box>
        <Box hideBelow="lg">
          <Logo />
        </Box>
      </Flex>

      <Flex as="main" flex="1" minH={0} direction={{ base: "column", lg: "row" }}>
        <Flex as="section" aria-label={t("seats.title")} direction="column" flex="1" minH={0} minW={0}>
          <Flex align="center" gap={{ base: 3, md: 5 }} px={{ base: 3, md: 6 }} py={2} flex="none">
            <SegmentGroup.Root size="sm" value={mode} onValueChange={(e) => setMode(e.value ?? "map")} aria-label={t("seats.mode")} bg="lilac" borderRadius="control" flex="none">
              <SegmentGroup.Indicator bg="white" borderRadius="control" />
              {(["map", "list"] as const).map((v) => (
                <SegmentGroup.Item key={v} value={v}>
                  <SegmentGroup.ItemText>{t(`seats.${v}`)}</SegmentGroup.ItemText>
                  <SegmentGroup.ItemHiddenInput />
                </SegmentGroup.Item>
              ))}
            </SegmentGroup.Root>
            <Box minW={0} flex="1">
              {map.data && <Legend zones={map.data.zones} />}
            </Box>
          </Flex>
          <Box flex="1" minH={0} position="relative">
            {map.isError ? (
              <Stack align="start" p={6} role="alert">
                <Text>{t("seats.error")}</Text>
                <Button onClick={() => void map.refetch()}>{t("seats.retry")}</Button>
              </Stack>
            ) : !map.data || !taken.data ? (
              <Stack align="center" justify="center" h="full" gap={3} p={8} role="status" aria-label={t("seats.loading")}>
                {[30, 50, 62, 72, 80].map((w) => (
                  <Skeleton key={w} w={`${w}%`} h={{ base: "20px", md: "34px" }} borderTopRadius="full" />
                ))}
              </Stack>
            ) : mode === "map" ? (
              <SeatCanvas map={map.data} states={states} selected={selected} onToggle={toggle} focus={focus} />
            ) : (
              <SeatList map={map.data} states={states} selected={selected} onToggle={toggle} />
            )}
            {taken.isError && taken.data && (
              <Text role="status" position="absolute" top={2} left={3} right={3} bg="sun" px={4} py={2} borderRadius="control" fontWeight={600}>
                {t("seats.offline")}
              </Text>
            )}
          </Box>
        </Flex>

        <Box
          as="aside"
          aria-label={t("seats.yours")}
          w={{ base: "full", lg: "380px" }}
          maxH={{ base: "50dvh", lg: "none" }}
          flex="none"
          overflowY="auto"
          borderTopWidth={{ base: "1px", lg: 0 }}
          borderLeftWidth={{ lg: "1px" }}
          p={{ base: 3, md: 6 }}
        >
          <Stack gap={{ base: 3, md: 5 }}>
            {!onSale && <Text fontWeight={650}>{t("seats.notOnSale")}</Text>}
            {hold && <Countdown key={hold.expiresAt} hold={hold} onExpire={timeUp} />}
            <Box aria-live="polite" mb={shownNotice ? 0 : { base: -3, md: -5 }}>
              {shownNotice && (
                <Box bg={shownNotice.tone === "bad" ? "#FFE4DE" : "lilac"} borderRadius="control" p={3}>
                  <Text fontWeight={600}>{shownNotice.text}</Text>
                  {shownNotice.lost && (
                    <Button size="sm" mt={2} onClick={() => suggest(shownNotice.lost?.length ?? 1, shownNotice.lost, ids)}>
                      {t("seats.nearby")}
                    </Button>
                  )}
                </Box>
              )}
            </Box>
            {onSale && !hold && chosen.length === 0 && !shownNotice?.lost && (
              <Box>
                <Heading as="h2" fontSize={{ base: "md", md: "xl" }} mb={{ base: 2, md: 4 }}>
                  {t("seats.best")}
                </Heading>
                <Flex gap={3} align="end" wrap={{ base: "nowrap", lg: "wrap" }}>
                  <Box flex="none">
                    <Text fontSize="sm" fontWeight={500} mb={1.5} id="people">
                      {t("seats.people")}
                    </Text>
                    <HStack role="group" aria-labelledby="people" gap={1}>
                      <IconButton size="lg" variant="outline" borderColor="slate" aria-label={t("seats.less")} disabled={people <= 1} onClick={() => setPeople(people - 1)}>
                        <Minus />
                      </IconButton>
                      <Text w="32px" textAlign="center" fontWeight={700} fontSize="lg" aria-live="polite">
                        {people}
                      </Text>
                      <IconButton size="lg" variant="outline" borderColor="slate" aria-label={t("seats.more")} disabled={people >= MAX_SEATS} onClick={() => setPeople(people + 1)}>
                        <Plus />
                      </IconButton>
                    </HStack>
                  </Box>
                  <Box flex="1" minW="110px">
                    <Select
                      label={t("seats.anyZone")}
                      hideLabel
                      value={zone}
                      onChange={setZone}
                      options={[
                        { value: "", label: t("seats.anyZone") },
                        ...(map.data?.zones ?? []).map((z, i) => ({ value: String(i), label: `${z.name}, ${price.money(z.price)}` })),
                      ]}
                    />
                  </Box>
                </Flex>
                <Button w="full" mt={3} disabled={!map.data || !taken.data || !holdReady} onClick={() => suggest(people)}>
                  {t("seats.find")}
                </Button>
              </Box>
            )}
            <Box>
              <Heading as="h2" fontSize={{ base: "md", md: "xl" }} hideBelow={chosen.length ? undefined : "lg"}>
                {t("seats.yours")}
              </Heading>
              {chosen.length === 0 ? (
                <Text mt={{ base: 0, lg: 2 }} fontSize={{ base: "sm", lg: "md" }}>
                  {t("seats.none")}
                </Text>
              ) : (
                <>
                  <Box as="ul" listStyleType="none" mt={2}>
                    {chosen.map((s) => {
                      const z = map.data?.zones[s.zone];
                      return (
                        <Flex as="li" key={s.id} align="center" gap={3} borderTopWidth="1px" py={1.5}>
                          <Box
                            w="26px"
                            h="26px"
                            flex="none"
                            borderRadius="13px 13px 4px 4px"
                            bg={z?.color}
                            color={z?.code === "A" || z?.code === "B" ? "ink" : "white"}
                            display="grid"
                            placeItems="center"
                            fontWeight={700}
                            fontSize="sm"
                          >
                            {z?.code}
                          </Box>
                          <Box flex="1" minW={0}>
                            <Text fontWeight={600} lineHeight={1.3}>
                              {seatName(s)}
                            </Text>
                            <Text fontSize="sm" color="fg.muted" truncate>
                              {map.data?.sections[s.section]?.name}
                            </Text>
                          </Box>
                          <Text>{price.money(z?.price ?? 0)}</Text>
                          <IconButton size="sm" variant="ghost" aria-label={t("seats.remove", { seat: seatName(s) })} disabled={busy || !onSale} onClick={() => toggle(s)}>
                            <X />
                          </IconButton>
                        </Flex>
                      );
                    })}
                  </Box>
                  <Box as="dl" borderTopWidth="2px" borderColor="ink" pt={2} mt={1}>
                    {[
                      [t("seats.subtotal"), price.money(sums.subtotal)],
                      [t("seats.fee", { percent: SERVICE_FEE_PERCENT }), price.money(sums.fee)],
                    ].map(([k, v]) => (
                      <Flex key={k} justify="space-between" fontSize="sm">
                        <Box as="dt">{k}</Box>
                        <Box as="dd">{v}</Box>
                      </Flex>
                    ))}
                    <Flex justify="space-between" align="baseline" mt={1} fontWeight={700} fontSize="xl">
                      <Box as="dt">{t("seats.total")}</Box>
                      <Box as="dd" textAlign="end">
                        {price.money(sums.total)}
                        {price.approx(sums.total) && (
                          <Box as="span" display="block" fontSize="sm" fontWeight={400}>
                            {price.approx(sums.total)}
                          </Box>
                        )}
                      </Box>
                    </Flex>
                  </Box>
                </>
              )}
            </Box>
            {(chosen.length > 0 || hold) && onSale && (
              <Stack gap={2} position="sticky" bottom={{ base: -3, md: -6 }} bg="white" py={2}>
                {!holding && chosen.length > 0 && (
                  <Button w="full" onClick={submit} loading={place.isPending} loadingText={t("seats.holding")}>
                    {hold ? t("seats.update") : t("seats.hold", { count: HOLD_MINUTES })}
                  </Button>
                )}
                {hold && (
                  <Button w="full" variant="outline" borderColor="ink" onClick={letGo} loading={release.isPending}>
                    {t("seats.release")}
                  </Button>
                )}
                {holding && <Text fontSize="sm">{t("seats.payment")}</Text>}
              </Stack>
            )}
          </Stack>
        </Box>
      </Flex>
    </Flex>
  );
}
