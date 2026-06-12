/**
 * Smoke test for core services (no MCP transport).
 * Run: node scripts/smoke-test.mjs
 */
import { generateTestScenarios } from "../dist/services/testScenarioService.js";
import { generateTestCases } from "../dist/services/testCaseService.js";
import { navigateToUrl, closeBrowser } from "../dist/services/playwrightBrowserService.js";
import { discoverStableLocators } from "../dist/services/locatorService.js";
import { generatePlaywrightFramework } from "../dist/services/codeGenerationService.js";

const userStory =
  "As a user, I want to login with valid credentials so that I can access my dashboard.";
const acceptanceCriteria = [
  "User can login with valid username and password.",
  "After successful login, URL should contain app.html.",
  "Invalid login should show an error message.",
];
const applicationUrl = "https://demo.applitools.com/";

console.log("=== 1. Generate Scenarios ===");
const scenarios = generateTestScenarios({
  userStory,
  acceptanceCriteria,
  featureName: "UserLogin",
  priority: "high",
});
console.log(`Total scenarios: ${scenarios.all.length}`);

console.log("\n=== 2. Generate Test Cases ===");
const testCases = generateTestCases({
  scenarios,
  userStory,
  acceptanceCriteria,
  featureName: "UserLogin",
});
console.log(`Total test cases: ${testCases.length}`);

console.log("\n=== 3. Discover Locators ===");
const session = await navigateToUrl(applicationUrl, { headless: true });
const locators = await discoverStableLocators({
  page: session.page,
  pageName: "LoginPage",
  scenarioSteps: ["Enter username", "Enter password", "Click Sign in"],
});
await closeBrowser();
console.log(`Locators found: ${locators.length}`);
console.log("Top 3:", locators.slice(0, 3).map((l) => l.recommendedLocator));

console.log("\n=== 4. Generate Playwright Framework ===");
const generated = await generatePlaywrightFramework({
  testCases,
  locators,
  applicationUrl,
  frameworkConfig: {
    baseUrl: applicationUrl,
    featureName: "UserLogin",
    allureReporting: true,
    screenshotOnFailure: true,
    traceOnFailure: true,
  },
});
console.log(`Generated ${generated.files.length} files in ${generated.outputDir}`);

console.log("\nSmoke test completed successfully.");
