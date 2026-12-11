import { useEffect, useRef } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/**
 * Subscribes to Postgres changes on a table (RLS still applies to what is delivered)
 * and invalidates the given query when rows change.
 */
export function useRealtimeInvalidate(channel: string, table: string, filter: string | undefined, queryKey: QueryKey, enabled = true) {
  const qc = useQueryClient();
  // Each hook instance gets its own channel. Two screens watching the same table (the Home tray
  // and the story viewer) would otherwise share one already-subscribed channel, and supabase-js
  // refuses to add listeners to it ("cannot add postgres_changes callbacks after subscribe()").
  const instance = useRef(Math.random().toString(36).slice(2, 10));
  useEffect(() => {
    if (!enabled) return;
    const ch = supabase
      .channel(`${channel}:${instance.current}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, ...(filter ? { filter } : {}) }, () => {
        qc.invalidateQueries({ queryKey });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, table, filter, enabled]);
}
