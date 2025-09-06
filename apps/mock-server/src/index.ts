#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { MockServer } from './server';
import { resolve } from 'path';

const program = new Command();

program
  .name('mock-server')
  .description('Mock server for API testing')
  .version('1.0.0');

program
  .option('-s, --spec <path>', 'OpenAPI specification file path')
  .option('-p, --port <port>', 'Port to run server on', '4010')
  .option('-h, --host <host>', 'Host to bind to', 'localhost')
  .option('--seed <seed>', 'Seed for deterministic fake data', '42')
  .option('--latency <ms>', 'Simulated latency in milliseconds', '0')
  .option('--error-rate <rate>', 'Error injection rate (0-1)', '0')
  .option('--verbose', 'Enable verbose logging');

program.parse();

const options = program.opts();

async function startServer() {
  if (!options.spec) {
    console.error(chalk.red('❌ OpenAPI specification file is required. Use --spec <path>'));
    process.exit(1);
  }

  try {
    const server = new MockServer({
      specPath: resolve(options.spec),
      port: parseInt(options.port),
      host: options.host,
      seed: options.seed,
      latency: parseInt(options.latency),
      errorRate: parseFloat(options.errorRate),
      verbose: options.verbose,
    });

    await server.start();
    
    console.log(chalk.green('✅ Mock server started successfully!'));
    console.log(chalk.blue(`🌐 URL: http://${options.host}:${options.port}`));
    console.log(chalk.blue(`📋 Spec: ${resolve(options.spec)}`));
    console.log(chalk.blue(`🎲 Seed: ${options.seed}`));
    console.log(chalk.blue(`⏱️  Latency: ${options.latency}ms`));
    console.log(chalk.blue(`🎯 Error rate: ${(parseFloat(options.errorRate) * 100).toFixed(1)}%`));
    console.log(chalk.yellow('\n💡 Press Ctrl+C to stop the server'));

  } catch (error) {
    console.error(chalk.red('❌ Failed to start mock server:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n🛑 Shutting down mock server...'));
  process.exit(0);
});

process.on('SIGTERM', () => {
  process.exit(0);
});

startServer();
