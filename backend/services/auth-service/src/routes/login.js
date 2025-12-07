import express from 'express';
import { asyncHandler, ValidationError, AuthenticationError } from '../../../libs/common/error.js';
import { validateEmail, sanitizeString } from '../../../libs/common/validator.js';
import { verifyPassword } from '../services/password.js';
import { verifyRecaptcha } from '../middleware/recaptcha.js';
import { rateLimiter } from '../middleware/rateLimiter.js';
import { generateJWT } from '../services/jwt.js';

const router = express.Router();

/**
 * POST /v1/auth/login
 * Login with email + password -> returns JWT token and user data
 */
router.post(
  '/',
  rateLimiter,
  verifyRecaptcha,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const sanitizedEmail = sanitizeString(email).toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      throw new ValidationError('Invalid email format');
    }

    // Verify password (stub - compares against env hash)
    const isValid = await verifyPassword(sanitizedEmail, password);
    if (!isValid) {
      req.logger.warn('Login attempt failed - invalid credentials', { email: sanitizedEmail });
      throw new AuthenticationError('Invalid email or password');
    }

    // Generate JWT (will fetch roles from database)
    const token = await generateJWT(sanitizedEmail, req.logger);

    // Fetch user data from database
    let user = {
      email: sanitizedEmail,
      roles: ['pre-sales'], // Default fallback
    };
    
    try {
      const { getDb } = await import('../db/index.js');
      const db = getDb();
      const dbUser = await db.collection('users').findOne({ 
        email: sanitizedEmail 
      });
      
      if (dbUser) {
        user = {
          email: dbUser.email,
          name: dbUser.name,
          roles: dbUser.roles,
          userId: dbUser._id.toString(),
        };
      }
    } catch (error) {
      req.logger.warn('Could not fetch user from database', { 
        email: sanitizedEmail,
        error: error.message 
      });
    }

    req.logger.info('Login successful, JWT issued', { email: sanitizedEmail, roles: user.roles });

    res.json({
      success: true,
      token,
      user,
    });
  })
);

export { router as loginRouter };

