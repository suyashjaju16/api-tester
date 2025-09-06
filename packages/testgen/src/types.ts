import { z } from 'zod';

export const TestCaseTypeSchema = z.enum([
  'happy_path',
  'edge_case',
  'invalid_data',
  'auth_permission',
  'error_handling',
  'boundary_test',
  'performance'
]);

export type TestCaseType = z.infer<typeof TestCaseTypeSchema>;

export const TestCaseSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  type: TestCaseTypeSchema,
  endpoint: z.string(),
  method: z.string(),
  scenario: z.string(),
  request: z.object({
    path: z.string(),
    method: z.string(),
    headers: z.record(z.string()).optional(),
    query: z.record(z.string()).optional(),
    body: z.any().optional(),
  }),
  expectedResponse: z.object({
    status: z.number(),
    headers: z.record(z.string()).optional(),
    body: z.any().optional(),
  }),
  assertions: z.array(z.string()),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export type TestCase = z.infer<typeof TestCaseSchema>;

export const TestPlanSchema = z.object({
  spec: z.object({
    title: z.string(),
    version: z.string(),
    description: z.string().optional(),
  }),
  endpoints: z.array(z.string()),
  testCases: z.array(TestCaseSchema),
  summary: z.object({
    totalTests: z.number(),
    byType: z.record(z.number()),
    byPriority: z.record(z.number()),
  }),
});

export type TestPlan = z.infer<typeof TestPlanSchema>;

export const LLMConfigSchema = z.object({
  provider: z.enum(['openai', 'anthropic', 'azure']).default('openai'),
  model: z.string().default('gpt-4'),
  apiKey: z.string(),
  baseURL: z.string().optional(),
  temperature: z.number().min(0).max(2).default(0.1),
  maxTokens: z.number().positive().default(4000),
});

export type LLMConfig = z.infer<typeof LLMConfigSchema>;

export interface TestGenerationOptions {
  includeAuthTests?: boolean;
  includeErrorTests?: boolean;
  includeEdgeCases?: boolean;
  maxTestsPerEndpoint?: number;
  customPrompts?: Record<string, string>;
}

export interface TestEmitter {
  emitTest(testCase: TestCase): string;
  emitTestSuite(testPlan: TestPlan): string;
  emitSetup(): string;
  emitTeardown(): string;
}
