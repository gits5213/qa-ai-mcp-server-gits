import type { GeneratedScenariosOutput, Priority, TestCase, TestScenario } from "../types/index.js";
import {
  buildTestCaseId,
  inferModuleFromStory,
  parseAcceptanceCriteria,
} from "../prompts/qaPromptTemplates.js";

export interface GenerateTestCasesInput {
  scenarios: GeneratedScenariosOutput | TestScenario[];
  userStory: string;
  acceptanceCriteria: string | string[];
  featureName?: string;
}

function normalizeScenarios(
  scenarios: GeneratedScenariosOutput | TestScenario[]
): TestScenario[] {
  if (Array.isArray(scenarios)) return scenarios;
  return scenarios.all;
}

function inferTestData(scenario: TestScenario): Record<string, string> {
  const data: Record<string, string> = {};
  const req = scenario.testDataRequirement.toLowerCase();

  if (req.includes("username") || req.includes("password") || req.includes("credential")) {
    data.username = "${userData.validUser.username}";
    data.password = "${userData.validUser.password}";
  }
  if (req.includes("invalid")) {
    data.username = "${userData.invalidUser.username}";
    data.password = "${userData.invalidUser.password}";
  }
  if (req.includes("url")) {
    data.expectedUrlFragment = "app.html";
  }
  return data;
}

function expandSteps(scenario: TestScenario): string[] {
  return scenario.testSteps.map((step, i) => `${i + 1}. ${step}`);
}

export function generateTestCases(input: GenerateTestCasesInput): TestCase[] {
  const scenarioList = normalizeScenarios(input.scenarios);
  const module = inferModuleFromStory(input.userStory);
  const criteria = parseAcceptanceCriteria(input.acceptanceCriteria);
  const featureName =
    input.featureName ??
    module.replace(/\s+/g, "-");

  const testCases: TestCase[] = scenarioList.map((scenario, index) => ({
    testCaseId: buildTestCaseId(featureName, index + 1),
    testCaseTitle: scenario.title,
    testType: scenario.type,
    priority: scenario.priority,
    module,
    preconditions: scenario.preconditions,
    testData: inferTestData(scenario),
    testSteps: expandSteps(scenario),
    expectedResult: scenario.expectedResult,
    actualResult: "",
    status: "not-run" as const,
    linkedScenarioId: scenario.scenarioId,
  }));

  // Add explicit acceptance-criteria test cases if not already covered
  const existingTitles = new Set(testCases.map((tc) => tc.testCaseTitle.toLowerCase()));
  let extraIndex = testCases.length + 1;

  for (const criterion of criteria) {
    const key = criterion.toLowerCase();
    if ([...existingTitles].some((t) => t.includes(key.slice(0, 20)))) continue;

    testCases.push({
      testCaseId: buildTestCaseId(featureName, extraIndex++),
      testCaseTitle: `AC Verification: ${criterion}`,
      testType: "positive",
      priority: "high" as Priority,
      module,
      preconditions: ["Application is available", "User is on the correct page"],
      testData: inferTestData({
        testDataRequirement: criterion,
      } as TestScenario),
      testSteps: [
        "1. Navigate to the application",
        `2. Execute steps to validate: ${criterion}`,
        "3. Record observed behavior",
      ],
      expectedResult: criterion,
      actualResult: "",
      status: "not-run",
    });
  }

  return testCases;
}
