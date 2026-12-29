import { Box, Flex, Link, Stack, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { useRoot } from "~/root";
import { TextLink } from "./Link";
import { Logo } from "./Logo";
import { SeatRow } from "./SeatRow";
import { Wrap } from "./Wrap";

export function Footer() {
  const { t } = useTranslation();
  const root = useRoot();
  return (
    <Box as="footer" mt={{ base: 16, md: 24 }}>
      <SeatRow colors={["cobalt", "tomato", "sun", "pine", "pink"]} />
      <Box bg="ink" color="white">
        <Wrap py={{ base: 10, md: 14 }}>
          <Flex direction={{ base: "column", md: "row" }} justify="space-between" gap={8}>
            <Stack gap={4} maxW="42ch">
              <Logo color="#fff" />
              <Text>{t("footer.about")}</Text>
            </Stack>
            <Stack as="nav" aria-label={t("footer.explore")} gap={2} fontWeight={600}>
              <TextLink to="/events">{t("nav.events")}</TextLink>
              <TextLink to="/venues">{t("nav.venues")}</TextLink>
            </Stack>
          </Flex>
          <Stack gap={1} mt={10} fontSize="sm" color="lilacDeep">
            {!root?.live && <Text>{t("sample")}</Text>}
            {root?.rates && (
              <Text>
                {t("footer.rates")}{" "}
                <Link href="https://www.exchangerate-api.com" color="inherit" textDecoration="underline">
                  Exchange Rate API
                </Link>
              </Text>
            )}
          </Stack>
        </Wrap>
      </Box>
    </Box>
  );
}
