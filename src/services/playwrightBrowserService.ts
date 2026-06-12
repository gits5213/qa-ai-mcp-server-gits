import { chromium, type Browser, type Page } from "playwright";
import { env } from "../config/env.js";
import { assertUrlAllowed } from "../utils/commandUtils.js";
import { logger } from "../utils/logger.js";

let browserInstance: Browser | null = null;

export interface BrowserSession {
  browser: Browser;
  page: Page;
}

/**
 * Launches or reuses a Playwright Chromium browser for locator discovery.
 */
export async function launchBrowser(headless?: boolean): Promise<Browser> {
  if (browserInstance?.isConnected()) {
    return browserInstance;
  }

  logger.info("Launching Playwright browser for locator discovery");
  browserInstance = await chromium.launch({
    headless: headless ?? env.playwright.headless,
  });
  return browserInstance;
}

export async function navigateToUrl(
  url: string,
  options?: { headless?: boolean; allowProduction?: boolean }
): Promise<BrowserSession> {
  assertUrlAllowed(url, options?.allowProduction);

  const browser = await launchBrowser(options?.headless);
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(env.playwright.timeoutMs);

  logger.info(`Navigating to: ${url}`);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("networkidle").catch(() => {
    logger.warn("networkidle timeout — continuing with domcontentloaded state");
  });

  return { browser, page };
}

export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    await browserInstance.close().catch((err) => {
      logger.warn("Error closing browser", String(err));
    });
    browserInstance = null;
  }
}
