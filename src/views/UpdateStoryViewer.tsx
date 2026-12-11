import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { STORY_IMAGE_DURATION_MS, relativeTime, storyTimeLeft } from '@sinc/shared';
import { ChevronLeft, ChevronRight, Eye, Flag, MoreHorizontal, Pause, Play, Trash2, UserX, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { deleteUpdate, getUpdateViewers, recordUpdateView, signUpdateMedia, type UpdateViewer } from '../lib/updatesService';
import { getUpdateCategoryLabel } from '../data/updatesData';
import { blockUser } from '../lib/blockService';
import ReportDialog from '../components/moderation/ReportDialog';
import Dialog from '../components/moderation/Dialog';
import type { UpdateGroup, UpdateItem } from '../components/UpdatesStories';

export interface UpdateStoryViewerProps {
  initialGroup?: UpdateGroup | null;
  groups?: UpdateGroup[];
  onClose: () => void;
}

function initials(name?: string | null) {
  return (name || 'User')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Full-screen story viewer.
 * Tap (or click) the left third to go back, anywhere else to go forward; hold to pause.
 * Keys: ← → navigate, Space pauses, M mutes, Esc closes. Progress pauses while a menu is open.
 * Views are recorded once per story (update_views); authors see who viewed.
 */
export default function UpdateStoryViewer({ initialGroup, groups, onClose }: UpdateStoryViewerProps) {
  const { user: currentUser } = useAuth();
  const all = useMemo(() => (Array.isArray(groups) && groups.length ? groups : initialGroup ? [initialGroup] : []), [groups, initialGroup]);
  const [userIndex, setUserIndex] = useState(() => Math.max(0, all.findIndex((g) => g.updates[0]?.user_id === initialGroup?.updates[0]?.user_id)));
  const [storyIndex, setStoryIndex] = useState(0);
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [mediaUrls, setMediaUrls] = useState<Map<string, string>>(new Map());
  const [mediaState, setMediaState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewers, setViewers] = useState<UpdateViewer[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const startRef = useRef<number>(0);
  const elapsedRef = useRef<number>(0);

  const group = all[userIndex];
  const stories: UpdateItem[] = useMemo(() => (group?.updates || []).filter((u) => !removed.has(u.id)), [group, removed]);
  const story = stories[storyIndex];
  const isOwn = !!story && story.user_id === currentUser?.id;
  const name = group?.user?.name || group?.user?.username || 'Member';
  const overlayOpen = menuOpen || reportOpen || viewersOpen || confirmDelete;
  const isPaused = paused || held || overlayOpen || mediaState !== 'ready';

  // Signed URLs for every media item in the viewer (bucket is private).
  useEffect(() => {
    signUpdateMedia(all.flatMap((g) => g.updates.map((u) => u.media_url))).then(setMediaUrls);
  }, [all]);

  const goNext = useCallback(() => {
    if (storyIndex < stories.length - 1) return setStoryIndex((i) => i + 1);
    if (userIndex < all.length - 1) {
      setUserIndex((i) => i + 1);
      return setStoryIndex(0);
    }
    onClose();
  }, [storyIndex, stories.length, userIndex, all.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) return setStoryIndex((i) => i - 1);
    if (userIndex > 0) {
      setUserIndex((i) => i - 1);
      setStoryIndex(0);
    }
  }, [storyIndex, userIndex]);

  // Reset per story; record the view; text stories are ready immediately.
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    elapsedRef.current = 0;
    setMediaState(story.media_url ? 'loading' : 'ready');
    setViewers(null);
    if (!isOwn && new Date(story.expires_at).getTime() > Date.now()) recordUpdateView(story.id, currentUser?.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  // Image / text timer (videos drive progress from the element itself).
  useEffect(() => {
    if (!story || story.media_type === 'video' || isPaused) return undefined;
    startRef.current = performance.now();
    let raf = 0;
    const tick = () => {
      const elapsed = elapsedRef.current + (performance.now() - startRef.current);
      const p = Math.min(1, elapsed / STORY_IMAGE_DURATION_MS);
      setProgress(p);
      if (p >= 1) return goNext();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      elapsedRef.current += performance.now() - startRef.current;
    };
  }, [story, isPaused, goNext]);

  // Video play / pause follows the viewer state.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    if (isPaused) v.pause();
    else v.play().catch(() => setPaused(true));
  }, [isPaused, muted, story?.id, mediaState]);

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (overlayOpen) return;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') goNext();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'm') setMuted((m) => !m);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, onClose, overlayOpen]);

  // Lock page scroll while open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (viewersOpen && story && isOwn) getUpdateViewers(story.id).then((r) => setViewers(r.data));
  }, [viewersOpen, story, isOwn]);

  if (!story) {
    return createPortal(
      <div className="story-viewer" role="dialog" aria-modal="true" aria-label="Story">
        <div className="story-viewer-empty">
          <p>This story is no longer available.</p>
          <button type="button" className="sinc-btn sinc-btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>,
      document.body
    );
  }

  const src = story.media_url ? mediaUrls.get(story.media_url) : undefined;
  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (held) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width / 3) goPrev();
    else goNext();
  };

  async function remove() {
    if (!story) return;
    const res = await deleteUpdate(story.id, currentUser?.id);
    setConfirmDelete(false);
    if (res.error) return setNotice('Could not delete this story. Try again.');
    setRemoved((r) => new Set(r).add(story.id));
    if (stories.length <= 1) onClose();
    else setStoryIndex((i) => Math.min(i, stories.length - 2));
  }

  async function block() {
    if (!story) return;
    setMenuOpen(false);
    if (!currentUser?.id) return;
    const res = await blockUser(currentUser.id, story.user_id);
    setNotice(res.success ? `${name} is blocked. You won't see their stories or posts.` : 'Could not block this member.');
    if (res.success) setTimeout(onClose, 1200);
  }

  return createPortal(
    <div className="story-viewer" role="dialog" aria-modal="true" aria-label={`Story by ${name}`}>
      <div className="story-viewer-stage">
        {/* Progress */}
        <div className="story-viewer-progress" aria-label={`Story ${storyIndex + 1} of ${stories.length}`}>
          {stories.map((s, i) => (
            <span key={s.id} className="story-viewer-progress-track">
              <span className="story-viewer-progress-fill" style={{ transform: `scaleX(${i < storyIndex ? 1 : i === storyIndex ? progress : 0})` }} />
            </span>
          ))}
        </div>

        {/* Header */}
        <header className="story-viewer-header">
          <span className="story-viewer-avatar">{group.user?.avatar_url ? <img src={group.user.avatar_url} alt="" /> : initials(name)}</span>
          <span className="story-viewer-meta">
            <strong>{name}</strong>
            <span>
              {relativeTime(story.created_at)} · {getUpdateCategoryLabel(story.category_id)}
              {isOwn ? ` · ${storyTimeLeft(story.expires_at)}` : ''}
            </span>
          </span>
          <span className="story-viewer-actions">
            <button type="button" className="story-viewer-icon" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'}>
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
            {story.media_type === 'video' ? (
              <button type="button" className="story-viewer-icon" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'}>
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
            ) : null}
            <button type="button" className="story-viewer-icon" onClick={() => setMenuOpen((o) => !o)} aria-label="Story options" aria-expanded={menuOpen}>
              <MoreHorizontal size={18} />
            </button>
            <button type="button" className="story-viewer-icon" onClick={onClose} aria-label="Close stories">
              <X size={20} />
            </button>
          </span>
          {menuOpen ? (
            <div className="story-viewer-menu" role="menu">
              {isOwn ? (
                <button type="button" role="menuitem" className="is-danger" onClick={() => { setMenuOpen(false); setConfirmDelete(true); }}>
                  <Trash2 size={16} /> Delete story
                </button>
              ) : (
                <>
                  <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setReportOpen(true); }}>
                    <Flag size={16} /> Report story
                  </button>
                  <button type="button" role="menuitem" className="is-danger" onClick={block}>
                    <UserX size={16} /> Block {name.split(' ')[0]}
                  </button>
                </>
              )}
            </div>
          ) : null}
        </header>

        {/* Media */}
        <div
          className="story-viewer-media"
          onClick={onTap}
          onPointerDown={() => {
            const t = window.setTimeout(() => setHeld(true), 220);
            const up = () => {
              window.clearTimeout(t);
              window.setTimeout(() => setHeld(false), 0);
              window.removeEventListener('pointerup', up);
            };
            window.addEventListener('pointerup', up);
          }}
        >
          {story.media_type === 'image' && src ? (
            <img src={src} alt={story.content ? `Story: ${story.content}` : `Story by ${name}`} onLoad={() => setMediaState('ready')} onError={() => setMediaState('error')} draggable={false} />
          ) : null}
          {story.media_type === 'video' && src ? (
            <video
              ref={videoRef}
              src={src}
              playsInline
              muted={muted}
              onLoadedData={() => setMediaState('ready')}
              onError={() => setMediaState('error')}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration) setProgress(v.currentTime / v.duration);
              }}
              onEnded={goNext}
            />
          ) : null}
          {story.media_type === 'none' || !story.media_url ? <div className="story-viewer-text">{story.content}</div> : null}
          {story.media_url && (mediaState === 'error' || (mediaUrls.size > 0 && !src)) ? (
            <div className="story-viewer-unavailable">
              <p>This media is no longer available.</p>
              <button type="button" className="sinc-btn sinc-btn-secondary" onClick={(e) => { e.stopPropagation(); goNext(); }}>
                Next
              </button>
            </div>
          ) : null}
          {story.media_url && mediaState === 'loading' && src ? <span className="story-viewer-spinner" aria-label="Loading" /> : null}
          {story.media_url && story.content ? <p className="story-viewer-caption">{story.content}</p> : null}
          {held || paused ? <span className="story-viewer-paused" aria-live="polite">Paused</span> : null}
        </div>

        {/* Owner footer */}
        {isOwn ? (
          <footer className="story-viewer-footer">
            <button type="button" className="story-viewer-seen" onClick={() => setViewersOpen(true)}>
              <Eye size={16} /> Viewers
            </button>
          </footer>
        ) : null}

        <button type="button" className="story-viewer-nav is-prev" onClick={goPrev} aria-label="Previous story" disabled={userIndex === 0 && storyIndex === 0}>
          <ChevronLeft size={22} />
        </button>
        <button type="button" className="story-viewer-nav is-next" onClick={goNext} aria-label="Next story">
          <ChevronRight size={22} />
        </button>
        {notice ? (
          <p className="story-viewer-notice" role="status">
            {notice}
          </p>
        ) : null}
      </div>

      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} targetType="update" targetId={story.id} authorName={name} onBlockAuthor={block} />

      <Dialog open={viewersOpen} onClose={() => setViewersOpen(false)} title="Viewers" description="People who opened this story. Only you can see this list.">
        {viewers == null ? (
          <p className="story-viewers-empty">Loading…</p>
        ) : viewers.length === 0 ? (
          <p className="story-viewers-empty">No views yet.</p>
        ) : (
          <ul className="story-viewers">
            {viewers.map((v) => (
              <li key={v.viewer_id}>
                <span className="story-viewer-avatar is-small">{v.profile?.avatar_url ? <img src={v.profile.avatar_url} alt="" /> : initials(v.profile?.name)}</span>
                <span>
                  <strong>{v.profile?.name || 'Member'}</strong>
                  <small>{relativeTime(v.viewed_at)} ago</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Dialog>

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        tone="danger"
        title="Delete this story?"
        description="It disappears for everyone straight away. This cannot be undone."
        footer={
          <>
            <button type="button" className="sinc-btn sinc-btn-secondary" onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button type="button" className="sinc-btn sinc-btn-danger" onClick={remove}>
              Delete
            </button>
          </>
        }
      >
        <span />
      </Dialog>
    </div>,
    document.body
  );
}
