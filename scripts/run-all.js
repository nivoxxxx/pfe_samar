#!/usr/bin/env node

/**
 * Run all services as child processes
 * Cross-platform Node.js script
 */

import { spawn } from 'child_process';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const pidsFile = join(rootDir, '.pids');

const services = [
  {
    name: 'api-gateway',
    cwd: join(rootDir, 'backend', 'services', 'api-gateway'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5000,
  },
  {
    name: 'auth-service',
    cwd: join(rootDir, 'backend', 'services', 'auth-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5001,
  },
  {
    name: 'user-service',
    cwd: join(rootDir, 'backend', 'services', 'user-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5002,
  },
  {
    name: 'leads-service',
    cwd: join(rootDir, 'backend', 'services', 'leads-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5003,
  },
  {
    name: 'vm-service',
    cwd: join(rootDir, 'backend', 'services', 'vm-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5004,
  },
  {
    name: 'customer-service',
    cwd: join(rootDir, 'backend', 'services', 'customer-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5005,
  },
  {
    name: 'ai-service',
    cwd: join(rootDir, 'backend', 'services', 'ai-service'),
    command: 'npm',
    args: ['run', 'start'],
    port: 5006,
  },
  {
    name: 'frontend',
    cwd: join(rootDir, 'frontend'),
    command: 'npm',
    args: ['run', 'dev'],
    port: 5173,
  },
];

const processes = [];
const pids = [];

function startService(service) {
  return new Promise((resolve, reject) => {
    console.log(`\n🚀 Starting ${service.name}...`);

    const proc = spawn(service.command, service.args, {
      cwd: service.cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        NODE_ENV: process.env.NODE_ENV || 'development',
      },
    });

    proc.on('error', (error) => {
      console.error(`❌ Failed to start ${service.name}:`, error.message);
      reject(error);
    });

    proc.on('spawn', () => {
      console.log(`✅ ${service.name} started (PID: ${proc.pid})`);
      processes.push({ name: service.name, process: proc, pid: proc.pid });
      pids.push(proc.pid);
      resolve();
    });
  });
}

async function startAll() {
  console.log('📦 Starting all services...\n');

  try {
    // Start services sequentially with small delay
    for (const service of services) {
      await startService(service);
      // Small delay between starts
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    // Write PIDs to file
    writeFileSync(pidsFile, JSON.stringify(pids, null, 2));
    console.log(`\n📝 PIDs written to ${pidsFile}`);

    console.log('\n✨ All services started!');
    console.log('\n📍 Service URLs:');
    console.log(`   API Gateway: http://localhost:${services[0].port}`);
    const frontendIndex = services.findIndex(s => s.name === 'frontend');
    console.log(`   Frontend:    http://localhost:${services[frontendIndex].port}`);
    console.log('\n💡 Press Ctrl+C to stop all services\n');

    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n\n🛑 Stopping all services...');
      processes.forEach(({ name, process: proc }) => {
        console.log(`   Stopping ${name}...`);
        proc.kill('SIGTERM');
      });
      setTimeout(() => {
        processes.forEach(({ process: proc }) => {
          if (!proc.killed) {
            proc.kill('SIGKILL');
          }
        });
        process.exit(0);
      }, 5000);
    });
  } catch (error) {
    console.error('❌ Failed to start services:', error);
    process.exit(1);
  }
}

startAll();

