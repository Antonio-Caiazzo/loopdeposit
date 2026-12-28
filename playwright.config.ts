import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  timeout: 90000,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:3015",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      command: "hardhat node --hostname 127.0.0.1 --port 8546",
      port: 8546,
      stdout: "ignore",
      stderr: "pipe",
      timeout: 60000,
    },
    {
      command:
        "node scripts/wait.mjs && npm run deploy:local && npm run seed:demo && next start -H 127.0.0.1 -p 3015",
      url: "http://127.0.0.1:3015",
      env: { LOOP_E2E: "1" },
      timeout: 90000,
    },
  ],
});
