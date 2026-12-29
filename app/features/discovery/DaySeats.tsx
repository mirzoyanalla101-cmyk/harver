import { Box, chakra, Flex } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink } from "react-router";
import { dayParts, formatDay, weekdayName } from "~/lib/format";
import { useLocale } from "~/lib/hooks";

const Seat = chakra(RouterLink);
const colors = [
  { bg: "cobalt", color: "white" },
  { bg: "tomato", color: "ink" },
  { bg: "sun", color: "ink" },
  { bg: "ink", color: "white" },
];

/** The next two weeks as a row of seats. A lit seat is a night with something on. */
export function DaySeats({ days }: { days: { day: string; count: number }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  let lit = 0;
  return (
    <Box role="group" aria-label={t("home.days")} overflowX="auto" css={{ scrollbarWidth: "none", scrollSnapType: "x proximity" }} px={{ base: 4, md: 6 }} maxW="1328px" mx="auto">
      <Flex gap={{ base: 1.5, lg: 2 }} align="end" minW="max-content" pt={3}>
        {days.map(({ day, count }) => {
          const shape = {
            w: { base: "72px", lg: "calc((min(100vw, 1328px) - 48px - 13 * 8px) / 14)" },
            borderTopRadius: "full",
            pt: { base: 5, lg: 6 },
            pb: 4,
            textAlign: "center",
            css: { scrollSnapAlign: "start" },
          } as const;
          const inside = (
            <>
              <Box fontSize="sm" fontWeight={600}>
                {weekdayName(day, locale)}
              </Box>
              <Box fontFamily="heading" fontWeight={700} fontSize={{ base: "2xl", lg: "3xl" }} lineHeight={1.2}>
                {dayParts(day).date}
              </Box>
            </>
          );
          if (count === 0) {
            return (
              <Box key={day} {...shape} h={{ base: "104px", lg: "124px" }} borderWidth="2px" borderBottomWidth={0} borderColor="ink">
                {inside}
                <Box srOnly>{t("home.noEvents")}</Box>
              </Box>
            );
          }
          const look = colors[lit++ % colors.length];
          return (
            <Seat
              key={day}
              to={`/${locale}/events?from=${day}&to=${day}`}
              {...shape}
              {...look}
              h={{ base: "128px", lg: "156px" }}
              transition="padding .2s, height .2s"
              _hover={{ h: { base: "128px", lg: "172px" } }}
              _focusVisible={{ outlineOffset: "-5px", outlineColor: look?.color }}
              aria-label={`${formatDay(day, locale)}: ${t("home.dayEvents", { count })}`}
            >
              {inside}
              <Box fontSize="xs" mt={1} aria-hidden>
                {Array.from({ length: Math.min(count, 4) }, (_, i) => (
                  <Box as="span" key={i} display="inline-block" w="7px" h="7px" mx="2px" bg="currentColor" borderRadius="full" />
                ))}
              </Box>
            </Seat>
          );
        })}
      </Flex>
    </Box>
  );
}
