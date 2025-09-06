'use client';

import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { 
  DocumentArrowUpIcon, 
  PlayIcon, 
  CogIcon, 
  SparklesIcon,
  ServerIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

export default function Dashboard() {
  const [uploadedSpec, setUploadedSpec] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isStartingMock, setIsStartingMock] = useState(false);
  const [isRunningTests, setIsRunningTests] = useState(false);
  const [mockServerUrl, setMockServerUrl] = useState<string>('');
  const [testResults, setTestResults] = useState<any>(null);
  const [structuredTestResults, setStructuredTestResults] = useState<any>(null);

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.success) {
        const content = await file.text();
        const spec = JSON.parse(content);
        setUploadedSpec({ 
          name: file.name, 
          content: spec,
          path: result.filePath 
        });
      }
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGeneratePlan = async () => {
    if (!uploadedSpec?.path) return;
    
    setIsGeneratingPlan(true);
    try {
      // First generate plan
      const planResponse = await fetch('/api/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ specPath: uploadedSpec.path }),
      });
      
      const planResult = await planResponse.json();
      
      if (planResult.success) {
        // Then generate tests
        const testsResponse = await fetch('/api/generate-tests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ specPath: uploadedSpec.path }),
        });
        
        const testsResult = await testsResponse.json();
        
        if (testsResult.success) {
          alert('✅ Test plan and test files generated successfully!');
        } else {
          alert('❌ Failed to generate test files');
        }
      } else {
        alert('❌ Failed to generate test plan');
      }
    } catch (error) {
      console.error('Error generating plan:', error);
      alert('❌ Error generating test plan');
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleStartMock = async () => {
    if (!uploadedSpec?.path) return;
    
    setIsStartingMock(true);
    try {
      const response = await fetch('/api/start-mock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          specPath: uploadedSpec.path,
          port: 4010,
          host: 'localhost',
          seed: 42
        }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        setMockServerUrl('http://localhost:4010');
        alert('✅ Mock server started successfully at http://localhost:4010');
      } else {
        alert('❌ Failed to start mock server');
      }
    } catch (error) {
      console.error('Error starting mock server:', error);
      alert('❌ Error starting mock server');
    } finally {
      setIsStartingMock(false);
    }
  };

  const handleRunTests = async () => {
    setIsRunningTests(true);
    try {
      const response = await fetch('/api/run-tests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          baseURL: mockServerUrl || 'http://localhost:4010',
          report: 'junit',
          coverage: true
        }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        setTestResults(result.output);
        setStructuredTestResults(result.testResults);
        alert('✅ Tests completed! Check the results below.');
      } else {
        alert('❌ Tests failed: ' + result.error);
      }
    } catch (error) {
      console.error('Error running tests:', error);
      alert('❌ Error running tests');
    } finally {
      setIsRunningTests(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/json': ['.json'],
      'application/yaml': ['.yaml', '.yml'],
    },
    multiple: false,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl shadow-lg">
                <SparklesIcon className="h-12 w-12 text-white" />
              </div>
            </div>``
            <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900 bg-clip-text text-transparent mb-4">
              LLM-Powered API Tester
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
              Intelligently test your APIs with AI-generated test suites, realistic mock servers, and comprehensive coverage reports.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* Upload Section */}
        <div className="bg-white/80 backdrop-blur-sm shadow-xl rounded-3xl p-8 mb-8 border border-white/20">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Upload OpenAPI Specification
            </h2>
            <p className="text-gray-600">
              Get started by uploading your OpenAPI 3.x specification
            </p>
          </div>
          
          <div
            {...getRootProps()}
            className={`relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all duration-300 transform hover:scale-[1.02] ${
              isDragActive
                ? 'border-blue-500 bg-blue-50/50 shadow-lg'
                : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50/30'
            }`}
          >
            <input {...getInputProps()} />
            <div className="space-y-4">
              <div className="mx-auto w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center shadow-lg">
                <DocumentArrowUpIcon className="h-10 w-10 text-white" />
              </div>
              <div>
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  {isDragActive
                    ? 'Drop your file here...'
                    : 'Drag & drop your OpenAPI spec here'}
                </p>
                <p className="text-gray-500 mb-4">
                  or click to browse files
                </p>
                <div className="inline-flex items-center px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-600">
                  <span className="mr-2">📄</span>
                  Supports JSON and YAML formats
                </div>
              </div>
            </div>
          </div>

          {isProcessing && (
            <div className="mt-6 text-center">
              <div className="inline-flex items-center px-6 py-3 bg-blue-50 rounded-full">
                <ArrowPathIcon className="animate-spin h-5 w-5 text-blue-600 mr-3" />
                <span className="text-blue-700 font-medium">Processing specification...</span>
              </div>
            </div>
          )}

          {uploadedSpec && (
            <div className="mt-6 p-6 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-2xl">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircleIcon className="h-8 w-8 text-green-500" />
                </div>
                <div className="ml-4 flex-1">
                  <h3 className="text-lg font-semibold text-green-800">
                    Specification uploaded successfully
                  </h3>
                  <p className="text-green-700">
                    {uploadedSpec.name} - {uploadedSpec.content.info?.title || 'Untitled API'}
                  </p>
                  {uploadedSpec.content.info?.version && (
                    <p className="text-sm text-green-600 mt-1">
                      Version: {uploadedSpec.content.info.version}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Cards */}
        {uploadedSpec && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div className="group bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-lg mb-6 group-hover:scale-110 transition-transform duration-300">
                  <CogIcon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Generate Tests</h3>
                <p className="text-gray-600 mb-6">
                  Create comprehensive test suites from your API specification using AI
                </p>
                <button 
                  onClick={handleGeneratePlan}
                  disabled={isGeneratingPlan}
                  className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isGeneratingPlan ? (
                    <div className="flex items-center justify-center">
                      <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />
                      Generating...
                    </div>
                  ) : (
                    'Generate Tests'
                  )}
                </button>
              </div>
            </div>

            <div className="group bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-lg mb-6 group-hover:scale-110 transition-transform duration-300">
                  <ServerIcon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Start Mock Server</h3>
                <p className="text-gray-600 mb-6">
                  Launch a mock server with realistic fake data for testing
                </p>
                <button 
                  onClick={handleStartMock}
                  disabled={isStartingMock}
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white font-semibold rounded-xl hover:from-green-700 hover:to-teal-700 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isStartingMock ? (
                    <div className="flex items-center justify-center">
                      <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />
                      Starting...
                    </div>
                  ) : (
                    'Start Mock Server'
                  )}
                </button>
                {mockServerUrl && (
                  <div className="mt-4 p-3 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-700">
                      🟢 Running at: <code className="bg-green-100 px-2 py-1 rounded">{mockServerUrl}</code>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="group bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg mb-6 group-hover:scale-110 transition-transform duration-300">
                  <ChartBarIcon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Run Tests</h3>
                <p className="text-gray-600 mb-6">
                  Execute tests against your API or mock server with detailed reports
                </p>
                <button 
                  onClick={handleRunTests}
                  disabled={isRunningTests}
                  className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isRunningTests ? (
                    <div className="flex items-center justify-center">
                      <ArrowPathIcon className="animate-spin h-5 w-5 mr-2" />
                      Running...
                    </div>
                  ) : (
                    'Run Test Suite'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Test Results */}
        {structuredTestResults && (
          <div className="bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-8 mb-8 border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Test Results</h3>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-gray-600">
                    {structuredTestResults.summary.passed} passed
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-sm text-gray-600">
                    {structuredTestResults.summary.failed} failed
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  {structuredTestResults.summary.total} total
                </div>
              </div>
            </div>

            {/* Coverage Summary */}
            {structuredTestResults.coverage && (
              <div className="mb-6 p-4 bg-blue-50 rounded-xl">
                <h4 className="text-lg font-semibold text-blue-900 mb-3">Coverage Summary</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{structuredTestResults.coverage.statements}%</div>
                    <div className="text-sm text-blue-700">Statements</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{structuredTestResults.coverage.branches}%</div>
                    <div className="text-sm text-blue-700">Branches</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{structuredTestResults.coverage.functions}%</div>
                    <div className="text-sm text-blue-700">Functions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{structuredTestResults.coverage.lines}%</div>
                    <div className="text-sm text-blue-700">Lines</div>
                  </div>
                </div>
              </div>
            )}

            {/* Test Suites */}
            <div className="space-y-6">
              {structuredTestResults.suites.map((suite: any, suiteIndex: number) => (
                <div key={suiteIndex} className="border border-gray-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-gray-900">{suite.name}</h4>
                    <div className="flex items-center space-x-2">
                      <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                        {suite.testType}
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {suite.tests.map((test: any, testIndex: number) => (
                      <div key={testIndex} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`w-4 h-4 rounded-full flex items-center justify-center ${
                              test.status === 'passed' ? 'bg-green-500' : 'bg-red-500'
                            }`}>
                              {test.status === 'passed' ? (
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                              )}
                            </div>
                            <div>
                              <span className="text-gray-900 font-medium">{test.name}</span>
                              {test.description && (
                                <p className="text-sm text-gray-600 mt-1">{test.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            {test.duration && (
                              <span className="text-sm text-gray-500">{test.duration}ms</span>
                            )}
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              test.status === 'passed' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {test.status}
                            </span>
                          </div>
                        </div>
                        
                        {/* Test Details */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 pt-3 border-t border-gray-200">
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Method</span>
                              <span className={`px-2 py-1 rounded text-xs font-mono ${
                                test.method === 'GET' ? 'bg-blue-100 text-blue-800' :
                                test.method === 'POST' ? 'bg-green-100 text-green-800' :
                                test.method === 'PUT' ? 'bg-yellow-100 text-yellow-800' :
                                test.method === 'DELETE' ? 'bg-red-100 text-red-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {test.method}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Endpoint</span>
                              <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                                {test.endpoint}
                              </span>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Expected</span>
                              <span className={`px-2 py-1 rounded text-xs font-mono ${
                                test.expectedStatus === 200 ? 'bg-green-100 text-green-800' :
                                test.expectedStatus === 400 ? 'bg-red-100 text-red-800' :
                                test.expectedStatus === 401 ? 'bg-orange-100 text-orange-800' :
                                test.expectedStatus === 403 ? 'bg-purple-100 text-purple-800' :
                                test.expectedStatus === 404 ? 'bg-gray-100 text-gray-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {test.expectedStatus}
                              </span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Type</span>
                              <span className="text-xs px-2 py-1 rounded bg-purple-100 text-purple-800">
                                {test.testType}
                              </span>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            {test.parameterValues && (
                              <div>
                                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Parameters</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {Object.entries(test.parameterValues).map(([key, value]) => (
                                    <span key={key} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                      {key}: {value}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                            {test.requestBody && (
                              <div>
                                <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Request Body</span>
                                <div className="text-xs font-mono bg-gray-100 p-2 rounded max-h-20 overflow-y-auto">
                                  <pre>{JSON.stringify(test.requestBody, null, 2)}</pre>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {test.error && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Error</span>
                            <div className="text-xs text-red-600 mt-1 font-mono bg-red-50 p-2 rounded">
                              {test.error}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Raw Output Toggle */}
            <details className="mt-6">
              <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">
                View Raw Test Output
              </summary>
              <div className="mt-3 bg-gray-900 rounded-xl p-6 overflow-x-auto">
              <pre className="text-green-400 text-sm font-mono whitespace-pre-wrap">
                {testResults}
              </pre>
            </div>
            </details>
          </div>
        )}

        {/* Recent Activity */}
        <div className="bg-white/80 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20">
          <div className="flex items-center mb-6">
            <ClockIcon className="h-6 w-6 text-gray-600 mr-3" />
            <h2 className="text-2xl font-bold text-gray-900">Recent Activity</h2>
          </div>
          <div className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <ClockIcon className="h-12 w-12 text-gray-400" />
            </div>
            <p className="text-lg text-gray-500 mb-2">No recent activity</p>
            <p className="text-gray-400">
              Upload a specification to get started with API testing
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
