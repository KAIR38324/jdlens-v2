import { defineConfig, devices } from "@playwright/test";
import base from "./playwright.config";

// Reuse the exact assertions against installed stable browsers, serialized.
export default defineConfig({
  ...base,
  projects: [
    { name: "chrome-stable", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "edge-stable", use: { ...devices["Desktop Edge"], channel: "msedge" } },
  ],
});
