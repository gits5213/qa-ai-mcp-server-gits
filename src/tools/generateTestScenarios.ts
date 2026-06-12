import { z } from "zod";
import { generateTestScenarios } from "../services/testScenarioService.js";
import { writeJsonFile, outputPath } from "../utils/fileUtils.js";

export const generateTestScenariosSchema = z.object({
  userStory: z.string().min(1, "userStory is required"),
  acceptanceCriteria: z.union([z.string(), z.array(z.string())]),
  businessRules: z.array(z.string()).optional().default([]),
  featureName: z.string().min(1, "featureName is required"),
  priority: z.enum(["critical", "high", "medium", "low"]).default("high"),
});

export type GenerateTestScenariosInput = z.infer<typeof generateTestScenariosSchema>;

export async function handleGenerateTestScenarios(
  input: GenerateTestScenariosInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const scenarios = generateTestScenarios(input);

  const slug = input.featureName.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase();
  const outFile = outputPath("testCases", `${slug}-scenarios.json`);
  await writeJsonFile(outFile, scenarios);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message: "Test scenarios generated successfully",
            outputFile: outFile,
            summary: {
              positive: scenarios.positive.length,
              negative: scenarios.negative.length,
              boundary: scenarios.boundary.length,
              validation: scenarios.validation.length,
              roleBased: scenarios.roleBased.length,
              accessibility: scenarios.accessibility.length,
              security: scenarios.security.length,
              e2e: scenarios.e2e.length,
              total: scenarios.all.length,
            },
            scenarios,
          },
          null,
          2
        ),
      },
    ],
  };
}
