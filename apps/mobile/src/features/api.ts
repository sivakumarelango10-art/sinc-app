/**
 * Data access for the native app. Same tables, same RLS policies and the same query
 * shapes as the website's services (src/lib/postService.ts, src/messaging/*), so a user
 * sees identical data on web, Android and iOS.
 */
import { getCategoryMatchValues } from '@sinc/shared';
import { supabase } from '@/lib/supabase';

export interface Author {
  id: string;
  name: string;
  username: string;
  role: string | null;
  avatar_url: string | null;
}

export interface FeedPost {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  domain: string | null;
  created_at: string;
  author: Author | null;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
  saved_by_me: boolean;
}

const PAGE_SIZE = 20;
const AUTHOR = 'author:profiles!posts_user_id_fkey(id, name, username, role, avatar_url)';

/** `image_url` holds a URL, or (legacy rows) a JSON array of media objects. Return the first image URL. */
export function firstImage(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const v = imageUrl.trim();
  if (v.startsWith('[')) {
    try {
      const arr = JSON.parse(v) as Array<{ url?: string; type?: string } | string>;
      const first = arr.find((m) => (typeof m === 'string' ? true : !m.type || m.type.startsWith('image')));
      return typeof first === 'string' ? first : first?.url ?? null;
    } catch {
      return null;
    }
  }
  return /^https?:\/\//.test(v) ? v : null;
}

export async function fetchFeed(params: { userId: string; category: string; before?: string }): Promise<FeedPost[]> {
  let q = supabase
    .from('posts')
    .select(`id, user_id, content, image_url, domain, created_at, ${AUTHOR}, post_likes(count), post_comments(count)`)
    .order('created_at', { ascending: false })
    .limit(PAGE_SIZE);
  const values = getCategoryMatchValues(params.category);
  if (values.length) q = q.in('domain', values);
  if (params.before) q = q.lt('created_at', params.before);
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<Omit<FeedPost, 'like_count' | 'comment_count' | 'liked_by_me' | 'saved_by_me'> & { post_likes: { count: number }[]; post_comments: { count: number }[] }>;
  const ids = rows.map((r) => r.id);
  const [likes, saves] = ids.length
    ? await Promise.all([
        supabase.from('post_likes').select('post_id').eq('user_id', params.userId).in('post_id', ids),
        supabase.from('post_saves').select('post_id').eq('user_id', params.userId).in('post_id', ids),
      ])
    : [{ data: [] }, { data: [] }];
  const liked = new Set((likes.data ?? []).map((l: { post_id: string }) => l.post_id));
  const saved = new Set((saves.data ?? []).map((s: { post_id: string }) => s.post_id));
  return rows.map(({ post_likes, post_comments, ...r }) => ({
    ...r,
    like_count: post_likes?.[0]?.count ?? 0,
    comment_count: post_comments?.[0]?.count ?? 0,
    liked_by_me: liked.has(r.id),
    saved_by_me: saved.has(r.id),
  }));
}

export async function setLike(postId: string, userId: string, like: boolean): Promise<void> {
  if (like) {
    const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') throw error; // already liked
  } else {
    const { error } = await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  }
}

export async function setSaved(postId: string, userId: string, save: boolean): Promise<void> {
  if (save) {
    const { error } = await supabase.from('post_saves').insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') throw error;
  } else {
    const { error } = await supabase.from('post_saves').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  }
}

export async function createPost(userId: string, content: string, domain?: string): Promise<void> {
  const { error } = await supabase.from('posts').insert({ user_id: userId, content, domain: domain ?? null, post_type: 'text' });
  if (error) throw error;
}

export interface Comment {
  id: string;
  content: string;
  created_at: string;
  author: Author | null;
}

export async function fetchPost(postId: string, userId: string): Promise<FeedPost | null> {
  const { data, error } = await supabase
    .from('posts')
    .select(`id, user_id, content, image_url, domain, created_at, ${AUTHOR}, post_likes(count), post_comments(count)`)
    .eq('id', postId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as unknown as FeedPost & { post_likes: { count: number }[]; post_comments: { count: number }[] };
  const [{ data: like }, { data: save }] = await Promise.all([
    supabase.from('post_likes').select('id').eq('post_id', postId).eq('user_id', userId).maybeSingle(),
    supabase.from('post_saves').select('id').eq('post_id', postId).eq('user_id', userId).maybeSingle(),
  ]);
  return { ...r, like_count: r.post_likes?.[0]?.count ?? 0, comment_count: r.post_comments?.[0]?.count ?? 0, liked_by_me: !!like, saved_by_me: !!save };
}

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('post_comments')
    .select('id, content, created_at, author:profiles!post_comments_user_id_fkey(id, name, username, role, avatar_url)')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}

export async function addComment(postId: string, userId: string, content: string): Promise<void> {
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, user_id: userId, content });
  if (error) throw error;
}

export async function searchProfiles(term: string, excludeId: string): Promise<Author[]> {
  const q = term.trim().replace(/[%_,()]/g, ' ');
  if (q.length < 2) return [];
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, username, role, avatar_url')
    .or(`name.ilike.%${q}%,username.ilike.%${q}%`)
    .neq('id', excludeId)
    .limit(25);
  if (error) throw error;
  return (data ?? []) as Author[];
}

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase.from('profiles').select('id, name, username, role, bio, avatar_url, skills, domains').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data as (Author & { bio: string | null; skills: string[] | null; domains: string[] | null }) | null;
}

export async function fetchUserPosts(userId: string, viewerId: string): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from('posts')
    .select(`id, user_id, content, image_url, domain, created_at, ${AUTHOR}, post_likes(count), post_comments(count)`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  const rows = (data ?? []) as unknown as Array<FeedPost & { post_likes: { count: number }[]; post_comments: { count: number }[] }>;
  const { data: likes } = rows.length ? await supabase.from('post_likes').select('post_id').eq('user_id', viewerId).in('post_id', rows.map((r) => r.id)) : { data: [] };
  const liked = new Set((likes ?? []).map((l: { post_id: string }) => l.post_id));
  return rows.map(({ post_likes, post_comments, ...r }) => ({ ...r, like_count: post_likes?.[0]?.count ?? 0, comment_count: post_comments?.[0]?.count ?? 0, liked_by_me: liked.has(r.id), saved_by_me: false }));
}

export async function fetchFollowCounts(userId: string) {
  const [followers, following] = await Promise.all([
    supabase.from('follow_requests').select('id', { count: 'exact', head: true }).eq('following_user_id', userId).eq('status', 'accepted'),
    supabase.from('follow_requests').select('id', { count: 'exact', head: true }).eq('follower_user_id', userId).eq('status', 'accepted'),
  ]);
  return { followers: followers.count ?? 0, following: following.count ?? 0 };
}

export async function updateProfileBasics(userId: string, values: { name: string; role: string | null; bio: string | null }) {
  const { error } = await supabase.from('profiles').update({ ...values, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}
