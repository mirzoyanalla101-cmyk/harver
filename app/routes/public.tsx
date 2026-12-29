import { Box } from "@chakra-ui/react";
import { Outlet } from "react-router";
import { Footer } from "~/components/Footer";
import { Header } from "~/components/Header";

export default function PublicLayout() {
  return (
    <Box minH="100dvh" display="flex" flexDirection="column">
      <Header />
      <Box as="main" id="content" flex="1" tabIndex={-1} outline="none">
        <Outlet />
      </Box>
      <Footer />
    </Box>
  );
}
