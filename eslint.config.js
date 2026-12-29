import js from "@eslint/js";
import a11y from "eslint-plugin-jsx-a11y";
import hooks from "eslint-plugin-react-hooks";
import ts from "typescript-eslint";

export default ts.config(
  { ignores: ["build", ".react-router", "node_modules", ".data", "test-results", "playwright-report", ".vercel"] },
  js.configs.recommended,
  ...ts.configs.strict,
  { files: ["app/**/*.{ts,tsx}"], plugins: { "react-hooks": hooks }, rules: { "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "error" } },
  { files: ["app/**/*.tsx"], ...a11y.flatConfigs.recommended },
  { files: ["tests/**"], rules: { "@typescript-eslint/no-non-null-assertion": "off" } },
  { languageOptions: { globals: { process: "readonly", console: "readonly", Buffer: "readonly" } }, rules: { "no-undef": "off" } },
);
