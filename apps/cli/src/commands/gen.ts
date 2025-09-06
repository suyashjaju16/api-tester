import chalk from 'chalk';
import ora from 'ora';
import { resolve } from 'path';
import { writeFileSync, ensureDirSync } from 'fs-extra';
import { OpenAPIParser } from '@api-tester/openapi-core';
import { OpenAIAdapter, FallbackTestGenerator, JestTestEmitter, MochaTestEmitter, type LLMConfig } from '@api-tester/testgen';
import { config } from 'dotenv';

export async function genCommand(specPath: string, options: { out: string; framework: string; llm: boolean }) {
  config(); // Load environment variables
  
  const spinner = ora('Generating test files...').start();
  
  try {
    const parser = new OpenAPIParser();
    await parser.parseSpec(resolve(specPath));
    const normalizedSpec = parser.normalizeSpec();
    
    let testPlan;
    
    if (options.llm && process.env.OPENAI_API_KEY) {
      spinner.text = 'Generating tests with LLM...';
      
      const llmConfig: LLMConfig = {
        provider: 'openai',
        model: process.env.OPENAI_MODEL || 'gpt-4',
        apiKey: process.env.OPENAI_API_KEY,
        baseURL: process.env.OPENAI_BASE_URL,
        temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.1'),
        maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4000'),
      };
      
      const llmAdapter = new OpenAIAdapter(llmConfig);
      testPlan = await llmAdapter.generateTestPlan(normalizedSpec);
    } else {
      spinner.text = 'Generating tests with fallback generator...';
      const fallbackGenerator = new FallbackTestGenerator();
      testPlan = fallbackGenerator.generateTestPlan(normalizedSpec);
    }
    
    // Ensure output directory exists
    ensureDirSync(resolve(options.out));
    
    // Choose test emitter based on framework
    const emitter = options.framework === 'mocha' ? new MochaTestEmitter() : new JestTestEmitter();
    
    // Generate test files
    const testContent = emitter.emitTestSuite(testPlan);
    const testFileName = `api-tests.${options.framework === 'mocha' ? 'js' : 'test.js'}`;
    const testFilePath = resolve(options.out, testFileName);
    
    writeFileSync(testFilePath, testContent);
    
    // Generate package.json for test dependencies
    const packageJson = {
      name: 'api-tests',
      version: '1.0.0',
      description: 'Generated API tests',
      scripts: {
        test: options.framework === 'mocha' ? 'mocha api-tests.js' : 'jest api-tests.test.js',
        'test:watch': options.framework === 'mocha' ? 'mocha --watch api-tests.js' : 'jest --watch api-tests.test.js',
      },
      devDependencies: {
        [options.framework]: options.framework === 'mocha' ? '^10.2.0' : '^29.7.0',
        supertest: '^6.3.3',
        ...(options.framework === 'mocha' ? { chai: '^4.3.7' } : {}),
      },
    };
    
    writeFileSync(resolve(options.out, 'package.json'), JSON.stringify(packageJson, null, 2));
    
    // Generate jest.config.js if using Jest
    if (options.framework === 'jest') {
      const jestConfig = {
        testEnvironment: 'node',
        testMatch: ['**/*.test.js'],
        collectCoverage: true,
        coverageDirectory: 'coverage',
        coverageReporters: ['text', 'lcov', 'html'],
        testTimeout: 30000,
      };
      
      writeFileSync(resolve(options.out, 'jest.config.js'), `module.exports = ${JSON.stringify(jestConfig, null, 2)};`);
    }
    
    spinner.stop();
    
    console.log(chalk.green('✅ Test files generated successfully!'));
    console.log(chalk.blue(`📋 Total tests: ${testPlan.summary.totalTests}`));
    console.log(chalk.blue(`🧪 Framework: ${options.framework}`));
    console.log(chalk.blue(`📁 Output directory: ${resolve(options.out)}`));
    console.log(chalk.blue(`📄 Test file: ${testFileName}`));
    
    console.log(chalk.yellow('\n📝 Next steps:'));
    console.log(chalk.gray(`   1. cd ${resolve(options.out)}`));
    console.log(chalk.gray(`   2. npm install`));
    console.log(chalk.gray(`   3. npm test`));
    
    if (!options.llm || !process.env.OPENAI_API_KEY) {
      console.log(chalk.yellow('\n💡 Tip: Set OPENAI_API_KEY environment variable to use LLM-powered test generation'));
    }
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to generate test files:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
