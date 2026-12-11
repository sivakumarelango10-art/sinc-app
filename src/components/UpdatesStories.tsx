import React, { useEffect, useMemo, useRef, useState } from 'react';
import { STORY_CAPTION_MAX_LENGTH, STORY_IMAGE_TYPES, STORY_VIDEO_TYPES, validateStoryMedia } from '@sinc/shared';
import { Plus, ImagePlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UPDATE_CATEGORIES, getUpdateCategoryLabel } from '../data/updatesData';
import Dialog from './moderation/Dialog';
import { supabase } from '../lib/supabase';
import {
  classifyUpdateError,
  createUpdate,
  getActiveUpdates,
  getViewedUpdateIds,
  removeUpdateMedia,
  signUpdateMedia,
  subscribeToUpdates,
  uploadUpdateMedia,
  UpdateRecord
} from '../lib/updatesService';

export type UpdateProfile = UpdateRecord['profile'];
export type UpdateItem = UpdateRecord;

export interface UpdateGroup {
  user?: UpdateProfile | null;
  updates: UpdateItem[];
}

export interface UpdatesStoriesProps {
  selectedUpdateCategory?: string;
  onSelectUpdateCategory: (categoryId: string) => void;
  onOpenStoryViewer: (group: UpdateGroup, allGroups: UpdateGroup[]) => void;
}

function initials(profile?: UpdateProfile | null): string {
  return (profile?.name || profile?.username || 'User')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/** One bubble per author, oldest story first inside each, unseen authors first. Your own always leads. */
function groupByUser(updates: UpdateItem[], viewed: Set<string>, me?: string): UpdateGroup[] {
  const groups = new Map<string, UpdateGroup>();
  [...updates]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .forEach((update) => {
      if (!groups.has(update.user_id)) groups.set(update.user_id, { user: update.profile, updates: [] });
      groups.get(update.user_id)!.updates.push(update);
    });
  const unseen = (g: UpdateGroup) => g.updates.some((u) => !viewed.has(u.id));
  return Array.from(groups.values()).sort((a, b) => {
    const am = a.updates[0].user_id === me ? 1 : 0;
    const bm = b.updates[0].user_id === me ? 1 : 0;
    if (am !== bm) return bm - am;
    return Number(unseen(b)) - Number(unseen(a));
  });
}

const ACCEPT = [...STORY_IMAGE_TYPES, ...STORY_VIDEO_TYPES].join(',');

/** Create-a-story dialog: pick, preview, caption, topic, upload with progress, cancel. */
function StoryComposer({ open, onClose, onPosted }: { open: boolean; onClose: () => void; onPosted: () => void }) {
  const { user: currentUser } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [categoryId, setCategoryId] = useState('tech');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // One-time explicit acceptance of the Terms and Community Guidelines (Google Play UGC policy).
  // The database refuses stories until profiles.community_terms_accepted_at is set.
  const [termsNeeded, setTermsNeeded] = useState<boolean | null>(null);
  const [termsChecked, setTermsChecked] = useState(false);

  useEffect(() => {
    if (!open || !currentUser?.id) return;
    supabase
      .from('profiles')
      .select('community_terms_accepted_at')
      .eq('id', currentUser.id)
      .maybeSingle()
      // If the column is not deployed yet (migration 20261211000008 pending), skip the client step;
      // once it is deployed the database enforces acceptance for every story.
      .then(({ data, error }) => setTermsNeeded(error ? false : !(data as { community_terms_accepted_at?: string | null } | null)?.community_terms_accepted_at));
  }, [open, currentUser?.id]);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = () => {
    setFile(null);
    setCaption('');
    setProgress(null);
    setError(null);
  };
  const close = () => {
    if (progress != null) return; // uploading: wait for it
    reset();
    onClose();
  };

  async function pick(f: File | null) {
    setError(null);
    if (!f) return;
    let durationMs: number | null = null;
    if (f.type.startsWith('video/')) {
      durationMs = await new Promise<number | null>((resolve) => {
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.onloadedmetadata = () => resolve(Number.isFinite(v.duration) ? v.duration * 1000 : null);
        v.onerror = () => resolve(null);
        v.src = URL.createObjectURL(f);
      });
    }
    const problem = validateStoryMedia({ type: f.type, size: f.size, durationMs });
    if (problem) return setError(problem);
    setFile(f);
  }

  async function publish() {
    if (!currentUser?.id || (!caption.trim() && !file)) return;
    setError(null);
    const id = crypto.randomUUID();
    let uploaded: string | null = null;
    try {
      if (termsNeeded) {
        const accepted = await supabase.from('profiles').update({ community_terms_accepted_at: new Date().toISOString() }).eq('id', currentUser.id);
        if (accepted.error) throw accepted.error;
        setTermsNeeded(false);
      }
      setProgress(file ? 0 : null);
      if (file) {
        const up = await uploadUpdateMedia(file, currentUser.id, id, setProgress);
        if (up.error) throw up.error;
        uploaded = up.data!.path;
      }
      const res = await createUpdate({
        id,
        userId: currentUser.id,
        categoryId,
        content: caption.trim(),
        mediaUrl: uploaded,
        mediaType: file ? (file.type.startsWith('video/') ? 'video' : 'image') : 'none'
      });
      if (res.error) throw res.error;
      setProgress(null);
      reset();
      onPosted();
      onClose();
    } catch (e: any) {
      if (uploaded) await removeUpdateMedia(uploaded, currentUser.id);
      setProgress(null);
      const type = classifyUpdateError(e);
      if (e?.hint === 'blocked_terms' || String(e?.message || '').includes('not allowed on SINC')) return setError(e.message);
      setError(type === 'authentication' ? 'Sign in again before posting.' : type === 'network' ? 'Connection lost. Try again.' : 'Could not post your story. Try again.');
    }
  }

  const busy = progress != null;
  return (
    <Dialog
      open={open}
      onClose={close}
      title="New story"
      description="Visible for 24 hours to people who can see your profile."
      footer={
        <>
          <button type="button" className="sinc-btn sinc-btn-secondary" onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="button" className="sinc-btn sinc-btn-primary" onClick={publish} disabled={busy || termsNeeded === null || (termsNeeded && !termsChecked) || (!caption.trim() && !file)}>
            {busy ? (file ? `Uploading ${Math.round((progress ?? 0) * 100)}%` : 'Posting…') : 'Share story'}
          </button>
        </>
      }
    >
      <div className="story-composer">
        <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        {preview ? (
          <div className="story-composer-preview">
            {file?.type.startsWith('video/') ? <video src={preview} muted loop autoPlay playsInline /> : <img src={preview} alt="Selected media preview" />}
            {caption.trim() ? <p className="story-composer-caption">{caption}</p> : null}
            {!busy ? (
              <button type="button" className="story-composer-remove" aria-label="Remove media" onClick={() => setFile(null)}>
                <X size={16} />
              </button>
            ) : null}
            {busy ? (
              <div className="story-composer-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((progress ?? 0) * 100)}>
                <span style={{ width: `${Math.round((progress ?? 0) * 100)}%` }} />
              </div>
            ) : null}
          </div>
        ) : (
          <button type="button" className="story-composer-pick" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={28} aria-hidden="true" />
            <strong>Add a photo or video</strong>
            <span>JPEG, PNG, WebP, HEIC, MP4, MOV or WebM · up to 50 MB · videos up to 60 s</span>
          </button>
        )}
        <label className="sinc-field">
          <span className="sinc-field-label">Caption</span>
          <textarea className="sinc-textarea" value={caption} maxLength={STORY_CAPTION_MAX_LENGTH} onChange={(e) => setCaption(e.target.value)} placeholder="Say something about it (optional with media)" rows={3} disabled={busy} />
          <span className="sinc-field-hint">{caption.length} / {STORY_CAPTION_MAX_LENGTH}</span>
        </label>
        <div className="sinc-field">
          <span className="sinc-field-label">Topic</span>
          <div className="story-topic-row" role="radiogroup" aria-label="Topic">
            {UPDATE_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
              <button key={c.id} type="button" role="radio" aria-checked={categoryId === c.id} className={`update-filter-pill ${categoryId === c.id ? 'selected' : ''}`} onClick={() => setCategoryId(c.id)} disabled={busy}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <p className="story-composer-error" role="alert">
            {error}
          </p>
        ) : null}
        {termsNeeded ? (
          <label className="story-composer-terms">
            <input type="checkbox" checked={termsChecked} onChange={(e) => setTermsChecked(e.target.checked)} />
            <span>
              <strong>I agree to the <a href="/terms" target="_blank" rel="noreferrer">Terms and Community Guidelines</a></strong>
              No harassment, hate, sexual content, violence or spam. Content that breaks the rules is removed and repeat offenders lose access.
            </span>
          </label>
        ) : null}
        <p className="story-composer-note">
          Stories must follow the <a href="/terms">Terms and Community Guidelines</a>. Anyone can report a story; reported stories are reviewed and removed if they break the rules.
        </p>
      </div>
    </Dialog>
  );
}

export default function UpdatesStories({ selectedUpdateCategory = 'all', onSelectUpdateCategory, onOpenStoryViewer }: UpdatesStoriesProps) {
  const { user: currentUser, isAuthenticated } = useAuth();
  const [updates, setUpdates] = useState<UpdateItem[]>([]);
  const [viewedIds, setViewedIds] = useState<Set<string>>(new Set());
  const [avatars, setAvatars] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [composerOpen, setComposerOpen] = useState(false);

  const loadUpdates = async () => {
    setError('');
    const result = await getActiveUpdates();
    if (result.error) {
      const type = classifyUpdateError(result.error);
      setError(type === 'authentication' ? 'Sign in again to load stories.' : 'Stories could not be loaded.');
    }
    const next = result.data || [];
    setUpdates(next);
    setViewedIds(await getViewedUpdateIds(next.map((u) => u.id), currentUser?.id));
    setLoading(false);
    // First story of each author doubles as the bubble thumbnail when they have no avatar.
    const firstImages = next.filter((u) => u.media_type === 'image').map((u) => u.media_url);
    setAvatars(await signUpdateMedia(firstImages));
  };

  useEffect(() => {
    loadUpdates();
    const unsubscribe = subscribeToUpdates(loadUpdates);
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  // Drop stories the moment they expire.
  useEffect(() => {
    const nextExpiry = updates
      .map((u) => new Date(u.expires_at).getTime())
      .filter((t) => t > Date.now())
      .sort((a, b) => a - b)[0];
    if (!nextExpiry) return undefined;
    const timer = window.setTimeout(loadUpdates, Math.max(0, nextExpiry - Date.now() + 50));
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [updates]);

  const filtered = useMemo(
    () => (selectedUpdateCategory === 'all' ? updates : updates.filter((u) => u.category_id === selectedUpdateCategory)),
    [selectedUpdateCategory, updates]
  );
  const groups = useMemo(() => groupByUser(filtered, viewedIds, currentUser?.id), [filtered, viewedIds, currentUser?.id]);
  const mine = groups.find((g) => g.updates[0].user_id === currentUser?.id);
  const others = groups.filter((g) => g !== mine);
  const categoryLabel = getUpdateCategoryLabel(selectedUpdateCategory);
  const me = currentUser as unknown as { name?: string; username?: string; avatar_url?: string | null; avatarUrl?: string | null } | null;
  const myAvatar = me?.avatar_url || me?.avatarUrl || null;

  const bubble = (group: UpdateGroup) => {
    const unseen = group.updates.some((u) => !viewedIds.has(u.id));
    const thumb = group.user?.avatar_url || avatars.get(group.updates.find((u) => u.media_type === 'image')?.media_url || '') || null;
    const name = group.user?.name || group.user?.username || 'Member';
    return (
      <li key={group.updates[0].user_id}>
        <button
          type="button"
          className="story-bubble"
          onClick={() => onOpenStoryViewer(group, groups)}
          aria-label={`${name}, ${group.updates.length} ${group.updates.length === 1 ? 'story' : 'stories'}${unseen ? ', new' : ', seen'}`}
        >
          <span className={`story-bubble-ring ${unseen ? 'is-unseen' : 'is-seen'}`}>
            <span className="story-bubble-avatar">{thumb ? <img src={thumb} alt="" /> : initials(group.user)}</span>
          </span>
          <span className="story-bubble-name">{name.split(' ')[0]}</span>
        </button>
      </li>
    );
  };

  return (
    <section className="updates-panel" aria-labelledby="updates-title">
      <div className="updates-heading">
        <div>
          <span className="updates-kicker">Live for 24 hours</span>
          <h2 id="updates-title">Updates</h2>
        </div>
        <span className="updates-count">
          {others.length} {others.length === 1 ? 'person' : 'people'} sharing
        </span>
      </div>

      <div className="update-filter-pills" aria-label="Filter stories by topic">
        {UPDATE_CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={`update-filter-pill ${c.id === selectedUpdateCategory ? 'selected' : ''}`} aria-pressed={c.id === selectedUpdateCategory} onClick={() => onSelectUpdateCategory(c.id)}>
            {c.name}
          </button>
        ))}
      </div>

      {error ? (
        <div className="updates-empty-state updates-error" role="alert">
          <span>{error}</span>
          <button type="button" className="sinc-btn sinc-btn-secondary" onClick={loadUpdates}>
            Try again
          </button>
        </div>
      ) : (
        <ul className="story-tray" aria-label="Stories" aria-busy={loading}>
          {isAuthenticated ? (
            <li>
              <button
                type="button"
                className="story-bubble"
                onClick={() => (mine ? onOpenStoryViewer(mine, groups) : setComposerOpen(true))}
                aria-label={mine ? 'View your story' : 'Add to your story'}
              >
                <span className={`story-bubble-ring ${mine ? 'is-seen is-mine' : 'is-empty'}`}>
                  <span className="story-bubble-avatar">{myAvatar ? <img src={myAvatar} alt="" /> : initials({ name: me?.name || 'You' } as UpdateProfile)}</span>
                </span>
                <span
                  className="story-bubble-add"
                  aria-hidden="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setComposerOpen(true);
                  }}
                >
                  <Plus size={12} strokeWidth={3} />
                </span>
                <span className="story-bubble-name">Your story</span>
              </button>
            </li>
          ) : null}
          {loading
            ? Array.from({ length: 5 }, (_, i) => (
                <li key={`s${i}`} aria-hidden="true">
                  <span className="story-bubble">
                    <span className="story-bubble-ring is-skeleton" />
                    <span className="story-bubble-name is-skeleton" />
                  </span>
                </li>
              ))
            : others.map(bubble)}
          {!loading && others.length === 0 ? (
            <li className="story-tray-empty">No {selectedUpdateCategory === 'all' ? '' : `${categoryLabel} `}stories right now. Share what you are working on.</li>
          ) : null}
        </ul>
      )}

      <StoryComposer open={composerOpen} onClose={() => setComposerOpen(false)} onPosted={loadUpdates} />
    </section>
  );
}
