import { useCallback, useEffect, useMemo, useState } from 'react';
import notificationService from '../services/notificationService';
import { NotificationContext } from './notificationContextInstance';
import { useAuth } from './useAuth';

/**
 * Provides in-app notifications and unread counter for authenticated users.
 */
export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }

    setLoading(true);
    try {
      const response = await notificationService.getNotifications();
      const list = response?.notifications || response || [];
      setNotifications(Array.isArray(list) ? list : []);
    } catch {
      // Keep existing list silently if backend is offline
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialNotifications() {
      if (!isAuthenticated) return;
      try {
        const response = await notificationService.getNotifications();
        const list = response?.notifications || response || [];
        if (isMounted) {
          setNotifications(Array.isArray(list) ? list : []);
        }
      } catch {
        // Handled silently when backend is offline
      }
    }

    loadInitialNotifications();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const markAsRead = useCallback(async (notificationId) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item._id === notificationId ? { ...item, read: true } : item
      )
    );
    try {
      await notificationService.markAsRead(notificationId);
    } catch {
      // Allow UI optimism while backend is offline; next sync will reconcile
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    try {
      await notificationService.markAllAsRead();
    } catch {
      // Handled gracefully
    }
  }, []);

  const visibleNotifications = useMemo(
    () => (isAuthenticated ? notifications : []),
    [isAuthenticated, notifications]
  );

  const unreadCount = useMemo(
    () => visibleNotifications.filter((item) => !item.read).length,
    [visibleNotifications]
  );

  const value = useMemo(
    () => ({
      notifications: visibleNotifications,
      unreadCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      visibleNotifications,
      unreadCount,
      loading,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
