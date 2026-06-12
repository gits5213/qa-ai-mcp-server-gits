import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

/**
 * Resolves a path and ensures it stays within the allowed project root.
 */
export function resolveSafePath(relativeOrAbsolute: string): string {
  const base = path.resolve(env.projectRoot);
  const resolved = path.isAbsolute(relativeOrAbsolute)
    ? path.resolve(relativeOrAbsolute)
    : path.resolve(base, relativeOrAbsolute);

  if (!resolved.startsWith(base + path.sep) && resolved !== base) {
    throw new Error(
      `Path traversal blocked: "${relativeOrAbsolute}" resolves outside project root`
    );
  }
  return resolved;
}

export async function ensureDir(dirPath: string): Promise<string> {
  const safe = resolveSafePath(dirPath);
  await fs.mkdir(safe, { recursive: true });
  return safe;
}

export async function writeJsonFile(
  relativeOrAbsolutePath: string,
  data: unknown
): Promise<string> {
  const safe = resolveSafePath(relativeOrAbsolutePath);
  await fs.mkdir(path.dirname(safe), { recursive: true });
  await fs.writeFile(safe, JSON.stringify(data, null, 2), "utf-8");
  logger.debug(`Wrote JSON file: ${safe}`);
  return safe;
}

export async function writeTextFile(
  relativeOrAbsolutePath: string,
  content: string
): Promise<string> {
  const safe = resolveSafePath(relativeOrAbsolutePath);
  await fs.mkdir(path.dirname(safe), { recursive: true });
  await fs.writeFile(safe, content, "utf-8");
  logger.debug(`Wrote text file: ${safe}`);
  return safe;
}

export async function readJsonFile<T>(relativeOrAbsolutePath: string): Promise<T> {
  const safe = resolveSafePath(relativeOrAbsolutePath);
  const content = await fs.readFile(safe, "utf-8");
  return JSON.parse(content) as T;
}

export async function fileExists(relativeOrAbsolutePath: string): Promise<boolean> {
  try {
    const safe = resolveSafePath(relativeOrAbsolutePath);
    await fs.access(safe);
    return true;
  } catch {
    return false;
  }
}

export function toProjectRelative(absolutePath: string): string {
  return path.relative(env.projectRoot, absolutePath);
}

/** Build absolute path under a standard output category. */
export function outputPath(
  category: keyof typeof env.outputDirs,
  ...segments: string[]
): string {
  return path.join(env.outputDirs[category], ...segments);
}
