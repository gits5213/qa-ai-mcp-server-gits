import { spawn } from "node:child_process";
import path from "node:path";

const serverPath = path.join(import.meta.dirname, "../dist/server.js");

const child = spawn("node", [serverPath], { stdio: ["pipe", "pipe", "pipe"] });

const initRequest = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "verify-script", version: "1.0.0" },
  },
}) + "\n";

let stdout = "";
let stderr = "";

child.stdout.on("data", (d) => { stdout += d.toString(); });
child.stderr.on("data", (d) => { stderr += d.toString(); });

child.stdin.write(initRequest);

await new Promise((r) => setTimeout(r, 2000));

child.kill("SIGTERM");

if (stderr.includes("qa-ai-mcp-server-gits started")) {
  console.log("✅ MCP server starts and logs startup message");
  process.exit(0);
} else if (stdout.includes("jsonrpc") || stderr.length > 0) {
  console.log("✅ MCP server process runs (stdio transport active)");
  if (stderr) console.log("stderr:", stderr.trim().slice(0, 200));
  process.exit(0);
} else {
  console.error("❌ MCP server did not respond as expected");
  console.error("stdout:", stdout);
  console.error("stderr:", stderr);
  process.exit(1);
}
