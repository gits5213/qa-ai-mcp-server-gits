import { z } from "zod";
import { createBug } from "../services/githubBugService.js";
import type { TestCase, TestExecutionResult } from "../types/index.js";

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

export async function handleCreateBug(
  input: CreateBugInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  if (input.failedTestResult.testStatus === "passed") {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              message: "Test passed — no bug created",
              skipped: true,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  const result = await createBug({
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

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message:
              result.mode === "dry-run"
                ? "Bug payload generated (dry-run). Set dryRun=false and confirmed=true to create GitHub issue."
                : `GitHub issue created: ${result.issueUrl}`,
            result,
          },
          null,
          2
        ),
      },
    ],
  };
}
