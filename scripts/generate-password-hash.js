#!/usr/bin/env node

/**
 * Helper script to generate bcrypt password hash
 * Usage: node scripts/generate-password-hash.js [password]
 * 
 * Note: Requires bcrypt to be installed in auth-service
 * Run from auth-service directory: cd backend/services/auth-service && node ../../../scripts/generate-password-hash.js
 */

// Use require for CommonJS compatibility
const bcrypt = require('bcrypt');

const password = process.argv[2] || 'password123';
const saltRounds = 10;

bcrypt.hash(password, saltRounds).then((hash) => {
  console.log('\nPassword hash generated:');
  console.log('Password:', password);
  console.log('Hash:', hash);
  console.log('\nAdd this to your .env file:');
  console.log(`SAMPLE_USER_HASH=${hash}\n`);
}).catch((error) => {
  console.error('Error generating hash:', error);
  console.error('\nMake sure bcrypt is installed:');
  console.error('  cd backend/services/auth-service');
  console.error('  npm install\n');
  process.exit(1);
});

