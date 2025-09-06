import chalk from 'chalk';
import { resolve } from 'path';
import { validateCommand } from './validate';
import { planCommand } from './plan';
import { genCommand } from './gen';
import { mockCommand } from './mock';
import { runCommand } from './run';

export async function allCommand(specPath: string, options: { live?: string; port: string; llm: boolean }) {
  console.log(chalk.blue('🚀 Running complete API testing workflow...'));
  console.log(chalk.gray(`📋 Specification: ${resolve(specPath)}`));
  if (options.live) {
    console.log(chalk.gray(`🌐 Live API: ${options.live}`));
  }
  console.log(chalk.gray(`🔧 LLM: ${options.llm ? 'enabled' : 'disabled'}`));
  console.log('');
  
  try {
    // Step 1: Validate
    console.log(chalk.blue('📋 Step 1: Validating specification...'));
    await validateCommand(specPath);
    console.log('');
    
    // Step 2: Generate test plan
    console.log(chalk.blue('📝 Step 2: Generating test plan...'));
    await planCommand(specPath, { out: '.', llm: options.llm });
    console.log('');
    
    // Step 3: Generate test files
    console.log(chalk.blue('🧪 Step 3: Generating test files...'));
    await genCommand(specPath, { out: './generated-tests', framework: 'jest', llm: options.llm });
    console.log('');
    
    // Step 4: Start mock server
    console.log(chalk.blue('🎭 Step 4: Starting mock server...'));
    mockCommand(specPath, { 
      port: options.port, 
      seed: '42', 
      host: 'localhost' 
    });
    
    // Wait a bit for mock server to start
    await new Promise(resolve => setTimeout(resolve, 3000));
    console.log('');
    
    // Step 5: Run tests
    console.log(chalk.blue('🏃 Step 5: Running tests...'));
    const baseURL = options.live || `http://localhost:${options.port}`;
    await runCommand({ 
      baseURL, 
      report: 'junit', 
      coverage: true, 
      timeout: '30000' 
    });
    console.log('');
    
    console.log(chalk.green('🎉 Complete workflow finished successfully!'));
    console.log(chalk.blue('📊 Check the following for results:'));
    console.log(chalk.gray('   - Test plan: ./test-plan.json'));
    console.log(chalk.gray('   - Generated tests: ./generated-tests/'));
    console.log(chalk.gray('   - Test reports: ./generated-tests/junit.xml'));
    console.log(chalk.gray('   - Coverage report: ./generated-tests/coverage/'));
    
    if (options.live) {
      console.log(chalk.yellow('\n💡 Tests were run against the live API. Consider running against the mock server for isolated testing.'));
    }
    
  } catch (error) {
    console.error(chalk.red('❌ Workflow failed:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
