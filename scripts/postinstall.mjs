#!/usr/bin/env node
/**
 * Optional Playwright browser install after npm install.
 * Skip with: PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
 */
import { spawn } from "node:child_process";

if (process.env.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD === "1") {
  console.log("[qa-ai-mcp-server-gits] Skipping Playwright browser install (PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1)");
  process.exit(0);
}

if (process.env.CI === "true" || process.env.CI === "1") {
  console.log("[qa-ai-mcp-server-gits] Skipping Playwright browser install in CI");
  process.exit(0);
}

console.log("[qa-ai-mcp-server-gits] Installing Playwright Chromium (one-time, ~150MB)...");
console.log("[qa-ai-mcp-server-gits] Skip with: PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1");

const child = spawn("npx", ["playwright", "install", "chromium"], {
  stdio: "inherit",
  shell: false,
});

child.on("close", (code) => {
  if (code !== 0) {
    console.warn(
      "[qa-ai-mcp-server-gits] Browser install failed. Run manually: npm run setup"
    );
  } else {
    console.log("[qa-ai-mcp-server-gits] Chromium ready.");
  }
  process.exit(0);
});
