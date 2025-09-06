import OpenAI from 'openai';
import { z } from 'zod';
import type { LLMConfig, TestPlan, TestCase } from './types';
import type { NormalizedSpec, NormalizedEndpoint } from '@api-tester/openapi-core';

export interface LLMAdapter {
  generateTestPlan(spec: NormalizedSpec, options?: any): Promise<TestPlan>;
  generateTestCases(endpoint: NormalizedEndpoint, options?: any): Promise<TestCase[]>;
}

export class OpenAIAdapter implements LLMAdapter {
  private client: OpenAI;
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });
  }

  async generateTestPlan(spec: NormalizedSpec, options: any = {}): Promise<TestPlan> {
    const prompt = this.buildTestPlanPrompt(spec, options);
    
    try {
      const response = await this.client.chat.completions.create({
        model: this.config.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert API testing engineer. Generate comprehensive test plans for OpenAPI specifications. Always respond with valid JSON that matches the TestPlan schema.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from LLM');
      }

      // Parse and validate the JSON response
      const jsonResponse = JSON.parse(content);
      return this.validateAndParseTestPlan(jsonResponse);
    } catch (error) {
      throw new Error(`Failed to generate test plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async generateTestCases(endpoint: NormalizedEndpoint, options: any = {}): Promise<TestCase[]> {
    const prompt = this.buildTestCasePrompt(endpoint, options);
    
    try {
      const response = await this.client.chat.completions.create({
        model: this.config.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert API testing engineer. Generate comprehensive test cases for API endpoints. Always respond with valid JSON that matches the TestCase array schema.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No response from LLM');
      }

      const jsonResponse = JSON.parse(content);
      return this.validateAndParseTestCases(jsonResponse);
    } catch (error) {
      throw new Error(`Failed to generate test cases: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private buildTestPlanPrompt(spec: NormalizedSpec, options: any): string {
    const endpoints = spec.endpoints.map(e => `${e.method.toUpperCase()} ${e.path}`).join('\n');
    
    return `
Generate a comprehensive test plan for the following OpenAPI specification:

**API Information:**
- Title: ${spec.info.title}
- Version: ${spec.info.version}
- Description: ${spec.info.description || 'N/A'}

**Endpoints:**
${endpoints}

**Requirements:**
- Include happy path tests for all endpoints
- Include edge cases and boundary tests
- Include invalid data tests
- Include authentication/authorization tests if applicable
- Include error handling tests
- Generate realistic test data
- Prioritize tests (high/medium/low)

**Options:**
${JSON.stringify(options, null, 2)}

Please generate a test plan with the following JSON structure:
{
  "spec": {
    "title": "${spec.info.title}",
    "version": "${spec.info.version}",
    "description": "${spec.info.description || ''}"
  },
  "endpoints": ["list of endpoint paths"],
  "testCases": [
    {
      "id": "unique-test-id",
      "name": "descriptive test name",
      "description": "detailed test description",
      "type": "happy_path|edge_case|invalid_data|auth_permission|error_handling|boundary_test|performance",
      "endpoint": "endpoint path",
      "method": "HTTP method",
      "scenario": "test scenario description",
      "request": {
        "path": "actual request path with parameters",
        "method": "HTTP method",
        "headers": {},
        "query": {},
        "body": {}
      },
      "expectedResponse": {
        "status": 200,
        "headers": {},
        "body": {}
      },
      "assertions": ["list of assertions"],
      "priority": "high|medium|low"
    }
  ],
  "summary": {
    "totalTests": 0,
    "byType": {},
    "byPriority": {}
  }
}
`;
  }

  private buildTestCasePrompt(endpoint: NormalizedEndpoint, _options: any): string {
    return `
Generate comprehensive test cases for the following API endpoint:

**Endpoint:** ${endpoint.method.toUpperCase()} ${endpoint.path}
**Operation ID:** ${endpoint.operationId || 'N/A'}
**Summary:** ${endpoint.summary || 'N/A'}
**Description:** ${endpoint.description || 'N/A'}

**Parameters:**
${endpoint.parameters.map(p => `- ${p.name} (${p.in}): ${p.required ? 'required' : 'optional'}`).join('\n')}

**Request Body:**
${endpoint.requestBody ? JSON.stringify(endpoint.requestBody, null, 2) : 'None'}

**Responses:**
${Object.entries(endpoint.responses).map(([status, response]) => 
  `- ${status}: ${response.description}`
).join('\n')}

Generate test cases covering:
1. Happy path scenarios
2. Edge cases and boundary conditions
3. Invalid data scenarios
4. Authentication/authorization (if applicable)
5. Error handling

Return as JSON array of TestCase objects.
`;
  }

  private validateAndParseTestPlan(data: any): TestPlan {
    try {
      return z.object({
        spec: z.object({
          title: z.string(),
          version: z.string(),
          description: z.string().optional(),
        }),
        endpoints: z.array(z.string()),
        testCases: z.array(z.any()),
        summary: z.object({
          totalTests: z.number(),
          byType: z.record(z.number()),
          byPriority: z.record(z.number()),
        }),
      }).parse(data);
    } catch (error) {
      throw new Error(`Invalid test plan format: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private validateAndParseTestCases(data: any): TestCase[] {
    try {
      if (!Array.isArray(data)) {
        throw new Error('Expected array of test cases');
      }
      return data.map((testCase, index) => {
        try {
          return z.object({
            id: z.string(),
            name: z.string(),
            description: z.string(),
            type: z.enum(['happy_path', 'edge_case', 'invalid_data', 'auth_permission', 'error_handling', 'boundary_test', 'performance']),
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
          }).parse(testCase);
        } catch (error) {
          throw new Error(`Invalid test case at index ${index}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      });
    } catch (error) {
      throw new Error(`Invalid test cases format: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export class FallbackTestGenerator {
  generateTestPlan(spec: NormalizedSpec): TestPlan {
    const testCases = this.generateBasicTestCases(spec);
    
    return {
      spec: {
        title: spec.info.title,
        version: spec.info.version,
        description: spec.info.description,
      },
      endpoints: spec.endpoints.map(e => e.path),
      testCases,
      summary: {
        totalTests: testCases.length,
        byType: this.calculateSummaryByType(testCases),
        byPriority: this.calculateSummaryByPriority(testCases),
      },
    };
  }

  private generateBasicTestCases(spec: NormalizedSpec): TestCase[] {
    const testCases: TestCase[] = [];
    let testId = 1;

    for (const endpoint of spec.endpoints) {
      // Happy path test
      testCases.push({
        id: `test-${testId++}`,
        name: `${endpoint.method.toUpperCase()} ${endpoint.path} - Happy Path`,
        description: `Test successful ${endpoint.method.toUpperCase()} request to ${endpoint.path}`,
        type: 'happy_path',
        endpoint: endpoint.path,
        method: endpoint.method,
        scenario: 'Valid request with proper data',
        request: {
          path: endpoint.path,
          method: endpoint.method,
          headers: { 'Content-Type': 'application/json' },
        },
        expectedResponse: {
          status: 200,
        },
        assertions: [
          'Response status should be 200',
          'Response should have valid JSON body',
        ],
        priority: 'high',
      });

      // Invalid data test
      testCases.push({
        id: `test-${testId++}`,
        name: `${endpoint.method.toUpperCase()} ${endpoint.path} - Invalid Data`,
        description: `Test ${endpoint.method.toUpperCase()} request with invalid data`,
        type: 'invalid_data',
        endpoint: endpoint.path,
        method: endpoint.method,
        scenario: 'Request with invalid or malformed data',
        request: {
          path: endpoint.path,
          method: endpoint.method,
          headers: { 'Content-Type': 'application/json' },
          body: { invalid: 'data' },
        },
        expectedResponse: {
          status: 400,
        },
        assertions: [
          'Response status should be 400',
          'Response should contain error message',
        ],
        priority: 'medium',
      });
    }

    return testCases;
  }

  private calculateSummaryByType(testCases: TestCase[]): Record<string, number> {
    const summary: Record<string, number> = {};
    for (const testCase of testCases) {
      summary[testCase.type] = (summary[testCase.type] || 0) + 1;
    }
    return summary;
  }

  private calculateSummaryByPriority(testCases: TestCase[]): Record<string, number> {
    const summary: Record<string, number> = {};
    for (const testCase of testCases) {
      summary[testCase.priority] = (summary[testCase.priority] || 0) + 1;
    }
    return summary;
  }
}
