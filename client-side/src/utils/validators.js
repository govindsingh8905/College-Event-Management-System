/**
 * Client-side validation utilities aligned with PRD requirements.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENROLLMENT_REGEX = /^[A-Za-z0-9-]{4,24}$/;

/**
 * Validate standard email address syntax.
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim());
}

/**
 * Validate student enrollment number format.
 * @param {string} enrollmentNumber
 * @returns {boolean}
 */
export function isValidEnrollmentNumber(enrollmentNumber) {
  return ENROLLMENT_REGEX.test(String(enrollmentNumber || '').trim());
}

/**
 * Validate password minimum security requirement (>= 8 characters).
 * @param {string} password
 * @returns {{ valid: boolean, message: string }}
 */
export function validatePassword(password) {
  const value = String(password || '');
  if (value.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  return { valid: true, message: '' };
}
