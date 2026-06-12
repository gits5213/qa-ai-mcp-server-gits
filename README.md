# qa-ai-mcp-server-gits

[![npm version](https://img.shields.io/npm/v/qa-ai-mcp-server-gits)](https://www.npmjs.com/package/qa-ai-mcp-server-gits)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

MCP server for end-to-end QA automation: test scenario generation, Playwright locator discovery, TypeScript test codegen, test execution, and GitHub issue creation.

- **npm:** https://www.npmjs.com/package/qa-ai-mcp-server-gits
- **GitHub:** https://github.com/gits5213/qa-ai-mcp-server-gits

---

## Quick Start

```bash
npx playwright install chromium   # one-time per machine
```

Add to your automation project `.vscode/mcp.json`:

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "${workspaceFolder}",
        "LOG_LEVEL": "info",
        "GITHUB_OWNER": "your-org",
        "GITHUB_REPO": "your-repo",
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

Works in **Cursor** and **VS Code** (same `.vscode/mcp.json` file).

| Editor | Enable steps |
|--------|----------------|
| **Cursor** | **Settings → MCP** → enable `qa-ai-mcp-server-gits` → restart |
| **VS Code** | Install **GitHub Copilot** → open Copilot Chat → **Agent mode** → MCP servers auto-load from `.vscode/mcp.json` → reload window |

---

## MCP Tools (6)

| Tool | Description |
|------|-------------|
| `generate_test_scenarios` | Scenarios: positive, negative, boundary, validation, role-based, accessibility, security, E2E |
| `generate_test_cases` | Detailed automation-ready test cases |
| `discover_stable_locators` | Playwright scan — role → label → placeholder → text → testId → CSS → XPath |
| `generate_playwright_test` | Page Object Model + Playwright TypeScript framework |
| `run_playwright_test` | Run tests; capture screenshots, traces, videos |
| `create_bug` | GitHub issues from failures (dry-run or live) |

---

## MCP Prompts (4)

Invoke from **Cursor** or **VS Code (Copilot)** MCP prompts picker — no copy-paste needed:

| Prompt | Description |
|--------|-------------|
| `qa_automation_workflow` | Full workflow — pass featureName, userStory, acceptanceCriteria, applicationUrl |
| `qa_automation_workflow_example` | Pre-filled login demo (Applitools) |
| `qa_automation_workflow_short` | Compact workflow |
| `qa_automation_instructions` | Setup and usage guide |

---

## Output

With `QA_MCP_PROJECT_ROOT` set, files are written to **your project**:

```
qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `QA_MCP_PROJECT_ROOT` | Recommended | Your automation workspace path |
| `GITHUB_TOKEN` | For live bugs | GitHub PAT (`repo` scope) |
| `GITHUB_OWNER` | For live bugs | GitHub org or username |
| `GITHUB_REPO` | For live bugs | Target repository |
| `ALLOW_PRODUCTION_URLS` | No | `true` to allow production URLs |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` | No | `1` to skip Chromium on install |

---

## License

MIT © [gits5213](https://github.com/gits5213)

---

# 📖 Instructions

> **Complete setup, workflow, and prompt template guide for public users.**

---

## 1. Installation

### Option A — npm (recommended for public users)

No clone required. Cursor and VS Code run the server via `npx`:

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "${workspaceFolder}",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

Install Playwright browser once:

```bash
npx playwright install chromium
```

### Option B — GitHub clone (developers)

```bash
git clone https://github.com/gits5213/qa-ai-mcp-server-gits.git
cd qa-ai-mcp-server-gits
npm install
cp .env.example .env
npm run build
```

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

### Claude Desktop (macOS)

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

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

Restart Claude Desktop after saving.

---

## 2. Enable in Cursor & VS Code

Both editors use the same `.vscode/mcp.json` in your automation project.

### Cursor

1. Open your **automation project** in Cursor (not the MCP server repo)
2. Ensure `.vscode/mcp.json` contains the config from [Section 1](#1-installation)
3. Go to **Cursor Settings → MCP** (or **Features → MCP**)
4. Enable `qa-ai-mcp-server-gits`
5. **Restart Cursor**
6. Open **Agent mode** in chat
7. Confirm you see **6 tools** and **4 prompts**

### VS Code (with GitHub Copilot)

**Prerequisites:** VS Code 1.99+ and [GitHub Copilot](https://marketplace.visualstudio.com/items?itemName=GitHub.copilot) + [Copilot Chat](https://marketplace.visualstudio.com/items?itemName=GitHub.copilot-chat) extensions.

1. Open your **automation project** in VS Code
2. Copy config to `.vscode/mcp.json` (same JSON as Cursor — see [mcp-config-examples/vscode-npx.json](./mcp-config-examples/vscode-npx.json))
3. Run **Developer: Reload Window** from the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`)
4. Open **Copilot Chat** panel → switch to **Agent** mode
5. Click the **tools** icon (or type `@`) → verify `qa-ai-mcp-server-gits` tools appear:
   - `generate_test_scenarios`, `generate_test_cases`, `discover_stable_locators`, `generate_playwright_test`, `run_playwright_test`, `create_bug`
6. MCP **prompts** (`qa_automation_workflow`, etc.) appear in the prompts/tools picker

**VS Code user-level config (optional)** — applies to all workspaces:

| OS | Path |
|----|------|
| macOS | `~/Library/Application Support/Code/User/mcp.json` |
| Windows | `%APPDATA%\Code\User\mcp.json` |
| Linux | `~/.config/Code/User/mcp.json` |

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "QA_MCP_PROJECT_ROOT": "/absolute/path/to/your/automation-project",
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

> **Tip:** Workspace `.vscode/mcp.json` is preferred — `${workspaceFolder}` resolves correctly per project.

### Verify MCP is working (both editors)

In Agent chat, ask:

```
List the available MCP tools from qa-ai-mcp-server-gits
```

You should see all 6 tools. Then try prompt `qa_automation_workflow_example`.

---

## 3. Use Built-in MCP Prompts (easiest)

In **Agent mode** (Cursor or VS Code Copilot), open the MCP **prompts** picker:

### Quick demo — login example

Select: **`qa_automation_workflow_example`**

Runs the full workflow for Applitools demo login automatically.

### Custom feature

Select: **`qa_automation_workflow`** and provide:

| Argument | Required | Example |
|----------|----------|---------|
| `featureName` | Yes | `UserLogin` |
| `userStory` | Yes | `As a user, I want to...` |
| `acceptanceCriteria` | Yes | Numbered list |
| `applicationUrl` | Yes | `https://demo.applitools.com/` |
| `priority` | No | `high` |
| `pageName` | No | `LoginPage` |
| `environment` | No | `test` |
| `module` | No | `Authentication` |
| `businessRules` | No | Optional rules |
| `featureFolder` | No | `userlogin` |

### Compact workflow

Select: **`qa_automation_workflow_short`** with the same arguments.

### Help

Select: **`qa_automation_instructions`** for setup guide.

---

## 4. Full QA Workflow (manual steps)

Run these MCP tools **in order** in Agent mode:

| Step | Tool | Purpose |
|------|------|---------|
| 1 | `generate_test_scenarios` | Create scenarios from user story & acceptance criteria |
| 2 | `generate_test_cases` | Convert scenarios to detailed test cases |
| 3 | `discover_stable_locators` | Open app in Playwright; find stable locators |
| 4 | `generate_playwright_test` | Generate POM Playwright TypeScript framework |
| 5 | `run_playwright_test` | Execute tests; capture failures & artifacts |
| 6 | `create_bug` | Create GitHub issue (dry-run first) |

---

## 5. Copy/Paste Prompt Template

Paste into **Cursor** or **VS Code Copilot Agent mode** and replace placeholders:

```
You are my QA Automation Engineer. Use the qa-ai-mcp-server-gits MCP tools to design, generate, and validate Playwright TypeScript automation.

## Feature Under Test

**Feature Name:** UserLogin
**Module:** Authentication
**Priority:** high
**Application URL:** https://demo.applitools.com/
**Environment:** demo

## User Story

As a user, I want to login with valid credentials so that I can access my dashboard.

## Acceptance Criteria

1. User can login with valid username and password.
2. After successful login, URL should contain app.html.
3. Invalid login should show an error message.

---

## Workflow — MCP tools in order

1. generate_test_scenarios (featureName: UserLogin, priority: high)
2. generate_test_cases (scenarios from step 1)
3. discover_stable_locators (applicationUrl, pageName: LoginPage)
4. generate_playwright_test (allureReporting, screenshotOnFailure, traceOnFailure: true)
5. run_playwright_test (generated spec, headless: true)
6. If fail → create_bug (dryRun: true first)

## Output

qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/

Begin with Step 1 now.
```

### Short prompt

```
Use qa-ai-mcp-server-gits MCP tools for UserLogin at https://demo.applitools.com/
Story: login with valid credentials → dashboard
AC: valid login works, URL contains app.html, invalid login shows error
Run: generate_test_scenarios → generate_test_cases → discover_stable_locators → generate_playwright_test → run_playwright_test
If fail: create_bug (dryRun: true)
```

---

## 6. Example Tool Inputs

### generate_test_scenarios

```json
{
  "userStory": "As a user, I want to login with valid credentials so that I can access my dashboard.",
  "acceptanceCriteria": [
    "User can login with valid username and password.",
    "After successful login, URL should contain app.html.",
    "Invalid login should show an error message."
  ],
  "featureName": "UserLogin",
  "priority": "high"
}
```

### discover_stable_locators

```json
{
  "applicationUrl": "https://demo.applitools.com/",
  "pageName": "LoginPage",
  "scenarioSteps": ["Enter username", "Enter password", "Click Sign in"]
}
```

### create_bug (dry-run)

```json
{
  "failedTestResult": {
    "testStatus": "failed",
    "errorMessage": "Assertion failed",
    "executionSummary": "1 test failed"
  },
  "testCaseDetails": {
    "testCaseId": "TC-USERLOGIN-001",
    "testCaseTitle": "Verify valid login",
    "testType": "positive",
    "priority": "high",
    "module": "Authentication",
    "testSteps": ["1. Navigate to login", "2. Enter credentials", "3. Submit"],
    "expectedResult": "User is logged in"
  },
  "applicationUrl": "https://demo.applitools.com/",
  "environment": "demo",
  "browser": "chromium",
  "dryRun": true
}
```

For a **real GitHub issue**: `"dryRun": false, "confirmed": true` (requires `GITHUB_TOKEN`, `GITHUB_OWNER`, `GITHUB_REPO`).

---

## 7. Run Generated Playwright Tests

After `generate_playwright_test`, install Playwright in the output folder:

```bash
cd qa-mcp-output/generated-tests/userlogin
npm init -y
npm install -D @playwright/test
npx playwright install
npx playwright test
```

Update `data/userData.json` with valid credentials before expecting passes.

---

## 8. GitHub Bug Filing

Set in MCP `env` or `.env`:

```env
GITHUB_TOKEN=ghp_your_personal_access_token
GITHUB_OWNER=your-github-org
GITHUB_REPO=your-automation-repo
```

- Default: **dry-run** (payload only)
- Live issue: `dryRun: false` + `confirmed: true`

---

## 9. Troubleshooting

| Problem | Solution |
|---------|----------|
| MCP tools not visible (Cursor) | Restart Cursor; check **Settings → MCP** is enabled |
| MCP tools not visible (VS Code) | Reload window; ensure Copilot **Agent** mode; check `.vscode/mcp.json` |
| `${workspaceFolder}` not resolving (VS Code user config) | Use absolute path or workspace-level `.vscode/mcp.json` |
| Locator discovery fails | `npx playwright install chromium` |
| Output not in my project | Set `QA_MCP_PROJECT_ROOT` to `${workspaceFolder}` |
| Production URL blocked | Set `ALLOW_PRODUCTION_URLS=true` |
| Tests fail after codegen | Update `data/userData.json` with real credentials |
| npm page outdated | Maintainer must republish: `npm publish --access public` |

---

## 10. Security

- Tokens and passwords are **masked in logs**
- File writes restricted to project root
- Only `npx playwright test` allowed (no arbitrary shell)
- Production URLs blocked by default
- Bug creation requires explicit confirmation

---

## 11. Links & Support

- **npm:** https://www.npmjs.com/package/qa-ai-mcp-server-gits
- **GitHub:** https://github.com/gits5213/qa-ai-mcp-server-gits
- **Issues:** https://github.com/gits5213/qa-ai-mcp-server-gits/issues
- **Prompt template file:** `prompts/MCP-QA-AUTOMATION-TEMPLATE.md` (included in package)

---

**Made with ❤️ by [gits5213](https://github.com/gits5213) for QA automation teams.**
