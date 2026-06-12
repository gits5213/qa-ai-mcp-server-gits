# Public Install Guide — qa-ai-mcp-server-gits

Install via **npm** (recommended) or **GitHub clone**. The server runs **locally** on your machine via MCP stdio transport.

---

## Quick install (npm — recommended)

### 1. One-time browser setup

```bash
npx playwright install chromium
```

Or install the package globally:

```bash
npm install -g qa-ai-mcp-server-gits
npm run setup --prefix "$(npm root -g)/qa-ai-mcp-server-gits"
```

### 2. Cursor MCP config

Add to your **automation project** `.vscode/mcp.json`:

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "${workspaceFolder}",
        "LOG_LEVEL": "info",
        "GITHUB_OWNER": "your-github-org",
        "GITHUB_REPO": "your-automation-repo",
        "GITHUB_TOKEN": "ghp_your_personal_token"
      }
    }
  }
}
```

> **Important:** Set `QA_MCP_PROJECT_ROOT` to `${workspaceFolder}` so generated tests land in **your project** under `qa-mcp-output/`, not inside `node_modules`.

### 3. Restart Cursor

**Settings → MCP** → enable `qa-ai-mcp-server-gits` → restart.

### 4. Use built-in MCP prompts (no copy-paste)

In Cursor Agent mode, open the **MCP prompts** picker:

| Prompt | Description |
|--------|-------------|
| `qa_automation_workflow` | Full workflow — pass your feature story & URL |
| `qa_automation_workflow_example` | Pre-filled login demo |
| `qa_automation_workflow_short` | Compact workflow |
| `qa_automation_instructions` | Setup guide |

Markdown template shipped in npm: `prompts/MCP-QA-AUTOMATION-TEMPLATE.md`

---

## Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS):

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "/absolute/path/to/your/automation-project",
        "GITHUB_TOKEN": "ghp_your_token",
        "GITHUB_OWNER": "your-org",
        "GITHUB_REPO": "your-repo"
      }
    }
  }
}
```

---

## VS Code (MCP-compatible extension)

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "${workspaceFolder}"
      }
    }
  }
}
```

---

## GitHub clone (developers / contributors)

```bash
git clone https://github.com/gits5213/qa-ai-mcp-server-gits.git
cd qa-ai-mcp-server-gits
npm install
cp .env.example .env
npm run build
```

Cursor config for cloned repo:

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "node",
      "args": ["${workspaceFolder}/dist/server.js"],
      "cwd": "${workspaceFolder}"
    }
  }
}
```

---

## Where files are written

| Install method | Output location |
|----------------|-----------------|
| npm + `QA_MCP_PROJECT_ROOT` set | `<your-project>/qa-mcp-output/` |
| GitHub clone (no override) | `<repo>/src/output/` |

```
qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/
```

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `QA_MCP_PROJECT_ROOT` | **Recommended** | Your automation workspace path |
| `GITHUB_TOKEN` | For live bugs | Personal access token |
| `GITHUB_OWNER` | For live bugs | GitHub org or username |
| `GITHUB_REPO` | For live bugs | Target repo for issues |
| `ALLOW_PRODUCTION_URLS` | No | `true` to allow prod URLs |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` | No | `1` to skip postinstall browser |

---

## Publish (maintainers only)

```bash
npm login
npm run build
npm publish --access public
```

---

## Links

- npm: https://www.npmjs.com/package/qa-ai-mcp-server-gits
- GitHub: https://github.com/gits5213/qa-ai-mcp-server-gits
- Issues: https://github.com/gits5213/qa-ai-mcp-server-gits/issues
