import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { existsSync } from 'fs';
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

    // Use the CLI to generate tests
    return new Promise((resolve) => {
      const cliPath = join(process.cwd(), '..', 'cli', 'dist', 'index.js');
      const child = spawn('node', [cliPath, 'gen', fullPath], {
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
            message: 'Tests generated successfully',
            output: output
          }));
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
