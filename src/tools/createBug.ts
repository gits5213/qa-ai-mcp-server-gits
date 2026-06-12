import { z } from "zod";
import { createBug } from "../services/bugTrackingService.js";
import type { BugProvider, TestCase, TestExecutionResult } from "../types/index.js";

const failedTestResultSchema = z.object({
  testStatus: z.enum(["passed", "failed", "error"]),
  failedTestName: z.string().optional(),
  errorMessage: z.string().optional(),
  expectedResult: z.string().optional(),
  actualResult: z.string().optional(),
  screenshotPath: z.string().optional(),
  tracePath: z.string().optional(),
  videoPath: z.string().optional(),
  executionSummary: z.string(),
});

const testCaseDetailsSchema = z.object({
  testCaseId: z.string(),
  testCaseTitle: z.string(),
  testType: z.string(),
  priority: z.enum(["critical", "high", "medium", "low"]),
  module: z.string(),
  preconditions: z.array(z.string()).optional().default([]),
  testData: z.record(z.string()).optional().default({}),
  testSteps: z.array(z.string()),
  expectedResult: z.string(),
  actualResult: z.string().optional().default(""),
  status: z.string().optional(),
});

export const createBugSchema = z.object({
  provider: z
    .enum(["github", "jira", "azure-devops"])
    .optional()
    .describe(
      "Bug tracker: github (default), jira, or azure-devops. Falls back to BUG_PROVIDER env."
    ),
  failedTestResult: failedTestResultSchema,
  testCaseDetails: testCaseDetailsSchema,
  screenshotPath: z.string().optional(),
  tracePath: z.string().optional(),
  environment: z.string().min(1).default("test"),
  browser: z.string().min(1).default("chromium"),
  applicationUrl: z.string().url(),
  dryRun: z.boolean().optional().default(true),
  autoCreateBug: z.boolean().optional().default(false),
  confirmed: z.boolean().optional().default(false),
  additionalLabels: z.array(z.string()).optional(),
  priority: z.enum(["critical", "high", "medium", "low"]).optional(),
  severity: z.string().optional(),
});

export type CreateBugInput = z.infer<typeof createBugSchema>;

const PROVIDER_LABELS: Record<BugProvider, string> = {
  github: "GitHub issue",
  jira: "Jira issue",
  "azure-devops": "Azure DevOps work item",
};

export async function handleCreateBug(
  input: CreateBugInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  if (input.failedTestResult.testStatus === "passed") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            { message: "Test passed — no bug created", skipped: true },
            null,
            2
          ),
        },
      ],
    };
  }

  const result = await createBug({
    provider: input.provider as BugProvider | undefined,
    failedTestResult: input.failedTestResult as TestExecutionResult,
    testCaseDetails: input.testCaseDetails as TestCase,
    screenshotPath: input.screenshotPath ?? input.failedTestResult.screenshotPath,
    tracePath: input.tracePath ?? input.failedTestResult.tracePath,
    environment: input.environment,
    browser: input.browser,
    applicationUrl: input.applicationUrl,
    dryRun: input.dryRun,
    autoCreateBug: input.autoCreateBug,
    confirmed: input.confirmed,
    additionalLabels: input.additionalLabels,
    priority: input.priority,
    severity: input.severity,
  });

  const label = PROVIDER_LABELS[result.provider];

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message:
              result.mode === "dry-run"
                ? `Bug payload generated (dry-run) for ${label}. Set dryRun=false and confirmed=true to create.`
                : `${label} created: ${result.issueUrl} (${result.issueKey ?? result.issueNumber})`,
            result,
            supportedProviders: ["github", "jira", "azure-devops"],
          },
          null,
          2
        ),
      },
    ],
  };
}
