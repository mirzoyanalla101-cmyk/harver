import { Box, Button, chakra, CloseButton, Drawer, Flex, HStack, Portal, Stack } from "@chakra-ui/react";
import { Menu } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useLocation } from "react-router";
import { useLocale } from "~/lib/hooks";
import { Logo } from "./Logo";
import { Preferences } from "./Preferences";
import { Wrap } from "./Wrap";

const Item = chakra(RouterLink);

export function Header() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const links = [
    { to: "/events", label: t("nav.events") },
    { to: "/events?category=concerts", label: t("nav.concerts") },
    { to: "/events?category=theatre", label: t("nav.theatre") },
    { to: "/venues", label: t("nav.venues") },
  ];
  const category = new URLSearchParams(search).get("category");
  const isCurrent = (to: string) => {
    const [path, query] = to.split("?");
    if (pathname !== `/${locale}${path}`) return false;
    return path !== "/events" || (query ? `category=${category}` === query : !category);
  };
  return (
    <Box as="header" bg="white" position="sticky" top={0} zIndex={20} borderBottomWidth="1px">
      <chakra.a href="#content" position="absolute" left={4} top={-20} _focus={{ top: 3 }} bg="ink" color="white" px={4} py={2} zIndex={30} borderRadius="control">
        {t("nav.skip")}
      </chakra.a>
      <Wrap>
        <Flex h="68px" align="center" justify="space-between" gap={6}>
          <Item to={`/${locale}`} aria-label={t("nav.home")} py={2}>
            <Logo />
          </Item>
          <HStack as="nav" gap={7} hideBelow="lg" flex="1" ps={4}>
            {links.map((l) => (
              <Item
                key={l.to}
                to={`/${locale}${l.to}`}
                prefetch="intent"
                aria-current={isCurrent(l.to) ? "page" : undefined}
                fontWeight={600}
                py={2}
                borderBottomWidth="3px"
                borderColor="transparent"
                _hover={{ borderColor: "lilacDeep" }}
                _currentPage={{ borderColor: "tomato" }}
              >
                {l.label}
              </Item>
            ))}
          </HStack>
          <Box hideBelow="lg">
            <Preferences />
          </Box>
          <Drawer.Root open={open} onOpenChange={(e) => setOpen(e.open)} size="full">
            <Drawer.Trigger asChild>
              <Button hideFrom="lg" variant="ghost" size="md" px={2}>
                <Menu aria-hidden /> {t("nav.menu")}
              </Button>
            </Drawer.Trigger>
            <Portal>
              <Drawer.Positioner>
                <Drawer.Content bg="sun">
                  <Drawer.Header justifyContent="space-between" h="68px">
                    <Drawer.Title srOnly>{t("nav.menu")}</Drawer.Title>
                    <Logo />
                  </Drawer.Header>
                  <Drawer.Body>
                    <Stack as="nav" gap={0}>
                      {links.map((l) => (
                        <Item
                          key={l.to}
                          to={`/${locale}${l.to}`}
                          onClick={() => setOpen(false)}
                          fontFamily="heading"
                          fontWeight={650}
                          fontSize="clamp(1.5rem, 8vw, 2.25rem)"
                          py={3}
                        >
                          {l.label}
                        </Item>
                      ))}
                    </Stack>
                    <Box mt={8}>
                      <Preferences onNavigate={() => setOpen(false)} />
                    </Box>
                  </Drawer.Body>
                  <Drawer.CloseTrigger asChild>
                    <CloseButton aria-label={t("nav.close")} size="lg" color="ink" />
                  </Drawer.CloseTrigger>
                </Drawer.Content>
              </Drawer.Positioner>
            </Portal>
          </Drawer.Root>
        </Flex>
      </Wrap>
    </Box>
  );
}
