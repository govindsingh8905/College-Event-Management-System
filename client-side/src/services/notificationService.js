import api from './api';

/**
 * In-app notifications API service aligned with PRD Section 10.
 */
const notificationService = {
  /**
   * Fetch notifications for the logged-in user.
   */
  getNotifications: async () => {
    const { data } = await api.get('/notifications');
    return data;
  },

  /**
   * Mark a specific notification as read.
   * @param {string} notificationId
   */
  markAsRead: async (notificationId) => {
    const { data } = await api.put(`/notifications/${notificationId}/read`);
    return data;
  },

  /**
   * Mark all notifications as read.
   */
  markAllAsRead: async () => {
    const { data } = await api.put('/notifications/read-all');
    return data;
  },
};

export default notificationService;
