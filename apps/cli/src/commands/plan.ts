import chalk from 'chalk';
import ora from 'ora';
import { resolve } from 'path';
import { writeFileSync, ensureDirSync } from 'fs-extra';
import { OpenAPIParser } from '@api-tester/openapi-core';
import { OpenAIAdapter, FallbackTestGenerator, type LLMConfig } from '@api-tester/testgen';
import { config } from 'dotenv';

export async function planCommand(specPath: string, options: { out: string; llm: boolean }) {
  config(); // Load environment variables
  
  const spinner = ora('Generating test plan...').start();
  
  try {
    const parser = new OpenAPIParser();
    await parser.parseSpec(resolve(specPath));
    const normalizedSpec = parser.normalizeSpec();
    
    let testPlan;
    
    if (options.llm && process.env.OPENAI_API_KEY) {
      spinner.text = 'Generating test plan with LLM...';
      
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
      spinner.text = 'Generating test plan with fallback generator...';
      const fallbackGenerator = new FallbackTestGenerator();
      testPlan = fallbackGenerator.generateTestPlan(normalizedSpec);
    }
    
    // Ensure output directory exists
    ensureDirSync(resolve(options.out));
    
    // Write test plan to file
    const outputPath = resolve(options.out, 'test-plan.json');
    writeFileSync(outputPath, JSON.stringify(testPlan, null, 2));
    
    spinner.stop();
    
    console.log(chalk.green('✅ Test plan generated successfully!'));
    console.log(chalk.blue(`📋 Total tests: ${testPlan.summary.totalTests}`));
    console.log(chalk.blue(`📊 Test types:`));
    Object.entries(testPlan.summary.byType).forEach(([type, count]) => {
      console.log(chalk.gray(`   - ${type}: ${count}`));
    });
    console.log(chalk.blue(`🎯 Priorities:`));
    Object.entries(testPlan.summary.byPriority).forEach(([priority, count]) => {
      console.log(chalk.gray(`   - ${priority}: ${count}`));
    });
    console.log(chalk.blue(`📁 Output: ${outputPath}`));
    
    if (!options.llm || !process.env.OPENAI_API_KEY) {
      console.log(chalk.yellow('💡 Tip: Set OPENAI_API_KEY environment variable to use LLM-powered test generation'));
    }
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to generate test plan:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
