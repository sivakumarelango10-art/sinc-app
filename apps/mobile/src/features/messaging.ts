import { supabase } from '@/lib/supabase';
import type { Author } from './api';

export interface ConversationSummary {
  id: string;
  other: Author | null;
  lastMessage: { content: string; created_at: string; sender_id: string } | null;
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
    supabase.from('conversations').select('id, updated_at, last_message_id').in('id', ids),
  ]);
  if (mErr) throw mErr;
  if (cErr) throw cErr;

  const lastIds = (convs ?? []).map((c) => c.last_message_id).filter(Boolean) as string[];
  const { data: lastMessages } = lastIds.length
    ? await supabase.from('messages').select('id, content, created_at, sender_id').in('id', lastIds)
    : { data: [] as { id: string; content: string; created_at: string; sender_id: string }[] };
  const lastById = new Map((lastMessages ?? []).map((m) => [m.id, m]));

  return (convs ?? [])
    .map((c) => {
      const member = (members ?? []).find((m) => m.conversation_id === c.id) as unknown as { profile: Author | null } | undefined;
      const last = c.last_message_id ? lastById.get(c.last_message_id) ?? null : null;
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
export async function getOrCreateDirectConversation(userId: string, otherId: string): Promise<string> {
  const { data: mine } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', userId);
  const ids = (mine ?? []).map((m) => m.conversation_id as string);
  if (ids.length) {
    const { data: shared } = await supabase.from('conversation_members').select('conversation_id').eq('user_id', otherId).in('conversation_id', ids).limit(1);
    if (shared?.[0]) return shared[0].conversation_id as string;
  }
  const { data: conv, error } = await supabase.from('conversations').insert({}).select('id').single();
  if (error) throw error;
  const { error: mErr } = await supabase.from('conversation_members').insert([
    { conversation_id: conv.id, user_id: userId },
    { conversation_id: conv.id, user_id: otherId },
  ]);
  if (mErr) throw mErr;
  return conv.id as string;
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
    .select('id, user_id, content, created_at, author:profiles!domain_messages_user_id_fkey(id, name, username, role, avatar_url)')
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
}

export async function fetchNotifications(userId: string): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, type, title, message, entity_type, entity_id, is_read, created_at, actor_id')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as NotificationItem[];
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', userId).eq('is_read', false);
  if (error) throw error;
}
