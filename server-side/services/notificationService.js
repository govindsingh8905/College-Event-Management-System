import Notification from '../models/Notification.js';

/**
 * Create a single in-app notification for a target user.
 * @param {{ userId: string, title: string, message: string, type: string, relatedEventId?: string|null }} params
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function createNotification({
  userId,
  title,
  message,
  type,
  relatedEventId = null,
}) {
  if (!userId || !title || !message || !type) {
    return null;
  }

  return Notification.create({
    user: userId,
    title: String(title).trim(),
    message: String(message).trim(),
    type,
    relatedEvent: relatedEventId || null,
  });
}

/**
 * Bulk-create identical in-app notifications for multiple user IDs (e.g., event cancellation).
 * @param {Array<string>} userIds
 * @param {{ title: string, message: string, type: string, relatedEventId?: string|null }} payload
 * @returns {Promise<Array>}
 */
export async function createBulkNotifications(
  userIds,
  { title, message, type, relatedEventId = null }
) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(userIds.map((id) => String(id)))];
  const docs = uniqueIds.map((userId) => ({
    user: userId,
    title: String(title).trim(),
    message: String(message).trim(),
    type,
    relatedEvent: relatedEventId || null,
  }));

  return Notification.insertMany(docs, { ordered: false });
}
