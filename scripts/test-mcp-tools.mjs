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
const expected = [
  "generate_test_scenarios",
  "generate_test_cases",
  "discover_stable_locators",
  "generate_playwright_test",
  "run_playwright_test",
  "create_bug",
];

const names = tools.map((t) => t.name);
const missing = expected.filter((e) => !names.includes(e));

if (missing.length === 0) {
  console.log(`✅ All ${expected.length} MCP tools registered:`);
  names.forEach((n) => console.log(`   - ${n}`));
} else {
  console.error("❌ Missing tools:", missing.join(", "));
  process.exit(1);
}

await client.close();
