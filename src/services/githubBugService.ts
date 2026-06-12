import type { BugPayload } from "../types/index.js";
import { env, assertGitHubConfigured } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { maskSensitive } from "../utils/maskUtils.js";

export async function createGitHubIssue(
  payload: BugPayload
): Promise<{ url: string; number: number; key: string }> {
  assertGitHubConfigured();

  const url = `https://api.github.com/repos/${env.github.owner}/${env.github.repo}/issues`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.github.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      title: payload.title,
      body: payload.body,
      labels: payload.labels,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error("GitHub API error", maskSensitive(text));
    throw new Error(
      `GitHub issue creation failed (${response.status}): ${maskSensitive(text)}`
    );
  }

  const data = (await response.json()) as { html_url: string; number: number };
  logger.info(`Created GitHub issue #${data.number}`);
  return { url: data.html_url, number: data.number, key: `#${data.number}` };
}
