import fs from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const idxChromium =
  "/nix/store/ja1wmdwplgyl52x7jd0d7p0gnpxkcsvq-chromium-131.0.6778.204/bin/chromium";
const nixFontsConf = "/nix/store/5ak7ryw7wlpf95wqk72xsqlwf7pnvh37-fonts.conf";
const executablePath =
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (!process.env.CI && fs.existsSync(idxChromium) ? idxChromium : undefined);
const fontConfigEnv =
  !process.env.CI && fs.existsSync(nixFontsConf)
    ? { FONTCONFIG_FILE: nixFontsConf }
    : undefined;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
    ...(executablePath
      ? {
          launchOptions: {
            executablePath,
            args: [
              "--no-sandbox",
              "--disable-setuid-sandbox",
              "--disable-dev-shm-usage",
              "--disable-gpu",
            ],
            ...(fontConfigEnv
              ? { env: { ...process.env, ...fontConfigEnv } }
              : {}),
          },
        }
      : {}),
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "AI_MODE=mock npm run start -- -p 3000 -H 127.0.0.1",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
