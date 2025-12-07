/**
 * OTP Sender Service (STUB)
 * 
 * TODO: Replace with real email/SMS provider integration
 * Options:
 * - SendGrid, Mailgun, AWS SES for email
 * - Twilio, AWS SNS for SMS
 * - Consider using a unified service like Courier
 */

/**
 * Send OTP to user
 * Currently logs to console - replace with real provider
 */
export async function sendOTP(email, otp, logger) {
  // TODO: Integrate with email/SMS provider
  // Example structure:
  // await emailProvider.send({
  //   to: email,
  //   subject: 'Your OTP Code',
  //   body: `Your OTP code is: ${otp}. Valid for ${env.OTP_TTL_SECONDS} seconds.`
  // });

  logger.info('OTP SENT (STUB)', {
    email,
    otp,
    note: 'In production, this would be sent via email/SMS',
  });

  // Simulate async operation
  return Promise.resolve();
}

