import { Box, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { HOLD_MINUTES } from "~/lib/format";
import type { MyHold } from "./useSeats";

export function Countdown({ hold, onExpire }: { hold: MyHold; onExpire: () => void }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  const done = useRef(onExpire);
  useEffect(() => {
    done.current = onExpire;
  });
  const left = Math.max(0, hold.expiresAt - (now + hold.offset));
  useEffect(() => {
    // Phones pause timers in the background; the clock is read again on return.
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 500);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const over = left === 0;
  useEffect(() => {
    if (over) done.current();
  }, [over]);
  const seconds = Math.ceil(left / 1000);
  const hurry = seconds <= 120;
  return (
    <Box bg={hurry ? "tomato" : "sun"} borderRadius="card" px={4} py={{ base: 2, lg: 4 }} position="relative" overflow="hidden">
      <Box
        position="absolute"
        insetBlock={0}
        left={0}
        bg="blackAlpha.200"
        style={{ width: `${Math.min(100, (left / (HOLD_MINUTES * 60_000)) * 100)}%` }}
        transition="width .5s linear"
        aria-hidden
      />
      <Box position="relative" display={{ base: "flex", lg: "block" }} flexWrap="wrap" alignItems="center" justifyContent="space-between" columnGap={3}>
        <Text fontWeight={600}>{t("seats.held", { count: hold.seats.length })}</Text>
        <Text role="timer" fontFamily="heading" fontWeight={700} fontSize={{ base: "2xl", lg: "3xl" }} lineHeight={1.2} fontVariantNumeric="tabular-nums">
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </Text>
        <Text aria-live="assertive" fontSize="sm" fontWeight={600}>
          {hurry ? t("seats.hurry") : ""}
        </Text>
      </Box>
    </Box>
  );
}
