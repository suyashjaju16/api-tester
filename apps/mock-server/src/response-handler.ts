import { Request, Response } from 'express';
import type { NormalizedEndpoint } from '@api-tester/openapi-core';
import { MockDataGenerator } from './mock-data-generator';

export interface MockServerConfig {
  latency: number;
  errorRate: number;
  verbose: boolean;
}

export class ResponseHandler {
  private mockDataGenerator: MockDataGenerator;

  constructor(_config: MockServerConfig) {
    this.mockDataGenerator = new MockDataGenerator('42');
  }

  async handleRequest(req: Request, res: Response, endpoint: NormalizedEndpoint): Promise<void> {
    // Determine the appropriate response status code
    const statusCode = this.determineStatusCode(req, endpoint);
    
    // Generate mock response data
    const responseData = this.mockDataGenerator.generateResponseForEndpoint(endpoint, statusCode);
    
    // Set response headers
    this.setResponseHeaders(res, endpoint, statusCode);
    
    // Send response
    res.status(parseInt(statusCode)).json(responseData);
  }

  private determineStatusCode(req: Request, endpoint: NormalizedEndpoint): string {
    const availableStatusCodes = Object.keys(endpoint.responses);
    
    // Prefer 200 for successful operations
    if (availableStatusCodes.includes('200')) {
      return '200';
    }
    
    // For POST requests, prefer 201 if available
    if (req.method === 'POST' && availableStatusCodes.includes('201')) {
      return '201';
    }
    
    // For PUT requests, prefer 200 or 204
    if (req.method === 'PUT') {
      if (availableStatusCodes.includes('200')) return '200';
      if (availableStatusCodes.includes('204')) return '204';
    }
    
    // For DELETE requests, prefer 204 or 200
    if (req.method === 'DELETE') {
      if (availableStatusCodes.includes('204')) return '204';
      if (availableStatusCodes.includes('200')) return '200';
    }
    
    // Return the first available status code
    return availableStatusCodes[0] || '200';
  }

  private setResponseHeaders(res: Response, endpoint: NormalizedEndpoint, statusCode: string): void {
    // Set default headers
    res.set('Content-Type', 'application/json');
    res.set('X-Mock-Server', 'api-tester');
    res.set('X-Generated-At', new Date().toISOString());
    
    // Set headers from OpenAPI spec if available
    const response = endpoint.responses[statusCode];
    if (response && response.headers) {
      for (const [headerName, headerSpec] of Object.entries(response.headers)) {
        if (typeof headerSpec === 'object' && headerSpec !== null) {
          const spec = headerSpec as any;
          if (spec.schema) {
            const mockValue = this.mockDataGenerator.generateMockData(spec.schema);
            res.set(headerName, mockValue);
          }
        }
      }
    }
  }
}
