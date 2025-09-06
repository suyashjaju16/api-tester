# LLM-Powered API Tester & Mock Server

An intelligent API testing platform that automatically generates comprehensive test suites from OpenAPI 3.x specifications and provides a realistic mock server with fake data generation.

## 🚀 Features

- **🤖 LLM-Powered Test Generation**: Automatically generates comprehensive test suites using OpenAI GPT models
- **🎭 Realistic Mock Server**: Express-based mock server with deterministic fake data generation
- **📊 Web Dashboard**: Next.js dashboard for spec upload, test management, and report viewing
- **⚡ CLI Tool**: Command-line interface for all operations
- **🔧 CI/CD Ready**: GitHub Actions workflow with comprehensive testing
- **🐳 Docker Support**: Containerized applications with Docker Compose
- **📈 Test Reports**: JUnit XML, LCOV coverage, and JSON summary reports
- **🎯 Multiple Test Types**: Happy paths, edge cases, invalid data, auth/permission scenarios

## 🏗️ Architecture

This is a monorepo built with:
- **TypeScript** with strict mode
- **pnpm** + **Turborepo** for monorepo management
- **Jest** + **Supertest** for testing
- **Express** + **openapi-backend** for mock server
- **@faker-js/faker** for fake data generation
- **Zod** for schema validation
- **Next.js** + **TailwindCSS** for web dashboard

### Monorepo Structure

```
├── packages/
│   ├── openapi-core/     # OpenAPI spec parsing and normalization
│   └── testgen/          # LLM adapter and test generation
├── apps/
│   ├── cli/              # CLI tool (api-tester)
│   ├── mock-server/      # Express mock server
│   └── web/              # Next.js dashboard
├── examples/             # Sample OpenAPI specs
├── generated-tests/      # Output Jest tests
└── reports/              # Test reports
```

## 🛠️ Setup

### Prerequisites

- Node.js 18+
- pnpm 8+
- (Optional) OpenAI API key for LLM-powered test generation

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd api_tester
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Build packages**
   ```bash
   pnpm build
   ```

4. **Set up environment variables** (optional)
   ```bash
   cp .env.example .env
   # Edit .env with your OpenAI API key
   ```

## 🚀 Quick Start

### Using Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# Access web dashboard
open http://localhost:3000

# Access mock server
open http://localhost:4010
```

### Using CLI

```bash
# Validate OpenAPI spec
api-tester validate examples/petstore.json

# Generate test plan
api-tester plan examples/petstore.json --out .

# Generate test files
api-tester gen examples/petstore.json --out ./generated-tests

# Start mock server
api-tester mock examples/petstore.json --port 4010

# Run tests
api-tester run --baseURL http://localhost:4010 --coverage

# Run complete workflow
api-tester all examples/petstore.json
```

## 📖 CLI Commands

### `api-tester validate <spec>`
Validates an OpenAPI 3.x specification file.

```bash
api-tester validate examples/petstore.json
```

### `api-tester plan <spec> [options]`
Generates a comprehensive test plan from the OpenAPI specification.

```bash
api-tester plan examples/petstore.json --out . --llm
```

**Options:**
- `-o, --out <path>`: Output directory for test plan (default: `.`)
- `--llm`: Use LLM for test plan generation (requires OpenAI API key)

### `api-tester gen <spec> [options]`
Generates executable test files from the OpenAPI specification.

```bash
api-tester gen examples/petstore.json --out ./generated-tests --framework jest --llm
```

**Options:**
- `-o, --out <path>`: Output directory for generated tests (default: `./generated-tests`)
- `--framework <framework>`: Test framework (jest|mocha) (default: `jest`)
- `--llm`: Use LLM for test generation (requires OpenAI API key)

### `api-tester mock <spec> [options]`
Starts a mock server based on the OpenAPI specification.

```bash
api-tester mock examples/petstore.json --port 4010 --seed 42
```

**Options:**
- `-p, --port <port>`: Port to run mock server on (default: `4010`)
- `-s, --seed <seed>`: Seed for deterministic fake data (default: `42`)
- `--host <host>`: Host to bind to (default: `localhost`)
- `--latency <ms>`: Simulated latency in milliseconds (default: `0`)
- `--error-rate <rate>`: Error injection rate 0-1 (default: `0`)

### `api-tester run [options]`
Runs generated tests against a target API.

```bash
api-tester run --baseURL http://localhost:4010 --report junit --coverage
```

**Options:**
- `-b, --baseURL <url>`: Base URL for tests (default: `http://localhost:4010`)
- `-r, --report <format>`: Report format (junit|json|lcov) (default: `junit`)
- `-c, --coverage`: Generate coverage report
- `--timeout <ms>`: Test timeout in milliseconds (default: `30000`)

### `api-tester all <spec> [options]`
Runs the complete workflow: validate → plan → gen → mock → run.

```bash
api-tester all examples/petstore.json --live https://api.example.com --llm
```

**Options:**
- `-l, --live <url>`: Live API URL for comparison
- `-p, --port <port>`: Port for mock server (default: `4010`)
- `--llm`: Use LLM for test generation

## 🌐 Web Dashboard

The web dashboard provides a user-friendly interface for:

- **Spec Upload**: Drag & drop OpenAPI specifications
- **Test Generation**: Generate and preview test plans
- **Mock Server Management**: Start/stop mock servers
- **Test Execution**: Run tests and view results
- **Report Viewing**: Browse test reports and coverage

Access the dashboard at `http://localhost:3000` when running with Docker Compose.

## 🎭 Mock Server Features

The mock server provides:

- **Realistic Data**: Uses Faker.js for realistic fake data generation
- **Deterministic Output**: Configurable seed for consistent test data
- **Latency Simulation**: Configurable response delays
- **Error Injection**: Configurable error rates for testing error handling
- **OpenAPI Compliance**: Faithful to the original specification
- **Health Checks**: Built-in health check endpoint

### Mock Server Endpoints

- `GET /health` - Health check
- `GET /openapi.json` - Original OpenAPI specification
- All endpoints defined in your OpenAPI spec

## 🧪 Test Generation

### Test Types Generated

1. **Happy Path Tests**: Valid requests with expected responses
2. **Edge Case Tests**: Boundary conditions and edge cases
3. **Invalid Data Tests**: Malformed requests and error scenarios
4. **Authentication Tests**: Auth/permission scenarios (if applicable)
5. **Error Handling Tests**: Various error conditions
6. **Boundary Tests**: Min/max values and limits
7. **Performance Tests**: Basic performance validations

### LLM Integration

When using the `--llm` flag, the system uses OpenAI's GPT models to:

- Analyze OpenAPI specifications
- Generate comprehensive test scenarios
- Create realistic test data
- Write detailed assertions
- Prioritize tests by importance

**Environment Variables:**
```bash
OPENAI_API_KEY=your_api_key_here
OPENAI_MODEL=gpt-4                    # Optional, default: gpt-4
OPENAI_BASE_URL=https://api.openai.com # Optional, for custom endpoints
OPENAI_TEMPERATURE=0.1                # Optional, default: 0.1
OPENAI_MAX_TOKENS=4000                # Optional, default: 4000
```

## 📊 Reports

The system generates multiple report formats:

- **JUnit XML**: For CI/CD integration
- **LCOV**: For coverage reporting
- **JSON Summary**: For programmatic analysis
- **HTML Coverage**: Human-readable coverage reports

## 🐳 Docker Usage

### Individual Services

```bash
# Build CLI
docker build -f apps/cli/Dockerfile -t api-tester-cli .

# Build Mock Server
docker build -f apps/mock-server/Dockerfile -t api-tester-mock-server .

# Build Web Dashboard
docker build -f apps/web/Dockerfile -t api-tester-web .
```

### Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🔧 Development

### Local Development

```bash
# Install dependencies
pnpm install

# Start development mode
pnpm dev

# Run tests
pnpm test

# Lint code
pnpm lint

# Type check
pnpm type-check
```

### Project Scripts

- `pnpm build` - Build all packages
- `pnpm dev` - Start development mode
- `pnpm test` - Run all tests
- `pnpm lint` - Lint all packages
- `pnpm type-check` - Type check all packages
- `pnpm clean` - Clean build artifacts

## 🚀 CI/CD

The project includes a comprehensive GitHub Actions workflow that:

- Lints and type-checks code
- Builds all packages
- Runs unit tests
- Performs integration tests
- Runs security audits
- Builds Docker images

## 📝 Examples

### Petstore API

The repository includes a complete Petstore API example:

```bash
# Validate the spec
api-tester validate examples/petstore.json

# Generate and run tests
api-tester all examples/petstore.json --llm
```

### Custom API

```bash
# For your own API
api-tester validate path/to/your/spec.json
api-tester all path/to/your/spec.json --live https://your-api.com
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🗺️ Roadmap

- [ ] Support for more LLM providers (Anthropic, Azure OpenAI)
- [ ] GraphQL API support
- [ ] Advanced test data generation strategies
- [ ] Performance testing with load generation
- [ ] API contract testing
- [ ] Integration with popular CI/CD platforms
- [ ] Plugin system for custom test generators
- [ ] Real-time test execution monitoring
- [ ] API documentation generation
- [ ] Test result analytics and insights

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/your-org/api-tester/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/api-tester/discussions)
- **Documentation**: [Wiki](https://github.com/your-org/api-tester/wiki)

## 🙏 Acknowledgments

- [OpenAPI Initiative](https://www.openapis.org/) for the OpenAPI specification
- [OpenAI](https://openai.com/) for LLM capabilities
- [Faker.js](https://fakerjs.dev/) for realistic fake data
- [Jest](https://jestjs.io/) for testing framework
- [Next.js](https://nextjs.org/) for web framework
