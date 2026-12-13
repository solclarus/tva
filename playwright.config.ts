import { defineConfig, devices } from "@playwright/test";

// End-to-end checks against the production build, served by `vite preview`.
// Locally, PLAYWRIGHT_CHANNEL=chrome reuses an installed Chrome instead of
// Playwright's own browser download.
const channel = process.env.PLAYWRIGHT_CHANNEL;

// Each working copy (each git worktree) gets a port of its own, from its
// path, so runs in two worktrees never meet; two runs in one working copy
// share it and the second stops, which is wanted: they'd build over each
// other's dist. CI keeps 4173; E2E_PORT overrides.
function portOf(dir: string): number {
  let hash = 0;
  for (const char of dir) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return 4200 + (hash % 700);
}
const port = Number(process.env.E2E_PORT ?? (process.env.CI ? 4173 : portOf(process.cwd())));

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Headless Chrome draws WebGL on the CPU: locally, two at a time.
  workers: process.env.CI ? undefined : 2,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${port}/`,
    trace: "retain-on-failure",
    // Stops the globes' animation loops, which otherwise redraw every frame
    // in software. A test about motion itself opts back in with test.use.
    reducedMotion: "reduce",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel },
      testIgnore: "*.phone.e2e.ts",
    },
    { name: "phone", use: { ...devices["Pixel 7"], channel }, testMatch: "*.phone.e2e.ts" },
  ],
  webServer: {
    // Always a fresh build, reusing no running preview. Types are `tsc`'s job.
    command: `pnpm exec vite build && pnpm preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
