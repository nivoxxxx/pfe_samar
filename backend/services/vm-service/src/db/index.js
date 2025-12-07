import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createLogger, env } from '../../../libs/common/index.js';

const logger = createLogger('vm-service:db');
let client = null;
let db = null;
let memoryServer = null;

/**
 * Initialize database connection
 */
export async function initDatabase() {
  try {
    if (env.USE_INMEM_MONGO) {
      logger.info('Using in-memory MongoDB');
      memoryServer = await MongoMemoryServer.create();
      const uri = memoryServer.getUri();
      client = new MongoClient(uri);
    } else {
      logger.info('Connecting to MongoDB', { uri: env.MONGO_URI });
      client = new MongoClient(env.MONGO_URI);
    }

    await client.connect();
    db = client.db('samar');
    logger.info('Database connected successfully');

    // Create indexes
    try {
      await db.collection('vms').createIndex({ name: 1 }, { unique: true });
      logger.info('Created unique index on vms.name');
    } catch (indexError) {
      // Index might already exist, which is fine
      if (indexError.code === 85) {
        logger.info('Index on vms.name already exists');
      } else {
        logger.warn('Failed to create index on vms.name', { error: indexError.message });
      }
    }

    // Also create index on IP address for uniqueness check
    try {
      await db.collection('vms').createIndex({ ipAddress: 1 }, { unique: true });
      logger.info('Created unique index on vms.ipAddress');
    } catch (indexError) {
      if (indexError.code === 85) {
        logger.info('Index on vms.ipAddress already exists');
      } else {
        logger.warn('Failed to create index on vms.ipAddress', { error: indexError.message });
      }
    }
  } catch (error) {
    logger.error('Database connection failed', { error: error.message });
    throw error;
  }
}

/**
 * Get database instance
 */
export function getDb() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

/**
 * Close database connection
 */
export async function closeDatabase() {
  if (client) {
    await client.close();
    logger.info('Database connection closed');
  }
  if (memoryServer) {
    await memoryServer.stop();
    logger.info('In-memory MongoDB stopped');
  }
}

