import chalk from 'chalk';
import ora from 'ora';
import { resolve } from 'path';
import { spawn } from 'child_process';
import { OpenAPIParser } from '@api-tester/openapi-core';

export async function mockCommand(specPath: string, options: { port: string; seed: string; host: string }) {
  const spinner = ora('Starting mock server...').start();
  
  try {
    // Validate the spec first
    const parser = new OpenAPIParser();
    await parser.parseSpec(resolve(specPath));
    const validation = parser.validateSpec();
    
    if (!validation.valid) {
      spinner.stop();
      console.error(chalk.red('❌ Invalid OpenAPI specification:'));
      validation.errors.forEach(error => {
        console.error(chalk.red(`   - ${error}`));
      });
      process.exit(1);
    }
    
    spinner.stop();
    
    console.log(chalk.green('✅ Starting mock server...'));
    console.log(chalk.blue(`📋 Spec: ${resolve(specPath)}`));
    console.log(chalk.blue(`🌐 URL: http://${options.host}:${options.port}`));
    console.log(chalk.blue(`🎲 Seed: ${options.seed}`));
    console.log(chalk.yellow('\n💡 Press Ctrl+C to stop the server'));
    
    // Start the mock server app
    const mockServerPath = resolve(__dirname, '../../../mock-server/dist/index.js');
    const child = spawn('node', [mockServerPath, '--spec', resolve(specPath), '--port', options.port, '--host', options.host, '--seed', options.seed], {
      stdio: 'inherit',
      cwd: process.cwd(),
    });
    
    child.on('error', (error) => {
      console.error(chalk.red('❌ Failed to start mock server:'));
      console.error(chalk.red(error.message));
      process.exit(1);
    });
    
    child.on('exit', (code) => {
      if (code !== 0) {
        console.error(chalk.red(`❌ Mock server exited with code ${code}`));
        process.exit(code || 1);
      }
    });
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log(chalk.yellow('\n🛑 Shutting down mock server...'));
      child.kill('SIGINT');
      process.exit(0);
    });
    
    process.on('SIGTERM', () => {
      child.kill('SIGTERM');
      process.exit(0);
    });
    
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to start mock server:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
