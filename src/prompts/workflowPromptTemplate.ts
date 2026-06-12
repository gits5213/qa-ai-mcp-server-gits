export interface WorkflowPromptInput {
  featureName: string;
  userStory: string;
  acceptanceCriteria: string;
  applicationUrl: string;
  priority?: "critical" | "high" | "medium" | "low";
  pageName?: string;
  environment?: string;
  module?: string;
  businessRules?: string;
  featureFolder?: string;
}

function toFeatureFolder(featureName: string): string {
  return featureName.replace(/[^a-zA-Z0-9]+/g, "").toLowerCase();
}

/**
 * Builds the full QA automation workflow prompt for Cursor / Claude Agent mode.
 */
export function buildWorkflowPrompt(input: WorkflowPromptInput): string {
  const priority = input.priority ?? "high";
  const pageName = input.pageName ?? `${input.featureName}Page`;
  const environment = input.environment ?? "test";
  const module = input.module ?? "General";
  const featureFolder = input.featureFolder ?? toFeatureFolder(input.featureName);

  const businessRulesBlock = input.businessRules?.trim()
    ? `\n## Business Rules\n\n${input.businessRules.trim()}\n`
    : "";

  return `You are my QA Automation Engineer. Use the **qa-ai-mcp-server-gits** MCP tools to design, generate, and validate Playwright TypeScript automation for the feature below.

## Feature Under Test

**Feature Name:** ${input.featureName}
**Module:** ${module}
**Priority:** ${priority}
**Application URL:** ${input.applicationUrl}
**Environment:** ${environment}

## User Story

${input.userStory.trim()}

## Acceptance Criteria

${input.acceptanceCriteria.trim()}
${businessRulesBlock}
---

## Workflow — execute in order using MCP tools

### Step 1 — Generate test scenarios
Call \`generate_test_scenarios\` with:
- userStory, acceptanceCriteria, featureName: "${input.featureName}", priority: "${priority}"

Show a summary: scenario type → count → top scenario titles.

### Step 2 — Generate detailed test cases
Call \`generate_test_cases\` using scenarios from Step 1.

### Step 3 — Discover stable locators
Call \`discover_stable_locators\` with:
- applicationUrl: ${input.applicationUrl}
- pageName: ${pageName}
- scenarioSteps: main flow steps from the user story

### Step 4 — Generate Playwright framework
Call \`generate_playwright_test\` with:
- testCases and locators from previous steps
- frameworkConfiguration: featureName "${input.featureName}", allureReporting true, screenshotOnFailure true, traceOnFailure true

### Step 5 — Output location
Artifacts are written to:
\`qa-mcp-output/\` (when QA_MCP_PROJECT_ROOT is set) or \`src/output/\` (dev clone)

\`\`\`
qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/
\`\`\`

Tell me to sync into my framework repo if needed:
\`./scripts/sync-from-mcp.sh ${featureFolder}\`

### Step 6 — Run tests
Call \`run_playwright_test\` on the generated spec file (headless: true).

### Step 7 — Bug handling (only if tests fail)
Call \`create_bug\` with dryRun: true first. Ask before creating a real GitHub issue.

---

## Rules

- Use MCP tools for each step — do not skip unless a tool fails.
- Do not expose tokens or passwords in responses.
- Do not test production URLs unless I explicitly allow it.
- Show a concise summary after each step.

Begin with Step 1 now.`;
}

/** Pre-filled login example for demos and onboarding. */
export const LOGIN_WORKFLOW_EXAMPLE: WorkflowPromptInput = {
  featureName: "UserLogin",
  module: "Authentication",
  userStory:
    "As a user, I want to login with valid credentials so that I can access my dashboard.",
  acceptanceCriteria: `1. User can login with valid username and password.
2. After successful login, URL should contain app.html.
3. Invalid login should show an error message.`,
  applicationUrl: "https://demo.applitools.com/",
  priority: "high",
  pageName: "LoginPage",
  environment: "demo",
  businessRules: `- Password field must be masked.
- Error message must be visible without page refresh.`,
  featureFolder: "userlogin",
};

export function buildLoginExamplePrompt(): string {
  return buildWorkflowPrompt(LOGIN_WORKFLOW_EXAMPLE);
}

/** Short one-liner workflow for quick runs. */
export function buildShortWorkflowPrompt(input: WorkflowPromptInput): string {
  const featureFolder = input.featureFolder ?? toFeatureFolder(input.featureName);
  return `Use qa-ai-mcp-server-gits MCP tools for:

Feature: ${input.featureName}
URL: ${input.applicationUrl}
Story: ${input.userStory.trim()}
AC:
${input.acceptanceCriteria.trim()}

Run: generate_test_scenarios → generate_test_cases → discover_stable_locators → generate_playwright_test → run_playwright_test

If fail: create_bug (dryRun: true)

Output: qa-mcp-output/ | Sync: ./scripts/sync-from-mcp.sh ${featureFolder}`;
}
