import { MongoClient } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createLogger, env } from '../../../libs/common/index.js';

const logger = createLogger('ai-service:db');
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
    await db.collection('chat_sessions').createIndex({ userId: 1 }, { unique: true });
    await db.collection('chat_sessions').createIndex({ sessionId: 1 });
    await db.collection('chat_sessions').createIndex({ createdAt: 1 });
    
    // Create indexes for chat conversations
    await db.collection('chat_conversations').createIndex({ sessionId: 1 });
    await db.collection('chat_conversations').createIndex({ timestamp: 1 });
    await db.collection('chat_conversations').createIndex({ id: 1 });
    
    // Create indexes for admin prompts
    await db.collection('admin_prompts').createIndex({ type: 1 }, { unique: true });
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

