/**
 * Shared formatting helpers for currency, dates, times, and initials.
 */

/**
 * Format event registration fee in INR or "Free" when zero.
 * @param {number} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  const numericAmount = Number(amount || 0);
  if (numericAmount <= 0) {
    return 'Free';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numericAmount);
}

/**
 * Format ISO date string into readable short date (e.g. "Oct 24, 2025").
 * @param {string|Date} dateValue
 * @returns {string}
 */
export function formatDate(dateValue) {
  if (!dateValue) return 'TBD';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return 'TBD';

  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
}

/**
 * Format ISO date string into day and month parts for calendar badges.
 * @param {string|Date} dateValue
 * @returns {{ day: string, month: string }}
 */
export function getDateBadgeParts(dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return { day: '--', month: 'TBD' };
  }
  return {
    day: new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date).toUpperCase(),
  };
}

/**
 * Format date and time into relative short label (e.g., "2 mins ago" or formatted date).
 * @param {string|Date} dateValue
 * @returns {string}
 */
export function formatRelativeTime(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'Just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} mins ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} hrs ago`;
  return formatDate(date);
}

/**
 * Extract 1-2 uppercase initials from a full name.
 * @param {string} name
 * @returns {string}
 */
export function getInitials(name) {
  if (!name || typeof name !== 'string') return 'CC';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
