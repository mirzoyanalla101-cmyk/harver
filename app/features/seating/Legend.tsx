import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import { Accessibility, Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { usePrice } from "~/lib/hooks";
import type { SeatMapData } from "./types";

const Mark = ({ children, ...rest }: { children?: ReactNode; bg?: string; color?: string; borderWidth?: string; backgroundImage?: string; borderRadius?: string }) => (
  <Box w="20px" h="20px" flex="none" borderRadius="10px 10px 3px 3px" display="grid" placeItems="center" fontSize="11px" fontWeight={700} {...rest}>
    {children}
  </Box>
);

export function Legend({ zones }: { zones: SeatMapData["zones"] }) {
  const { t } = useTranslation();
  const price = usePrice();
  return (
    <Flex
      role="group"
      aria-label={t("seats.legend")}
      gap={{ base: 3, md: 5 }}
      rowGap={1.5}
      fontSize="sm"
      wrap={{ base: "nowrap", lg: "wrap" }}
      overflowX="auto"
      css={{ scrollbarWidth: "none", "& > *": { flex: "none" } }}
      tabIndex={0}
    >
      {zones.map((z) => (
        <HStack key={z.code} gap={1.5}>
          <Mark bg={z.color} color={z.code === "A" || z.code === "B" ? "ink" : "white"}>
            {z.code}
          </Mark>
          <Text fontWeight={600}>{price.money(z.price)}</Text>
        </HStack>
      ))}
      <HStack gap={1.5}>
        <Mark bg="ink" color="white">
          <Check size={13} strokeWidth={3} />
        </Mark>
        {t("seats.selected")}
      </HStack>
      <HStack gap={1.5}>
        <Mark borderWidth="1px" backgroundImage="repeating-linear-gradient(135deg, #5C5773 0 2px, #fff 2px 5px)" />
        {t("seats.held")}
      </HStack>
      <HStack gap={1.5}>
        <Mark color="slate">
          <X size={15} />
        </Mark>
        {t("seats.sold")}
      </HStack>
      <HStack gap={1.5}>
        <Mark bg="cobalt" color="white" borderRadius="4px">
          <Accessibility size={14} />
        </Mark>
        {t("seats.accessible")}
      </HStack>
    </Flex>
  );
}
