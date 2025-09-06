import { z } from 'zod';

// OpenAPI 3.x Schema Types
export const OpenAPISchema = z.object({
  openapi: z.string(),
  info: z.object({
    title: z.string(),
    version: z.string(),
    description: z.string().optional(),
  }),
  servers: z.array(z.object({
    url: z.string(),
    description: z.string().optional(),
  })).optional(),
  paths: z.record(z.string(), z.any()),
  components: z.object({
    schemas: z.record(z.string(), z.any()).optional(),
    securitySchemes: z.record(z.string(), z.any()).optional(),
  }).optional(),
  security: z.array(z.record(z.string(), z.array(z.string()))).optional(),
});

export type OpenAPISpec = z.infer<typeof OpenAPISchema>;

export const HttpMethodSchema = z.enum(['get', 'post', 'put', 'delete', 'patch', 'head', 'options', 'trace']);
export type HttpMethod = z.infer<typeof HttpMethodSchema>;

export const ParameterLocationSchema = z.enum(['query', 'header', 'path', 'cookie']);
export type ParameterLocation = z.infer<typeof ParameterLocationSchema>;

export const SecuritySchemeTypeSchema = z.enum(['apiKey', 'http', 'oauth2', 'openIdConnect']);
export type SecuritySchemeType = z.infer<typeof SecuritySchemeTypeSchema>;

export interface NormalizedEndpoint {
  path: string;
  method: HttpMethod;
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters: NormalizedParameter[];
  requestBody?: NormalizedRequestBody;
  responses: Record<string, NormalizedResponse>;
  security?: SecurityRequirement[];
}

export interface NormalizedParameter {
  name: string;
  in: ParameterLocation;
  required: boolean;
  schema: any;
  description?: string;
  example?: any;
}

export interface NormalizedRequestBody {
  required: boolean;
  content: Record<string, {
    schema: any;
    example?: any;
  }>;
  description?: string;
}

export interface NormalizedResponse {
  description: string;
  content?: Record<string, {
    schema: any;
    example?: any;
  }>;
  headers?: Record<string, any>;
}

export interface SecurityRequirement {
  scheme: string;
  scopes?: string[];
}

export interface NormalizedSpec {
  info: {
    title: string;
    version: string;
    description?: string;
  };
  servers: Array<{
    url: string;
    description?: string;
  }>;
  endpoints: NormalizedEndpoint[];
  components: {
    schemas: Record<string, any>;
    securitySchemes: Record<string, any>;
  };
  security?: SecurityRequirement[];
}
