import { Box, Button, Flex, Heading, Stack } from "@chakra-ui/react";
import { Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Select } from "~/components/Select";
import { usePrice } from "~/lib/hooks";
import type { Seat, SeatMapData, SeatState } from "./types";

interface Props {
  map: Omit<SeatMapData, "seats"> & { seats: Seat[] };
  states: Map<number, SeatState>;
  selected: Set<number>;
  onToggle: (seat: Seat) => void;
}

/** The same seats as the map, as ordinary buttons. */
export function SeatList({ map, states, selected, onToggle }: Props) {
  const { t } = useTranslation();
  const price = usePrice();
  const [section, setSection] = useState(0);
  const rows = new Map<string, Seat[]>();
  for (const seat of map.seats) {
    if (seat.section !== section || ((states.get(seat.id) ?? "free") !== "free" && !selected.has(seat.id))) continue;
    rows.set(seat.row, [...(rows.get(seat.row) ?? []), seat]);
  }
  return (
    <Box p={{ base: 4, md: 6 }} overflowY="auto" h="full" tabIndex={0} role="region" aria-label={t("seats.list")}>
      <Box maxW="360px" mb={6}>
        <Select
          label={t("seats.section")}
          value={String(section)}
          onChange={(v) => setSection(Number(v))}
          options={map.sections.map((s, i) => ({ value: String(i), label: s.name }))}
        />
      </Box>
      <Stack gap={5}>
        {[...rows].map(([row, seats]) => {
          const zone = map.zones[seats[0]?.zone ?? 0];
          return (
            <Box key={row} role="group" aria-label={t("seats.row", { row })}>
              <Heading as="h3" fontSize="md" mb={2} fontFamily="body">
                {t("seats.row", { row })}
                {zone && `, ${zone.name}, ${price.money(zone.price)}`}
              </Heading>
              <Flex wrap="wrap" gap={2}>
                {seats.map((seat) => {
                  const on = selected.has(seat.id);
                  return (
                    <Button
                      key={seat.id}
                      size="md"
                      minW="48px"
                      px={3}
                      variant={on ? "solid" : "outline"}
                      bg={on ? "ink" : "white"}
                      color={on ? "white" : "ink"}
                      borderColor="slate"
                      aria-pressed={on}
                      onClick={() => onToggle(seat)}
                      aria-label={`${t("seats.seat", { row, number: seat.number })}${seat.accessible ? `, ${t("seats.accessible")}` : ""}`}
                    >
                      {on && <Check aria-hidden />}
                      {seat.number}
                      {seat.accessible && (
                        <Box as="span" aria-hidden fontSize="xs">
                          ({t("seats.accessible")})
                        </Box>
                      )}
                    </Button>
                  );
                })}
              </Flex>
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
