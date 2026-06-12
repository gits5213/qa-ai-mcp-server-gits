import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "../..");

dotenv.config({ path: path.join(projectRoot, ".env") });

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined || value === "") return defaultValue;
  return ["true", "1", "yes"].includes(value.toLowerCase());
}

function parseLabels(value: string | undefined): string[] {
  if (!value?.trim()) return ["bug", "automated-test", "qa"];
  return value.split(",").map((l) => l.trim()).filter(Boolean);
}

export const env = {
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
    testCases: path.join(projectRoot, "src/output/test-cases"),
    locators: path.join(projectRoot, "src/output/locators"),
    generatedTests: path.join(projectRoot, "src/output/generated-tests"),
    reports: path.join(projectRoot, "src/output/reports"),
  },
} as const;

export function assertGitHubConfigured(): void {
  const missing: string[] = [];
  if (!env.github.token) missing.push("GITHUB_TOKEN");
  if (!env.github.owner) missing.push("GITHUB_OWNER");
  if (!env.github.repo) missing.push("GITHUB_REPO");
  if (missing.length > 0) {
    throw new Error(
      `GitHub configuration incomplete. Set in .env: ${missing.join(", ")}`
    );
  }
}
