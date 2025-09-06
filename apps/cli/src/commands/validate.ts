import chalk from 'chalk';
import ora from 'ora';
import { OpenAPIParser } from '@api-tester/openapi-core';
import { resolve } from 'path';

export async function validateCommand(specPath: string) {
  const spinner = ora('Validating OpenAPI specification...').start();
  
  try {
    const parser = new OpenAPIParser();
    const spec = await parser.parseSpec(resolve(specPath));
    const validation = parser.validateSpec();
    
    spinner.stop();
    
    if (validation.valid) {
      console.log(chalk.green('✅ OpenAPI specification is valid!'));
      console.log(chalk.blue(`📋 Title: ${spec.info.title}`));
      console.log(chalk.blue(`📦 Version: ${spec.info.version}`));
      console.log(chalk.blue(`📄 Description: ${spec.info.description || 'N/A'}`));
      
      const pathCount = Object.keys(spec.paths || {}).length;
      console.log(chalk.blue(`🛣️  Paths: ${pathCount}`));
      
      if (spec.servers && spec.servers.length > 0) {
        console.log(chalk.blue(`🌐 Servers:`));
        spec.servers.forEach(server => {
          console.log(chalk.gray(`   - ${server.url}${server.description ? ` (${server.description})` : ''}`));
        });
      }
    } else {
      console.log(chalk.red('❌ OpenAPI specification is invalid!'));
      console.log(chalk.red('Errors:'));
      validation.errors.forEach(error => {
        console.log(chalk.red(`   - ${error}`));
      });
      process.exit(1);
    }
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to validate specification:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
