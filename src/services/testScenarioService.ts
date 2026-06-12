import type { GeneratedScenariosOutput, Priority, TestScenario } from "../types/index.js";
import {
  buildScenarioId,
  extractUrlFragments,
  inferModuleFromStory,
  LOGIN_NEGATIVE_TEMPLATE,
  LOGIN_POSITIVE_TEMPLATE,
  parseAcceptanceCriteria,
  URL_ASSERTION_TEMPLATE,
} from "../prompts/qaPromptTemplates.js";

export interface GenerateScenariosInput {
  userStory: string;
  acceptanceCriteria: string | string[];
  businessRules?: string[];
  featureName: string;
  priority: Priority;
}

function createScenario(
  featureName: string,
  index: number,
  type: TestScenario["type"],
  priority: Priority,
  partial: Pick<TestScenario, "title" | "testSteps" | "expectedResult" | "testDataRequirement"> & {
    preconditions?: string[];
  }
): TestScenario {
  return {
    scenarioId: buildScenarioId(featureName, index),
    title: partial.title,
    type,
    priority,
    preconditions: partial.preconditions ?? ["Application is accessible", "Test environment is available"],
    testSteps: partial.testSteps,
    expectedResult: partial.expectedResult,
    testDataRequirement: partial.testDataRequirement,
  };
}

export function generateTestScenarios(input: GenerateScenariosInput): GeneratedScenariosOutput {
  const criteria = parseAcceptanceCriteria(input.acceptanceCriteria);
  const businessRules = input.businessRules ?? [];
  const module = inferModuleFromStory(input.userStory);
  let counter = 1;

  const positive: TestScenario[] = [];
  const negative: TestScenario[] = [];
  const boundary: TestScenario[] = [];
  const validation: TestScenario[] = [];
  const roleBased: TestScenario[] = [];
  const accessibility: TestScenario[] = [];
  const security: TestScenario[] = [];
  const e2e: TestScenario[] = [];

  // Positive — map each acceptance criterion to a happy-path scenario
  for (const criterion of criteria) {
    if (/invalid|error|fail|reject/i.test(criterion)) continue;
    positive.push(
      createScenario(input.featureName, counter++, "positive", input.priority, {
        title: `Verify: ${criterion}`,
        testSteps: [
          `Navigate to ${module} feature`,
          `Execute action described in: ${criterion}`,
          "Validate expected system behavior",
        ],
        expectedResult: criterion,
        testDataRequirement: "Valid test data per acceptance criteria",
      })
    );
  }

  // Login-specific positive scenario if story mentions login
  if (/login|sign\s*in/i.test(input.userStory)) {
    positive.push(
      createScenario(input.featureName, counter++, "positive", input.priority, {
        ...LOGIN_POSITIVE_TEMPLATE,
        preconditions: ["User account exists", "Login page is reachable"],
      })
    );
  }

  // URL fragment scenarios
  for (const fragment of extractUrlFragments(criteria)) {
    positive.push(
      createScenario(input.featureName, counter++, "positive", input.priority, {
        ...URL_ASSERTION_TEMPLATE(fragment),
        preconditions: ["User completes prerequisite steps successfully"],
      })
    );
  }

  // Negative scenarios
  for (const criterion of criteria) {
    if (/invalid|error|fail|reject|wrong/i.test(criterion)) {
      negative.push(
        createScenario(input.featureName, counter++, "negative", input.priority, {
          title: `Negative: ${criterion}`,
          testSteps: [
            "Navigate to the feature under test",
            "Provide invalid or unauthorized input",
            "Submit the action",
            "Observe system response",
          ],
          expectedResult: criterion,
          testDataRequirement: "Invalid or edge-case input data",
        })
      );
    }
  }

  if (/login|sign\s*in/i.test(input.userStory)) {
    negative.push(
      createScenario(input.featureName, counter++, "negative", input.priority, {
        ...LOGIN_NEGATIVE_TEMPLATE,
        preconditions: ["Login page is reachable"],
      })
    );
  }

  // Boundary scenarios
  boundary.push(
    createScenario(input.featureName, counter++, "boundary", "medium", {
      title: "Empty required fields submission",
      testSteps: [
        "Navigate to the feature form",
        "Leave all required fields empty",
        "Attempt to submit",
      ],
      expectedResult: "System prevents submission and shows validation messages",
      testDataRequirement: "Empty strings for required fields",
    }),
    createScenario(input.featureName, counter++, "boundary", "medium", {
      title: "Maximum length input values",
      testSteps: [
        "Navigate to input fields",
        "Enter values at maximum allowed length",
        "Submit and verify handling",
      ],
      expectedResult: "System accepts or gracefully handles max-length input",
      testDataRequirement: "Strings at field max length",
    })
  );

  // Validation scenarios
  for (const rule of businessRules) {
    validation.push(
      createScenario(input.featureName, counter++, "validation", input.priority, {
        title: `Business rule: ${rule}`,
        testSteps: [
          "Set up preconditions for the business rule",
          `Execute flow that triggers: ${rule}`,
          "Verify rule enforcement",
        ],
        expectedResult: rule,
        testDataRequirement: "Data that exercises the business rule",
      })
    );
  }

  validation.push(
    createScenario(input.featureName, counter++, "validation", "medium", {
      title: "Required field validation messages",
      testSteps: [
        "Focus and blur required fields without input",
        "Attempt form submission",
        "Verify inline validation messages",
      ],
      expectedResult: "Clear validation messages appear for each required field",
      testDataRequirement: "No input data",
    })
  );

  // Role-based scenarios
  roleBased.push(
    createScenario(input.featureName, counter++, "role-based", "high", {
      title: "Authorized user can access feature",
      testSteps: [
        "Login as authorized user role",
        `Navigate to ${module}`,
        "Verify feature is accessible",
      ],
      expectedResult: "Authorized user has full access to the feature",
      testDataRequirement: "Credentials for authorized role",
    }),
    createScenario(input.featureName, counter++, "role-based", "high", {
      title: "Unauthorized user is denied access",
      testSteps: [
        "Login as unauthorized or guest user",
        `Attempt to access ${module}`,
        "Verify access restriction",
      ],
      expectedResult: "Unauthorized user cannot access restricted functionality",
      testDataRequirement: "Credentials for restricted role or guest session",
    })
  );

  // Accessibility scenarios
  accessibility.push(
    createScenario(input.featureName, counter++, "accessibility", "medium", {
      title: "Keyboard navigation through primary flow",
      testSteps: [
        "Use Tab/Shift+Tab to navigate interactive elements",
        "Activate controls with Enter/Space",
        "Verify focus order is logical",
      ],
      expectedResult: "All interactive elements are reachable and operable via keyboard",
      testDataRequirement: "N/A",
    }),
    createScenario(input.featureName, counter++, "accessibility", "medium", {
      title: "Form fields have accessible names",
      testSteps: [
        "Inspect form controls",
        "Verify labels or aria-label attributes",
        "Run basic axe checks if available",
      ],
      expectedResult: "All form fields expose accessible names to assistive technology",
      testDataRequirement: "N/A",
    })
  );

  // Security scenarios
  security.push(
    createScenario(input.featureName, counter++, "security", "critical", {
      title: "SQL injection attempt in text inputs",
      testSteps: [
        "Enter SQL injection payloads in text fields",
        "Submit the form",
        "Verify no data leakage or server errors",
      ],
      expectedResult: "Application sanitizes input and does not expose database errors",
      testDataRequirement: "SQL injection payload strings",
    }),
    createScenario(input.featureName, counter++, "security", "critical", {
      title: "Session handling after logout",
      testSteps: [
        "Login successfully",
        "Logout from the application",
        "Attempt to access protected pages via back button or direct URL",
      ],
      expectedResult: "Protected resources are not accessible after logout",
      testDataRequirement: "Valid user credentials",
    })
  );

  // E2E scenarios — full user journey
  e2e.push(
    createScenario(input.featureName, counter++, "e2e", input.priority, {
      title: `End-to-end: ${input.userStory}`,
      testSteps: [
        "Start from application entry point",
        ...criteria.map((c, i) => `Step ${i + 1}: Satisfy - ${c}`),
        "Verify complete user journey outcome",
      ],
      expectedResult: `User story fulfilled: ${input.userStory}`,
      testDataRequirement: "Complete valid test dataset for the user journey",
      preconditions: ["Clean browser session", "Test data provisioned"],
    })
  );

  const all = [
    ...positive,
    ...negative,
    ...boundary,
    ...validation,
    ...roleBased,
    ...accessibility,
    ...security,
    ...e2e,
  ];

  return {
    positive,
    negative,
    boundary,
    validation,
    roleBased,
    accessibility,
    security,
    e2e,
    all,
  };
}
