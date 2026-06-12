import { z } from "zod";
import { generatePlaywrightFramework } from "../services/codeGenerationService.js";
import { assertUrlAllowed } from "../utils/commandUtils.js";
import type { StableLocator, TestCase } from "../types/index.js";

const testCaseSchema = z.object({
  testCaseId: z.string(),
  testCaseTitle: z.string(),
  testType: z.string(),
  priority: z.enum(["critical", "high", "medium", "low"]),
  module: z.string(),
  preconditions: z.array(z.string()),
  testData: z.record(z.string()).default({}),
  testSteps: z.array(z.string()),
  expectedResult: z.string(),
  actualResult: z.string().optional().default(""),
  status: z
    .enum(["not-run", "pass", "fail", "blocked", "skipped"])
    .optional()
    .default("not-run"),
  linkedScenarioId: z.string().optional(),
});

const locatorSchema = z.object({
  pageName: z.string(),
  elementName: z.string(),
  recommendedLocator: z.string(),
  locatorType: z.enum([
    "role",
    "label",
    "placeholder",
    "text",
    "testId",
    "css",
    "xpath",
  ]),
  confidenceScore: z.number(),
  reason: z.string(),
  fallbackLocator: z.string().optional(),
});

const frameworkConfigSchema = z.object({
  baseUrl: z.string().url().optional(),
  featureName: z.string().min(1),
  useFixtures: z.boolean().optional().default(true),
  allureReporting: z.boolean().optional().default(true),
  screenshotOnFailure: z.boolean().optional().default(true),
  traceOnFailure: z.boolean().optional().default(true),
  videoOnFailure: z.boolean().optional().default(false),
});

export const generatePlaywrightTestSchema = z.object({
  testCases: z.array(testCaseSchema).min(1),
  locators: z.array(locatorSchema).min(1),
  applicationUrl: z.string().url(),
  testData: z.record(z.unknown()).optional(),
  frameworkConfiguration: frameworkConfigSchema,
  allowProduction: z.boolean().optional().default(false),
});

export type GeneratePlaywrightTestInput = z.infer<typeof generatePlaywrightTestSchema>;

export async function handleGeneratePlaywrightTest(
  input: GeneratePlaywrightTestInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  assertUrlAllowed(input.applicationUrl, input.allowProduction);

  const frameworkConfig = {
    baseUrl: input.frameworkConfiguration.baseUrl ?? input.applicationUrl,
    featureName: input.frameworkConfiguration.featureName,
    useFixtures: input.frameworkConfiguration.useFixtures,
    allureReporting: input.frameworkConfiguration.allureReporting,
    screenshotOnFailure: input.frameworkConfiguration.screenshotOnFailure,
    traceOnFailure: input.frameworkConfiguration.traceOnFailure,
    videoOnFailure: input.frameworkConfiguration.videoOnFailure,
  };

  const result = await generatePlaywrightFramework({
    testCases: input.testCases as TestCase[],
    locators: input.locators as StableLocator[],
    applicationUrl: input.applicationUrl,
    testData: input.testData,
    frameworkConfig,
  });

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message: "Playwright TypeScript framework generated successfully",
            outputDir: result.outputDir,
            generatedFiles: result.files,
            structure: {
              pages: ["BasePage.ts", `${input.frameworkConfiguration.featureName}Page.ts`],
              tests: [`${input.frameworkConfiguration.featureName}.spec.ts`],
              data: ["applicationData.json", "userData.json", "globalData.json"],
              utils: ["actionUtils.ts", "assertionUtils.ts"],
              config: ["playwright.config.ts"],
            },
            nextStep:
              "Install @playwright/test in the generated-tests folder and run tests with run_playwright_test",
          },
          null,
          2
        ),
      },
    ],
  };
}
