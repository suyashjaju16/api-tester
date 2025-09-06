import chalk from 'chalk';
import ora from 'ora';
import { spawn } from 'child_process';
import { resolve } from 'path';
import { existsSync } from 'fs-extra';

export async function runCommand(options: { baseURL: string; report: string; coverage: boolean; timeout: string }) {
  const spinner = ora('Running tests...').start();
  
  try {
    // Check if generated tests exist
    const testDir = resolve('./generated-tests');
    if (!existsSync(testDir)) {
      spinner.stop();
      console.error(chalk.red('❌ No generated tests found. Run "api-tester gen" first.'));
      process.exit(1);
    }
    
    // Set environment variables for tests
    const env = {
      ...process.env,
      BASE_URL: options.baseURL,
      TEST_TIMEOUT: options.timeout,
    };
    
    spinner.stop();
    console.log(chalk.green('🧪 Running API tests...'));
    console.log(chalk.blue(`🌐 Base URL: ${options.baseURL}`));
    console.log(chalk.blue(`⏱️  Timeout: ${options.timeout}ms`));
    console.log(chalk.blue(`📊 Coverage: ${options.coverage ? 'enabled' : 'disabled'}`));
    console.log(chalk.blue(`📄 Report: ${options.report}`));
    
    // Change to test directory and run tests
    const testProcess = spawn('npm', ['test'], {
      stdio: 'inherit',
      cwd: testDir,
      env,
    });
    
    testProcess.on('error', (error) => {
      console.error(chalk.red('❌ Failed to run tests:'));
      console.error(chalk.red(error.message));
      process.exit(1);
    });
    
    testProcess.on('exit', (code) => {
      if (code === 0) {
        console.log(chalk.green('✅ All tests passed!'));
        
        // Generate reports if requested
        if (options.report !== 'none') {
          generateReports(options.report, testDir);
        }
      } else {
        console.error(chalk.red(`❌ Tests failed with exit code ${code}`));
        process.exit(code || 1);
      }
    });
    
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to run tests:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}

function generateReports(format: string, testDir: string) {
  const spinner = ora('Generating reports...').start();
  
  try {
    let reportCommand: string[];
    let reportPath: string;
    
    switch (format) {
      case 'junit':
        reportCommand = ['npm', 'test', '--', '--reporters', 'jest-junit'];
        reportPath = resolve(testDir, 'junit.xml');
        break;
      case 'json':
        reportCommand = ['npm', 'test', '--', '--json', '--outputFile', 'test-results.json'];
        reportPath = resolve(testDir, 'test-results.json');
        break;
      case 'lcov':
        reportCommand = ['npm', 'test', '--', '--coverage', '--coverageReporters', 'lcov'];
        reportPath = resolve(testDir, 'coverage/lcov.info');
        break;
      default:
        spinner.stop();
        console.log(chalk.yellow(`⚠️  Unknown report format: ${format}`));
        return;
    }
    
    const reportProcess = spawn(reportCommand[0], reportCommand.slice(1), {
      stdio: 'pipe',
      cwd: testDir,
    });
    
    reportProcess.on('exit', (code) => {
      spinner.stop();
      if (code === 0) {
        console.log(chalk.green(`✅ Report generated: ${reportPath}`));
      } else {
        console.log(chalk.yellow(`⚠️  Report generation failed with code ${code}`));
      }
    });
    
  } catch (error) {
    spinner.stop();
    console.log(chalk.yellow(`⚠️  Failed to generate report: ${error instanceof Error ? error.message : 'Unknown error'}`));
  }
}
