import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Home, Compass, MessageSquare, Bell, Bookmark, User, Settings, PlusCircle, CornerDownLeft, type LucideIcon,
} from 'lucide-react';
import { DOMAINS } from '@sinc/shared';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import DomainGlyph from './common/DomainGlyph';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tabId: string) => void;
  onOpenProfile: (profile: { id: string; name?: string; username?: string; avatar_url?: string | null }) => void;
  onOpenDomain: (domain: { id: string; name: string }) => void;
  onFullSearch: (query: string) => void;
}

type Item =
  | { kind: 'nav'; id: string; label: string; hint: string; icon: LucideIcon }
  | { kind: 'person'; id: string; label: string; hint: string; avatar: string | null; initials: string; raw: any }
  | { kind: 'domain'; id: string; label: string; hint: string; iconType: string }
  | { kind: 'search'; id: string; label: string; hint: string };

const NAV: Extract<Item, { kind: 'nav' }>[] = [
  { kind: 'nav', id: 'home', label: 'Home feed', hint: 'Go to', icon: Home },
  { kind: 'nav', id: 'create-post', label: 'Create a post', hint: 'Action', icon: PlusCircle },
  { kind: 'nav', id: 'domains', label: 'Domains', hint: 'Go to', icon: Compass },
  { kind: 'nav', id: 'messages', label: 'Messages', hint: 'Go to', icon: MessageSquare },
  { kind: 'nav', id: 'notifications', label: 'Notifications', hint: 'Go to', icon: Bell },
  { kind: 'nav', id: 'saved', label: 'Saved posts', hint: 'Go to', icon: Bookmark },
  { kind: 'nav', id: 'profile', label: 'My profile', hint: 'Go to', icon: User },
  { kind: 'nav', id: 'settings', label: 'Settings', hint: 'Go to', icon: Settings },
];

const initialsOf = (name: string) =>
  name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || '?';

/** Escapes characters that PostgREST treats specially inside an ilike pattern / or-filter. */
const safeTerm = (q: string) => q.replace(/[%_,()\\*]/g, ' ').trim();

/**
 * Global command palette (⌘K / Ctrl+K, or "/"). Jump to any section, find members and open
 * domain communities without leaving the keyboard. Member search is a live Supabase query,
 * so RLS decides who is visible.
 */
export default function CommandPalette({ open, onClose, onNavigate, onOpenProfile, onOpenDomain, onFullSearch }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<Extract<Item, { kind: 'person' }>[]>([]);
  const [loadingPeople, setLoadingPeople] = useState(false);
  const [peopleError, setPeopleError] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      restoreFocus.current = document.activeElement as HTMLElement;
      setQuery('');
      setPeople([]);
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (restoreFocus.current) {
      restoreFocus.current.focus?.();
    }
  }, [open]);

  // Debounced member search.
  useEffect(() => {
    if (!open) return;
    const term = safeTerm(query);
    if (term.length < 2 || !isSupabaseConfigured) {
      setPeople([]);
      setLoadingPeople(false);
      setPeopleError(false);
      return;
    }
    let cancelled = false;
    setLoadingPeople(true);
    const t = setTimeout(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, username, role, avatar_url')
        .or(`name.ilike.%${term}%,username.ilike.%${term}%`)
        .limit(6);
      if (cancelled) return;
      setLoadingPeople(false);
      setPeopleError(Boolean(error));
      setPeople(
        (data || []).map((p: any) => ({
          kind: 'person' as const,
          id: p.id,
          label: p.name || p.username || 'Member',
          hint: p.username ? `@${p.username}` : p.role || 'Member',
          avatar: p.avatar_url || null,
          initials: initialsOf(p.name || p.username || ''),
          raw: p,
        })),
      );
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, open]);

  const items: Item[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const nav = q ? NAV.filter((n) => n.label.toLowerCase().includes(q)) : NAV;
    const domains = DOMAINS.filter((d) => !q || d.name.toLowerCase().includes(q) || d.id.includes(q))
      .slice(0, q ? 6 : 4)
      .map((d) => ({ kind: 'domain' as const, id: d.id, label: d.name, hint: 'Domain community', iconType: d.iconType }));
    const out: Item[] = [...nav, ...people, ...domains];
    if (q) out.push({ kind: 'search', id: 'full-search', label: `Search everything for “${query.trim()}”`, hint: 'Posts, people, domains' });
    return out;
  }, [query, people]);

  useEffect(() => {
    if (active >= items.length) setActive(Math.max(0, items.length - 1));
  }, [items.length, active]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const choose = (item: Item) => {
    onClose();
    if (item.kind === 'nav') onNavigate(item.id);
    else if (item.kind === 'person') onOpenProfile(item.raw);
    else if (item.kind === 'domain') onOpenDomain({ id: item.id, name: item.label });
    else onFullSearch(query.trim());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % Math.max(1, items.length)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + items.length) % Math.max(1, items.length)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (items[active]) choose(items[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  };

  const groups: { title: string; kinds: Item['kind'][] }[] = [
    { title: 'Go to', kinds: ['nav'] },
    { title: 'People', kinds: ['person'] },
    { title: 'Domains', kinds: ['domain'] },
    { title: '', kinds: ['search'] },
  ];
  const term = safeTerm(query);

  return (
    <div className="cmdk-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmdk-panel" role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={onKeyDown}>
        <div className="cmdk-input-row">
          <Search size={18} aria-hidden="true" className="cmdk-input-icon" />
          <input
            ref={inputRef}
            className="cmdk-input"
            placeholder="Search people, domains, or jump to…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={items[active] ? `cmdk-item-${active}` : undefined}
            aria-autocomplete="list"
          />
          <kbd className="cmdk-kbd">Esc</kbd>
        </div>

        <div className="cmdk-list" id="cmdk-list" role="listbox" ref={listRef}>
          {groups.map((g) => {
            const entries = items.map((it, index) => ({ it, index })).filter(({ it }) => g.kinds.includes(it.kind));
            const showPeopleState = g.kinds.includes('person') && term.length >= 2;
            if (!entries.length && !showPeopleState) return null;
            return (
              <div className="cmdk-group" key={g.title || 'search'}>
                {g.title && <div className="cmdk-group-title">{g.title}</div>}
                {showPeopleState && !entries.length && (
                  <div className="cmdk-empty">
                    {loadingPeople ? 'Searching members…' : peopleError ? 'Member search is unavailable right now.' : 'No members match.'}
                  </div>
                )}
                {entries.map(({ it, index }) => (
                  <div
                    key={`${it.kind}-${it.id}`}
                    id={`cmdk-item-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={index === active}
                    className={`cmdk-item ${index === active ? 'is-active' : ''}`}
                    onMouseMove={() => setActive(index)}
                    onClick={() => choose(it)}
                  >
                    <span className="cmdk-item-icon">
                      {it.kind === 'nav' && <it.icon size={17} aria-hidden="true" />}
                      {it.kind === 'domain' && <DomainGlyph iconType={it.iconType} size={17} />}
                      {it.kind === 'search' && <Search size={17} aria-hidden="true" />}
                      {it.kind === 'person' && (it.avatar
                        ? <img src={it.avatar} alt="" className="cmdk-avatar" />
                        : <span className="cmdk-avatar cmdk-avatar--initials">{it.initials}</span>)}
                    </span>
                    <span className="cmdk-item-label">{it.label}</span>
                    <span className="cmdk-item-hint">{it.hint}</span>
                    {index === active && <CornerDownLeft size={14} className="cmdk-enter" aria-hidden="true" />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="cmdk-footer" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
          <span><kbd>↵</kbd> to open</span>
          <span><kbd>Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
