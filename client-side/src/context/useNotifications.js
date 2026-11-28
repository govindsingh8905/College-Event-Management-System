import { useContext } from 'react';
import { NotificationContext } from './notificationContextInstance';

/**
 * Hook to access CampusConnect notification state and actions.
 */
export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return ctx;
}
