#!/usr/bin/env node

/**
 * List Users Script
 * Displays all users in the database
 * 
 * Usage:
 *   node scripts/list-users.js [--role=admin] [--status=active]
 * 
 * Examples:
 *   node scripts/list-users.js
 *   node scripts/list-users.js --role=admin
 *   node scripts/list-users.js --status=active
 *   node scripts/list-users.js --role=admin --status=active
 */

import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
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
const args = process.argv.slice(2);
const filters = {};

args.forEach((arg) => {
  if (arg.startsWith('--role=')) {
    filters.roles = arg.split('=')[1];
  } else if (arg.startsWith('--status=')) {
    filters.status = arg.split('=')[1];
  }
});

/**
 * Format date for display
 */
function formatDate(date) {
  if (!date) return 'N/A';
  return new Date(date).toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * List users
 */
async function listUsers() {
  let client = null;
  let memoryServer = null;
  
  try {
    console.log('\n👥 Listing Users...\n');
    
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
    
    // Build query
    const query = {};
    if (filters.roles) {
      query.roles = filters.roles;
    }
    if (filters.status) {
      query.status = filters.status;
    }
    
    // Fetch users
    const users = await collection.find(query).sort({ createdAt: -1 }).toArray();
    
    if (users.length === 0) {
      console.log('📭 No users found');
      if (Object.keys(filters).length > 0) {
        console.log('   Filters:', JSON.stringify(filters));
      }
      console.log('\n💡 Run "npm run seed:admin" to create the first admin user\n');
      return;
    }
    
    console.log(`📊 Found ${users.length} user(s)`);
    if (Object.keys(filters).length > 0) {
      console.log('   Filters:', JSON.stringify(filters));
    }
    console.log('\n' + '═'.repeat(100) + '\n');
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.name}`);
      console.log('   ─'.repeat(50));
      console.log('   ID:           ', user._id.toString());
      console.log('   Email:        ', user.email);
      console.log('   Status:       ', user.status || 'N/A');
      console.log('   Roles:        ', user.roles?.join(', ') || 'N/A');
      console.log('   Email Verified:', user.emailVerified ? '✓' : '✗');
      console.log('   Created:      ', formatDate(user.createdAt));
      console.log('   Created By:   ', user.createdBy || 'N/A');
      console.log('   Last Login:   ', formatDate(user.metadata?.lastLogin));
      console.log('   Login Count:  ', user.metadata?.loginCount || 0);
      console.log('   Failed Logins:', user.metadata?.failedLoginAttempts || 0);
      console.log('   Department:   ', user.profile?.department || 'N/A');
      console.log('   Job Title:    ', user.profile?.jobTitle || 'N/A');
      
      if (user.permissions) {
        const perms = [];
        if (user.permissions.canManageUsers) perms.push('Manage Users');
        if (user.permissions.canManageRoles) perms.push('Manage Roles');
        if (user.permissions.canManageLeads) perms.push('Manage Leads');
        if (user.permissions.canManageVMs) perms.push('Manage VMs');
        if (user.permissions.canViewAnalytics) perms.push('View Analytics');
        if (user.permissions.canManageSettings) perms.push('Manage Settings');
        
        if (perms.length > 0) {
          console.log('   Permissions:  ', perms.join(', '));
        }
      }
      
      console.log('');
    });
    
    console.log('═'.repeat(100) + '\n');
    
    // Summary statistics
    const stats = {
      total: users.length,
      active: users.filter(u => u.status === 'active').length,
      inactive: users.filter(u => u.status === 'inactive').length,
      suspended: users.filter(u => u.status === 'suspended').length,
      admins: users.filter(u => u.roles?.includes('admin')).length,
    };
    
    console.log('📈 Statistics:');
    console.log('   Total:     ', stats.total);
    console.log('   Active:    ', stats.active);
    console.log('   Inactive:  ', stats.inactive);
    console.log('   Suspended: ', stats.suspended);
    console.log('   Admins:    ', stats.admins);
    console.log('');
    
  } catch (error) {
    console.error('\n❌ Error listing users:');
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
listUsers().catch((error) => {
  console.error('❌ Unhandled error:', error);
  process.exit(1);
});

