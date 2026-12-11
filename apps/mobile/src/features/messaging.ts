import { supabase } from '@/lib/supabase';
import type { Author } from './api';

export interface ConversationSummary {
  id: string;
  other: Author | null;
  lastMessage: { content: string; created_at: string | null; sender_id: string } | null;
  updated_at: string | null;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  pending?: boolean;
}

export async function fetchConversations(userId: string): Promise<ConversationSummary[]> {
  const { data: mine, error } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', userId);
  if (error) throw error;
  const ids = (mine ?? []).map((m) => m.conversation_id as string);
  if (!ids.length) return [];

  const [{ data: members, error: mErr }, { data: convs, error: cErr }] = await Promise.all([
    supabase.from('conversation_members').select('conversation_id, user_id, profile:profiles!conversation_members_user_id_fkey(id, name, username, role, avatar_url)').in('conversation_id', ids).neq('user_id', userId),
    supabase.from('conversations').select('id, updated_at').in('id', ids),
  ]);
  if (mErr) throw mErr;
  if (cErr) throw cErr;

  // conversations.last_message_id is not maintained by the database (no trigger sets it), so read
  // the newest message of each conversation directly: one batch query, then a per-conversation
  // lookup only for conversations whose latest message fell outside the batch.
  type Last = { id: string; content: string; created_at: string; sender_id: string; conversation_id: string };
  const { data: recent } = await supabase
    .from('messages')
    .select('id, content, created_at, sender_id, conversation_id')
    .in('conversation_id', ids)
    .order('created_at', { ascending: false })
    .limit(Math.min(500, ids.length * 20));
  const lastByConv = new Map<string, Last>();
  for (const m of (recent ?? []) as Last[]) if (!lastByConv.has(m.conversation_id)) lastByConv.set(m.conversation_id, m);
  const missing = ids.filter((id) => !lastByConv.has(id));
  if (missing.length && (recent?.length ?? 0) >= Math.min(500, ids.length * 20)) {
    const extra = await Promise.all(
      missing.map((id) => supabase.from('messages').select('id, content, created_at, sender_id, conversation_id').eq('conversation_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle()),
    );
    extra.forEach((r) => r.data && lastByConv.set((r.data as Last).conversation_id, r.data as Last));
  }

  return (convs ?? [])
    .map((c) => {
      const member = (members ?? []).find((m) => m.conversation_id === c.id) as unknown as { profile: Author | null } | undefined;
      const last = lastByConv.get(c.id as string) ?? null;
      return { id: c.id as string, other: member?.profile ?? null, lastMessage: last, updated_at: (last?.created_at ?? c.updated_at) as string | null };
    })
    .sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''));
}

export async function fetchMessages(conversationId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, content, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as ChatMessage[];
}

export async function sendMessage(conversationId: string, senderId: string, content: string): Promise<ChatMessage> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversationId, sender_id: senderId, content })
    .select('id, sender_id, content, created_at')
    .single();
  if (error) throw error;
  return data as ChatMessage;
}

/** Finds the existing 1:1 conversation with `otherId`, or creates it. */
export async function getOrCreateDirectConversation(otherId: string): Promise<string> {
  // Server-side function: reuses an existing DM or creates one atomically (RLS blocks direct inserts).
  const { data, error } = await supabase.rpc('get_or_create_direct_conversation', { p_other_user_id: otherId });
  if (error) throw error;
  return data as string;
}

export interface DomainMessage {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: Author | null;
}

export async function fetchDomainMessages(domainId: string, channelId: string): Promise<DomainMessage[]> {
  const { data, error } = await supabase
    .from('domain_messages')
    .select('id, user_id, content, created_at, author:profiles!domain_messages_user_fkey(id, name, username, role, avatar_url)')
    .eq('domain_id', domainId)
    .eq('channel_id', channelId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as unknown as DomainMessage[];
}

export async function sendDomainMessage(domainId: string, channelId: string, userId: string, content: string): Promise<void> {
  const { error } = await supabase.from('domain_messages').insert({ domain_id: domainId, channel_id: channelId, user_id: userId, content });
  if (error) throw error;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  entity_type: string;
  entity_id: string | null;
  is_read: boolean;
  created_at: string;
  actor_id: string;
  actor?: Author | null;
}

export async function fetchNotifications(userId: string): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, message, entity_type, entity_id, is_read, created_at, actor_id')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  const rows = (data ?? []) as NotificationItem[];
  // Who did it: one batched profile lookup, the same join the website does.
  const actorIds = [...new Set(rows.map((n) => n.actor_id).filter(Boolean))];
  const { data: actors } = actorIds.length ? await supabase.from('profiles').select('id, name, username, role, avatar_url').in('id', actorIds) : { data: [] };
  const byId = new Map(((actors ?? []) as Author[]).map((a) => [a.id, a]));
  return rows.map((n) => ({ ...n, actor: byId.get(n.actor_id) ?? null }));
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', userId).eq('is_read', false);
  if (error) throw error;
}

/** Unread notification count for the bell badge. */
export async function fetchUnreadNotificationCount(userId: string): Promise<number> {
  const { count, error } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('recipient_id', userId).eq('is_read', false);
  if (error) throw error;
  return count ?? 0;
}
