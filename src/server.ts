#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { logger } from "./utils/logger.js";
import { ensureDir } from "./utils/fileUtils.js";
import { env } from "./config/env.js";

import {
  generateTestScenariosSchema,
  handleGenerateTestScenarios,
} from "./tools/generateTestScenarios.js";
import {
  generateTestCasesSchema,
  handleGenerateTestCases,
} from "./tools/generateTestCases.js";
import {
  discoverStableLocatorsSchema,
  handleDiscoverStableLocators,
} from "./tools/discoverStableLocators.js";
import {
  generatePlaywrightTestSchema,
  handleGeneratePlaywrightTest,
} from "./tools/generatePlaywrightTest.js";
import {
  runPlaywrightTestSchema,
  handleRunPlaywrightTest,
} from "./tools/runPlaywrightTest.js";
import { createBugSchema, handleCreateBug } from "./tools/createBug.js";

/** Wraps tool handlers with Zod validation and consistent error responses. */
function withValidation<T extends z.ZodType>(
  schema: T,
  handler: (input: z.infer<T>) => Promise<{ content: Array<{ type: "text"; text: string }> }>
) {
  return async (raw: unknown) => {
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const message = parsed.error.errors
        .map((e) => `${e.path.join(".")}: ${e.message}`)
        .join("; ");
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ error: message }, null, 2) }],
        isError: true,
      };
    }
    try {
      return await handler(parsed.data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error(`Tool execution failed: ${message}`);
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ error: message }, null, 2) }],
        isError: true,
      };
    }
  };
}

async function ensureOutputDirectories(): Promise<void> {
  await Promise.all([
    ensureDir(env.outputDirs.testCases),
    ensureDir(env.outputDirs.locators),
    ensureDir(env.outputDirs.generatedTests),
    ensureDir(env.outputDirs.reports),
  ]);
}

async function main(): Promise<void> {
  await ensureOutputDirectories();

  const server = new McpServer({
    name: "qa-ai-mcp-server-gits",
    version: "1.0.0",
  });

  server.registerTool(
    "generate_test_scenarios",
    {
      description:
        "Generate comprehensive test scenarios from user stories and acceptance criteria",
      inputSchema: generateTestScenariosSchema,
    },
    withValidation(generateTestScenariosSchema, handleGenerateTestScenarios)
  );

  server.registerTool(
    "generate_test_cases",
    {
      description:
        "Convert generated scenarios into detailed manual/automation-ready test cases",
      inputSchema: generateTestCasesSchema,
    },
    withValidation(generateTestCasesSchema, handleGenerateTestCases)
  );

  server.registerTool(
    "discover_stable_locators",
    {
      description:
        "Open the application in Playwright and discover stable locators using accessibility-first priority",
      inputSchema: discoverStableLocatorsSchema,
    },
    withValidation(discoverStableLocatorsSchema, handleDiscoverStableLocators)
  );

  server.registerTool(
    "generate_playwright_test",
    {
      description:
        "Generate a Playwright TypeScript framework with Page Object Model, data files, and utilities",
      inputSchema: generatePlaywrightTestSchema,
    },
    withValidation(generatePlaywrightTestSchema, handleGeneratePlaywrightTest)
  );

  server.registerTool(
    "run_playwright_test",
    {
      description:
        "Execute Playwright tests and capture results, screenshots, traces, and videos",
      inputSchema: runPlaywrightTestSchema,
    },
    withValidation(runPlaywrightTestSchema, handleRunPlaywrightTest)
  );

  server.registerTool(
    "create_bug",
    {
      description:
        "Create a GitHub issue from a failed test result (dry-run or real mode)",
      inputSchema: createBugSchema,
    },
    withValidation(createBugSchema, handleCreateBug)
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.info("qa-ai-mcp-server-gits started on stdio transport");
}

main().catch((err) => {
  logger.error("Fatal server error", err);
  process.exit(1);
});
