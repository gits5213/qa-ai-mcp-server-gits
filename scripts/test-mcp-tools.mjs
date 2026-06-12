import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";

const serverPath = path.join(import.meta.dirname, "../dist/server.js");

const transport = new StdioClientTransport({
  command: "node",
  args: [serverPath],
});

const client = new Client({ name: "verify-client", version: "1.0.0" });
await client.connect(transport);

const { tools } = await client.listTools();
const expectedTools = [
  "generate_test_scenarios",
  "generate_test_cases",
  "discover_stable_locators",
  "generate_playwright_test",
  "run_playwright_test",
  "create_bug",
];

const toolNames = tools.map((t) => t.name);
const missingTools = expectedTools.filter((e) => !toolNames.includes(e));

if (missingTools.length === 0) {
  console.log(`✅ All ${expectedTools.length} MCP tools registered:`);
  toolNames.forEach((n) => console.log(`   - ${n}`));
} else {
  console.error("❌ Missing tools:", missingTools.join(", "));
  process.exit(1);
}

const { prompts } = await client.listPrompts();
const expectedPrompts = [
  "qa_automation_workflow",
  "qa_automation_workflow_example",
  "qa_automation_workflow_short",
  "qa_automation_instructions",
];

const promptNames = prompts.map((p) => p.name);
const missingPrompts = expectedPrompts.filter((e) => !promptNames.includes(e));

if (missingPrompts.length === 0) {
  console.log(`\n✅ All ${expectedPrompts.length} MCP prompts registered:`);
  promptNames.forEach((n) => console.log(`   - ${n}`));
} else {
  console.error("❌ Missing prompts:", missingPrompts.join(", "));
  process.exit(1);
}

await client.close();
