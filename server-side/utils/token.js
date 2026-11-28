import jwt from 'jsonwebtoken';

/**
 * Retrieve JWT secret from environment configuration.
 * @returns {string}
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.includes('replace_with_a_strong_random_secret')) {
    throw new Error('JWT_SECRET is not configured in server-side/.env');
  }
  return secret;
}

/**
 * Sign an authentication JWT containing user ID and role.
 * @param {string} userId
 * @param {string} role
 * @returns {string}
 */
export function generateToken(userId, role) {
  return jwt.sign(
    { id: String(userId), role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/**
 * Verify and decode a JWT token.
 * @param {string} token
 * @returns {{ id: string, role: string, iat: number, exp: number }}
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}
