import path from "node:path";
import type { FrameworkConfig, StableLocator, TestCase } from "../types/index.js";
import { env } from "../config/env.js";
import { writeJsonFile, writeTextFile } from "../utils/fileUtils.js";
import { logger } from "../utils/logger.js";

export interface GeneratePlaywrightInput {
  testCases: TestCase[];
  locators: StableLocator[];
  applicationUrl: string;
  testData?: Record<string, unknown>;
  frameworkConfig: FrameworkConfig;
}

function toPascalCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join("");
}

function toKebabCase(str: string): string {
  return str
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

function findLocatorForElement(
  locators: StableLocator[],
  keywords: string[]
): StableLocator | undefined {
  const lowerKeywords = keywords.map((k) => k.toLowerCase());
  return locators.find((l) =>
    lowerKeywords.some((k) => l.elementName.toLowerCase().includes(k))
  );
}

function generateBasePage(): string {
  return `import { type Page, type Locator } from '@playwright/test';

/**
 * Base page object with shared navigation and wait utilities.
 */
export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(url: string): Promise<void> {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async waitForNetworkIdle(): Promise<void> {
    await this.page.waitForLoadState('networkidle').catch(() => undefined);
  }

  locator(selector: string): Locator {
    // Supports both Playwright chain expressions stored as strings
    if (selector.startsWith('page.')) {
      const fn = new Function('page', \`return \${selector}\`);
      return fn(this.page) as Locator;
    }
    return this.page.locator(selector);
  }
}
`;
}

function generateFeaturePage(
  featureName: string,
  locators: StableLocator[],
  baseUrl: string
): string {
  const className = `${toPascalCase(featureName)}Page`;
  const usernameLoc = findLocatorForElement(locators, ["username", "user", "email"]);
  const passwordLoc = findLocatorForElement(locators, ["password", "pass"]);
  const signInLoc = findLocatorForElement(locators, ["sign in", "login", "submit", "log in"]);
  const errorLoc = findLocatorForElement(locators, ["error", "invalid", "incorrect"]);

  const lines: string[] = [
    `import { type Page, expect } from '@playwright/test';`,
    `import { BasePage } from './BasePage.js';`,
    ``,
    `export class ${className} extends BasePage {`,
    `  readonly baseUrl = '${baseUrl}';`,
    ``,
  ];

  if (usernameLoc) {
    lines.push(`  get usernameInput() { return ${usernameLoc.recommendedLocator.replace("page.", "this.page.")}; }`);
  }
  if (passwordLoc) {
    lines.push(`  get passwordInput() { return ${passwordLoc.recommendedLocator.replace("page.", "this.page.")}; }`);
  }
  if (signInLoc) {
    lines.push(`  get signInButton() { return ${signInLoc.recommendedLocator.replace("page.", "this.page.")}; }`);
  }
  if (errorLoc) {
    lines.push(`  get errorMessage() { return ${errorLoc.recommendedLocator.replace("page.", "this.page.")}; }`);
  }

  lines.push(
    ``,
    `  async open(): Promise<void> {`,
    `    await this.goto(this.baseUrl);`,
    `    await this.waitForNetworkIdle();`,
    `  }`,
    ``,
    `  async login(username: string, password: string): Promise<void> {`,
    usernameLoc ? `    await this.usernameInput.fill(username);` : `    // TODO: add username locator`,
    passwordLoc ? `    await this.passwordInput.fill(password);` : `    // TODO: add password locator`,
    signInLoc ? `    await this.signInButton.click();` : `    // TODO: add sign-in locator`,
    `    await this.waitForNetworkIdle();`,
    `  }`,
    ``,
    `  async expectUrlContains(fragment: string): Promise<void> {`,
    `    await expect(this.page).toHaveURL(new RegExp(fragment));`,
    `  }`,
    ``,
    `  async expectErrorVisible(): Promise<void> {`,
    errorLoc
      ? `    await expect(this.errorMessage).toBeVisible();`
      : `    await expect(this.page.getByText(/invalid|error|incorrect/i)).toBeVisible();`,
    `  }`,
    `}`,
    ``
  );

  return lines.join("\n");
}

function generateSpecFile(
  featureName: string,
  testCases: TestCase[],
  config: FrameworkConfig
): string {
  const className = `${toPascalCase(featureName)}Page`;
  const kebab = toKebabCase(featureName);
  const positiveCases = testCases.filter(
    (tc) => tc.testType === "positive" || tc.testType === "e2e"
  );
  const negativeCases = testCases.filter((tc) => tc.testType === "negative");

  const lines: string[] = [
    `import { test, expect } from '@playwright/test';`,
    `import { ${className} } from '../pages/${className}.js';`,
    `import applicationData from '../data/applicationData.json' with { type: 'json' };`,
    `import userData from '../data/userData.json' with { type: 'json' };`,
    ``,
    `test.describe('${featureName}', () => {`,
    `  let featurePage: ${className};`,
    ``,
    `  test.beforeEach(async ({ page }) => {`,
    `    featurePage = new ${className}(page);`,
    `    await featurePage.open();`,
    `  });`,
    ``,
  ];

  for (const tc of positiveCases.slice(0, 5)) {
    const safeTitle = tc.testCaseTitle.replace(/'/g, "\\'");
    lines.push(
      `  test('${safeTitle} [${tc.testCaseId}]', async () => {`,
      `    await featurePage.login(userData.validUser.username, userData.validUser.password);`,
      `    await featurePage.expectUrlContains(applicationData.expectedUrlFragment);`,
      `  });`,
      ``
    );
  }

  for (const tc of negativeCases.slice(0, 3)) {
    const safeTitle = tc.testCaseTitle.replace(/'/g, "\\'");
    lines.push(
      `  test('${safeTitle} [${tc.testCaseId}]', async () => {`,
      `    await featurePage.login(userData.invalidUser.username, userData.invalidUser.password);`,
      `    await featurePage.expectErrorVisible();`,
      `  });`,
      ``
    );
  }

  lines.push(`});`, ``);
  return lines.join("\n");
}

function generatePlaywrightConfig(config: FrameworkConfig): string {
  const kebab = toKebabCase(config.featureName);
  return `import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['list'],
    ${config.allureReporting !== false ? `['allure-playwright'],` : `// ['allure-playwright'],`}
    ['html', { open: 'never', outputFolder: '../reports/html' }],
    ['json', { outputFile: '../reports/results.json' }],
  ],
  use: {
    baseURL: '${config.baseUrl}',
    trace: ${config.traceOnFailure !== false ? `'on-first-retry'` : `'off'`},
    screenshot: ${config.screenshotOnFailure !== false ? `'only-on-failure'` : `'off'`},
    video: ${config.videoOnFailure ? `'retain-on-failure'` : `'off'`},
    actionTimeout: 15000,
    navigationTimeout: 30000,
  },
  outputDir: '../reports/test-results',
  projects: [
    {
      name: '${kebab}-chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: '${kebab}-firefox',
      use: { ...devices['Desktop Firefox'] },
    },
  ],
});
`;
}

function generateActionUtils(): string {
  return `import { type Page } from '@playwright/test';

export async function safeClick(page: Page, locatorExpression: string): Promise<void> {
  const fn = new Function('page', \`return \${locatorExpression}\`);
  const locator = fn(page);
  await locator.waitFor({ state: 'visible' });
  await locator.click();
}

export async function safeFill(
  page: Page,
  locatorExpression: string,
  value: string
): Promise<void> {
  const fn = new Function('page', \`return \${locatorExpression}\`);
  const locator = fn(page);
  await locator.waitFor({ state: 'visible' });
  await locator.fill(value);
}

export async function retryAction<T>(
  action: () => Promise<T>,
  retries = 2,
  delayMs = 500
): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await action();
    } catch (err) {
      lastError = err;
      if (i < retries) await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  throw lastError;
}
`;
}

function generateAssertionUtils(): string {
  return `import { expect, type Page } from '@playwright/test';

export async function assertUrlContains(page: Page, fragment: string): Promise<void> {
  const escaped = fragment.replace(/[.*+?^\${}()|[\\\\]\\\\\\\\]/g, '\\\\\\\\$&');
  await expect(page).toHaveURL(new RegExp(escaped));
}

export async function assertVisibleText(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.getByText(text)).toBeVisible();
}

export async function assertNotVisible(page: Page, locatorExpression: string): Promise<void> {
  const fn = new Function('page', \`return \${locatorExpression}\`);
  await expect(fn(page)).not.toBeVisible();
}
`;
}

export interface GeneratedFiles {
  outputDir: string;
  files: string[];
}

export async function generatePlaywrightFramework(
  input: GeneratePlaywrightInput
): Promise<GeneratedFiles> {
  const featureName = input.frameworkConfig.featureName;
  const className = `${toPascalCase(featureName)}Page`;
  const kebab = toKebabCase(featureName);
  const outputBase = path.join(
    env.outputDirs.generatedTests,
    kebab
  );

  const files: string[] = [];

  const write = async (rel: string, content: string) => {
    const fullRel = path.join("src/output/generated-tests", kebab, rel);
    const written = await writeTextFile(fullRel, content);
    files.push(written);
  };

  await write("pages/BasePage.ts", generateBasePage());
  await write(`pages/${className}.ts`, generateFeaturePage(featureName, input.locators, input.applicationUrl));
  await write(`tests/${kebab}.spec.ts`, generateSpecFile(featureName, input.testCases, input.frameworkConfig));
  await write("utils/actionUtils.ts", generateActionUtils());
  await write("utils/assertionUtils.ts", generateAssertionUtils());
  await write("playwright.config.ts", generatePlaywrightConfig(input.frameworkConfig));

  const appDataPath = path.join("src/output/generated-tests", kebab, "data/applicationData.json");
  await writeJsonFile(appDataPath, {
    baseUrl: input.applicationUrl,
    expectedUrlFragment: "app.html",
    ...(input.testData ?? {}),
  });
  files.push(path.join(env.projectRoot, appDataPath));

  const userDataPath = path.join("src/output/generated-tests", kebab, "data/userData.json");
  await writeJsonFile(userDataPath, {
    validUser: {
      username: "demo_user",
      password: "demo_password",
    },
    invalidUser: {
      username: "invalid_user",
      password: "wrong_password",
    },
  });
  files.push(path.join(env.projectRoot, userDataPath));

  const globalDataPath = path.join("src/output/generated-tests", kebab, "data/globalData.json");
  await writeJsonFile(globalDataPath, {
    timeout: 30000,
    retries: 1,
    environment: "test",
  });
  files.push(path.join(env.projectRoot, globalDataPath));

  // Persist locators reference
  const locatorsPath = path.join("src/output/locators", `${kebab}-locators.json`);
  await writeJsonFile(locatorsPath, input.locators);
  files.push(path.join(env.projectRoot, locatorsPath));

  logger.info(`Generated Playwright framework at ${outputBase}`, { fileCount: files.length });

  return { outputDir: outputBase, files };
}
