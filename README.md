# qa-ai-mcp-server-gits

[![npm version](https://img.shields.io/npm/v/qa-ai-mcp-server-gits)](https://www.npmjs.com/package/qa-ai-mcp-server-gits)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

MCP server for end-to-end QA automation: test scenario generation, Playwright locator discovery, TypeScript test codegen, test execution, and GitHub issue creation for failures.

**Repository:** https://github.com/gits5213/qa-ai-mcp-server-gits

---

## Public install (recommended)

### npm — one command in Cursor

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
        "GITHUB_OWNER": "your-org",
        "GITHUB_REPO": "your-repo",
        "GITHUB_TOKEN": "ghp_your_token"
      }
    }
  }
}
```

Then restart Cursor and enable the MCP server.

Generated artifacts appear in **your project**: `qa-mcp-output/`

📖 Full guide: [PUBLIC-INSTALL.md](./PUBLIC-INSTALL.md)  
📦 More options: [DEPLOYMENT.md](./DEPLOYMENT.md)  
📋 Config examples: [mcp-config-examples/](./mcp-config-examples/)

### Publish to npm (maintainers)

```bash
npm login
npm run build
npm publish --access public
```

Or tag a GitHub Release — CI publishes automatically when `NPM_TOKEN` secret is set.

---

## Features

| Tool | Description |
|------|-------------|
| `generate_test_scenarios` | Positive, negative, boundary, validation, role-based, accessibility, security, and E2E scenarios |
| `generate_test_cases` | Detailed automation-ready test cases |
| `discover_stable_locators` | Playwright browser scan with accessibility-first locator priority |
| `generate_playwright_test` | Page Object Model Playwright TypeScript framework |
| `run_playwright_test` | Execute tests; capture screenshots, traces, videos |
| `create_bug` | GitHub issues from failures (dry-run or live) |

---

## Developer setup (GitHub clone)

```bash
git clone https://github.com/gits5213/qa-ai-mcp-server-gits.git
cd qa-ai-mcp-server-gits
npm install
cp .env.example .env
npm run build
```

Cursor config when this repo is your workspace:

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

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `QA_MCP_PROJECT_ROOT` | Recommended (npm) | Your automation workspace — output goes to `qa-mcp-output/` |
| `GITHUB_TOKEN` | For live bugs | GitHub PAT with `repo` scope |
| `GITHUB_OWNER` | For live bugs | GitHub org or username |
| `GITHUB_REPO` | For live bugs | Target repository |
| `ALLOW_PRODUCTION_URLS` | No | `true` to allow production-like URLs |
| `LOG_LEVEL` | No | `debug`, `info`, `warn`, `error` |
| `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD` | No | `1` to skip browser install on `npm install` |

---

## Output locations

| Mode | Output path |
|------|-------------|
| npm + `QA_MCP_PROJECT_ROOT` | `<your-project>/qa-mcp-output/` |
| GitHub clone (dev) | `<repo>/src/output/` |

```
qa-mcp-output/
├── test-cases/
├── locators/
├── generated-tests/
└── reports/
```

---

## Security

- Secrets loaded from `.env` / MCP env — **never logged** (masked)
- File writes restricted to project root
- Only `npx playwright test` allowed (no arbitrary shell)
- Production URLs blocked unless `ALLOW_PRODUCTION_URLS=true`
- Bug creation defaults to **dry-run**

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript |
| `npm start` | Run MCP server (stdio) |
| `npm run dev` | Dev mode with tsx |
| `npm run setup` | Install Playwright Chromium |
| `npm run verify` | Full verification suite |
| `npm run test:mcp` | Verify 6 MCP tools register |

---

## Usage workflow

See [PUBLIC-INSTALL.md](./PUBLIC-INSTALL.md) and tool examples in previous docs.

1. `generate_test_scenarios` → 2. `generate_test_cases` → 3. `discover_stable_locators` → 4. `generate_playwright_test` → 5. `run_playwright_test` → 6. `create_bug`

---

## License

MIT © [gits5213](https://github.com/gits5213)
