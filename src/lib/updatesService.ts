import { STORY_BUCKET, STORY_SIGNED_URL_TTL_SECONDS, storyMediaPath, storyMediaPathFromUrl } from '@sinc/shared';
import { supabase, isSupabaseConfigured, supabaseProjectUrl, supabasePublishableKey } from './supabase';

/** Stories are called Updates in the product. Media lives in a private bucket (migration 20261211000008). */
export const UPDATE_MEDIA_BUCKET = STORY_BUCKET;

const UPDATE_COLUMNS = 'id, user_id, category_id, content, media_url, media_type, created_at, expires_at';

export interface UpdateRecord {
  id: string;
  user_id: string;
  category_id: string;
  content: string | null;
  media_url: string | null;
  media_type: string;
  created_at: string;
  expires_at: string;
  profile?: {
    id: string;
    name: string;
    username: string;
    avatar_url: string | null;
    is_verified?: boolean;
  };
}

function logSupabaseError(operation: string, error: any) {
  if (!error) return;
  console.error('[Updates] Supabase request failed', {
    operation,
    supabaseErrorCode: error.code || null,
    message: error.message || null,
    details: error.details || null,
    hint: error.hint || null,
    httpStatus: error.status || null
  });
}

async function getAuthenticatedUserId(operation: string, expectedUserId: string | null = null): Promise<{ userId: string | null; error: any }> {
  const { data, error } = await supabase.auth.getUser();
  if (error) {
    logSupabaseError(operation, error);
    return { userId: null, error };
  }

  const authenticatedUserId = data?.user?.id || null;
  if (!authenticatedUserId || (expectedUserId && authenticatedUserId !== expectedUserId)) {
    const authError: any = new Error('No matching authenticated Supabase user is available.');
    authError.status = 401;
    logSupabaseError(operation, authError);
    return { userId: null, error: authError };
  }

  return { userId: authenticatedUserId, error: null };
}

async function attachProfiles(updates: any[]): Promise<UpdateRecord[]> {
  if (updates.length === 0) return updates;
  const userIds = [...new Set(updates.map((update) => update.user_id).filter(Boolean))];
  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, name, username, avatar_url')
    .in('id', userIds);

  if (error) {
    logSupabaseError('load update profiles', error);
  }

  const profilesById = new Map((profiles || []).map((profile: any) => [profile.id, profile]));
  return updates.map((update) => normalizeUpdate({ ...update, profile: profilesById.get(update.user_id) }));
}

function normalizeUpdate(update: any): UpdateRecord {
  const profile = update.profile || {};
  return {
    ...update,
    profile: {
      id: profile.id || update.user_id,
      name: profile.name || profile.username || 'User',
      username: profile.username || '',
      avatar_url: profile.avatar_url || null,
      is_verified: Boolean(profile.is_verified)
    }
  };
}

export async function getActiveUpdates(): Promise<{ data: UpdateRecord[]; error: any }> {
  if (!isSupabaseConfigured) return { data: [], error: null };

  const { data, error } = await supabase
    .from('updates')
    .select(UPDATE_COLUMNS)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: true });

  if (error) {
    logSupabaseError('load active updates', error);
    return { data: [], error };
  }

  return { data: await attachProfiles(data || []), error: null };
}

export interface CreateUpdateParams {
  id?: string;
  userId: string;
  categoryId: string;
  content?: string;
  mediaUrl?: string | null;
  mediaType?: string;
}

export async function createUpdate({
  id,
  userId,
  categoryId,
  content,
  mediaUrl = null,
  mediaType = 'none'
}: CreateUpdateParams): Promise<{ data: UpdateRecord | null; error: any }> {
  if (!isSupabaseConfigured || !userId) return { data: null, error: new Error('Updates require an authenticated Supabase user.') };

  const authenticated = await getAuthenticatedUserId('create update', userId);
  if (authenticated.error) return { data: null, error: authenticated.error };

  const updateId = id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `upd_${Date.now()}`);
  const { data, error } = await supabase
    .from('updates')
    .insert({
      id: updateId,
      user_id: authenticated.userId,
      category_id: categoryId,
      content: content?.trim() || null,
      media_url: mediaUrl || null,
      media_type: mediaType,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    })
    .select(UPDATE_COLUMNS)
    .single();

  if (error) {
    logSupabaseError('create update', error);
    return { data: null, error };
  }

  const [withProfile] = await attachProfiles([data]);
  return { data: withProfile, error: null };
}

/**
 * Uploads story media to the private bucket with real progress (XHR upload events), and returns
 * the storage path. The path, not a public URL, is what gets stored in updates.media_url.
 */
export async function uploadUpdateMedia(
  file: File,
  userId: string,
  updateId: string,
  onProgress?: (fraction: number) => void
): Promise<{ data: { path: string } | null; error: any }> {
  if (!isSupabaseConfigured || !file || !userId || !updateId) {
    return { data: null, error: new Error('Media uploads require an authenticated Supabase user.') };
  }
  const authenticated = await getAuthenticatedUserId('upload update media', userId);
  if (authenticated.error) return { data: null, error: authenticated.error };
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { data: null, error: Object.assign(new Error('Sign in again to upload.'), { status: 401 }) };

  const path = storyMediaPath(authenticated.userId!, updateId, file.name);
  const url = `${supabaseProjectUrl}/storage/v1/object/${UPDATE_MEDIA_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;
  const error = await new Promise<any>((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', supabasePublishableKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve(null) : resolve(Object.assign(new Error(xhr.responseText || 'Upload failed'), { status: xhr.status })));
    xhr.onerror = () => resolve(Object.assign(new Error('Network error while uploading'), { status: 0 }));
    xhr.send(file);
  });
  if (error) {
    logSupabaseError('upload update media', error);
    return { data: null, error };
  }
  onProgress?.(1);
  return { data: { path }, error: null };
}

/**
 * Short-lived signed URLs for story media (the bucket is private; the storage policy only signs
 * media of live stories the viewer may see). Accepts stored paths and legacy public URLs.
 */
export async function signUpdateMedia(mediaUrls: (string | null | undefined)[]): Promise<Map<string, string>> {
  const pairs = mediaUrls.map((u) => [u, storyMediaPathFromUrl(u)] as const).filter((p): p is readonly [string, string] => !!p[0] && !!p[1]);
  const out = new Map<string, string>();
  if (!pairs.length) return out;
  const { data, error } = await supabase.storage.from(UPDATE_MEDIA_BUCKET).createSignedUrls([...new Set(pairs.map((p) => p[1]))], STORY_SIGNED_URL_TTL_SECONDS);
  if (error) {
    logSupabaseError('sign update media', error);
    return out;
  }
  const byPath = new Map((data || []).filter((d) => d.signedUrl).map((d) => [d.path as string, d.signedUrl as string]));
  pairs.forEach(([original, path]) => byPath.has(path) && out.set(original, byPath.get(path)!));
  return out;
}

export interface UpdateViewer {
  viewer_id: string;
  viewed_at: string;
  profile: { id: string; name: string; username: string; avatar_url: string | null } | null;
}

/** Who has seen one of your stories. RLS returns rows only to the story's author (and each viewer's own row). */
export async function getUpdateViewers(updateId: string): Promise<{ data: UpdateViewer[]; error: any }> {
  const { data, error } = await supabase
    .from('update_views')
    .select('viewer_id, viewed_at, profile:profiles!update_views_viewer_id_fkey(id, name, username, avatar_url)')
    .eq('update_id', updateId)
    .order('viewed_at', { ascending: false })
    .limit(200);
  if (error) logSupabaseError('load update viewers', error);
  return { data: (data as unknown as UpdateViewer[]) || [], error };
}

export async function removeUpdateMedia(path: string, userId: string): Promise<{ error: any }> {
  if (!isSupabaseConfigured || !path || !userId) return { error: null };
  const authenticated = await getAuthenticatedUserId('remove failed update media', userId);
  if (authenticated.error) return { error: authenticated.error };

  const { error } = await supabase.storage.from(UPDATE_MEDIA_BUCKET).remove([path]);
  if (error) logSupabaseError('remove failed update media', error);
  return { error };
}

export function classifyUpdateError(error: any): string {
  const message = String(error?.message || error || '').toLowerCase();
  if (message.includes('bucket not found')) return 'storage-bucket-missing';
  if (message.includes('jwt') || message.includes('auth') || (error as any)?.status === 401) return 'authentication';
  if ((error as any)?.status >= 500 || message.includes('network') || message.includes('fetch')) return 'network';
  return 'database';
}

export async function deleteUpdate(updateId: string, userId?: string): Promise<{ error: any }> {
  if (!isSupabaseConfigured || !updateId) return { error: new Error('Unable to delete this update.') };
  const authenticated = await getAuthenticatedUserId('delete update', userId || '');
  if (authenticated.error) return { error: authenticated.error };
  const { data: row } = await supabase.from('updates').select('media_url').eq('id', updateId).eq('user_id', authenticated.userId).maybeSingle();
  const { error } = await supabase.from('updates').delete().eq('id', updateId).eq('user_id', authenticated.userId);
  if (error) {
    logSupabaseError('delete update', error);
    return { error };
  }
  // Remove the media file too, so a deleted story leaves nothing behind in storage.
  const path = storyMediaPathFromUrl((row as { media_url?: string | null } | null)?.media_url);
  if (path) await supabase.storage.from(UPDATE_MEDIA_BUCKET).remove([path]);
  return { error: null };
}

export async function recordUpdateView(updateId: string, viewerId?: string | null): Promise<{ error: any }> {
  if (!isSupabaseConfigured || !updateId) return { error: null };

  const { data: authData, error: authError } = await supabase.auth.getUser();
  const authenticatedUserId = authData?.user?.id || null;
  if (authError || !authenticatedUserId) {
    logSupabaseError('record update view auth check', authError || new Error('No authenticated Supabase user.'));
    return { error: authError || new Error('No authenticated Supabase user.') };
  }


  const { error } = await supabase
    .from('update_views')
    .insert({ update_id: updateId, viewer_id: authenticatedUserId });

  if (error?.code === '23505') return { error: null };
  if (error) {
    console.error('[Updates] Supabase request failed', {
      operation: 'record update view',
      authenticatedUserId,
      viewerId: authenticatedUserId,
      updateId,
      supabaseErrorCode: error.code || null,
      message: error.message || null,
      details: error.details || null,
      hint: error.hint || null,
      httpStatus: (error as any).status || null
    });
  }
  return { error };
}

export async function getViewedUpdateIds(updateIds: string[], viewerId?: string | null): Promise<Set<string>> {
  if (!isSupabaseConfigured || !viewerId || updateIds.length === 0) return new Set();
  const { data, error } = await supabase
    .from('update_views')
    .select('update_id')
    .eq('viewer_id', viewerId)
    .in('update_id', updateIds);
  if (error) {
    logSupabaseError('load viewed update ids', error);
    return new Set();
  }
  return new Set((data || []).map((view: any) => view.update_id));
}

export function subscribeToUpdates(onChange: (payload: any) => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel('public:updates')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'updates' }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
