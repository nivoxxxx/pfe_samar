#!/usr/bin/env node

/**
 * Seed Admin User Script
 * Creates the first admin user in the database
 * 
 * Usage:
 *   node scripts/seed-admin.js [email] [password] [name]
 * 
 * Examples:
 *   node scripts/seed-admin.js
 *   node scripts/seed-admin.js admin@samar.com SecurePass123 "Admin User"
 * 
 * Environment Variables:
 *   MONGO_URI - MongoDB connection string
 *   USE_INMEM_MONGO - Use in-memory MongoDB (true/false)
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

// Default admin credentials (can be overridden via CLI args)
const DEFAULT_EMAIL = 'admin@samar.com';
const DEFAULT_PASSWORD = 'Admin@123';
const DEFAULT_NAME = 'System Administrator';

// Parse CLI arguments
const email = process.argv[2] || DEFAULT_EMAIL;
const password = process.argv[3] || DEFAULT_PASSWORD;
const name = process.argv[4] || DEFAULT_NAME;

/**
 * Hash password using bcrypt
 */
async function hashPassword(plainPassword) {
  const saltRounds = 10;
  return await bcrypt.hash(plainPassword, saltRounds);
}

/**
 * Create admin user document
 */
async function createAdminUser(email, password, name) {
  const passwordHash = await hashPassword(password);
  
  return {
    email: email.toLowerCase().trim(),
    passwordHash,
    name: name.trim(),
    roles: ['admin', 'pre-sales', 'sales', 'vm-manager'],
    status: 'active',
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'system',
    metadata: {
      lastLogin: null,
      loginCount: 0,
      failedLoginAttempts: 0,
      lastPasswordChange: new Date(),
      passwordExpiresAt: null, // null means never expires
    },
    permissions: {
      canManageUsers: true,
      canManageRoles: true,
      canManageLeads: true,
      canManageVMs: true,
      canViewAnalytics: true,
      canManageSettings: true,
    },
    profile: {
      phone: null,
      department: 'Administration',
      jobTitle: 'System Administrator',
      timezone: 'UTC',
      language: 'en',
    },
  };
}

/**
 * Create indexes for users collection
 */
async function createIndexes(db) {
  const collection = db.collection(COLLECTION_NAME);
  
  try {
    // Create unique index on email
    await collection.createIndex({ email: 1 }, { unique: true });
    console.log('✅ Created unique index on email');
    
    // Create index on roles for efficient role-based queries
    await collection.createIndex({ roles: 1 });
    console.log('✅ Created index on roles');
    
    // Create index on status for filtering active users
    await collection.createIndex({ status: 1 });
    console.log('✅ Created index on status');
    
    // Create compound index for common queries
    await collection.createIndex({ email: 1, status: 1 });
    console.log('✅ Created compound index on email and status');
  } catch (error) {
    if (error.code === 85 || error.code === 11000) {
      console.log('ℹ️  Indexes already exist, skipping...');
    } else {
      throw error;
    }
  }
}

/**
 * Seed the admin user
 */
async function seedAdmin() {
  let client = null;
  let memoryServer = null;
  
  try {
    console.log('\n🌱 Starting admin user seeding...\n');
    
    // Connect to MongoDB
    if (USE_INMEM_MONGO) {
      console.log('📦 Using in-memory MongoDB');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      client = new MongoClient(uri);
      console.log('⚠️  Warning: Using in-memory database. Data will be lost when server stops!');
    } else {
      console.log('🔌 Connecting to MongoDB...');
      console.log('   URI:', MONGO_URI.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@')); // Hide password in logs
      client = new MongoClient(MONGO_URI);
    }
    
    await client.connect();
    console.log('✅ Connected to MongoDB\n');
    
    const db = client.db(DB_NAME);
    const collection = db.collection(COLLECTION_NAME);
    
    // Create indexes
    console.log('📑 Creating indexes...');
    await createIndexes(db);
    console.log('');
    
    // Check if admin already exists
    const existingAdmin = await collection.findOne({ email: email.toLowerCase() });
    
    if (existingAdmin) {
      console.log('⚠️  Admin user already exists!');
      console.log('   Email:', existingAdmin.email);
      console.log('   Name:', existingAdmin.name);
      console.log('   Roles:', existingAdmin.roles.join(', '));
      console.log('   Created:', existingAdmin.createdAt.toISOString());
      console.log('\n💡 To update the admin, delete the existing user first or use a different email.\n');
      
      // Ask if user wants to update password
      console.log('ℹ️  Run this script with a different email to create another admin user.\n');
      return;
    }
    
    // Create admin user
    console.log('👤 Creating admin user...');
    const adminUser = await createAdminUser(email, password, name);
    
    const result = await collection.insertOne(adminUser);
    
    if (result.acknowledged) {
      console.log('✅ Admin user created successfully!\n');
      console.log('📋 Admin Details:');
      console.log('   ─────────────────────────────────────');
      console.log('   ID:', result.insertedId.toString());
      console.log('   Email:', adminUser.email);
      console.log('   Name:', adminUser.name);
      console.log('   Password:', password);
      console.log('   Roles:', adminUser.roles.join(', '));
      console.log('   Status:', adminUser.status);
      console.log('   Created:', adminUser.createdAt.toISOString());
      console.log('   ─────────────────────────────────────\n');
      
      console.log('🔐 Important:');
      console.log('   1. Save these credentials securely');
      console.log('   2. Change the password after first login');
      console.log('   3. Delete this output from terminal history\n');
      
      console.log('🚀 Next Steps:');
      console.log('   1. Start the services: npm run start:all');
      console.log('   2. Login at: http://localhost:5173');
      console.log('   3. Use the credentials above\n');
      
      // Update auth service to use database instead of env hash
      console.log('⚙️  Configuration Note:');
      console.log('   The auth-service currently uses SAMPLE_USER_HASH from .env');
      console.log('   You need to update auth-service to query the users collection');
      console.log('   See: backend/services/auth-service/src/services/password.js\n');
    } else {
      console.error('❌ Failed to create admin user');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('\n❌ Error seeding admin user:');
    console.error('   ', error.message);
    
    if (error.code === 11000) {
      console.error('\n💡 This email already exists in the database.');
      console.error('   Use a different email or delete the existing user first.\n');
    } else if (error.name === 'MongoServerError') {
      console.error('\n💡 MongoDB connection error. Make sure:');
      console.error('   1. MongoDB is running');
      console.error('   2. MONGO_URI in .env is correct');
      console.error('   3. Network connectivity is available\n');
    } else {
      console.error('\n💡 Stack trace:');
      console.error(error.stack);
    }
    
    process.exit(1);
  } finally {
    // Cleanup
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

// Validate email format
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

// Validate inputs
if (!validateEmail(email)) {
  console.error('❌ Invalid email format');
  console.error('Usage: node scripts/seed-admin.js [email] [password] [name]');
  process.exit(1);
}

if (password.length < 8) {
  console.error('❌ Password must be at least 8 characters long');
  process.exit(1);
}

// Run the seed script
seedAdmin().catch((error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

