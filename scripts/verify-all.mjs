/**
 * Full verification of all MCP tools and services.
 * Run: node scripts/verify-all.mjs
 */
import { generateTestScenarios } from "../dist/services/testScenarioService.js";
import { generateTestCases } from "../dist/services/testCaseService.js";
import { navigateToUrl, closeBrowser } from "../dist/services/playwrightBrowserService.js";
import { discoverStableLocators } from "../dist/services/locatorService.js";
import { generatePlaywrightFramework } from "../dist/services/codeGenerationService.js";
import { runPlaywrightTest } from "../dist/services/testExecutionService.js";
import { createBug } from "../dist/services/githubBugService.js";
import { handleGenerateTestScenarios } from "../dist/tools/generateTestScenarios.js";
import { handleGenerateTestCases } from "../dist/tools/generateTestCases.js";
import { handleDiscoverStableLocators } from "../dist/tools/discoverStableLocators.js";
import { handleGeneratePlaywrightTest } from "../dist/tools/generatePlaywrightTest.js";
import { handleCreateBug } from "../dist/tools/createBug.js";
import { generateTestScenariosSchema } from "../dist/tools/generateTestScenarios.js";
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const results = [];

function pass(name, detail = "") {
  results.push({ name, status: "PASS", detail });
  console.log(`✅ PASS: ${name}${detail ? ` — ${detail}` : ""}`);
}

function fail(name, detail = "") {
  results.push({ name, status: "FAIL", detail });
  console.error(`❌ FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
}

const userStory =
  "As a user, I want to login with valid credentials so that I can access my dashboard.";
const acceptanceCriteria = [
  "User can login with valid username and password.",
  "After successful login, URL should contain app.html.",
  "Invalid login should show an error message.",
];
const applicationUrl = "https://demo.applitools.com/";

// --- 1. Build artifacts exist ---
try {
  await fs.access(path.join(ROOT, "dist/server.js"));
  pass("dist/server.js exists");
} catch {
  fail("dist/server.js exists", "Run npm run build");
}

// --- 2. Zod validation rejects bad input ---
try {
  const bad = generateTestScenariosSchema.safeParse({ userStory: "" });
  if (!bad.success) pass("Zod validation rejects invalid input");
  else fail("Zod validation rejects invalid input");
} catch (e) {
  fail("Zod validation", e.message);
}

// --- 3. generate_test_scenarios ---
let scenarios;
try {
  const res = await handleGenerateTestScenarios({
    userStory,
    acceptanceCriteria,
    featureName: "UserLogin",
    priority: "high",
    businessRules: [],
  });
  const parsed = JSON.parse(res.content[0].text);
  scenarios = parsed.scenarios;
  if (parsed.summary.total >= 10) pass("generate_test_scenarios", `${parsed.summary.total} scenarios`);
  else fail("generate_test_scenarios", `Only ${parsed.summary.total} scenarios`);
} catch (e) {
  fail("generate_test_scenarios", e.message);
}

// --- 4. generate_test_cases ---
let testCases;
try {
  const res = await handleGenerateTestCases({
    generatedScenarios: scenarios,
    userStory,
    acceptanceCriteria,
    featureName: "UserLogin",
  });
  const parsed = JSON.parse(res.content[0].text);
  testCases = parsed.testCases;
  if (testCases.length >= 10) pass("generate_test_cases", `${testCases.length} cases`);
  else fail("generate_test_cases", `Only ${testCases.length} cases`);
} catch (e) {
  fail("generate_test_cases", e.message);
}

// --- 5. discover_stable_locators ---
let locators;
try {
  const res = await handleDiscoverStableLocators({
    applicationUrl,
    pageName: "LoginPage",
    scenarioSteps: ["Enter username", "Enter password", "Click Sign in"],
    headless: true,
    allowProduction: false,
  });
  const parsed = JSON.parse(res.content[0].text);
  locators = parsed.locators;
  if (locators.length >= 3) pass("discover_stable_locators", `${locators.length} locators`);
  else fail("discover_stable_locators", `Only ${locators.length} locators`);
} catch (e) {
  fail("discover_stable_locators", e.message);
}

// --- 6. generate_playwright_test ---
let generated;
try {
  const res = await handleGeneratePlaywrightTest({
    testCases: testCases.slice(0, 5),
    locators,
    applicationUrl,
    frameworkConfiguration: {
      featureName: "UserLogin",
      allureReporting: true,
      screenshotOnFailure: true,
      traceOnFailure: true,
    },
    allowProduction: false,
  });
  const parsed = JSON.parse(res.content[0].text);
  generated = parsed;
  if (parsed.generatedFiles?.length >= 8) pass("generate_playwright_test", `${parsed.generatedFiles.length} files`);
  else fail("generate_playwright_test");
} catch (e) {
  fail("generate_playwright_test", e.message);
}

// --- 7. create_bug dry-run ---
try {
  const res = await handleCreateBug({
    failedTestResult: {
      testStatus: "failed",
      errorMessage: "Test verification error",
      executionSummary: "1 failed",
    },
    testCaseDetails: testCases[0],
    applicationUrl,
    environment: "test",
    browser: "chromium",
    dryRun: true,
    autoCreateBug: false,
    confirmed: false,
  });
  const parsed = JSON.parse(res.content[0].text);
  if (parsed.result?.mode === "dry-run" && parsed.result?.payload?.title)
    pass("create_bug dry-run", parsed.result.payload.title.slice(0, 50));
  else fail("create_bug dry-run");
} catch (e) {
  fail("create_bug dry-run", e.message);
}

// --- 8. Security: path traversal blocked ---
try {
  const { resolveSafePath } = await import("../dist/utils/fileUtils.js");
  let blocked = false;
  try {
    resolveSafePath("../../../etc/passwd");
  } catch {
    blocked = true;
  }
  if (blocked) pass("Path traversal protection");
  else fail("Path traversal protection", "Did not block");
} catch (e) {
  fail("Path traversal protection", e.message);
}

// --- 9. Security: mask utils ---
try {
  const { maskSensitive } = await import("../dist/utils/maskUtils.js");
  const masked = maskSensitive('token ghp_abcdefghijklmnopqrstuvwxyz1234567890');
  if (masked.includes("***MASKED***") && !masked.includes("ghp_abcdef"))
    pass("Token masking in logs");
  else fail("Token masking in logs");
} catch (e) {
  fail("Token masking in logs", e.message);
}

// --- 10. run_playwright_test (may fail tests — we verify it RUNS) ---
const specPath = "src/output/generated-tests/userlogin/tests/userlogin.spec.ts";
try {
  await fs.access(path.join(ROOT, specPath));
  const result = await runPlaywrightTest({
    testFilePath: specPath,
    headed: false,
    testCases,
  });
  // Command should execute and return a result object regardless of pass/fail
  if (result.testStatus === "passed" || result.testStatus === "failed" || result.testStatus === "error") {
    pass("run_playwright_test executes", `status=${result.testStatus}`);
  } else {
    fail("run_playwright_test executes", "No status returned");
  }
} catch (e) {
  fail("run_playwright_test executes", e.message);
}

// --- Summary ---
console.log("\n" + "=".repeat(50));
const passed = results.filter((r) => r.status === "PASS").length;
const failed = results.filter((r) => r.status === "FAIL").length;
console.log(`RESULT: ${passed} passed, ${failed} failed out of ${results.length} checks`);
process.exit(failed > 0 ? 1 : 0);
