import { Box, type BoxProps } from "@chakra-ui/react";

/** The page's reading width: 1280px plus side margins. */
export function Wrap(props: BoxProps) {
  return <Box w="full" maxW="1328px" mx="auto" px={{ base: 4, md: 6 }} {...props} />;
}
