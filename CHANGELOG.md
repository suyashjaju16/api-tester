# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-01-01

### Added
- Initial release of LLM-Powered API Tester & Mock Server
- OpenAPI 3.x specification parsing and validation
- LLM-powered test generation with OpenAI GPT models
- Express-based mock server with realistic fake data
- Next.js web dashboard for spec management
- CLI tool with comprehensive commands
- Jest and Mocha test framework support
- Docker containerization with Docker Compose
- GitHub Actions CI/CD pipeline
- Comprehensive test coverage and reporting
- Petstore API example with generated tests

### Features
- **CLI Commands**:
  - `validate` - Validate OpenAPI specifications
  - `plan` - Generate comprehensive test plans
  - `gen` - Generate executable test files
  - `mock` - Start mock server with fake data
  - `run` - Execute tests with reporting
  - `all` - Complete workflow automation

- **Mock Server**:
  - Deterministic fake data generation with Faker.js
  - Configurable latency and error injection
  - OpenAPI-compliant responses
  - Health check endpoints

- **Test Generation**:
  - Happy path scenarios
  - Edge cases and boundary testing
  - Invalid data validation
  - Authentication and permission testing
  - Error handling scenarios
  - Performance testing

- **Web Dashboard**:
  - Drag & drop spec upload
  - Test plan visualization
  - Mock server management
  - Test execution monitoring
  - Report viewing and analysis

- **CI/CD Integration**:
  - Automated testing pipeline
  - Docker image building
  - Security auditing
  - Coverage reporting

### Technical Details
- TypeScript with strict mode
- pnpm + Turborepo monorepo architecture
- Zod schema validation
- Supertest for API testing
- TailwindCSS for styling
- Comprehensive error handling
- Production-ready Docker containers
