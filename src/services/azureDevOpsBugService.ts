import type { BugPayload } from "../types/index.js";
import { env, assertAzureDevOpsConfigured } from "../config/env.js";
import { mapPriorityToAdo, stepsToHtml } from "./bugPayloadService.js";
import { logger } from "../utils/logger.js";
import { maskSensitive } from "../utils/maskUtils.js";

function adoAuthHeader(): string {
  const credentials = Buffer.from(`:${env.azureDevOps.pat}`).toString("base64");
  return `Basic ${credentials}`;
}

export async function createAzureDevOpsWorkItem(
  payload: BugPayload
): Promise<{ url: string; number: number; key: string }> {
  assertAzureDevOpsConfigured();

  const org = env.azureDevOps.org;
  const project = encodeURIComponent(env.azureDevOps.project);
  const apiUrl =
    `https://dev.azure.com/${org}/${project}/_apis/wit/workitems/$Bug?api-version=7.0`;

  const patchDocument: Array<{ op: string; path: string; value: unknown }> = [
    { op: "add", path: "/fields/System.Title", value: payload.title },
    {
      op: "add",
      path: "/fields/System.Description",
      value: payload.body.replace(/\n/g, "<br/>"),
    },
    {
      op: "add",
      path: "/fields/Microsoft.VSTS.TCM.ReproSteps",
      value: stepsToHtml(payload.stepsToReproduce),
    },
    {
      op: "add",
      path: "/fields/Microsoft.VSTS.Common.Priority",
      value: mapPriorityToAdo(payload.priority),
    },
    {
      op: "add",
      path: "/fields/Microsoft.VSTS.TCM.ExpectedResult",
      value: payload.expectedResult,
    },
    {
      op: "add",
      path: "/fields/Microsoft.VSTS.Build.IntegrationBuild",
      value: payload.environment,
    },
  ];

  if (env.azureDevOps.areaPath) {
    patchDocument.push({
      op: "add",
      path: "/fields/System.AreaPath",
      value: env.azureDevOps.areaPath,
    });
  }

  if (env.azureDevOps.iterationPath) {
    patchDocument.push({
      op: "add",
      path: "/fields/System.IterationPath",
      value: env.azureDevOps.iterationPath,
    });
  }

  if (payload.screenshotPath) {
    patchDocument.push({
      op: "add",
      path: "/fields/System.History",
      value: `Screenshot: ${payload.screenshotPath}`,
    });
  }

  const tags = [...new Set([...env.azureDevOps.defaultTags, ...payload.labels])]
    .map((t) => t.replace(/;/g, ""))
    .join("; ");

  if (tags) {
    patchDocument.push({
      op: "add",
      path: "/fields/System.Tags",
      value: tags,
    });
  }

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: adoAuthHeader(),
      "Content-Type": "application/json-patch+json",
    },
    body: JSON.stringify(patchDocument),
  });

  if (!response.ok) {
    const text = await response.text();
    logger.error("Azure DevOps API error", maskSensitive(text));
    throw new Error(
      `Azure DevOps work item creation failed (${response.status}): ${maskSensitive(text)}`
    );
  }

  const data = (await response.json()) as {
    id: number;
    url: string;
    fields: { "System.WorkItemType"?: string };
  };

  logger.info(`Created Azure DevOps bug #${data.id}`);
  return {
    url: data.url,
    number: data.id,
    key: `Bug ${data.id}`,
  };
}
