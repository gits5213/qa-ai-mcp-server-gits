import { z } from "zod";
import { runPlaywrightTest } from "../services/testExecutionService.js";
import { resolveSafePath, writeJsonFile, outputPath } from "../utils/fileUtils.js";

const testCaseSchema = z
  .object({
    testCaseId: z.string(),
    testCaseTitle: z.string(),
    expectedResult: z.string().optional(),
  })
  .passthrough();

export const runPlaywrightTestSchema = z.object({
  testFilePath: z.string().min(1, "testFilePath is required"),
  projectName: z.string().optional(),
  headed: z.boolean().optional().default(false),
  testCases: z.array(testCaseSchema).optional(),
});

export type RunPlaywrightTestInput = z.infer<typeof runPlaywrightTestSchema>;

export async function handleRunPlaywrightTest(
  input: RunPlaywrightTestInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  // Validate path is within project before execution
  resolveSafePath(input.testFilePath);

  const result = await runPlaywrightTest({
    testFilePath: input.testFilePath,
    projectName: input.projectName,
    headed: input.headed,
    testCases: input.testCases as Parameters<typeof runPlaywrightTest>[0]["testCases"],
  });

  const reportFile = outputPath("reports", `execution-${Date.now()}.json`);
  await writeJsonFile(reportFile, result);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message:
              result.testStatus === "passed"
                ? "Playwright tests executed successfully"
                : "Playwright tests completed with failures",
            reportFile,
            result,
          },
          null,
          2
        ),
      },
    ],
  };
}
