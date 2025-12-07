import axios from 'axios';
import { env } from '../../../libs/common/index.js';
import { createLogger } from '../../../libs/common/index.js';
import { getRedisClient } from '../db/redis.js';
import { getDb } from '../db/index.js';

const logger = createLogger('chat-service');

// In-memory session storage (fallback if DB/Redis is not available)
const sessionStore = new Map();

/**
 * Get or create a session ID for a user
 * First checks MongoDB, then Redis, then in-memory
 */
async function getOrCreateSession(userId) {
  try {
    // Try MongoDB first
    const db = getDb();
    const sessionDoc = await db.collection('chat_sessions').findOne({ userId });
    
    if (sessionDoc && sessionDoc.sessionId) {
      logger.debug('Found session in MongoDB', { userId, sessionId: sessionDoc.sessionId });
      return sessionDoc.sessionId;
    }
  } catch (error) {
    logger.warn('MongoDB error, trying Redis', { error: error.message });
  }

  // Try Redis as fallback
  try {
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      const sessionKey = `chat:session:${userId}`;
      const existingSession = await redis.get(sessionKey);
      if (existingSession) {
        logger.debug('Found session in Redis', { userId, sessionId: existingSession });
        return existingSession;
      }
    }
  } catch (error) {
    logger.warn('Redis error, trying in-memory storage', { error: error.message });
  }

  // Fallback to in-memory storage
  if (sessionStore.has(userId)) {
    return sessionStore.get(userId);
  }

  // Create new session ID
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  logger.info('Creating new session', { userId, sessionId });
  
  // Store in all available storages
  await storeSession(userId, sessionId);
  
  return sessionId;
}

/**
 * Store session ID for a user
 * Stores in MongoDB (primary), Redis (cache), and in-memory (fallback)
 */
async function storeSession(userId, sessionId) {
  // Store in MongoDB (primary storage)
  try {
    const db = getDb();
    await db.collection('chat_sessions').updateOne(
      { userId },
      {
        $set: {
          userId,
          sessionId,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );
    logger.debug('Stored session in MongoDB', { userId, sessionId });
  } catch (error) {
    logger.warn('Failed to store session in MongoDB', { error: error.message });
  }

  // Also store in Redis for fast access
  try {
    const redis = getRedisClient();
    if (redis && redis.status === 'ready') {
      const sessionKey = `chat:session:${userId}`;
      await redis.set(sessionKey, sessionId);
      logger.debug('Stored session in Redis', { userId, sessionId });
    }
  } catch (error) {
    logger.warn('Failed to store session in Redis', { error: error.message });
  }

  // Fallback to in-memory storage
  sessionStore.set(userId, sessionId);
}

/**
 * Parse n8n streaming response (JSON Lines format)
 * Each line is a JSON object with type and content
 */
function parseStreamingResponse(responseText) {
  if (!responseText || typeof responseText !== 'string') {
    return { content: '', messages: [] };
  }

  const lines = responseText.trim().split('\n');
  const messages = [];
  let fullContent = '';

  for (const line of lines) {
    if (!line.trim()) continue;

    try {
      const parsed = JSON.parse(line);
      
      if (parsed.type === 'item' && parsed.content) {
        // Accumulate content from item chunks
        fullContent += parsed.content;
        messages.push(parsed);
      } else if (parsed.type === 'begin' || parsed.type === 'end') {
        // Track begin/end markers
        messages.push(parsed);
      } else if (parsed.content) {
        // Handle other message types
        fullContent += parsed.content;
        messages.push(parsed);
      }
    } catch (error) {
      // Skip invalid JSON lines
      logger.warn('Failed to parse streaming response line', { line, error: error.message });
    }
  }

  return {
    content: fullContent,
    messages: messages,
    raw: responseText,
  };
}

/**
 * Get admin prompt from database
 */
async function getAdminPrompt() {
  try {
    const db = getDb();
    const promptDoc = await db.collection('admin_prompts').findOne({ type: 'admin_prompt' });
    
    if (promptDoc && promptDoc.prompt) {
      logger.debug('Admin prompt found in database');
      return promptDoc.prompt;
    }
  } catch (error) {
    logger.warn('Failed to fetch admin prompt from database', { error: error.message });
  }
  
  return ''; // Return empty string if no prompt found or error
}

/**
 * Send message to n8n webhook
 */
async function sendToN8n(action, data) {
  // Use default webhook URL if not configured
  const webhookUrl = env.N8N_WEBHOOK_URL || 'https://n8n.flowsystems.tn/webhook/e9d23f24-0c0d-47a7-8338-680db1a45525/chat';
  
  if (!webhookUrl || webhookUrl.trim() === '') {
    logger.error('N8N_WEBHOOK_URL is not configured', { 
      envValue: process.env.N8N_WEBHOOK_URL,
      defaultValue: 'https://n8n.flowsystems.tn/webhook/e9d23f24-0c0d-47a7-8338-680db1a45525/chat'
    });
    throw new Error('N8N_WEBHOOK_URL is not configured');
  }
  
  logger.debug('Using n8n webhook URL', { webhookUrl: webhookUrl.substring(0, 50) + '...' });

  try {
    const response = await axios.post(
      webhookUrl,
      data,
      {
        params: { action },
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 30000, // 30 second timeout
        responseType: 'text', // Get response as text to handle streaming JSON lines
      }
    );

    // Parse streaming JSON Lines (NDJSON) response
    return parseStreamingResponse(response.data);
  } catch (error) {
    logger.error('Error calling n8n webhook', {
      error: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });
    throw error;
  }
}

/**
 * Transform n8n response to match frontend expectations
 */
function transformN8nResponse(n8nResponse, sessionId) {
  // n8n streaming response is already parsed by parseStreamingResponse
  // It returns { content, messages, raw }
  let content = '';
  
  if (n8nResponse?.content) {
    // Use the parsed content from streaming response
    content = n8nResponse.content;
  } else if (typeof n8nResponse === 'string') {
    // Fallback: if it's still a string, try to parse it
    const parsed = parseStreamingResponse(n8nResponse);
    content = parsed.content;
  } else if (n8nResponse?.output || n8nResponse?.response) {
    content = n8nResponse.output || n8nResponse.response;
  } else if (n8nResponse?.messages && Array.isArray(n8nResponse.messages)) {
    // Extract content from messages array
    content = n8nResponse.messages
      .filter(msg => msg.type === 'item' && msg.content)
      .map(msg => msg.content)
      .join('');
  } else if (n8nResponse?.data) {
    content = typeof n8nResponse.data === 'string' 
      ? n8nResponse.data 
      : JSON.stringify(n8nResponse.data);
  }

  // Return in OpenAI-style format for compatibility
  return {
    id: `chat_${Date.now()}`,
    choices: [
      {
        finish_reason: 'stop',
        index: 0,
        logprobs: null,
        message: {
          content: content || 'No response received',
          role: 'assistant',
        },
      },
    ],
    created: Math.floor(Date.now() / 1000),
    model: 'n8n-chat',
    sessionId: sessionId || n8nResponse?.sessionId,
  };
}

export const chatService = {
  /**
   * Save conversation message to database
   */
  async saveConversationMessage(sessionId, message) {
    try {
      const db = getDb();
      await db.collection('chat_conversations').insertOne({
        sessionId,
        ...message,
        createdAt: new Date(),
      });
      logger.debug('Saved conversation message', { sessionId, messageId: message.id });
    } catch (error) {
      logger.warn('Failed to save conversation message', { error: error.message, sessionId });
    }
  },

  /**
   * Send a message to n8n
   */
  async sendMessage(userId, prompt, providedSessionId = null) {
    const sessionId = providedSessionId || await getOrCreateSession(userId);
    
    if (!providedSessionId) {
      await storeSession(userId, sessionId);
    }

    // Save user message to database
    const userMessageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await this.saveConversationMessage(sessionId, {
      id: userMessageId,
      sender: {
        id: '1',
        name: 'You',
        avatarImageUrl: '/img/avatars/thumb-1.jpg',
      },
      content: prompt,
      timestamp: new Date(),
      type: 'regular',
      isMyMessage: true,
    });

    // Fetch admin prompt from database
    const adminPrompt = await getAdminPrompt();

    const n8nData = {
      chatInput: prompt,
      sessionId: sessionId,
      adminPrompt: adminPrompt,
    };

    logger.info('Sending message to n8n', { 
      userId, 
      sessionId, 
      promptLength: prompt.length,
      hasAdminPrompt: !!adminPrompt,
      adminPromptLength: adminPrompt.length,
    });

    const n8nResponse = await sendToN8n('sendMessage', n8nData);
    const transformedResponse = transformN8nResponse(n8nResponse, sessionId);

    // Save AI response to database
    const aiMessageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await this.saveConversationMessage(sessionId, {
      id: aiMessageId,
      sender: {
        id: 'ai',
        name: 'Chat AI',
        avatarImageUrl: '/img/thumbs/ai.jpg',
      },
      content: transformedResponse.choices[0].message.content || '',
      timestamp: new Date(),
      type: 'regular',
      isMyMessage: false,
    });

    return {
      ...transformedResponse,
      sessionId,
    };
  },

  /**
   * Load previous session from n8n
   */
  async loadPreviousSession(userId, sessionId) {
    const n8nData = {
      sessionId: sessionId,
    };

    logger.info('Loading previous session from n8n', { userId, sessionId });

    const n8nResponse = await sendToN8n('loadPreviousSession', n8nData);
    const transformedResponse = transformN8nResponse(n8nResponse, sessionId);

    await storeSession(userId, sessionId);

    return {
      ...transformedResponse,
      sessionId,
    };
  },

  /**
   * Get chat history for a user
   * Loads session from DB and loads history from n8n if session exists
   */
  async getChatHistory(userId) {
    try {
      // Get session from database
      const sessionId = await getOrCreateSession(userId);
      
      // Get session metadata from database
      let sessionDoc = null;
      try {
        const db = getDb();
        sessionDoc = await db.collection('chat_sessions').findOne({ userId });
      } catch (error) {
        logger.warn('Failed to get session from DB', { error: error.message });
      }

      // Try to load conversation history from MongoDB first
      let conversation = [];
      let lastConversation = '';
      
      try {
        const db = getDb();
        const conversationDoc = await db.collection('chat_conversations')
          .find({ sessionId })
          .sort({ timestamp: 1 })
          .toArray();
        
        if (conversationDoc && conversationDoc.length > 0) {
          conversation = conversationDoc.map((msg) => ({
            id: msg.id || msg._id.toString(),
            sender: msg.sender || {
              id: msg.isMyMessage ? '1' : 'ai',
              name: msg.isMyMessage ? 'You' : 'Chat AI',
              avatarImageUrl: msg.isMyMessage 
                ? '/img/avatars/thumb-1.jpg' 
                : '/img/thumbs/ai.jpg',
            },
            content: msg.content || '',
            timestamp: msg.timestamp || new Date(),
            type: msg.type || 'regular',
            isMyMessage: msg.isMyMessage || false,
            fresh: false,
          }));
          
          if (conversation.length > 0) {
            lastConversation = conversation[conversation.length - 1].content || '';
          }
        }
      } catch (error) {
        logger.warn('Failed to load conversation from DB', { error: error.message, sessionId });
      }

      return [
        {
          id: sessionId,
          title: sessionDoc?.title || 'Chat Session',
          conversation: conversation,
          lastConversation: lastConversation,
          createdTime: sessionDoc?.createdAt 
            ? Math.floor(sessionDoc.createdAt.getTime() / 1000)
            : Math.floor(Date.now() / 1000),
          updatedTime: sessionDoc?.updatedAt
            ? Math.floor(sessionDoc.updatedAt.getTime() / 1000)
            : Math.floor(Date.now() / 1000),
          enable: true,
        },
      ];
    } catch (error) {
      logger.error('Error getting chat history', { error: error.message, userId });
      // Return empty history on error
      return [];
    }
  },
};



