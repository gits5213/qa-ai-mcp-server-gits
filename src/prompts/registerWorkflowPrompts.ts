import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  buildWorkflowPrompt,
  buildShortWorkflowPrompt,
  buildLoginExamplePrompt,
  LOGIN_WORKFLOW_EXAMPLE,
} from "./workflowPromptTemplate.js";

const workflowArgsSchema = {
  featureName: z.string().describe("Feature name, e.g. UserLogin"),
  userStory: z.string().describe("Agile user story"),
  acceptanceCriteria: z.string().describe("Numbered acceptance criteria"),
  applicationUrl: z.string().url().describe("Application URL under test"),
  priority: z
    .enum(["critical", "high", "medium", "low"])
    .optional()
    .describe("Test priority (default: high)"),
  pageName: z.string().optional().describe("Page name for locator discovery"),
  environment: z.string().optional().describe("Environment label, e.g. test, staging"),
  module: z.string().optional().describe("Application module, e.g. Authentication"),
  businessRules: z.string().optional().describe("Optional business rules"),
  featureFolder: z
    .string()
    .optional()
    .describe("Output folder name for sync script, e.g. userlogin"),
};

type WorkflowArgs = {
  featureName: string;
  userStory: string;
  acceptanceCriteria: string;
  applicationUrl: string;
  priority?: "critical" | "high" | "medium" | "low";
  pageName?: string;
  environment?: string;
  module?: string;
  businessRules?: string;
  featureFolder?: string;
};

function promptResult(text: string) {
  return {
    messages: [
      {
        role: "user" as const,
        content: { type: "text" as const, text },
      },
    ],
  };
}

/** Registers MCP prompts for QA automation workflow templates. */
export function registerWorkflowPrompts(server: McpServer): void {
  server.registerPrompt(
    "qa_automation_workflow",
    {
      title: "QA Automation Full Workflow",
      description:
        "Generate a complete prompt to run all qa-ai-mcp-server-gits tools: scenarios → cases → locators → Playwright codegen → test run → bug",
      argsSchema: workflowArgsSchema,
    },
    (args: WorkflowArgs) => promptResult(buildWorkflowPrompt(args))
  );

  server.registerPrompt(
    "qa_automation_workflow_example",
    {
      title: "QA Automation Workflow — Login Example",
      description:
        "Pre-filled workflow prompt for Applitools demo login (UserLogin feature)",
    },
    () => promptResult(buildLoginExamplePrompt())
  );

  server.registerPrompt(
    "qa_automation_workflow_short",
    {
      title: "QA Automation Short Workflow",
      description: "Compact workflow prompt for quick MCP tool chaining",
      argsSchema: workflowArgsSchema,
    },
    (args: WorkflowArgs) => promptResult(buildShortWorkflowPrompt(args))
  );

  server.registerPrompt(
    "qa_automation_instructions",
    {
      title: "How to Use qa-ai-mcp-server-gits",
      description: "Setup and usage instructions for public npm users",
    },
    () =>
      promptResult(`# qa-ai-mcp-server-gits — Quick Instructions

## Setup (npm) — Cursor & VS Code
1. Add to .vscode/mcp.json (same file for both editors):
   "command": "npx", "args": ["-y", "qa-ai-mcp-server-gits"]
2. Set env: QA_MCP_PROJECT_ROOT=\${workspaceFolder}
3. Cursor: Settings → MCP → enable → restart → Agent mode
4. VS Code: Install GitHub Copilot + Copilot Chat → Reload Window → Copilot Agent mode

## Tools (6)
- generate_test_scenarios
- generate_test_cases
- discover_stable_locators
- generate_playwright_test
- run_playwright_test
- create_bug (GitHub | Jira | Azure DevOps — set provider field)

## MCP Prompts (use these templates)
- qa_automation_workflow — full workflow with your feature args
- qa_automation_workflow_example — login demo
- qa_automation_workflow_short — compact version

## Output
qa-mcp-output/test-cases | locators | generated-tests | reports

## Example feature (pre-filled)
Feature: ${LOGIN_WORKFLOW_EXAMPLE.featureName}
URL: ${LOGIN_WORKFLOW_EXAMPLE.applicationUrl}

Invoke prompt: qa_automation_workflow_example to start.`),
  );
}
