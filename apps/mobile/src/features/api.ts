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

/**
 * Tells a post's author about a like or comment, exactly as the website does
 * (src/lib/postInteractionService.ts → createNotification). RLS
 * (notifications_insert_authenticated + is_valid_notification_event) checks that the event is
 * real, so a forged notification is rejected. Best effort: a failure never blocks the action.
 */
async function notifyAuthor(authorId: string | undefined, actorId: string, postId: string, kind: 'like' | 'comment', content?: string) {
  if (!authorId || authorId === actorId) return;
  const excerpt = content ? `${content.slice(0, 30)}${content.length > 30 ? '...' : ''}` : '';
  await supabase
    .from('notifications')
    .insert({
      recipient_id: authorId,
      actor_id: actorId,
      type: kind === 'like' ? 'post_like' : 'post_comment',
      title: kind === 'like' ? 'Post Liked' : 'New Comment',
      message: kind === 'like' ? 'liked your post' : `commented: "${excerpt}"`,
      entity_type: 'post',
      entity_id: postId,
    })
    .then(() => undefined, () => undefined);
}

export async function setLike(postId: string, userId: string, like: boolean, authorId?: string): Promise<void> {
  if (like) {
    const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') throw error; // already liked
    if (!error) await notifyAuthor(authorId, userId, postId, 'like');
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

export async function addComment(postId: string, userId: string, content: string, authorId?: string): Promise<void> {
  const { error } = await supabase.from('post_comments').insert({ post_id: postId, user_id: userId, content });
  if (error) throw error;
  await notifyAuthor(authorId, userId, postId, 'comment', content);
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

export interface ProfileLink {
  label: string;
  url: string;
}

export type FullProfile = Author & {
  bio: string | null;
  skills: string[] | null;
  domains: string[] | null;
  profession_type: string | null;
  location_city: string | null;
  location_state: string | null;
  location_country: string | null;
  portfolio_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  other_links: ProfileLink[] | null;
};

const PROFILE_COLUMNS =
  'id, name, username, role, bio, avatar_url, skills, domains, profession_type, location_city, location_state, location_country, portfolio_url, github_url, linkedin_url, other_links';

export async function fetchProfile(userId: string): Promise<FullProfile | null> {
  const [{ data, error }, place] = await Promise.all([
    supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle(),
    supabase.rpc('get_profile_location', { p_user_id: userId }),
  ]);
  if (error) throw error;
  const profile = data as FullProfile | null;
  if (!profile) return null;
  // The profile row only has a location shown to everyone; the function also returns one shown to followers, or your own.
  const { location_city, location_state, location_country } = place.data?.[0] ?? profile;
  return { ...profile, location_city, location_state, location_country };
}

/** Adds like/save counts and the viewer's own like/save state to raw post rows. */
async function decorate(rows: Array<FeedPost & { post_likes: { count: number }[]; post_comments: { count: number }[] }>, viewerId: string): Promise<FeedPost[]> {
  const ids = rows.map((r) => r.id);
  const [likes, saves] = ids.length
    ? await Promise.all([
        supabase.from('post_likes').select('post_id').eq('user_id', viewerId).in('post_id', ids),
        supabase.from('post_saves').select('post_id').eq('user_id', viewerId).in('post_id', ids),
      ])
    : [{ data: [] }, { data: [] }];
  const liked = new Set((likes.data ?? []).map((l: { post_id: string }) => l.post_id));
  const saved = new Set((saves.data ?? []).map((l: { post_id: string }) => l.post_id));
  return rows.map(({ post_likes, post_comments, ...r }) => ({
    ...r,
    like_count: post_likes?.[0]?.count ?? 0,
    comment_count: post_comments?.[0]?.count ?? 0,
    liked_by_me: liked.has(r.id),
    saved_by_me: saved.has(r.id),
  }));
}

export async function fetchUserPosts(userId: string, viewerId: string): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from('posts')
    .select(`id, user_id, content, image_url, domain, created_at, ${AUTHOR}, post_likes(count), post_comments(count)`)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return decorate((data ?? []) as unknown as Parameters<typeof decorate>[0], viewerId);
}

/** The signed-in member's saved posts, newest save first (post_saves is readable only by its owner under RLS). */
export async function fetchSavedPosts(userId: string): Promise<FeedPost[]> {
  const { data: saves, error } = await supabase.from('post_saves').select('post_id, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  const ids = (saves ?? []).map((s) => s.post_id);
  if (!ids.length) return [];
  const { data, error: e2 } = await supabase
    .from('posts')
    .select(`id, user_id, content, image_url, domain, created_at, ${AUTHOR}, post_likes(count), post_comments(count)`)
    .in('id', ids);
  if (e2) throw e2;
  const order = new Map(ids.map((id, i) => [id, i]));
  const rows = ((data ?? []) as unknown as Parameters<typeof decorate>[0]).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return decorate(rows, userId);
}

/** Recently joined members to suggest on the Search tab before the user types. */
export async function fetchNewMembers(excludeId: string, limit = 12): Promise<Author[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, username, role, avatar_url')
    .neq('id', excludeId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Author[];
}

/** Accepted follows only, for any member (follow_requests itself is readable only by the two people involved). */
export async function fetchFollowCounts(userId: string) {
  const { data, error } = await supabase.rpc('get_follow_counts', { p_user_id: userId });
  if (error) throw error;
  const row = (data as { followers: number; following: number }[] | null)?.[0];
  return { followers: Number(row?.followers ?? 0), following: Number(row?.following ?? 0) };
}

export interface PersonRow {
  id: string;
  name: string;
  username: string;
  role: string | null;
  avatar_url: string | null;
}

/** Followers or following of a member. Empty for a private profile the viewer cannot see. */
export async function fetchFollowList(userId: string, kind: 'followers' | 'following'): Promise<PersonRow[]> {
  const { data, error } = await supabase.rpc('get_follow_list', { p_user_id: userId, p_kind: kind });
  if (error) throw error;
  return (data ?? []) as PersonRow[];
}

/** Members the signed-in user has blocked. */
export async function fetchBlockedAccounts(): Promise<(PersonRow & { blocked_at: string })[]> {
  const { data, error } = await supabase.rpc('get_blocked_accounts');
  if (error) throw error;
  return (data ?? []) as (PersonRow & { blocked_at: string })[];
}

export async function unblockMember(myId: string, memberId: string) {
  const { error } = await supabase.from('blocked_users').delete().eq('blocker_user_id', myId).eq('blocked_user_id', memberId);
  if (error) throw error;
}

export interface ProfileDetailsUpdate {
  name: string;
  role: string;
  bio: string | null;
  profession_type: string;
  location_city: string;
  location_state: string | null;
  location_country: string;
  skills: string[];
  domains: string[];
  portfolio_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
}

export async function updateProfileDetails(userId: string, v: ProfileDetailsUpdate) {
  const location = [v.location_city, v.location_state, v.location_country].filter(Boolean).join(', ');
  const { error } = await supabase
    .from('profiles')
    .update({ ...v, location, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw error;
}

export async function updateProfileBasics(userId: string, values: { name: string; role: string | null; bio: string | null }) {
  const { error } = await supabase.from('profiles').update({ ...values, updated_at: new Date().toISOString() }).eq('id', userId);
  if (error) throw error;
}
