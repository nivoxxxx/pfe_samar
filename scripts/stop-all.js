#!/usr/bin/env node

/**
 * Stop all services by reading PIDs from .pids file
 * Cross-platform Node.js script
 */

import { readFileSync, unlinkSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const rootDir = join(__dirname, '..');
const pidsFile = join(rootDir, '.pids');

function killProcess(pid) {
  return new Promise((resolve) => {
    const isWindows = process.platform === 'win32';
    const command = isWindows
      ? `taskkill /PID ${pid} /F /T`
      : `kill -TERM ${pid} 2>/dev/null || kill -KILL ${pid} 2>/dev/null || true`;

    exec(command, (error) => {
      if (error && !isWindows) {
        // Process might already be dead
        resolve();
      } else {
        resolve();
      }
    });
  });
}

async function stopAll() {
  console.log('🛑 Stopping all services...\n');

  if (!existsSync(pidsFile)) {
    console.log('⚠️  No .pids file found. Services may not be running.');
    return;
  }

  try {
    const pidsData = readFileSync(pidsFile, 'utf-8');
    const pids = JSON.parse(pidsData);

    if (!Array.isArray(pids) || pids.length === 0) {
      console.log('⚠️  No PIDs found in .pids file.');
      return;
    }

    console.log(`Found ${pids.length} process(es) to stop...\n`);

    // Kill all processes
    const killPromises = pids.map(async (pid) => {
      try {
        await killProcess(pid);
        console.log(`✅ Stopped process ${pid}`);
      } catch (error) {
        console.log(`⚠️  Could not stop process ${pid}: ${error.message}`);
      }
    });

    await Promise.all(killPromises);

    // Remove .pids file
    unlinkSync(pidsFile);
    console.log('\n✨ All services stopped!');
  } catch (error) {
    console.error('❌ Error stopping services:', error.message);
    process.exit(1);
  }
}

stopAll();

