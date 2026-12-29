import { Box } from "@chakra-ui/react";
import { useTranslation } from "react-i18next";
import { usePrice } from "~/lib/hooks";
import type { EventDate } from "~/server/catalog";

export function PriceFrom({ dates }: { dates: Pick<EventDate, "minPrice" | "maxPrice">[] }) {
  const { t } = useTranslation();
  const price = usePrice();
  const min = Math.min(...dates.map((d) => d.minPrice ?? Infinity));
  const max = Math.max(...dates.map((d) => d.maxPrice ?? 0));
  if (!Number.isFinite(min)) return null;
  const approx = price.approx(min);
  return (
    <Box as="span">
      <Box as="span" fontWeight={650}>
        {min === max ? price.amd(min) : t("price.from", { price: price.amd(min) })}
      </Box>
      {approx && (
        <Box as="span" color="fg.muted" fontSize="sm">
          {" "}
          {approx}
        </Box>
      )}
    </Box>
  );
}
