#!/usr/bin/env node

/**
 * Reset Admin Password Script
 * Updates the password for an existing admin user
 * 
 * Usage:
 *   node scripts/reset-admin-password.js <email> <new-password>
 * 
 * Examples:
 *   node scripts/reset-admin-password.js admin@samar.com NewSecurePass123
 */

import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, '../backend/.env') });

// Configuration
const USE_INMEM_MONGO = process.env.USE_INMEM_MONGO === 'true';
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = 'samar';
const COLLECTION_NAME = 'users';

// Parse CLI arguments
const email = process.argv[2];
const newPassword = process.argv[3];

// Validate inputs
if (!email || !newPassword) {
  console.error('❌ Missing required arguments');
  console.error('Usage: node scripts/reset-admin-password.js <email> <new-password>');
  console.error('Example: node scripts/reset-admin-password.js admin@samar.com NewPass123');
  process.exit(1);
}

if (newPassword.length < 8) {
  console.error('❌ Password must be at least 8 characters long');
  process.exit(1);
}

/**
 * Hash password using bcrypt
 */
async function hashPassword(plainPassword) {
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
}

/**
 * Reset admin password
 */
async function resetPassword() {
  let client = null;
  let memoryServer = null;
  
  try {
    console.log('\n🔐 Resetting admin password...\n');
    
    // Connect to MongoDB
    if (USE_INMEM_MONGO) {
      console.log('📦 Using in-memory MongoDB');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      client = new MongoClient(uri);
      console.log('⚠️  Warning: Using in-memory database!');
    } else {
      console.log('🔌 Connecting to MongoDB...');
      client = new MongoClient(MONGO_URI);
    }
    
    await client.connect();
    console.log('✅ Connected to MongoDB\n');
    
    const db = client.db(DB_NAME);
    const collection = db.collection(COLLECTION_NAME);
    
    // Find user
    const user = await collection.findOne({ email: email.toLowerCase() });
    
    if (!user) {
      console.error('❌ User not found:', email);
      console.error('   Make sure the email is correct\n');
      process.exit(1);
    }
    
    console.log('👤 Found user:', user.name);
    console.log('   Email:', user.email);
    console.log('   Roles:', user.roles.join(', '));
    console.log('');
    
    // Hash new password
    const passwordHash = await hashPassword(newPassword);
    
    // Update password
    const result = await collection.updateOne(
      { email: email.toLowerCase() },
      {
        $set: {
          passwordHash,
          updatedAt: new Date(),
          'metadata.lastPasswordChange': new Date(),
          'metadata.failedLoginAttempts': 0, // Reset failed attempts
        },
      }
    );
    
    if (result.modifiedCount > 0) {
      console.log('✅ Password updated successfully!\n');
      console.log('📋 New Credentials:');
      console.log('   ─────────────────────────────────────');
      console.log('   Email:', email.toLowerCase());
      console.log('   Password:', newPassword);
      console.log('   Updated:', new Date().toISOString());
      console.log('   ─────────────────────────────────────\n');
      
      console.log('🔐 Important:');
      console.log('   1. Save these credentials securely');
      console.log('   2. Delete this output from terminal history');
      console.log('   3. Failed login attempts have been reset\n');
    } else {
      console.log('ℹ️  No changes made (password might be the same)\n');
    }
    
  } catch (error) {
    console.error('\n❌ Error resetting password:');
    console.error('   ', error.message);
    
    if (error.name === 'MongoServerError') {
      console.error('\n💡 MongoDB connection error. Make sure:');
      console.error('   1. MongoDB is running');
      console.error('   2. MONGO_URI in .env is correct');
      console.error('   3. Network connectivity is available\n');
    }
    
    process.exit(1);
  } finally {
    if (client) {
      await client.close();
      console.log('🔌 Database connection closed');
    }
    if (memoryServer) {
      await memoryServer.stop();
      console.log('🛑 In-memory MongoDB stopped');
    }
  }
}

// Run the script
resetPassword().catch((error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

