import { Button, type ButtonProps, Link as ChakraLink, type LinkProps } from "@chakra-ui/react";
import { Link as RouterLink } from "react-router";
import { useLocale } from "~/lib/hooks";

interface To {
  /** Path without the language, such as "/events". */ to: string;
}

export function TextLink({ to, children, ...rest }: LinkProps & To) {
  const locale = useLocale();
  return (
    <ChakraLink asChild color="inherit" textDecorationThickness="2px" textUnderlineOffset="4px" {...rest}>
      <RouterLink to={`/${locale}${to}`} prefetch="intent">
        {children}
      </RouterLink>
    </ChakraLink>
  );
}

export function ButtonLink({ to, children, ...rest }: ButtonProps & To) {
  const locale = useLocale();
  return (
    <Button asChild {...rest}>
      <RouterLink to={`/${locale}${to}`} prefetch="intent">
        {children}
      </RouterLink>
    </Button>
  );
}
