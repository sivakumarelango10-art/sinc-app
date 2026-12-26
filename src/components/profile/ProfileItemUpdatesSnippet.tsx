import React, { useState, useEffect, useCallback } from 'react';
import { getUpdates, subscribeToUpdates, ProfileItemUpdate, ProfileItemType } from '../../lib/profileItemUpdateService';

function formatSnippetDate(dateString?: string): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export interface ProfileItemUpdatesSnippetProps {
  itemType: ProfileItemType | string;
  itemId: string;
  item: any;
  onViewAllUpdates?: (itemType: any, item: any) => void;
  isOwner?: boolean;
  onAddUpdate?: (itemType: any, item: any) => void;
}

export default function ProfileItemUpdatesSnippet({
  itemType,
  itemId,
  item,
  onViewAllUpdates,
  isOwner,
  onAddUpdate
}: ProfileItemUpdatesSnippetProps) {
  const [updates, setUpdates] = useState<ProfileItemUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSnippetUpdates = useCallback(async () => {
    if (!itemType || !itemId) return;
    try {
      const data = await getUpdates(itemType as ProfileItemType, itemId);
      setUpdates(data || []);
    } catch (e) {
      console.warn('[ProfileItemUpdatesSnippet] load error:', e);
    } finally {
      setLoading(false);
    }
  }, [itemType, itemId]);

  useEffect(() => {
    fetchSnippetUpdates();
    const unsub = subscribeToUpdates((evt: any) => {
      if (!evt.itemType || (evt.itemType === itemType && evt.itemId === itemId) || evt.type === 'create' || evt.type === 'update' || evt.type === 'delete') {
        fetchSnippetUpdates();
      }
    });
    return () => {
      if (typeof unsub === 'function') {
        unsub();
      }
    };
  }, [fetchSnippetUpdates, itemType, itemId]);

  if (loading) return null;

  if (updates.length === 0) {
    return (
      <div
        style={{
          marginTop: '6px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '11.5px',
          color: 'var(--text-muted)'
        }}
      >
        <span>No updates yet.</span>
        {isOwner && onAddUpdate && (
          <button
            type="button"
            onClick={() => onAddUpdate(itemType, item)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-link)',
              fontWeight: '600',
              fontSize: '11.5px',
              cursor: 'pointer',
              padding: 0
            }}
          >
            + Add update
          </button>
        )}
      </div>
    );
  }

  const recentUpdates = updates.slice(0, 2);

  return (
    <div
      style={{
        marginTop: '8px',
        paddingTop: '10px',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.4px' }}>
          Recent Updates
        </span>
        <button
          type="button"
          onClick={() => onViewAllUpdates && onViewAllUpdates(itemType, item)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-link)',
            fontWeight: '700',
            fontSize: '11.5px',
            cursor: 'pointer',
            padding: 0
          }}
        >
          View All Updates ({updates.length}) →
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {recentUpdates.map((u) => (
          <div
            key={u.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              padding: '4px 8px',
              backgroundColor: 'var(--bg-card)',
              borderRadius: '6px',
              border: '1px solid var(--border-color)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: u.status === 'Completed' ? '#16a34a' : 'var(--sinc-brand)',
                  flexShrink: 0
                }}
              />
              <span style={{ fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {u.title || u.content}
              </span>
            </div>
            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', flexShrink: 0, marginLeft: '8px' }}>
              {formatSnippetDate(u.created_at)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
