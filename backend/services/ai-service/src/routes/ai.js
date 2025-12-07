import express from 'express';
import { asyncHandler } from '../../../libs/common/error.js';
import { chatService } from '../services/chatService.js';
import { requireAdmin } from '../middleware/auth.js';
import { getDb } from '../db/index.js';

const router = express.Router();

/**
 * POST /v1/ai/chat
 * Send a chat message to n8n
 */
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const { prompt, sessionId } = req.body;
    const userId = req.user?.id || 'anonymous'; // Get from auth middleware

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_PROMPT', message: 'Prompt is required' },
      });
    }

    const result = await chatService.sendMessage(userId, prompt, sessionId);

    res.json({
      success: true,
      ...result,
    });
  })
);

/**
 * GET /v1/ai/chat/history
 * Get chat history for the current user
 */
router.get(
  '/chat/history',
  asyncHandler(async (req, res) => {
    const userId = req.user?.id || 'anonymous';
    const history = await chatService.getChatHistory(userId);

    res.json(history);
  })
);

/**
 * POST /v1/ai/chat/load-session
 * Load previous chat session
 */
router.post(
  '/chat/load-session',
  asyncHandler(async (req, res) => {
    const { sessionId } = req.body;
    const userId = req.user?.id || 'anonymous';

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_SESSION_ID', message: 'Session ID is required' },
      });
    }

    const result = await chatService.loadPreviousSession(userId, sessionId);

    res.json({
      success: true,
      ...result,
    });
  })
);

/**
 * GET /v1/ai/admin/prompt
 * Get admin prompt (admin only)
 */
router.get(
  '/admin/prompt',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const promptDoc = await db.collection('admin_prompts').findOne({ type: 'admin_prompt' });

    if (!promptDoc) {
      return res.json({
        success: true,
        prompt: '',
      });
    }

    res.json({
      success: true,
      prompt: promptDoc.prompt || '',
      updatedAt: promptDoc.updatedAt,
    });
  })
);

/**
 * POST /v1/ai/admin/prompt
 * Save admin prompt (admin only)
 */
router.post(
  '/admin/prompt',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { prompt } = req.body;

    if (prompt === undefined) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_PROMPT', message: 'Prompt is required' },
      });
    }

    const db = getDb();
    const now = new Date();

    // Upsert the admin prompt
    await db.collection('admin_prompts').updateOne(
      { type: 'admin_prompt' },
      {
        $set: {
          prompt: prompt,
          updatedAt: now,
        },
        $setOnInsert: {
          type: 'admin_prompt',
          createdAt: now,
        },
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Prompt saved successfully',
      prompt: prompt,
      updatedAt: now,
    });
  })
);

/**
 * DELETE /v1/ai/admin/prompt
 * Delete admin prompt (admin only)
 */
router.delete(
  '/admin/prompt',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const db = getDb();
    await db.collection('admin_prompts').deleteOne({ type: 'admin_prompt' });

    res.json({
      success: true,
      message: 'Prompt deleted successfully',
    });
  })
);

export { router as aiRouter };

