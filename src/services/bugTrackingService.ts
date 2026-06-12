import type {
  BugPayload,
  BugProvider,
  CreateBugResult,
  Priority,
  TestCase,
  TestExecutionResult,
} from "../types/index.js";
import { buildBugPayload } from "./bugPayloadService.js";
import { createGitHubIssue } from "./githubBugService.js";
import { createJiraIssue } from "./jiraBugService.js";
import { createAzureDevOpsWorkItem } from "./azureDevOpsBugService.js";
import { writeJsonFile, outputPath } from "../utils/fileUtils.js";
import { logger } from "../utils/logger.js";
import { env } from "../config/env.js";

export interface CreateBugInput {
  provider?: BugProvider;
  failedTestResult: TestExecutionResult;
  testCaseDetails: TestCase;
  screenshotPath?: string;
  tracePath?: string;
  environment: string;
  browser: string;
  applicationUrl: string;
  dryRun?: boolean;
  autoCreateBug?: boolean;
  confirmed?: boolean;
  additionalLabels?: string[];
  priority?: Priority;
  severity?: string;
}

function resolveProvider(explicit?: BugProvider): BugProvider {
  if (explicit) return explicit;
  if (env.bugProvider !== "github") return env.bugProvider;
  return "github";
}

function providerDisplayName(provider: BugProvider): string {
  const names: Record<BugProvider, string> = {
    github: "GitHub",
    jira: "Jira",
    "azure-devops": "Azure DevOps",
  };
  return names[provider];
}

async function createRemoteIssue(
  provider: BugProvider,
  payload: BugPayload
): Promise<{ url: string; number: number; key: string }> {
  switch (provider) {
    case "github":
      return createGitHubIssue(payload);
    case "jira":
      return createJiraIssue(payload);
    case "azure-devops":
      return createAzureDevOpsWorkItem(payload);
    default:
      throw new Error(`Unsupported bug provider: ${provider}`);
  }
}

export async function createBug(input: CreateBugInput): Promise<CreateBugResult> {
  const provider = resolveProvider(input.provider);
  const payload = buildBugPayload(input);
  const dryRun = input.dryRun ?? true;

  const payloadPath = await writeJsonFile(
    outputPath(
      "reports",
      `bug-payload-${provider}-${input.testCaseDetails.testCaseId}.json`
    ),
    { provider, ...payload }
  );
  logger.debug(`Bug payload saved: ${payloadPath}`);

  if (dryRun) {
    return { mode: "dry-run", provider, payload };
  }

  if (!input.autoCreateBug && !input.confirmed) {
    throw new Error(
      `Bug creation requires confirmation. Pass confirmed=true or autoCreateBug=true to create a real ${providerDisplayName(provider)} issue.`
    );
  }

  const issue = await createRemoteIssue(provider, payload);
  return {
    mode: "created",
    provider,
    payload,
    issueUrl: issue.url,
    issueNumber: issue.number,
    issueKey: issue.key,
  };
}
