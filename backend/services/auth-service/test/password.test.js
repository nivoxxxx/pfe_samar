import { test } from 'node:test';
import assert from 'node:assert';
import bcrypt from 'bcrypt';
import { verifyPassword } from '../src/services/password.js';

test('verifyPassword returns true for correct password', async () => {
  // Create a test hash for "testpassword"
  const testHash = await bcrypt.hash('testpassword', 10);
  process.env.SAMPLE_USER_HASH = testHash;

  const result = await verifyPassword('test@example.com', 'testpassword');
  assert.strictEqual(result, true);
});

test('verifyPassword returns false for incorrect password', async () => {
  const testHash = await bcrypt.hash('testpassword', 10);
  process.env.SAMPLE_USER_HASH = testHash;

  const result = await verifyPassword('test@example.com', 'wrongpassword');
  assert.strictEqual(result, false);
});

