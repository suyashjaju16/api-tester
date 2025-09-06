import SwaggerParser from '@apidevtools/swagger-parser';
import { OpenAPISchema, type OpenAPISpec, type NormalizedSpec, type NormalizedEndpoint, type NormalizedParameter, type NormalizedRequestBody, type NormalizedResponse, type SecurityRequirement, HttpMethodSchema, ParameterLocationSchema } from './types';

export class OpenAPIParser {
  private spec: OpenAPISpec | null = null;

  async parseSpec(specPath: string): Promise<OpenAPISpec> {
    try {
      const parsed = await SwaggerParser.validate(specPath);
      this.spec = OpenAPISchema.parse(parsed);
      return this.spec;
    } catch (error) {
      throw new Error(`Failed to parse OpenAPI spec: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async parseSpecFromString(specContent: string): Promise<OpenAPISpec> {
    try {
      const parsed = await SwaggerParser.validate(JSON.parse(specContent));
      this.spec = OpenAPISchema.parse(parsed);
      return this.spec;
    } catch (error) {
      throw new Error(`Failed to parse OpenAPI spec from string: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  normalizeSpec(): NormalizedSpec {
    if (!this.spec) {
      throw new Error('No spec loaded. Call parseSpec() first.');
    }

    const endpoints: NormalizedEndpoint[] = [];
    
    for (const [path, pathItem] of Object.entries(this.spec.paths)) {
      for (const [method, operation] of Object.entries(pathItem)) {
        if (HttpMethodSchema.safeParse(method).success && operation && typeof operation === 'object') {
          const op = operation as any;
          const normalizedEndpoint: NormalizedEndpoint = {
            path,
            method: method as any,
            operationId: op.operationId,
            summary: op.summary,
            description: op.description,
            tags: op.tags,
            parameters: this.normalizeParameters(op.parameters || []),
            requestBody: this.normalizeRequestBody(op.requestBody),
            responses: this.normalizeResponses(op.responses || {}),
            security: this.normalizeSecurity(op.security || this.spec.security || []),
          };
          endpoints.push(normalizedEndpoint);
        }
      }
    }

    return {
      info: this.spec.info,
      servers: this.spec.servers || [{ url: 'http://localhost:3000' }],
      endpoints,
      components: {
        schemas: this.spec.components?.schemas || {},
        securitySchemes: this.spec.components?.securitySchemes || {},
      },
      security: this.normalizeSecurity(this.spec.security || []),
    };
  }

  private normalizeParameters(parameters: any[]): NormalizedParameter[] {
    return parameters.map(param => ({
      name: param.name,
      in: ParameterLocationSchema.parse(param.in),
      required: param.required || false,
      schema: param.schema || {},
      description: param.description,
      example: param.example,
    }));
  }

  private normalizeRequestBody(requestBody: any): NormalizedRequestBody | undefined {
    if (!requestBody) return undefined;

    const content: Record<string, { schema: any; example?: any }> = {};
    
    for (const [mediaType, mediaTypeObject] of Object.entries(requestBody.content || {})) {
      content[mediaType] = {
        schema: (mediaTypeObject as any).schema || {},
        example: (mediaTypeObject as any).example,
      };
    }

    return {
      required: requestBody.required || false,
      content,
      description: requestBody.description,
    };
  }

  private normalizeResponses(responses: Record<string, any>): Record<string, NormalizedResponse> {
    const normalized: Record<string, NormalizedResponse> = {};
    
    for (const [statusCode, response] of Object.entries(responses)) {
      const content: Record<string, { schema: any; example?: any }> = {};
      
      for (const [mediaType, mediaTypeObject] of Object.entries(response.content || {})) {
        content[mediaType] = {
          schema: (mediaTypeObject as any).schema || {},
          example: (mediaTypeObject as any).example,
        };
      }

      normalized[statusCode] = {
        description: response.description || '',
        content: Object.keys(content).length > 0 ? content : undefined,
        headers: response.headers,
      };
    }

    return normalized;
  }

  private normalizeSecurity(security: any[]): SecurityRequirement[] {
    return security.map(sec => {
      const entries = Object.entries(sec);
      if (entries.length === 0) return { scheme: 'none' };
      
      const [scheme, scopes] = entries[0];
      return {
        scheme,
        scopes: Array.isArray(scopes) ? scopes : undefined,
      };
    });
  }

  getSpec(): OpenAPISpec | null {
    return this.spec;
  }

  validateSpec(): { valid: boolean; errors: string[] } {
    if (!this.spec) {
      return { valid: false, errors: ['No spec loaded'] };
    }

    const errors: string[] = [];
    
    // Basic validation
    if (!this.spec.info?.title) {
      errors.push('Missing required field: info.title');
    }
    
    if (!this.spec.info?.version) {
      errors.push('Missing required field: info.version');
    }
    
    if (!this.spec.paths || Object.keys(this.spec.paths).length === 0) {
      errors.push('No paths defined in the specification');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
