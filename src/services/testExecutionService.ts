import fs from "node:fs/promises";
import path from "node:path";
import type { TestCase, TestExecutionResult } from "../types/index.js";
import { env } from "../config/env.js";
import { runPlaywrightCommand } from "../utils/commandUtils.js";
import { resolveSafePath, ensureDir } from "../utils/fileUtils.js";
import { logger } from "../utils/logger.js";

export interface RunPlaywrightInput {
  testFilePath: string;
  projectName?: string;
  headed?: boolean;
  testCases?: TestCase[];
}

interface PlaywrightJsonReport {
  suites?: Array<{
    specs?: Array<{
      title?: string;
      ok?: boolean;
      tests?: Array<{
        results?: Array<{
          status?: string;
          error?: { message?: string };
          attachments?: Array<{ name?: string; path?: string }>;
        }>;
      }>;
    }>;
  }>;
}

async function findLatestArtifact(
  dir: string,
  extensions: string[]
): Promise<string | undefined> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true, recursive: true });
    const files: { path: string; mtime: number }[] = [];

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const fullPath = path.join(entry.parentPath ?? dir, entry.name);
      if (!extensions.some((ext) => entry.name.endsWith(ext))) continue;
      const stat = await fs.stat(fullPath);
      files.push({ path: fullPath, mtime: stat.mtimeMs });
    }

    files.sort((a, b) => b.mtime - a.mtime);
    return files[0]?.path;
  } catch {
    return undefined;
  }
}

function parseFailedTestFromOutput(
  stdout: string,
  stderr: string
): Pick<TestExecutionResult, "failedTestName" | "errorMessage"> {
  const combined = `${stdout}\n${stderr}`;
  const failMatch = combined.match(/✘\s+(.+?)(?:\n|\[)/);
  const errorMatch = combined.match(/Error:\s*(.+)/);

  return {
    failedTestName: failMatch?.[1]?.trim(),
    errorMessage: errorMatch?.[1]?.trim() ?? (stderr.slice(0, 500) || stdout.slice(0, 500)),
  };
}

async function parseJsonReport(reportPath: string): Promise<Partial<TestExecutionResult>> {
  try {
    const content = await fs.readFile(reportPath, "utf-8");
    const report = JSON.parse(content) as PlaywrightJsonReport;
    const result: Partial<TestExecutionResult> = {};

    for (const suite of report.suites ?? []) {
      for (const spec of suite.specs ?? []) {
        if (spec.ok) continue;
        result.failedTestName = spec.title;
        const testResult = spec.tests?.[0]?.results?.[0];
        result.errorMessage = testResult?.error?.message;
        for (const att of testResult?.attachments ?? []) {
          if (att.name === "screenshot" && att.path) result.screenshotPath = att.path;
          if (att.name === "trace" && att.path) result.tracePath = att.path;
          if (att.name === "video" && att.path) result.videoPath = att.path;
        }
        return result;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export async function runPlaywrightTest(
  input: RunPlaywrightInput
): Promise<TestExecutionResult> {
  const safeTestPath = resolveSafePath(input.testFilePath);
  const testDir = path.dirname(safeTestPath);
  const configPath = path.join(testDir, "..", "playwright.config.ts");
  const configExists = await fs.access(configPath).then(() => true).catch(() => false);

  await ensureDir(env.outputDirs.reports);

  const args = ["playwright", "test", safeTestPath];
  if (configExists) {
    args.push("--config", configPath);
  }
  if (input.projectName) {
    args.push("--project", input.projectName);
  }
  if (input.headed) {
    args.push("--headed");
  } else {
    args.push("--headed=false");
  }

  args.push("--reporter=list,json");

  const jsonReportPath = path.join(testDir, "..", "reports", "results.json");
  process.env.PLAYWRIGHT_JSON_OUTPUT_NAME = jsonReportPath;

  logger.info("Running Playwright tests", {
    testFile: path.relative(env.projectRoot, safeTestPath),
    project: input.projectName,
    headed: input.headed ?? false,
  });

  let commandResult;
  try {
    commandResult = await runPlaywrightCommand({
      cwd: path.dirname(safeTestPath),
      args,
      timeoutMs: 600_000,
    });
  } catch (err) {
    return {
      testStatus: "error",
      errorMessage: err instanceof Error ? err.message : String(err),
      executionSummary: "Test execution failed to start",
    };
  }

  const passed = commandResult.exitCode === 0;
  const parsed = parseFailedTestFromOutput(commandResult.stdout, commandResult.stderr);
  const jsonParsed = await parseJsonReport(jsonReportPath);

  const reportsDir = path.join(testDir, "..", "reports", "test-results");
  const screenshotPath =
    jsonParsed.screenshotPath ??
    (await findLatestArtifact(reportsDir, [".png", ".jpeg"]));
  const tracePath =
    jsonParsed.tracePath ?? (await findLatestArtifact(reportsDir, [".zip"]));
  const videoPath =
    jsonParsed.videoPath ?? (await findLatestArtifact(reportsDir, [".webm", ".mp4"]));

  const failedCase = input.testCases?.find(
    (tc) => parsed.failedTestName?.includes(tc.testCaseId)
  );

  const summary = passed
    ? `All tests passed (exit code 0)`
    : `Tests failed (exit code ${commandResult.exitCode}). ${parsed.failedTestName ?? "Unknown test"}`;

  return {
    testStatus: passed ? "passed" : "failed",
    failedTestName: jsonParsed.failedTestName ?? parsed.failedTestName,
    errorMessage: jsonParsed.errorMessage ?? parsed.errorMessage,
    expectedResult: failedCase?.expectedResult,
    actualResult: passed ? "All assertions passed" : parsed.errorMessage,
    screenshotPath,
    tracePath,
    videoPath,
    executionSummary: summary,
    rawOutput: `${commandResult.stdout}\n${commandResult.stderr}`.slice(0, 4000),
  };
}
