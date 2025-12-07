/**
 * Basic validation utilities
 * TODO: Consider using joi, zod, or express-validator for production
 */

export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return false;
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validatePassword(password) {
  if (!password || typeof password !== 'string') {
    return false;
  }
  // TODO: Add password strength requirements
  return password.length >= 8;
}

export function validateOTP(otp) {
  if (!otp || typeof otp !== 'string') {
    return false;
  }
  // 6-digit OTP
  return /^\d{6}$/.test(otp);
}

export function validateRequired(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    throw new Error(`${fieldName} is required`);
  }
  return true;
}

export function sanitizeString(str) {
  if (typeof str !== 'string') {
    return '';
  }
  return str.trim();
}

