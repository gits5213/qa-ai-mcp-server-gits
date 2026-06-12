import { z } from "zod";
import { navigateToUrl, closeBrowser } from "../services/playwrightBrowserService.js";
import { discoverStableLocators } from "../services/locatorService.js";
import { writeJsonFile } from "../utils/fileUtils.js";
import path from "node:path";
import { env } from "../config/env.js";

export const discoverStableLocatorsSchema = z.object({
  applicationUrl: z.string().url("applicationUrl must be a valid URL"),
  pageName: z.string().min(1),
  scenarioSteps: z.array(z.string()).optional().default([]),
  headless: z.boolean().optional(),
  allowProduction: z.boolean().optional().default(false),
});

export type DiscoverStableLocatorsInput = z.infer<typeof discoverStableLocatorsSchema>;

export async function handleDiscoverStableLocators(
  input: DiscoverStableLocatorsInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  let session;
  try {
    session = await navigateToUrl(input.applicationUrl, {
      headless: input.headless,
      allowProduction: input.allowProduction,
    });

    const locators = await discoverStableLocators({
      page: session.page,
      pageName: input.pageName,
      scenarioSteps: input.scenarioSteps,
    });

    const slug = input.pageName.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
    const outputPath = path.join("src/output/locators", `${slug}-discovered.json`);
    await writeJsonFile(outputPath, locators);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              message: "Stable locators discovered successfully",
              applicationUrl: input.applicationUrl,
              pageName: input.pageName,
              outputFile: path.join(env.projectRoot, outputPath),
              totalElements: locators.length,
              locatorPriorityOrder: [
                "getByRole",
                "getByLabel",
                "getByPlaceholder",
                "getByText",
                "getByTestId",
                "CSS",
                "XPath",
              ],
              locators,
            },
            null,
            2
          ),
        },
      ],
    };
  } finally {
    await closeBrowser();
  }
}
