import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "~": path.resolve("app") } },
  test: { include: ["tests/unit/**/*.test.ts", "tests/db/**/*.test.ts"] },
});
