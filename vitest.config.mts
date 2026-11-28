import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    exclude: ["node_modules/**", "e2e/**", ".next/**"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "lib/**/*.ts",
        "hooks/**/*.ts",
        "components/**/*.tsx",
        "app/api/**/*.ts",
      ],
      // Pure Next.js page/layout/metadata wrappers have no runtime logic to unit test.
      exclude: [
        "**/__tests__/**",
        "**/index.ts",
        "app/layout.tsx",
        "app/page.tsx",
        "app/robots.ts",
        "app/sitemap.ts",
        "app/manifest.ts",
        "app/opengraph-image.tsx",
      ],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 85,
        statements: 90,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
