import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Package root — where this npm package is installed (or repo root when developing). */
const packageRoot = path.resolve(__dirname, "../..");

/**
 * Runtime project root for generated artifacts.
 * Public users set QA_MCP_PROJECT_ROOT to their automation workspace (e.g. Cursor ${workspaceFolder}).
 * Falls back to package root when running from a cloned repo.
 */
function resolveProjectRoot(): string {
  const override =
    process.env.QA_MCP_PROJECT_ROOT?.trim() ||
    process.env.PROJECT_ROOT?.trim();

  if (override) {
    return path.resolve(override);
  }
  return packageRoot;
}

const projectRoot = resolveProjectRoot();

// Load .env from user project first, then package (package values do not override user)
dotenv.config({ path: path.join(packageRoot, ".env") });
if (projectRoot !== packageRoot) {
  dotenv.config({ path: path.join(projectRoot, ".env"), override: true });
}

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === "") return defaultValue;
  return ["true", "1", "yes"].includes(value.toLowerCase());
}

function parseLabels(value: string | undefined): string[] {
  if (!value?.trim()) return ["bug", "automated-test", "qa"];
  return value.split(",").map((l) => l.trim()).filter(Boolean);
}

function parseTags(value: string | undefined): string[] {
  if (!value?.trim()) return ["automated-test", "qa"];
  return value.split(";").map((t) => t.trim()).filter(Boolean);
}

function parseBugProvider(value: string | undefined): "github" | "jira" | "azure-devops" {
  const v = (value ?? "github").toLowerCase().trim();
  if (v === "jira") return "jira";
  if (v === "azure-devops" || v === "ado" || v === "azuredevops") return "azure-devops";
  return "github";
}

function outputDir(...segments: string[]): string {
  // When using external project root, write under qa-mcp-output/ in user's workspace
  const base =
    projectRoot !== packageRoot
      ? path.join(projectRoot, "qa-mcp-output")
      : path.join(packageRoot, "src/output");
  return path.join(base, ...segments);
}

/** Ensure output directories exist at startup (supports npm/npx installs). */
export function ensureOutputStructure(): void {
  for (const dir of Object.values(env.outputDirs)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const env = {
  packageRoot,
  projectRoot,
  bugProvider: parseBugProvider(process.env.BUG_PROVIDER),
  github: {
    token: process.env.GITHUB_TOKEN ?? "",
    owner: process.env.GITHUB_OWNER ?? "",
    repo: process.env.GITHUB_REPO ?? "",
    defaultLabels: parseLabels(process.env.GITHUB_DEFAULT_LABELS),
  },
  jira: {
    baseUrl: process.env.JIRA_BASE_URL ?? "",
    email: process.env.JIRA_EMAIL ?? "",
    apiToken: process.env.JIRA_API_TOKEN ?? "",
    projectKey: process.env.JIRA_PROJECT_KEY ?? "",
    issueType: process.env.JIRA_ISSUE_TYPE ?? "Bug",
    defaultLabels: parseLabels(process.env.JIRA_DEFAULT_LABELS ?? "automated-test,qa"),
  },
  azureDevOps: {
    org: process.env.AZURE_DEVOPS_ORG ?? "",
    project: process.env.AZURE_DEVOPS_PROJECT ?? "",
    pat: process.env.AZURE_DEVOPS_PAT ?? "",
    areaPath: process.env.AZURE_DEVOPS_AREA_PATH ?? "",
    iterationPath: process.env.AZURE_DEVOPS_ITERATION_PATH ?? "",
    defaultTags: parseTags(process.env.AZURE_DEVOPS_DEFAULT_TAGS),
  },
  allowProductionUrls: parseBool(process.env.ALLOW_PRODUCTION_URLS, false),
  logLevel: (process.env.LOG_LEVEL ?? "info") as "debug" | "info" | "warn" | "error",
  playwright: {
    headless: parseBool(process.env.PLAYWRIGHT_HEADLESS, true),
    timeoutMs: Number(process.env.PLAYWRIGHT_TIMEOUT_MS ?? 30000),
  },
  outputDirs: {
    testCases: outputDir("test-cases"),
    locators: outputDir("locators"),
    generatedTests: outputDir("generated-tests"),
    reports: outputDir("reports"),
  },
} as const;

export function assertGitHubConfigured(): void {
  const missing: string[] = [];
  if (!env.github.token) missing.push("GITHUB_TOKEN");
  if (!env.github.owner) missing.push("GITHUB_OWNER");
  if (!env.github.repo) missing.push("GITHUB_REPO");
  if (missing.length > 0) {
    throw new Error(
      `GitHub configuration incomplete. Set in .env or MCP env: ${missing.join(", ")}`
    );
  }
}

export function assertJiraConfigured(): void {
  const missing: string[] = [];
  if (!env.jira.baseUrl) missing.push("JIRA_BASE_URL");
  if (!env.jira.email) missing.push("JIRA_EMAIL");
  if (!env.jira.apiToken) missing.push("JIRA_API_TOKEN");
  if (!env.jira.projectKey) missing.push("JIRA_PROJECT_KEY");
  if (missing.length > 0) {
    throw new Error(
      `Jira configuration incomplete. Set in .env or MCP env: ${missing.join(", ")}`
    );
  }
}

export function assertAzureDevOpsConfigured(): void {
  const missing: string[] = [];
  if (!env.azureDevOps.org) missing.push("AZURE_DEVOPS_ORG");
  if (!env.azureDevOps.project) missing.push("AZURE_DEVOPS_PROJECT");
  if (!env.azureDevOps.pat) missing.push("AZURE_DEVOPS_PAT");
  if (missing.length > 0) {
    throw new Error(
      `Azure DevOps configuration incomplete. Set in .env or MCP env: ${missing.join(", ")}`
    );
  }
}
