import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      // "server-only" throws outside a React Server bundle; tests run in Node.
      "server-only": fileURLToPath(new URL("./test/empty.ts", import.meta.url)),
    },
  },
  // Component tests need no styles: skip the Tailwind PostCSS setup.
  css: { postcss: { plugins: [] } },
  test: { include: ["**/*.test.ts"], exclude: ["node_modules/**"] },
});
