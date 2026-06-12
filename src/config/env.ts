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
  github: {
    token: process.env.GITHUB_TOKEN ?? "",
    owner: process.env.GITHUB_OWNER ?? "",
    repo: process.env.GITHUB_REPO ?? "",
    defaultLabels: parseLabels(process.env.GITHUB_DEFAULT_LABELS),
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
