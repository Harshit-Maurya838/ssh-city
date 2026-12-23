import { defineConfig } from "@playwright/test";

// Not 3000, so a running `npm run dev` is never tested by mistake.
const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The pauses for reading stay with reduced motion, and CI draws 3D slowly.
  timeout: 120_000,
  expect: { timeout: 20_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "laptop", use: { viewport: { width: 1280, height: 720 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 360, height: 640 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  // Tests the last `npm run build`.
  webServer: {
    command: `npm start -- --port ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
  },
});
