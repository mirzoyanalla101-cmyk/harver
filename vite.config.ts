import { reactRouter } from "@react-router/dev/vite";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  resolve: { alias: { "~": path.resolve("app") } },
  worker: { format: "es" },
  build: { chunkSizeWarningLimit: 1200 }, // the street map library, loaded only on demand
});
