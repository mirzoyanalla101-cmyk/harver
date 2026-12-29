import { Box, Flex } from "@chakra-ui/react";

/** A row of seats standing on the edge of the next block. Decoration only. */
export function SeatRow({ colors }: { colors: string[] }) {
  return (
    <Flex aria-hidden overflow="hidden" h={{ base: "26px", md: "40px" }} justify="center" gap="4px">
      {Array.from({ length: 60 }, (_, i) => (
        <Box key={i} flex="none" w={{ base: "30px", md: "46px" }} bg={colors[(i * 7 + Math.floor(i / 5)) % colors.length]} borderTopRadius="full" h="200%" />
      ))}
    </Flex>
  );
}
