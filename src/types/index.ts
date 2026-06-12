export type ScenarioType =
  | "positive"
  | "negative"
  | "boundary"
  | "validation"
  | "role-based"
  | "accessibility"
  | "security"
  | "e2e";

export type Priority = "critical" | "high" | "medium" | "low";

export interface TestScenario {
  scenarioId: string;
  title: string;
  type: ScenarioType;
  priority: Priority;
  preconditions: string[];
  testSteps: string[];
  expectedResult: string;
  testDataRequirement: string;
}

export interface GeneratedScenariosOutput {
  positive: TestScenario[];
  negative: TestScenario[];
  boundary: TestScenario[];
  validation: TestScenario[];
  roleBased: TestScenario[];
  accessibility: TestScenario[];
  security: TestScenario[];
  e2e: TestScenario[];
  all: TestScenario[];
}

export interface TestCase {
  testCaseId: string;
  testCaseTitle: string;
  testType: string;
  priority: Priority;
  module: string;
  preconditions: string[];
  testData: Record<string, string>;
  testSteps: string[];
  expectedResult: string;
  actualResult: string;
  status: "not-run" | "pass" | "fail" | "blocked" | "skipped";
  linkedScenarioId?: string;
}

export interface StableLocator {
  pageName: string;
  elementName: string;
  recommendedLocator: string;
  locatorType: "role" | "label" | "placeholder" | "text" | "testId" | "css" | "xpath";
  confidenceScore: number;
  reason: string;
  fallbackLocator?: string;
}

export interface FrameworkConfig {
  baseUrl: string;
  featureName: string;
  useFixtures?: boolean;
  allureReporting?: boolean;
  screenshotOnFailure?: boolean;
  traceOnFailure?: boolean;
  videoOnFailure?: boolean;
}

export interface TestExecutionResult {
  testStatus: "passed" | "failed" | "error";
  failedTestName?: string;
  errorMessage?: string;
  expectedResult?: string;
  actualResult?: string;
  screenshotPath?: string;
  tracePath?: string;
  videoPath?: string;
  executionSummary: string;
  rawOutput?: string;
}

export interface BugPayload {
  title: string;
  body: string;
  labels: string[];
  environment: string;
  browser: string;
  applicationUrl: string;
  module: string;
  testCaseId: string;
  stepsToReproduce: string[];
  expectedResult: string;
  actualResult: string;
  errorMessage: string;
  screenshotPath?: string;
  tracePath?: string;
  priority: Priority;
  severity: string;
}

export type BugProvider = "github" | "jira" | "azure-devops";

export interface CreateBugResult {
  mode: "dry-run" | "created";
  provider: BugProvider;
  payload: BugPayload;
  issueUrl?: string;
  issueKey?: string;
  issueNumber?: number;
}
