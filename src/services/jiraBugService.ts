import type { BugPayload } from "../types/index.js";
import { env, assertJiraConfigured } from "../config/env.js";
import { mapPriorityToJira, textToJiraAdf } from "./bugPayloadService.js";
import { logger } from "../utils/logger.js";
import { maskSensitive } from "../utils/maskUtils.js";

function jiraAuthHeader(): string {
  const credentials = Buffer.from(
    `${env.jira.email}:${env.jira.apiToken}`
  ).toString("base64");
  return `Basic ${credentials}`;
}

export async function createJiraIssue(
  payload: BugPayload
): Promise<{ url: string; number: number; key: string }> {
  assertJiraConfigured();

  const baseUrl = env.jira.baseUrl.replace(/\/$/, "");
  const apiUrl = `${baseUrl}/rest/api/3/issue`;

  const jiraLabels = [
    ...env.jira.defaultLabels,
    ...payload.labels
      .filter((l) => !l.includes(":"))
      .map((l) => l.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 50)),
  ];

  const issueBody = {
    fields: {
      project: { key: env.jira.projectKey },
      summary: payload.title,
      description: textToJiraAdf(payload.body),
      issuetype: { name: env.jira.issueType },
      labels: [...new Set(jiraLabels)],
      priority: { name: mapPriorityToJira(payload.priority) },
    },
  };

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: jiraAuthHeader(),
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(issueBody),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error("Jira API error", maskSensitive(text));
    throw new Error(
      `Jira issue creation failed (${response.status}): ${maskSensitive(text)}`
    );
  }

  const data = (await response.json()) as { id: string; key: string; self: string };
  const browseUrl = `${baseUrl}/browse/${data.key}`;
  logger.info(`Created Jira issue ${data.key}`);
  return {
    url: browseUrl,
    number: Number(data.id),
    key: data.key,
  };
}
