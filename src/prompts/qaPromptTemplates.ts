/**
 * QA prompt templates and scenario generation helpers.
 * These templates drive structured test artifact generation without external LLM calls.
 */

export const SCENARIO_CATEGORIES = [
  "positive",
  "negative",
  "boundary",
  "validation",
  "role-based",
  "accessibility",
  "security",
  "e2e",
] as const;

export function buildScenarioId(featureName: string, index: number): string {
  const slug = featureName
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase()
    .slice(0, 20);
  return `SC-${slug || "FEAT"}-${String(index).padStart(3, "0")}`;
}

export function buildTestCaseId(featureName: string, index: number): string {
  const slug = featureName
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toUpperCase()
    .slice(0, 20);
  return `TC-${slug || "FEAT"}-${String(index).padStart(3, "0")}`;
}

export function parseAcceptanceCriteria(criteria: string | string[]): string[] {
  if (Array.isArray(criteria)) return criteria.map((c) => c.trim()).filter(Boolean);
  return criteria
    .split(/\n|\d+\.\s*/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

export const LOGIN_POSITIVE_TEMPLATE = {
  title: "Successful login with valid credentials",
  testSteps: [
    "Navigate to the application login page",
    "Enter valid username",
    "Enter valid password",
    "Click the Sign In / Login button",
    "Verify user is redirected to the dashboard",
  ],
  expectedResult: "User is authenticated and dashboard is displayed",
  testDataRequirement: "Valid registered username and password",
};

export const LOGIN_NEGATIVE_TEMPLATE = {
  title: "Login fails with invalid credentials",
  testSteps: [
    "Navigate to the application login page",
    "Enter invalid username or password",
    "Click the Sign In / Login button",
    "Verify error message is displayed",
  ],
  expectedResult: "Login is rejected and an appropriate error message is shown",
  testDataRequirement: "Invalid username/password combination",
};

export const URL_ASSERTION_TEMPLATE = (urlFragment: string) => ({
  title: `URL contains '${urlFragment}' after successful action`,
  testSteps: [
    "Perform the successful user action",
    "Capture the current page URL",
    `Verify URL contains '${urlFragment}'`,
  ],
  expectedResult: `Browser URL includes '${urlFragment}'`,
  testDataRequirement: "Valid test data for the happy path",
});

export function extractUrlFragments(criteria: string[]): string[] {
  const fragments: string[] = [];
  const urlPattern = /url\s+(?:should\s+)?contain[s]?\s+[`'"]?([^`'"]+)[`'"]?/gi;
  for (const criterion of criteria) {
    let match: RegExpExecArray | null;
    while ((match = urlPattern.exec(criterion)) !== null) {
      fragments.push(match[1].trim());
    }
  }
  return fragments;
}

export function inferModuleFromStory(userStory: string): string {
  const lower = userStory.toLowerCase();
  if (lower.includes("login") || lower.includes("sign in")) return "Authentication";
  if (lower.includes("register") || lower.includes("sign up")) return "Registration";
  if (lower.includes("checkout") || lower.includes("cart")) return "Commerce";
  if (lower.includes("profile") || lower.includes("account")) return "User Profile";
  if (lower.includes("search")) return "Search";
  return "General";
}
