import { spawn } from "node:child_process";
import path from "node:path";
import { env } from "../config/env.js";
import { resolveSafePath } from "./fileUtils.js";
import { logger } from "./logger.js";

/** Allowed executables for test execution — no arbitrary shell commands. */
const ALLOWED_BINARIES = new Set(["npx", "node"]);

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface SafeCommandOptions {
  cwd?: string;
  args: string[];
  timeoutMs?: number;
}

/**
 * Runs a whitelisted command without shell interpolation.
 * Only npx playwright test is permitted for this MCP server.
 */
export async function runPlaywrightCommand(
  options: SafeCommandOptions
): Promise<CommandResult> {
  const binary = "npx";
  if (!ALLOWED_BINARIES.has(binary)) {
    throw new Error(`Binary not allowed: ${binary}`);
  }

  const cwd = options.cwd
    ? resolveSafePath(options.cwd)
    : path.resolve(env.projectRoot);

  // Validate args — only playwright-related invocations
  const joined = options.args.join(" ");
  if (!joined.includes("playwright")) {
    throw new Error("Only Playwright test commands are permitted");
  }
  if (joined.includes(";") || joined.includes("&&") || joined.includes("|")) {
    throw new Error("Shell chaining is not permitted");
  }

  logger.info("Executing Playwright command", {
    binary,
    args: options.args,
    cwd: path.relative(env.projectRoot, cwd),
  });

  return new Promise((resolve, reject) => {
    const child = spawn(binary, options.args, {
      cwd,
      shell: false,
      env: { ...process.env },
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    const timeout = options.timeoutMs ?? 300_000;
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`Command timed out after ${timeout}ms`));
    }, timeout);

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        exitCode: code ?? 1,
        stdout,
        stderr,
      });
    });
  });
}

/**
 * Checks whether a URL appears to be a production environment.
 */
export function isLikelyProductionUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const prodIndicators = [
      "prod.",
      "production.",
      "www.",
      ".com",
      ".io",
      ".net",
    ];
    const safeIndicators = [
      "localhost",
      "127.0.0.1",
      "staging.",
      "stage.",
      "dev.",
      "test.",
      "demo.",
      "sandbox.",
    ];

    if (safeIndicators.some((s) => hostname.includes(s))) return false;
    return prodIndicators.some((s) => hostname.includes(s));
  } catch {
    return false;
  }
}

export function assertUrlAllowed(url: string, allowProduction?: boolean): void {
  const allowed = allowProduction ?? env.allowProductionUrls;
  if (!allowed && isLikelyProductionUrl(url)) {
    throw new Error(
      `Production-like URL blocked: ${url}. Set ALLOW_PRODUCTION_URLS=true or pass allowProduction=true`
    );
  }
}
