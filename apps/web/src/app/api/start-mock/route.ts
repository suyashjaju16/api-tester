import { NextRequest, NextResponse } from 'next/server';
import { join } from 'path';
import { existsSync } from 'fs';
import { spawn } from 'child_process';

// Helper function to check if port is available
async function isPortAvailable(port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const net = require('net');
    const server = net.createServer();
    
    server.listen(port, host, () => {
      server.once('close', () => {
        resolve(true);
      });
      server.close();
    });
    
    server.on('error', () => {
      resolve(false);
    });
  });
}

// Helper function to kill process on port
async function killProcessOnPort(port: number): Promise<void> {
  return new Promise((resolve) => {
    const { exec } = require('child_process');
    exec(`lsof -ti:${port}`, (error: any, stdout: string) => {
      if (stdout.trim()) {
        const pid = stdout.trim();
        exec(`kill ${pid}`, () => {
          // Wait a moment for the process to be killed
          setTimeout(resolve, 1000);
        });
      } else {
        resolve();
      }
    });
  });
}

export async function POST(request: NextRequest) {
  try {
    const { specPath, port = 4010, host = 'localhost', seed = 42 } = await request.json();
    
    if (!specPath) {
      return NextResponse.json({ success: false, error: 'No spec path provided' }, { status: 400 });
    }

    const fullPath = join(process.cwd(), 'uploads', specPath);
    
    if (!existsSync(fullPath)) {
      return NextResponse.json({ success: false, error: 'Specification file not found' }, { status: 404 });
    }

    // Check if port is available, if not, try to kill existing process
    const portAvailable = await isPortAvailable(port, host);
    if (!portAvailable) {
      console.log(`Port ${port} is in use, attempting to free it...`);
      await killProcessOnPort(port);
      
      // Check again after killing
      const stillInUse = !(await isPortAvailable(port, host));
      if (stillInUse) {
        return NextResponse.json({ 
          success: false, 
          error: `Port ${port} is still in use. Please try a different port or manually stop the process using that port.` 
        }, { status: 409 });
      }
    }

    // Use the CLI to start mock server
    return new Promise((resolve) => {
      const cliPath = join(process.cwd(), '..', 'cli', 'dist', 'index.js');
      const child = spawn('node', [cliPath, 'mock', fullPath, '--port', port.toString(), '--host', host, '--seed', seed.toString()], {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
        detached: true // Run in background
      });

      let output = '';
      let errorOutput = '';

      child.stdout.on('data', (data) => {
        output += data.toString();
      });

      child.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      // Give the server a moment to start
      setTimeout(() => {
        // Check if server is responding
        const http = require('http');
        const req = http.get(`http://${host}:${port}/health`, (res: any) => {
          resolve(NextResponse.json({ 
            success: true, 
            message: 'Mock server started successfully',
            output: output,
            url: `http://${host}:${port}`
          }));
        });
        
        req.on('error', () => {
          resolve(NextResponse.json({ 
            success: false, 
            error: `Failed to start mock server: ${errorOutput}` 
          }, { status: 500 }));
        });
        
        req.setTimeout(5000, () => {
          req.destroy();
          resolve(NextResponse.json({ 
            success: false, 
            error: `Mock server failed to start within timeout: ${errorOutput}` 
          }, { status: 500 }));
        });
      }, 2000);

      child.on('error', (error) => {
        resolve(NextResponse.json({ 
          success: false, 
          error: `Failed to start mock server: ${error.message}` 
        }, { status: 500 }));
      });
    });

  } catch (error) {
    console.error('Start mock server error:', error);
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to start mock server' 
    }, { status: 500 });
  }
}
