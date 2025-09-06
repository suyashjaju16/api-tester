import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
// import { faker } from '@faker-js/faker';
import { OpenAPIParser, type NormalizedSpec, type NormalizedEndpoint } from '@api-tester/openapi-core';
// import { MockDataGenerator } from './mock-data-generator';
import { ResponseHandler } from './response-handler';

export interface MockServerConfig {
  specPath: string;
  port: number;
  host: string;
  seed: string;
  latency: number;
  errorRate: number;
  verbose: boolean;
}

export class MockServer {
  private app: express.Application;
  private config: MockServerConfig;
  private spec: NormalizedSpec | null = null;
  private responseHandler: ResponseHandler;

  constructor(config: MockServerConfig) {
    this.config = config;
    this.app = express();
    this.responseHandler = new ResponseHandler(config);
    
    this.setupMiddleware();
  }

  async start(): Promise<void> {
    // Load and parse OpenAPI spec
    const parser = new OpenAPIParser();
    await parser.parseSpec(this.config.specPath);
    this.spec = parser.normalizeSpec();
    
    // Validate spec
    const validation = parser.validateSpec();
    if (!validation.valid) {
      throw new Error(`Invalid OpenAPI specification: ${validation.errors.join(', ')}`);
    }

    // Setup routes
    this.setupRoutes();
    
    // Start server
    return new Promise((resolve, reject) => {
      const server = this.app.listen(this.config.port, this.config.host, () => {
        if (this.config.verbose) {
          console.log(`Mock server listening on http://${this.config.host}:${this.config.port}`);
        }
        resolve();
      });

      server.on('error', (error) => {
        reject(error);
      });
    });
  }

  private setupMiddleware(): void {
    // Security middleware
    this.app.use(helmet());
    
    // CORS middleware
    this.app.use(cors());
    
    // Logging middleware
    if (this.config.verbose) {
      this.app.use(morgan('combined'));
    }
    
    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    
    // Request timing middleware
    this.app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = Date.now() - start;
        if (this.config.verbose) {
          console.log(`${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`);
        }
      });
      next();
    });
  }

  private setupRoutes(): void {
    if (!this.spec) {
      throw new Error('No OpenAPI specification loaded');
    }

    // Health check endpoint
    this.app.get('/health', (_req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        spec: {
          title: this.spec!.info.title,
          version: this.spec!.info.version,
        },
      });
    });

    // OpenAPI spec endpoint
    this.app.get('/openapi.json', (_req, res) => {
      res.json(this.spec);
    });

    // Setup routes for each endpoint
    for (const endpoint of this.spec.endpoints) {
      this.setupEndpointRoute(endpoint);
    }

    // 404 handler
    this.app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Not Found',
        message: `No route found for ${req.method} ${req.path}`,
        timestamp: new Date().toISOString(),
      });
    });

    // Error handler
    this.app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('Mock server error:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    });
  }

  private setupEndpointRoute(endpoint: NormalizedEndpoint): void {
    const routePath = this.convertOpenAPIPathToExpress(endpoint.path);
    
    this.app[endpoint.method](routePath, async (req, res) => {
      try {
        // Simulate latency
        if (this.config.latency > 0) {
          await new Promise(resolve => setTimeout(resolve, this.config.latency));
        }

        // Simulate errors
        if (this.config.errorRate > 0 && Math.random() < this.config.errorRate) {
          const errorStatuses = [400, 401, 403, 404, 500, 502, 503];
          const status = errorStatuses[Math.floor(Math.random() * errorStatuses.length)];
          return res.status(status).json({
            error: 'Simulated Error',
            message: 'This is a simulated error for testing purposes',
            timestamp: new Date().toISOString(),
          });
        }

        // Handle the request
        await this.responseHandler.handleRequest(req, res, endpoint);
        
      } catch (error) {
        console.error(`Error handling ${endpoint.method.toUpperCase()} ${endpoint.path}:`, error);
        res.status(500).json({
          error: 'Internal Server Error',
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        });
      }
    });
  }

  private convertOpenAPIPathToExpress(path: string): string {
    // Convert OpenAPI path parameters {param} to Express parameters :param
    return path.replace(/\{([^}]+)\}/g, ':$1');
  }
}
