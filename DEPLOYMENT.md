# Deploying qa-ai-mcp-server-gits for Public Use

This MCP server is designed to run **locally** on each user's machine (stdio transport). That is the standard and recommended model for Playwright-based MCP servers.

"Public use" means **publishing install packages** so anyone can add it to Cursor, Claude Desktop, or VS Code — not hosting one shared server for everyone (see [Why not a single hosted server?](#why-not-a-single-hosted-server)).

---

## Deployment options (recommended order)

| Option | Best for | Effort | Public reach |
|--------|----------|--------|--------------|
| **1. GitHub public repo** | Open source, docs, issues | Low | High (clone & run) |
| **2. npm package** | One-command install | Medium | High |
| **3. Docker image** | CI, teams, consistent Playwright | Medium | Medium |
| **4. Remote HTTP MCP** | SaaS / API product | High | Advanced |

---

## Option 1 — GitHub (you already have this)

**Repo:** `git@github.com:gits5213/qa-ai-mcp-server-gits.git`

### What to publish on GitHub

- Source code + `README.md` + `DEPLOYMENT.md`
- `.env.example` (never commit `.env` or tokens)
- Release tags: `v1.0.0`, `v1.1.0`, etc.

### Create a GitHub Release

```bash
git tag v1.0.0
git push origin v1.0.0
```

On GitHub: **Releases → Draft new release** → attach notes + optional zip.

### Public user install (document this in README)

```bash
git clone https://github.com/gits5213/qa-ai-mcp-server-gits.git
cd qa-ai-mcp-server-gits
npm install
npx playwright install chromium
cp .env.example .env
npm run build
```

### Public user Cursor config

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "node",
      "args": ["/absolute/path/to/qa-ai-mcp-server-gits/dist/server.js"],
      "cwd": "/absolute/path/to/qa-ai-mcp-server-gits"
    }
  }
}
```

### Public user Claude Desktop config

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "node",
      "args": ["/absolute/path/to/qa-ai-mcp-server-gits/dist/server.js"],
      "cwd": "/absolute/path/to/qa-ai-mcp-server-gits"
    }
  }
}
```

---

## Option 2 — Publish to npm (recommended for public adoption)

Lets users install without cloning:

```bash
npx qa-ai-mcp-server-gits
```

### Pre-publish checklist

- [ ] Set `name` in `package.json` (must be unique on npm; consider `@gits5213/qa-ai-mcp-server-gits` scoped package)
- [ ] Add `repository`, `bugs`, `homepage` fields
- [ ] Add `files` field so only `dist/` and docs ship
- [ ] Verify `bin` points to `dist/server.js` with shebang
- [ ] Login: `npm login`
- [ ] Publish: `npm publish` (or `npm publish --access public` for scoped packages)

### Publish commands

```bash
cd qa-ai-mcp-server-gits
npm run build
npm publish --access public
```

### Public user install via npm

```bash
npm install -g qa-ai-mcp-server-gits
# Playwright browsers (required once per machine)
npx playwright install chromium
```

### Public user Cursor config (npm global)

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "npx",
      "args": ["-y", "qa-ai-mcp-server-gits"],
      "env": {
        "LOG_LEVEL": "info"
      }
    }
  }
}
```

Or if installed globally:

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "qa-ai-mcp-server-gits"
    }
  }
}
```

> **Note:** Each user still needs their own `.env` (GitHub token, repo). Use `cwd` or env vars in MCP config — never commit secrets.

---

## Option 3 — Docker image (teams & CI)

Good for organizations that want identical Playwright + Node environments.

### Build

```bash
docker build -t gits5213/qa-ai-mcp-server-gits:1.0.0 .
```

### Push to Docker Hub or GitHub Container Registry

```bash
docker tag gits5213/qa-ai-mcp-server-gits:1.0.0 ghcr.io/gits5213/qa-ai-mcp-server-gits:1.0.0
docker push ghcr.io/gits5213/qa-ai-mcp-server-gits:1.0.0
```

### Public user Cursor config (Docker)

```json
{
  "mcpServers": {
    "qa-ai-mcp-server-gits": {
      "command": "docker",
      "args": [
        "run", "-i", "--rm",
        "-e", "GITHUB_TOKEN",
        "-e", "GITHUB_OWNER",
        "-e", "GITHUB_REPO",
        "-v", "/path/to/output:/app/src/output",
        "ghcr.io/gits5213/qa-ai-mcp-server-gits:1.0.0"
      ],
      "env": {
        "GITHUB_TOKEN": "user-provides-own-token",
        "GITHUB_OWNER": "their-org",
        "GITHUB_REPO": "their-repo"
      }
    }
  }
}
```

Mount a volume for `src/output` so generated tests persist on the host.

---

## Option 4 — Remote HTTP MCP (advanced SaaS)

The MCP SDK supports **Streamable HTTP** transport for remote servers. This server currently uses **stdio only** (`src/server.ts`).

To offer a hosted public endpoint you would need to:

1. Add `StreamableHTTPServerTransport` + Express/Hono HTTP server
2. Add **authentication** (API keys / OAuth) — required for public internet
3. Isolate **per-tenant** output directories (multi-user file storage)
4. Run Playwright in a sandbox (containers per request or dedicated workers)
5. Rate-limit locator discovery and test execution
6. Never store user GitHub tokens in plain text

This is a **separate product** (significant engineering). For most open-source MCP servers, **GitHub + npm local install** is the right public distribution model.

---

## Security checklist before going public

| Item | Action |
|------|--------|
| Secrets | Never commit `.env`, tokens, or PATs |
| `.gitignore` | Includes `.env`, `node_modules`, `dist` if you prefer build-on-install |
| GitHub token scope | Document minimum scope: `repo` for issues only |
| Production URLs | Default `ALLOW_PRODUCTION_URLS=false` |
| Bug creation | Default `dryRun=true`; require explicit confirmation |
| Logs | Tokens masked via `maskUtils.ts` |
| README | Clear "bring your own credentials" section |
| LICENSE | MIT (or your chosen license) in repo root |

---

## Suggested public README section (copy for users)

```markdown
## Quick start (public)

### Cursor
1. Clone this repo and run `npm install && npx playwright install chromium && npm run build`
2. Copy `.env.example` → `.env` and add your GitHub settings (optional)
3. Add to `.vscode/mcp.json` or Cursor MCP settings (see DEPLOYMENT.md)
4. Restart Cursor → enable `qa-ai-mcp-server-gits`

### Requirements
- Node.js 18+
- ~500MB for Playwright Chromium
- Your own GitHub PAT for `create_bug` (optional)
```

---

## Why not a single hosted server?

This MCP server:

- Launches **local Playwright browsers**
- Writes files to **local disk**
- Runs **`npx playwright test`** on the user's machine
- Uses **per-user GitHub tokens**

A single shared public instance would mix user data, require heavy infrastructure, and create security risk. **Distribute the package; users run it locally.**

---

## Recommended public launch plan

1. **Today:** Public GitHub repo + README + tagged release `v1.0.0`
2. **Week 1:** Publish to npm as `qa-ai-mcp-server-gits` or `@gits5213/qa-ai-mcp-server-gits`
3. **Week 2:** Docker image on `ghcr.io/gits5213/qa-ai-mcp-server-gits`
4. **Optional:** Add to MCP server directories (e.g. community lists, awesome-mcp repos)
5. **Later:** HTTP transport only if you want a paid/hosted SaaS product

---

## Links

- Repository: https://github.com/gits5213/qa-ai-mcp-server-gits
- Issues: https://github.com/gits5213/qa-ai-mcp-server-gits/issues
