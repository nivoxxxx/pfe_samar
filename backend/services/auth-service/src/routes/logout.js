import express from 'express';
import { asyncHandler } from '../../../libs/common/error.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /v1/auth/logout
 * Logout endpoint (placeholder - in production, invalidate refresh tokens)
 */
router.post(
  '/',
  authenticateToken,
  asyncHandler(async (req, res) => {
    // TODO: Invalidate refresh token if using refresh token strategy
    // TODO: Add token to blacklist if using token blacklisting
    // TODO: Clear session if using sessions

    req.logger.info('User logged out', { email: req.user.email });

    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  })
);

export { router as logoutRouter };

