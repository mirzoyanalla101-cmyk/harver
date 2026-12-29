import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
import { artColors } from "~/lib/art";

const config = defineConfig({
  theme: {
    breakpoints: { sm: "480px", md: "768px", lg: "1024px", xl: "1440px" },
    tokens: {
      colors: {
        cobalt: { value: artColors.b },
        cobaltDeep: { value: "#1F2FC4" },
        tomato: { value: artColors.t },
        pink: { value: artColors.p },
        sun: { value: artColors.y },
        pine: { value: artColors.g },
        ink: { value: artColors.k },
        lilac: { value: "#F3F1FB" },
        lilacDeep: { value: artColors.l },
        slate: { value: "#5C5773" },
        line: { value: "#D5D1E3" },
        amber: { value: "#8A5300" },
        danger: { value: "#C4162A" },
      },
      fonts: {
        heading: { value: "'Unbounded Variable', 'Noto Sans Armenian Variable', 'Noto Sans Variable', system-ui, sans-serif" },
        body: { value: "'Noto Sans Variable', 'Noto Sans Armenian Variable', system-ui, sans-serif" },
      },
      radii: { control: { value: "6px" }, card: { value: "12px" } },
      shadows: { float: { value: "0 8px 28px rgb(27 23 48 / 0.18)" } },
    },
    semanticTokens: {
      colors: {
        bg: { DEFAULT: { value: "#FFFFFF" }, subtle: { value: "{colors.lilac}" } },
        fg: { DEFAULT: { value: "{colors.ink}" }, muted: { value: "{colors.slate}" } },
        border: { DEFAULT: { value: "{colors.line}" } },
        brand: {
          solid: { value: "{colors.cobalt}" },
          contrast: { value: "white" },
          fg: { value: "{colors.cobaltDeep}" },
          muted: { value: "{colors.lilacDeep}" },
          subtle: { value: "{colors.lilac}" },
          emphasized: { value: "{colors.lilacDeep}" },
          focusRing: { value: "{colors.cobalt}" },
          border: { value: "{colors.cobalt}" },
        },
      },
    },
    recipes: {
      button: { base: { borderRadius: "control", fontWeight: 650, colorPalette: "brand" }, defaultVariants: { size: "lg" } },
      input: { base: { borderRadius: "control", bg: "white" }, variants: { variant: { outline: { borderColor: "slate", bg: "white" } } }, defaultVariants: { size: "lg" } },
      heading: { base: { fontFamily: "heading", fontWeight: 650, letterSpacing: "-0.02em", textWrap: "balance" } },
    },
  },
  globalCss: {
    html: { colorPalette: "brand", scrollBehavior: "smooth", scrollPaddingTop: "88px" },
    body: { bg: "bg", color: "fg", fontFamily: "body", lineHeight: 1.55, overflowWrap: "break-word" },
    "a, button, select, input, [tabindex]": { _focusVisible: { outline: "3px solid", outlineColor: "cobalt", outlineOffset: "2px" } },
    "::selection": { bg: "sun", color: "ink" },
    "*, *::before, *::after": {
      _motionReduce: { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important", scrollBehavior: "auto !important" },
    },
  },
});

export const system = createSystem(defaultConfig, config);
