import { faker } from '@faker-js/faker';
import type { NormalizedEndpoint } from '@api-tester/openapi-core';

export class MockDataGenerator {

  constructor(seed: string) {
    faker.seed(parseInt(seed) || 42);
  }

  generateMockData(schema: any, context?: any): any {
    if (!schema) {
      return null;
    }

    // Handle different schema types
    switch (schema.type) {
      case 'string':
        return this.generateString(schema, context);
      case 'number':
      case 'integer':
        return this.generateNumber(schema);
      case 'boolean':
        return this.generateBoolean();
      case 'array':
        return this.generateArray(schema, context);
      case 'object':
        return this.generateObject(schema, context);
      default:
        return this.generateStringByFormat(schema.format, context);
    }
  }

  private generateString(schema: any, context?: any): string {
    const { format, enum: enumValues, minLength, maxLength, pattern } = schema;

    if (enumValues && Array.isArray(enumValues)) {
      return faker.helpers.arrayElement(enumValues);
    }

    if (format) {
      return this.generateStringByFormat(format, context);
    }

    if (pattern) {
      // Simple pattern matching for common patterns
      if (pattern.includes('email')) {
        return faker.internet.email();
      }
      if (pattern.includes('uuid')) {
        return faker.string.uuid();
      }
      if (pattern.includes('date')) {
        return faker.date.past().toISOString().split('T')[0];
      }
    }

    // Generate based on field name or context
    const fieldName = context?.fieldName?.toLowerCase() || '';
    if (fieldName.includes('email')) {
      return faker.internet.email();
    }
    if (fieldName.includes('name')) {
      return faker.person.fullName();
    }
    if (fieldName.includes('title')) {
      return faker.lorem.sentence();
    }
    if (fieldName.includes('description')) {
      return faker.lorem.paragraph();
    }
    if (fieldName.includes('url')) {
      return faker.internet.url();
    }
    if (fieldName.includes('phone')) {
      return faker.phone.number();
    }
    if (fieldName.includes('address')) {
      return faker.location.streetAddress();
    }
    if (fieldName.includes('city')) {
      return faker.location.city();
    }
    if (fieldName.includes('country')) {
      return faker.location.country();
    }
    if (fieldName.includes('zip') || fieldName.includes('postal')) {
      return faker.location.zipCode();
    }
    if (fieldName.includes('id')) {
      return faker.string.alphanumeric(8);
    }

    // Default string generation
    const length = maxLength || minLength || 10;
    return faker.lorem.words(Math.min(length, 5));
  }

  private generateStringByFormat(format: string, _context?: any): string {
    switch (format) {
      case 'email':
        return faker.internet.email();
      case 'uri':
      case 'url':
        return faker.internet.url();
      case 'date':
        return faker.date.past().toISOString().split('T')[0];
      case 'date-time':
        return faker.date.past().toISOString();
      case 'uuid':
        return faker.string.uuid();
      case 'password':
        return faker.internet.password();
      case 'hostname':
        return faker.internet.domainName();
      case 'ipv4':
        return faker.internet.ip();
      case 'ipv6':
        return faker.internet.ipv6();
      case 'byte':
        return faker.string.alphanumeric(8);
      case 'binary':
        return faker.string.alphanumeric(16);
      default:
        return faker.lorem.word();
    }
  }

  private generateNumber(schema: any): number {
    const { minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf } = schema;
    
    let min = minimum || 0;
    let max = maximum || 100;
    
    if (exclusiveMinimum !== undefined) {
      min = exclusiveMinimum + 1;
    }
    if (exclusiveMaximum !== undefined) {
      max = exclusiveMaximum - 1;
    }
    
    let value = faker.number.int({ min, max });
    
    if (multipleOf) {
      value = Math.floor(value / multipleOf) * multipleOf;
    }
    
    return schema.type === 'integer' ? Math.floor(value) : value;
  }

  private generateBoolean(): boolean {
    return faker.datatype.boolean();
  }

  private generateArray(schema: any, context?: any): any[] {
    const { items, minItems, maxItems } = schema;
    const length = faker.number.int({ 
      min: minItems || 1, 
      max: Math.min(maxItems || 5, 10) 
    });
    
    const array: any[] = [];
    for (let i = 0; i < length; i++) {
      array.push(this.generateMockData(items, { ...context, arrayIndex: i }));
    }
    
    return array;
  }

  private generateObject(schema: any, context?: any): any {
    const { properties, required, additionalProperties } = schema;
    const obj: any = {};
    
    if (properties) {
      for (const [key, propSchema] of Object.entries(properties)) {
        const isRequired = required && required.includes(key);
        const shouldGenerate = isRequired || faker.datatype.boolean({ probability: 0.7 });
        
        if (shouldGenerate) {
          obj[key] = this.generateMockData(propSchema, { ...context, fieldName: key });
        }
      }
    }
    
    // Handle additional properties
    if (additionalProperties && typeof additionalProperties === 'object') {
      const additionalCount = faker.number.int({ min: 0, max: 3 });
      for (let i = 0; i < additionalCount; i++) {
        const key = faker.lorem.word();
        obj[key] = this.generateMockData(additionalProperties, { ...context, fieldName: key });
      }
    }
    
    return obj;
  }

  generateResponseForEndpoint(endpoint: NormalizedEndpoint, statusCode: string = '200'): any {
    const response = endpoint.responses[statusCode];
    if (!response || !response.content) {
      return this.generateDefaultResponse(statusCode);
    }

    // Find the best content type (prefer JSON)
    const contentType = Object.keys(response.content).find(ct => 
      ct.includes('application/json')
    ) || Object.keys(response.content)[0];

    if (!contentType) {
      return this.generateDefaultResponse(statusCode);
    }

    const content = response.content[contentType];
    return this.generateMockData(content.schema, { endpoint: endpoint.path });
  }

  private generateDefaultResponse(statusCode: string): any {
    const code = parseInt(statusCode);
    
    if (code >= 200 && code < 300) {
      return { message: 'Success', timestamp: new Date().toISOString() };
    } else if (code >= 400 && code < 500) {
      return { 
        error: 'Client Error', 
        message: 'Bad request',
        timestamp: new Date().toISOString()
      };
    } else if (code >= 500) {
      return { 
        error: 'Server Error', 
        message: 'Internal server error',
        timestamp: new Date().toISOString()
      };
    }
    
    return { message: 'Response', timestamp: new Date().toISOString() };
  }

  generateRequestData(endpoint: NormalizedEndpoint): any {
    if (!endpoint.requestBody || !endpoint.requestBody.content) {
      return null;
    }

    const contentType = Object.keys(endpoint.requestBody.content).find(ct => 
      ct.includes('application/json')
    ) || Object.keys(endpoint.requestBody.content)[0];

    if (!contentType) {
      return null;
    }

    const content = endpoint.requestBody.content[contentType];
    return this.generateMockData(content.schema, { endpoint: endpoint.path });
  }
}
