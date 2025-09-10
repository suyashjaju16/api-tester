import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { existsSync, readFileSync, rmSync, mkdirSync } from 'fs';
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

    // Clear existing test plan to ensure fresh generation
    const projectRoot = join(process.cwd(), '..', '..');
    const testDir = join(projectRoot, 'generated-tests');
    
    if (existsSync(testDir)) {
      console.log('Clearing existing test plan...');
      rmSync(testDir, { recursive: true, force: true });
    }
    
    // Recreate the directory
    mkdirSync(testDir, { recursive: true });

    // Use the CLI to generate the plan
    return new Promise((resolve) => {
      const cliPath = join(process.cwd(), '..', 'cli', 'dist', 'index.js');
      const child = spawn('node', [cliPath, 'plan', fullPath, '--out', testDir], {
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
          resolve(NextResponse.json({ 
            success: true, 
            message: 'Test plan generated successfully',
            output: output
          }));
        } else {
          resolve(NextResponse.json({ 
            success: false, 
            error: `Failed to generate plan: ${errorOutput}` 
          }, { status: 500 }));
        }
      });
    });

  } catch (error) {
    console.error('Generate plan error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to generate test plan' 
    }, { status: 500 });
  }
}
