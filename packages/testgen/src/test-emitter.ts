import type { TestCase, TestPlan, TestEmitter } from './types';

export class JestTestEmitter implements TestEmitter {
  emitTest(testCase: TestCase): string {
    const testName = this.sanitizeTestName(testCase.name);
    const requestBody = testCase.request.body ? JSON.stringify(testCase.request.body, null, 2) : 'null';
    const pathWithParams = this.replacePathParameters(testCase.request.path);
    
    return `
  describe('${testCase.type.replace('_', ' ').toUpperCase()}', () => {
    it('${testName}', async () => {
      const response = await request(app)
        .${testCase.request.method.toLowerCase()}('${pathWithParams}')
        ${this.emitHeaders(testCase.request.headers)}
        ${this.emitQuery(testCase.request.query)}
        ${testCase.request.body ? `.send(${requestBody})` : ''};

      ${this.emitAssertions(testCase.assertions, testCase.expectedResponse.status)}
    });
  });
`;
  }

  emitTestSuite(testPlan: TestPlan): string {
    const imports = this.emitImports();
    const setup = this.emitSetup();
    const teardown = this.emitTeardown();
    
    const testSuites = testPlan.testCases.reduce((acc, testCase) => {
      const endpoint = testCase.endpoint;
      if (!acc[endpoint]) {
        acc[endpoint] = [];
      }
      acc[endpoint].push(testCase);
      return acc;
    }, {} as Record<string, TestCase[]>);

    const testBlocks = Object.entries(testSuites).map(([endpoint, testCases]) => {
      const endpointTests = testCases.map(testCase => this.emitTest(testCase)).join('\n');
      return `
describe('${endpoint}', () => {
${endpointTests}
});`;
    }).join('\n');

    return `${imports}

${setup}

${testBlocks}

${teardown}
`;
  }

  emitSetup(): string {
    return `
beforeAll(async () => {
  // Setup test environment
  process.env.NODE_ENV = 'test';
});

beforeEach(async () => {
  // Setup before each test
});
`;
  }

  emitTeardown(): string {
    return `
afterEach(async () => {
  // Cleanup after each test
});

afterAll(async () => {
  // Cleanup after all tests
});
`;
  }

  private emitImports(): string {
    return `const request = require('supertest');
const { app } = require('./mock-app');
`;
  }

  private emitHeaders(headers?: Record<string, string>): string {
    if (!headers || Object.keys(headers).length === 0) {
      return '';
    }
    
    const headerLines = Object.entries(headers).map(([key, value]) => 
      `.set('${key}', '${value}')`
    ).join('\n        ');
    
    return `        ${headerLines}`;
  }

  private emitQuery(query?: Record<string, string>): string {
    if (!query || Object.keys(query).length === 0) {
      return '';
    }
    
    const queryParams = Object.entries(query).map(([key, value]) => 
      `${key}=${encodeURIComponent(value)}`
    ).join('&');
    
    return `.query('${queryParams}')`;
  }

  private emitAssertions(assertions: string[], expectedStatus: number): string {
    const statusAssertion = `expect(response.status).toBe(${expectedStatus});`;
    const bodyAssertion = `expect(response.body).toBeDefined();`;
    
    const customAssertions = assertions
      .filter(assertion => !assertion.toLowerCase().includes('status') && !assertion.toLowerCase().includes('body'))
      .map(assertion => `// ${assertion}`)
      .join('\n      ');
    
    return `      ${statusAssertion}
      ${bodyAssertion}
      ${customAssertions}`;
  }

  private replacePathParameters(path: string): string {
    // Replace common path parameters with realistic values
    return path
      .replace(/{petId}/g, '123')
      .replace(/{userId}/g, '456')
      .replace(/{orderId}/g, '789')
      .replace(/{id}/g, '1')
      .replace(/{uuid}/g, '550e8400-e29b-41d4-a716-446655440000')
      .replace(/{slug}/g, 'example-slug')
      .replace(/{category}/g, 'electronics')
      .replace(/{productId}/g, 'prod-123')
      .replace(/{version}/g, 'v1')
      .replace(/{status}/g, 'active');
  }

  private sanitizeTestName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

export class MochaTestEmitter implements TestEmitter {
  emitTest(testCase: TestCase): string {
    const testName = this.sanitizeTestName(testCase.name);
    const requestBody = testCase.request.body ? JSON.stringify(testCase.request.body, null, 2) : 'null';
    const pathWithParams = this.replacePathParameters(testCase.request.path);
    
    return `
  describe('${testCase.type.replace('_', ' ').toUpperCase()}', () => {
    it('${testName}', async () => {
      const response = await request(app)
        .${testCase.request.method.toLowerCase()}('${pathWithParams}')
        ${this.emitHeaders(testCase.request.headers)}
        ${this.emitQuery(testCase.request.query)}
        ${testCase.request.body ? `.send(${requestBody})` : ''};

      ${this.emitAssertions(testCase.assertions, testCase.expectedResponse.status)}
    });
  });
`;
  }

  emitTestSuite(testPlan: TestPlan): string {
    const imports = this.emitImports();
    const setup = this.emitSetup();
    const teardown = this.emitTeardown();
    
    const testSuites = testPlan.testCases.reduce((acc, testCase) => {
      const endpoint = testCase.endpoint;
      if (!acc[endpoint]) {
        acc[endpoint] = [];
      }
      acc[endpoint].push(testCase);
      return acc;
    }, {} as Record<string, TestCase[]>);

    const testBlocks = Object.entries(testSuites).map(([endpoint, testCases]) => {
      const endpointTests = testCases.map(testCase => this.emitTest(testCase)).join('\n');
      return `
describe('${endpoint}', () => {
${endpointTests}
});`;
    }).join('\n');

    return `${imports}

${setup}

${testBlocks}

${teardown}
`;
  }

  emitSetup(): string {
    return `
before(async () => {
  // Setup test environment
  process.env.NODE_ENV = 'test';
});

beforeEach(async () => {
  // Setup before each test
});
`;
  }

  emitTeardown(): string {
    return `
afterEach(async () => {
  // Cleanup after each test
});

after(async () => {
  // Cleanup after all tests
});
`;
  }

  private emitImports(): string {
    return `const request = require('supertest');
const { app } = require('../src/app'); // Adjust path as needed
`;
  }

  private emitHeaders(headers?: Record<string, string>): string {
    if (!headers || Object.keys(headers).length === 0) {
      return '';
    }
    
    const headerLines = Object.entries(headers).map(([key, value]) => 
      `.set('${key}', '${value}')`
    ).join('\n        ');
    
    return `        ${headerLines}`;
  }

  private emitQuery(query?: Record<string, string>): string {
    if (!query || Object.keys(query).length === 0) {
      return '';
    }
    
    const queryParams = Object.entries(query).map(([key, value]) => 
      `${key}=${encodeURIComponent(value)}`
    ).join('&');
    
    return `.query('${queryParams}')`;
  }

  private emitAssertions(assertions: string[], expectedStatus: number): string {
    const statusAssertion = `expect(response.status).to.equal(${expectedStatus});`;
    const bodyAssertion = `expect(response.body).to.exist;`;
    
    const customAssertions = assertions
      .filter(assertion => !assertion.toLowerCase().includes('status') && !assertion.toLowerCase().includes('body'))
      .map(assertion => `// ${assertion}`)
      .join('\n      ');
    
    return `      ${statusAssertion}
      ${bodyAssertion}
      ${customAssertions}`;
  }

  private replacePathParameters(path: string): string {
    // Replace common path parameters with realistic values
    return path
      .replace(/{petId}/g, '123')
      .replace(/{userId}/g, '456')
      .replace(/{orderId}/g, '789')
      .replace(/{id}/g, '1')
      .replace(/{uuid}/g, '550e8400-e29b-41d4-a716-446655440000')
      .replace(/{slug}/g, 'example-slug')
      .replace(/{category}/g, 'electronics')
      .replace(/{productId}/g, 'prod-123')
      .replace(/{version}/g, 'v1')
      .replace(/{status}/g, 'active');
  }

  private sanitizeTestName(name: string): string {
    return name
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
