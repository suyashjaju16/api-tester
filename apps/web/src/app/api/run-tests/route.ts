import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { existsSync } from 'fs';
import { spawn } from 'child_process';

interface TestCase {
  name: string;
  status: 'passed' | 'failed';
  duration?: number;
  error?: string;
  method?: string;
  endpoint?: string;
  expectedStatus?: number;
  testType?: string;
  description?: string;
  requestBody?: any;
  parameterValues?: Record<string, string>;
}

interface TestSuite {
  name: string;
  testType: string;
  tests: TestCase[];
}

interface TestResults {
  suites: TestSuite[];
  summary: {
    total: number;
    passed: number;
    failed: number;
    duration: number;
  };
  coverage?: {
    statements: number;
    branches: number;
    functions: number;
    lines: number;
  };
}

function parseTestDetails(testName: string, endpoint: string, testType: string): Partial<TestCase> {
  // Extract HTTP method from test name (e.g., "GET pets - Happy Path" -> "GET")
  const methodMatch = testName.match(/^(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)/);
  const method = methodMatch ? methodMatch[1] : 'UNKNOWN';
  
  // Extract actual endpoint with parameter values
  let actualEndpoint = endpoint;
  let parameterValues: Record<string, string> = {};
  
  // Replace path parameters with actual values and track them
  if (endpoint.includes('{petId}')) {
    actualEndpoint = endpoint.replace('{petId}', '123');
    parameterValues.petId = '123';
  }
  if (endpoint.includes('{userId}')) {
    actualEndpoint = endpoint.replace('{userId}', '456');
    parameterValues.userId = '456';
  }
  if (endpoint.includes('{orderId}')) {
    actualEndpoint = endpoint.replace('{orderId}', '789');
    parameterValues.orderId = '789';
  }
  if (endpoint.includes('{id}')) {
    actualEndpoint = endpoint.replace('{id}', '1');
    parameterValues.id = '1';
  }
  
  // Determine expected status based on test type
  let expectedStatus = 200; // Default for happy path
  if (testType === 'INVALID DATA') {
    expectedStatus = 400;
  } else if (testType === 'AUTHORIZATION') {
    expectedStatus = 401;
  } else if (testType === 'PERMISSION') {
    expectedStatus = 403;
  } else if (testType === 'NOT FOUND') {
    expectedStatus = 404;
  }
  
  // Create a more descriptive name with parameter values
  let description = testName;
  const paramInfo = Object.keys(parameterValues).length > 0 
    ? ` (with ${Object.entries(parameterValues).map(([key, value]) => `${key}=${value}`).join(', ')})`
    : '';
    
  if (testName.includes('Happy Path')) {
    description = `${method} request to ${actualEndpoint} with valid data${paramInfo}`;
  } else if (testName.includes('Invalid Data')) {
    description = `${method} request to ${actualEndpoint} with invalid/malformed data${paramInfo}`;
  } else if (testName.includes('Authorization')) {
    description = `${method} request to ${actualEndpoint} without proper authentication${paramInfo}`;
  } else if (testName.includes('Permission')) {
    description = `${method} request to ${actualEndpoint} without proper permissions${paramInfo}`;
  } else if (testName.includes('Not Found')) {
    description = `${method} request to ${actualEndpoint} with non-existent resource${paramInfo}`;
  }
  
  // Determine if this test sends a request body
  let requestBody = null;
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    if (testType === 'INVALID DATA') {
      requestBody = { invalid: 'data' };
    } else {
      requestBody = { /* valid data would be sent */ };
    }
  }
  
  return {
    method,
    endpoint: actualEndpoint,
    expectedStatus,
    testType,
    description,
    requestBody,
    parameterValues: Object.keys(parameterValues).length > 0 ? parameterValues : undefined
  };
}

function parseTestOutput(stdout: string, stderr: string): TestResults {
  const suites: TestSuite[] = [];
  const lines = (stdout + '\n' + stderr).split('\n');
  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;
  
  // Parse coverage information
  let coverage: any = null;
  const coverageMatch = stdout.match(/All files\s+\|\s+(\d+)%\s+\|\s+(\d+)%\s+\|\s+(\d+)%\s+\|\s+(\d+)%/);
  if (coverageMatch) {
    coverage = {
      statements: parseInt(coverageMatch[1]),
      branches: parseInt(coverageMatch[2]),
      functions: parseInt(coverageMatch[3]),
      lines: parseInt(coverageMatch[4])
    };
  }
  
  // Parse test results from Jest output
  let currentSuite: TestSuite | null = null;
  let currentTestType: string = '';
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Look for test suite headers (e.g., "  /pets")
    const suiteMatch = line.match(/^\s+([\/\w\{\}]+)$/);
    if (suiteMatch && !line.includes('✓') && !line.includes('✕') && !line.includes('●')) {
      if (currentSuite) {
        suites.push(currentSuite);
      }
      currentSuite = {
        name: suiteMatch[1].trim(),
        testType: '',
        tests: []
      };
      continue;
    }
    
    // Look for test type headers (e.g., "    HAPPY PATH", "    INVALID DATA")
    const testTypeMatch = line.match(/^\s+([A-Z\s]+)$/);
    if (testTypeMatch && currentSuite && line.trim() !== currentSuite.name) {
      currentTestType = testTypeMatch[1].trim();
      currentSuite.testType = currentTestType;
      continue;
    }
    
    // Parse individual test results (e.g., "      ✓ GET pets - Happy Path (16 ms)")
    const testMatch = line.match(/^\s+([✓✕])\s+(.+?)\s+\((\d+)\s+ms\)/);
    if (testMatch && currentSuite) {
      const status = testMatch[1] === '✓' ? 'passed' : 'failed';
      const testName = testMatch[2];
      const duration = parseInt(testMatch[3]);
      
      // Parse test details from the test name
      const testDetails = parseTestDetails(testName, currentSuite.name, currentTestType);
      
      currentSuite.tests.push({
        name: testName,
        status,
        duration,
        ...testDetails
      });
      
      totalTests++;
      if (status === 'passed') {
        passedTests++;
      } else {
        failedTests++;
      }
    }
    
    // Parse test failures for error messages
    const failureMatch = line.match(/●\s+(.+?)\s+\((.+?)\)/);
    if (failureMatch && currentSuite) {
      const testName = failureMatch[1];
      const test = currentSuite.tests.find(t => t.name === testName);
      if (test && test.status === 'failed') {
        // Look for the error message in the next few lines
        let errorMessage = '';
        for (let j = i + 1; j < Math.min(i + 10, lines.length); j++) {
          if (lines[j].includes('Expected:') && lines[j].includes('Received:')) {
            errorMessage = lines[j].trim();
            break;
          }
        }
        test.error = errorMessage;
      }
    }
  }
  
  // Add the last suite
  if (currentSuite) {
    suites.push(currentSuite);
  }
  
  // If we couldn't parse structured data, create a fallback structure
  if (suites.length === 0) {
    // Try to extract test summary from the output
    const summaryMatch = stdout.match(/Tests:\s+(\d+)\s+failed,\s+(\d+)\s+passed,\s+(\d+)\s+total/);
    if (summaryMatch) {
      failedTests = parseInt(summaryMatch[1]);
      passedTests = parseInt(summaryMatch[2]);
      totalTests = parseInt(summaryMatch[3]);
    }
    
    // Create a generic suite for unparsed tests
    suites.push({
      name: 'API Tests',
      testType: 'All Tests',
      tests: []
    });
  }
  
  return {
    suites,
    summary: {
      total: totalTests,
      passed: passedTests,
      failed: failedTests,
      duration: 0
    },
    coverage
  };
}

export async function POST(request: NextRequest) {
  try {
    const { baseURL = 'http://localhost:4010', report = 'junit', coverage = true } = await request.json();
    
    // Check if test files exist
    // When running from apps/web, we need to go up two levels to reach the project root
    const projectRoot = join(process.cwd(), '..', '..');
    const testDir = join(projectRoot, 'generated-tests');
    const testFile = join(testDir, 'api-tests.test.js');
    
    if (!existsSync(testFile)) {
      return NextResponse.json({ 
        success: false, 
        error: 'No test files found. Please generate tests first.' 
      }, { status: 404 });
    }

    // Use the CLI to run tests
    return new Promise((resolve) => {
      const cliPath = join(projectRoot, 'apps', 'cli', 'dist', 'index.js');
      const args = ['run', '--baseURL', baseURL];
      
      if (report) {
        args.push('--report', report);
      }
      
      if (coverage) {
        args.push('--coverage');
      }

      const child = spawn('node', [cliPath, ...args], {
        cwd: projectRoot, // Run from project root
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let output = '';
      let errorOutput = '';

      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      child.on('close', (code) => {
        // Parse the test output to extract structured information
        const testResults = parseTestOutput(output, errorOutput);
        
        // Return success regardless of test results, as test failures are expected
        // when the mock server returns different responses than expected
        resolve(NextResponse.json({ 
          success: true, 
          message: code === 0 ? 'All tests passed!' : 'Tests completed with some failures (this is normal)',
          output: output,
          exitCode: code,
          testResults: testResults
        }));
      });
    });

  } catch (error) {
    console.error('Run tests error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to run tests' 
    }, { status: 500 });
  }
}
