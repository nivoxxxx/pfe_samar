import express from 'express';
import { asyncHandler, ValidationError, AuthenticationError } from '../../../libs/common/error.js';
import { validateEmail, validateOTP, sanitizeString } from '../../../libs/common/validator.js';
import { verifyOTP, deleteOTP } from '../services/otp.js';
import { generateJWT } from '../services/jwt.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

/**
 * POST /v1/auth/verify-otp
 * Verify OTP and issue JWT
 */
router.post(
  '/',
  rateLimiter,
  asyncHandler(async (req, res) => {
    const { email, otp, otpId } = req.body;

    // Validation
    if (!email || !otp || !otpId) {
      throw new ValidationError('Email, OTP, and otpId are required');
    }

    const sanitizedEmail = sanitizeString(email).toLowerCase();
    if (!validateEmail(sanitizedEmail)) {
      throw new ValidationError('Invalid email format');
    }

    if (!validateOTP(otp)) {
      throw new ValidationError('OTP must be 6 digits');
    }

    // Verify OTP
    const isValid = await verifyOTP(otpId, sanitizedEmail, otp, req.logger);
    if (!isValid) {
      req.logger.warn('OTP verification failed', { email: sanitizedEmail, otpId });
      throw new AuthenticationError('Invalid or expired OTP');
    }

    // Delete OTP after successful verification
    await deleteOTP(otpId, req.logger);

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

    req.logger.info('OTP verified, JWT issued', { email: sanitizedEmail, roles: user.roles });

    res.json({
      success: true,
      token,
      user,
    });
  })
);

export { router as otpRouter };

