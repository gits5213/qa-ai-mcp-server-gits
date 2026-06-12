# MCP QA Automation — Prompt Template

Use with **qa-ai-mcp-server-gits** in **Cursor**, **VS Code (GitHub Copilot Agent)**, or **Claude Desktop**.

## Option A — Use built-in MCP prompt (recommended)

After enabling the MCP server, invoke the prompt:

| MCP Prompt | Description |
|------------|-------------|
| `qa_automation_workflow` | Full workflow — pass your feature details as arguments |
| `qa_automation_workflow_example` | Pre-filled login demo (Applitools) |
| `qa_automation_workflow_short` | Compact workflow prompt |

In **Cursor** or **VS Code Copilot (Agent mode)**: use the MCP prompts picker → select `qa_automation_workflow`.

### VS Code setup (quick)

1. Install **GitHub Copilot** + **Copilot Chat** extensions
2. Add `.vscode/mcp.json` (same config as Cursor — see `mcp-config-examples/vscode-npx.json`)
3. Reload window → Copilot Chat → **Agent** mode
4. Use MCP prompts or paste templates below

### Arguments for `qa_automation_workflow`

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
| `featureFolder` | No | `userlogin` (for sync script) |

---

## Option B — Copy/paste prompt (manual)

Copy the block below into **Agent mode** and replace `{{placeholders}}`.

```
You are my QA Automation Engineer. Use the qa-ai-mcp-server-gits MCP tools to design, generate, and validate Playwright TypeScript automation.

## Feature Under Test

**Feature Name:** {{FEATURE_NAME}}
**Module:** {{MODULE}}
**Priority:** {{PRIORITY}}
**Application URL:** {{APPLICATION_URL}}
**Environment:** {{ENVIRONMENT}}

## User Story

{{USER_STORY}}

## Acceptance Criteria

{{ACCEPTANCE_CRITERIA}}

---

## Workflow — MCP tools in order

1. generate_test_scenarios (featureName, priority, userStory, acceptanceCriteria)
2. generate_test_cases (scenarios from step 1)
3. discover_stable_locators (applicationUrl, pageName: {{PAGE_NAME}})
4. generate_playwright_test (POM, allure, screenshot, trace on failure)
5. run_playwright_test (generated spec, headless)
6. If fail → create_bug (dryRun: true first)

## Output location

qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/

Sync to framework: ./scripts/sync-from-mcp.sh {{FEATURE_FOLDER}}

Begin with Step 1 now.
```

---

## Filled example — Login (Applitools)

```
You are my QA Automation Engineer. Use the qa-ai-mcp-server-gits MCP tools for this workflow.

Feature Name: UserLogin
Application URL: https://demo.applitools.com/
Priority: high

User Story:
As a user, I want to login with valid credentials so that I can access my dashboard.

Acceptance Criteria:
1. User can login with valid username and password.
2. After successful login, URL should contain app.html.
3. Invalid login should show an error message.

Steps:
1. generate_test_scenarios (featureName: UserLogin, priority: high)
2. generate_test_cases
3. discover_stable_locators (pageName: LoginPage)
4. generate_playwright_test
5. run_playwright_test
6. If fail → create_bug (dryRun: true)

Output: qa-mcp-output/ → sync: ./scripts/sync-from-mcp.sh userlogin
```

---

## Short prompt

```
Use qa-ai-mcp-server-gits MCP tools for UserLogin at https://demo.applitools.com/
Story: login with valid credentials → dashboard
AC: valid login works, URL contains app.html, invalid login shows error
Run full workflow. create_bug dryRun if fail.
```

---

## Placeholder reference

| Placeholder | Example |
|-------------|---------|
| `{{FEATURE_NAME}}` | UserLogin |
| `{{FEATURE_FOLDER}}` | userlogin |
| `{{PAGE_NAME}}` | LoginPage |
| `{{APPLICATION_URL}}` | https://demo.applitools.com/ |
| `{{PRIORITY}}` | high |
| `{{ENVIRONMENT}}` | demo |

---

## npm package location

After `npm install qa-ai-mcp-server-gits`, this file is at:

```
node_modules/qa-ai-mcp-server-gits/prompts/MCP-QA-AUTOMATION-TEMPLATE.md
```
