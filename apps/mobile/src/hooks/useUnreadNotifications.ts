import { useQuery } from '@tanstack/react-query';
import { fetchUnreadNotificationCount } from '@/features/messaging';
import { useAuth } from '@/providers/AuthProvider';
import { useRealtimeInvalidate } from './useRealtimeInvalidate';

/** Live unread-notification count for the bell badge. Realtime inserts/updates refresh it. */
export function useUnreadNotifications(): number {
  const { user } = useAuth();
  const key = ['notifications', 'unread', user?.id];
  const q = useQuery({ queryKey: key, queryFn: () => fetchUnreadNotificationCount(user!.id), enabled: !!user, staleTime: 30_000 });
  useRealtimeInvalidate(`notif-badge:${user?.id}`, 'notifications', `recipient_id=eq.${user?.id}`, key, !!user);
  return q.data ?? 0;
}
