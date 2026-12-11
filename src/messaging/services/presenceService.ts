import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export interface UserPresenceInfo {
  status: 'online' | 'offline';
  lastSeen?: string;
}

const activePresenceState = new Map<string, UserPresenceInfo>();
const presenceListeners = new Set<(state: Map<string, UserPresenceInfo>) => void>();

const notifyPresence = (): void => {
  presenceListeners.forEach((fn) => fn(activePresenceState));
};

export const initPresenceTracking = (currentUserId: string | null): (() => void) => {
  if (!currentUserId) return () => {};

  activePresenceState.set(currentUserId, { status: 'online', lastSeen: new Date().toISOString() });

  if (isSupabaseConfigured) {
    try {
      const channel = supabase.channel('room:global-presence');

      channel
        .on('presence', { event: 'sync' }, () => {
          // Rebuild from the channel state: present users are online, everyone else we knew about is offline.
          const newState = channel.presenceState();
          const onlineIds = new Set<string>();
          Object.keys(newState).forEach((key) => {
            const presences = newState[key] as any[];
            presences?.forEach((p) => onlineIds.add(p?.user_id || key));
          });
          const now = new Date().toISOString();
          activePresenceState.forEach((info, id) => {
            if (!onlineIds.has(id) && info.status === 'online') activePresenceState.set(id, { status: 'offline', lastSeen: now });
          });
          onlineIds.forEach((id) => activePresenceState.set(id, { status: 'online', lastSeen: now }));
          notifyPresence();
        })
        .on('presence' as any, { event: 'leave' }, (payload: { leftPresences?: Array<{ user_id?: string }> }) => {
          const now = new Date().toISOString();
          payload?.leftPresences?.forEach((p) => {
            if (p?.user_id) activePresenceState.set(p.user_id, { status: 'offline', lastSeen: now });
          });
          notifyPresence();
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await channel.track({ user_id: currentUserId, online_at: new Date().toISOString() });
          }
        });

      return () => {
        supabase.removeChannel(channel);
      };
    } catch (e) {
      console.warn('Supabase presence setup error.', e);
    }
  }

  return () => {};
};

export const subscribeToPresence = (
  userId: string,
  callback: (info: UserPresenceInfo) => void
): (() => void) => {
  const listener = (state: Map<string, UserPresenceInfo>) => {
    // Unknown means we have no presence signal for this user: show offline, never a guessed "online".
    const info = state.get(userId) || { status: 'offline' };
    callback(info);
  };

  presenceListeners.add(listener);
  listener(activePresenceState);

  return () => {
    presenceListeners.delete(listener);
  };
};
