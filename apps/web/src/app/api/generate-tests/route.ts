import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { existsSync, rmSync, mkdirSync } from 'fs';
import { spawn } from 'child_process';

export async function POST(request: NextRequest) {
  try {
    const { specPath } = await request.json();
    
    if (!specPath) {
      return NextResponse.json({ success: false, error: 'No spec path provided' }, { status: 400 });
    }

    const fullPath = join(process.cwd(), 'uploads', specPath);
    
    if (!existsSync(fullPath)) {
      return NextResponse.json({ success: false, error: 'Specification file not found' }, { status: 404 });
    }

    // Clear existing test files to ensure fresh generation
    const projectRoot = join(process.cwd(), '..', '..');
    const testDir = join(projectRoot, 'generated-tests');
    
    if (existsSync(testDir)) {
      console.log('Clearing existing test files...');
      rmSync(testDir, { recursive: true, force: true });
    }
    
    // Recreate the directory
    mkdirSync(testDir, { recursive: true });

    // Use the CLI to generate tests
    return new Promise((resolve) => {
      const cliPath = join(process.cwd(), '..', 'cli', 'dist', 'index.js');
      const child = spawn('node', [cliPath, 'gen', fullPath, '--out', testDir], {
        cwd: process.cwd(),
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
        if (code === 0) {
          // Install dependencies after generating tests
          console.log('Installing test dependencies...');
          const installChild = spawn('npm', ['install'], {
            cwd: testDir,
            stdio: ['pipe', 'pipe', 'pipe']
          });

          let installOutput = '';
          let installErrorOutput = '';

          installChild.stdout.on('data', (data) => {
            installOutput += data.toString();
          });

          installChild.stderr.on('data', (data) => {
            installErrorOutput += data.toString();
          });

          installChild.on('close', (installCode) => {
            if (installCode === 0) {
              resolve(NextResponse.json({ 
                success: true, 
                message: 'Tests generated and dependencies installed successfully',
                output: output + '\n' + installOutput
              }));
            } else {
              resolve(NextResponse.json({ 
                success: false, 
                error: `Failed to install dependencies: ${installErrorOutput}` 
              }, { status: 500 }));
            }
          });
        } else {
          resolve(NextResponse.json({ 
            success: false, 
            error: `Failed to generate tests: ${errorOutput}` 
          }, { status: 500 }));
        }
      });
    });

  } catch (error) {
    console.error('Generate tests error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to generate tests' 
    }, { status: 500 });
  }
}
