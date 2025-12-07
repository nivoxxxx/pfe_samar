import { ValidationError, asyncHandler, env } from '../../../libs/common/index.js';

/**
 * reCAPTCHA verification middleware (STUB)
 * 
 * TODO: Implement real Google reCAPTCHA verification
 * See: https://developers.google.com/recaptcha/docs/verify
 */
export const verifyRecaptcha = asyncHandler(async (req, res, next) => {
  const { recaptchaToken } = req.body;

  // In development mode, allow dev-token or skip if using default secret
  if (env.NODE_ENV === 'development') {
    if (!recaptchaToken || recaptchaToken === 'dev-token' || env.RECAPTCHA_SECRET === 'dev-secret') {
      req.logger?.debug('reCAPTCHA verification skipped (dev mode)', { 
        hasToken: !!recaptchaToken,
        tokenValue: recaptchaToken === 'dev-token' ? 'dev-token' : 'none'
      });
      return next();
    }
  }

  if (!recaptchaToken) {
    throw new ValidationError('reCAPTCHA token is required');
  }

  // TODO: Implement real verification
  // const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  //   body: new URLSearchParams({
  //     secret: env.RECAPTCHA_SECRET,
  //     response: recaptchaToken,
  //     remoteip: req.ip,
  //   }),
  // });
  // const data = await response.json();
  // if (!data.success) {
  //   throw new ValidationError('reCAPTCHA verification failed');
  // }

  req.logger?.debug('reCAPTCHA verified (stub)', { 
    token: recaptchaToken ? recaptchaToken.substring(0, 10) + '...' : 'none'
  });
  next();
});

