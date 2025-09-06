#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { validateCommand } from './commands/validate';
import { planCommand } from './commands/plan';
import { genCommand } from './commands/gen';
import { mockCommand } from './commands/mock';
import { runCommand } from './commands/run';
import { allCommand } from './commands/all';

const program = new Command();

program
  .name('api-tester')
  .description('LLM-Powered API Tester & Mock Server')
  .version('1.0.0');

program
  .command('validate <spec>')
  .description('Validate an OpenAPI specification')
  .action(validateCommand);

program
  .command('plan <spec>')
  .description('Generate a test plan from OpenAPI specification')
  .option('-o, --out <path>', 'Output directory for test plan', '.')
  .option('--llm', 'Use LLM for test plan generation')
  .action(planCommand);

program
  .command('gen <spec>')
  .description('Generate test files from OpenAPI specification')
  .option('-o, --out <path>', 'Output directory for generated tests', './generated-tests')
  .option('--framework <framework>', 'Test framework (jest|mocha)', 'jest')
  .option('--llm', 'Use LLM for test generation')
  .action(genCommand);

program
  .command('mock <spec>')
  .description('Start a mock server from OpenAPI specification')
  .option('-p, --port <port>', 'Port to run mock server on', '4010')
  .option('-s, --seed <seed>', 'Seed for deterministic fake data', '42')
  .option('--host <host>', 'Host to bind to', 'localhost')
  .action(mockCommand);

program
  .command('run')
  .description('Run generated tests')
  .option('-b, --baseURL <url>', 'Base URL for tests', 'http://localhost:4010')
  .option('-r, --report <format>', 'Report format (junit|json|lcov)', 'junit')
  .option('-c, --coverage', 'Generate coverage report')
  .option('--timeout <ms>', 'Test timeout in milliseconds', '30000')
  .action(runCommand);

program
  .command('all <spec>')
  .description('Run complete workflow: validate -> plan -> gen -> mock -> run')
  .option('-l, --live <url>', 'Live API URL for comparison')
  .option('-p, --port <port>', 'Port for mock server', '4010')
  .option('--llm', 'Use LLM for test generation')
  .action(allCommand);

// Global options
program
  .option('--verbose', 'Enable verbose logging')
  .option('--no-color', 'Disable colored output');

program.parse();

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error(chalk.red('Uncaught Exception:'), error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error(chalk.red('Unhandled Rejection:'), reason);
  process.exit(1);
});
