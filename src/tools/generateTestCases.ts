import { z } from "zod";
import { generateTestCases } from "../services/testCaseService.js";
import { writeJsonFile } from "../utils/fileUtils.js";
import path from "node:path";
import { env } from "../config/env.js";
import type { GeneratedScenariosOutput, TestScenario } from "../types/index.js";

const testScenarioSchema = z.object({
  scenarioId: z.string(),
  title: z.string(),
  type: z.enum([
    "positive",
    "negative",
    "boundary",
    "validation",
    "role-based",
    "accessibility",
    "security",
    "e2e",
  ]),
  priority: z.enum(["critical", "high", "medium", "low"]),
  preconditions: z.array(z.string()),
  testSteps: z.array(z.string()),
  expectedResult: z.string(),
  testDataRequirement: z.string(),
});

const generatedScenariosSchema = z.object({
  positive: z.array(testScenarioSchema).optional(),
  negative: z.array(testScenarioSchema).optional(),
  boundary: z.array(testScenarioSchema).optional(),
  validation: z.array(testScenarioSchema).optional(),
  roleBased: z.array(testScenarioSchema).optional(),
  accessibility: z.array(testScenarioSchema).optional(),
  security: z.array(testScenarioSchema).optional(),
  e2e: z.array(testScenarioSchema).optional(),
  all: z.array(testScenarioSchema).optional(),
});

export const generateTestCasesSchema = z.object({
  generatedScenarios: z.union([
    generatedScenariosSchema,
    z.array(testScenarioSchema),
  ]),
  userStory: z.string().min(1),
  acceptanceCriteria: z.union([z.string(), z.array(z.string())]),
  featureName: z.string().optional(),
});

export type GenerateTestCasesInput = z.infer<typeof generateTestCasesSchema>;

function normalizeScenariosInput(
  input: GenerateTestCasesInput["generatedScenarios"]
): GeneratedScenariosOutput | TestScenario[] {
  if (Array.isArray(input)) return input;
  const all = input.all ?? [
    ...(input.positive ?? []),
    ...(input.negative ?? []),
    ...(input.boundary ?? []),
    ...(input.validation ?? []),
    ...(input.roleBased ?? []),
    ...(input.accessibility ?? []),
    ...(input.security ?? []),
    ...(input.e2e ?? []),
  ];
  return { ...input, all } as GeneratedScenariosOutput;
}

export async function handleGenerateTestCases(
  input: GenerateTestCasesInput
): Promise<{ content: Array<{ type: "text"; text: string }> }> {
  const scenarios = normalizeScenariosInput(input.generatedScenarios);
  const testCases = generateTestCases({
    scenarios,
    userStory: input.userStory,
    acceptanceCriteria: input.acceptanceCriteria,
    featureName: input.featureName,
  });

  const slug = (input.featureName ?? "feature")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .toLowerCase();
  const outputPath = path.join("src/output/test-cases", `${slug}-test-cases.json`);
  await writeJsonFile(outputPath, testCases);

  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(
          {
            message: "Detailed test cases generated successfully",
            outputFile: path.join(env.projectRoot, outputPath),
            totalTestCases: testCases.length,
            testCases,
          },
          null,
          2
        ),
      },
    ],
  };
}
