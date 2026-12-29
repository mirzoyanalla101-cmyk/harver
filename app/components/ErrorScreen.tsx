import { Box, Heading, Text } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { ButtonLink } from "./Link";
import { SeatRow } from "./SeatRow";
import { Wrap } from "./Wrap";

export function ErrorScreen({ kind }: { kind: "notFound" | "broken" | "setup" }) {
  const { t } = useTranslation();
  const text = {
    notFound: [t("error.notFound"), t("error.notFoundText")],
    broken: [t("error.title"), t("error.text")],
    setup: [t("error.setup"), t("error.setupText")],
  }[kind];
  return (
    <Box as="main" minH="100dvh" bg="pink" display="flex" flexDirection="column" justifyContent="space-between">
      <Wrap py={{ base: 16, md: 28 }}>
        <Heading as="h1" fontSize="clamp(2rem, 7vw, 4.5rem)" lineHeight={1.05} maxW="14ch">
          {text[0]}
        </Heading>
        <Text mt={6} mb={8} maxW="52ch" fontSize="lg">
          {text[1]}
        </Text>
        {kind !== "setup" && <ButtonLink to="">{t("error.home")}</ButtonLink>}
      </Wrap>
      <SeatRow colors={["ink", "ink", "ink", "ink", "tomato"]} />
    </Box>
  );
}
