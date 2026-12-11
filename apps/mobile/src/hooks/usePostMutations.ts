import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { setLike, setSaved, type FeedPost } from '@/features/api';
import { useAuth } from '@/providers/AuthProvider';

type FeedCache = InfiniteData<FeedPost[]> | FeedPost[] | FeedPost | null | undefined;

function patch(cache: FeedCache, id: string, fn: (p: FeedPost) => FeedPost): FeedCache {
  if (!cache) return cache;
  if (Array.isArray(cache)) return cache.map((p) => (p.id === id ? fn(p) : p));
  if ('pages' in cache) return { ...cache, pages: cache.pages.map((pg) => pg.map((p) => (p.id === id ? fn(p) : p))) };
  return cache.id === id ? fn(cache) : cache;
}

/** Optimistic like / save shared by the feed, post detail and profile lists. Rolls back on failure. */
export function usePostMutations() {
  const qc = useQueryClient();
  const { user } = useAuth();

  const optimistic = async (id: string, fn: (p: FeedPost) => FeedPost) => {
    await qc.cancelQueries({ queryKey: ['posts'] });
    const snapshot = qc.getQueriesData<FeedCache>({ queryKey: ['posts'] });
    qc.setQueriesData<FeedCache>({ queryKey: ['posts'] }, (c) => patch(c, id, fn));
    return { snapshot };
  };
  const rollback = (_e: unknown, _v: unknown, ctx?: { snapshot: [readonly unknown[], FeedCache][] }) => {
    ctx?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
  };

  const like = useMutation({
    mutationFn: (p: FeedPost) => setLike(p.id, user!.id, !p.liked_by_me, p.user_id),
    onMutate: (p) => optimistic(p.id, (x) => ({ ...x, liked_by_me: !x.liked_by_me, like_count: Math.max(0, x.like_count + (x.liked_by_me ? -1 : 1)) })),
    onError: rollback,
  });
  const save = useMutation({
    mutationFn: (p: FeedPost) => setSaved(p.id, user!.id, !p.saved_by_me),
    onMutate: (p) => optimistic(p.id, (x) => ({ ...x, saved_by_me: !x.saved_by_me })),
    onError: rollback,
    // The Saved collection gains or loses a post, so refetch it rather than patching in place.
    onSettled: () => qc.invalidateQueries({ queryKey: ['posts', 'saved'] }),
  });
  return { toggleLike: like.mutate, toggleSave: save.mutate };
}
