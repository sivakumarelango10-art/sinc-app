import React, { useState, useEffect } from 'react';
import { extractItemDetails, ITEM_TYPE_ICONS } from '../../lib/profileItemPostService';
import { createUpdate, updateUpdate } from '../../lib/profileItemUpdateService';

export interface ProfileItemUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: string;
  item: any;
  userId?: string;
  initialUpdate?: any;
  onSuccess?: (result: any) => void;
}

function ProfileItemUpdateModalBody({
  isOpen,
  onClose,
  itemType,
  item,
  userId,
  initialUpdate = null,
  onSuccess
}: ProfileItemUpdateModalProps) {

  const isEditing = Boolean(initialUpdate?.id);
  const details = extractItemDetails(itemType, item);
  const icon = ITEM_TYPE_ICONS[itemType] || '📌';

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('In Progress');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (initialUpdate) {
      setTitle(initialUpdate.title || '');
      setContent(initialUpdate.content || '');
      setStatus(initialUpdate.status || 'In Progress');
      setImageUrl(initialUpdate.image_url || '');
    } else {
      setTitle('');
      setContent('');
      setStatus('In Progress');
      setImageUrl('');
    }
    setErrorMessage('');
  }, [initialUpdate, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setErrorMessage('Please provide what changed / content for this update.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      if (isEditing) {
        const updated = await updateUpdate(
          initialUpdate.id,
          {
            itemType,
            itemId: item.id,
            title,
            content,
            status,
            imageUrl
          },
          userId || ''
        );
        if (onSuccess) onSuccess(updated);
      } else {
        const created = await createUpdate({
          userId: userId || '',
          itemType,
          itemId: item.id,
          title,
          content,
          status,
          imageUrl
        });
        if (onSuccess) onSuccess(created);
      }

      setSubmitting(false);
      onClose();
    } catch (err: any) {
      console.error('[ProfileItemUpdateModal] Error saving update:', err);
      setErrorMessage(err.message || 'Failed to save update.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px'
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className="modal-content"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '500px',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
          border: '1.5px solid var(--brand-border)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'fadeIn 0.2s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '18px 24px',
            borderBottom: '1px solid var(--border-color)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>{isEditing ? '✏️' : '➕'}</span>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--text-main, #1e3860)' }}>
              {isEditing ? 'Edit Update' : 'Add Update'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              color: 'var(--text-muted)',
              cursor: submitting ? 'not-allowed' : 'pointer',
              lineHeight: 1,
              padding: '4px'
            }}
          >
            ✕
          </button>
        </div>

        {/* Item Context Banner */}
        <div
          style={{
            padding: '12px 24px',
            backgroundColor: 'var(--bg-surface-secondary)',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span style={{ fontSize: '18px' }}>{icon}</span>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-link)' }}>
              {itemType}
            </span>
            <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {details.title}
            </span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {errorMessage && (
            <div
              style={{
                backgroundColor: 'var(--sinc-danger-surface)',
                border: '1px solid var(--danger-border)',
                color: 'var(--sinc-danger)',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13px'
              }}
            >
              {errorMessage}
            </div>
          )}

          {/* Update Title */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              Update Title <span style={{ fontWeight: '400', color: 'var(--text-muted)' }}>(e.g. Added Supabase integration)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Started project, Completed MVP, Passed exam..."
              disabled={submitting}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--sinc-border-strong)',
                fontSize: '13.5px',
                outline: 'none',
                transition: 'border-color 0.15s ease'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = 'var(--sinc-brand)'}
              onBlur={(e) => e.currentTarget.style.borderColor = 'var(--sinc-border-strong)'}
            />
          </div>

          {/* What changed / Content */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              What changed? / Details <span style={{ color: 'var(--sinc-danger)' }}>*</span>
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Describe the progress, accomplishments, milestones reached..."
              disabled={submitting}
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--sinc-border-strong)',
                fontSize: '13.5px',
                fontFamily: 'inherit',
                resize: 'vertical',
                outline: 'none',
                transition: 'border-color 0.15s ease'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = 'var(--sinc-brand)'}
              onBlur={(e) => e.currentTarget.style.borderColor = 'var(--sinc-border-strong)'}
            />
          </div>

          {/* Status Dropdown */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={submitting}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--sinc-border-strong)',
                fontSize: '13.5px',
                backgroundColor: 'var(--bg-input)',
                color: 'var(--text-primary)',
                fontWeight: '600',
                outline: 'none'
              }}
            >
              <option value="Planned">Planned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="Updated">Updated</option>
            </select>
          </div>

          {/* Optional Image URL */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>
              Optional Image URL
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/update-screenshot.png"
              disabled={submitting}
              style={{
                padding: '10px 14px',
                borderRadius: '10px',
                border: '1.5px solid var(--sinc-border-strong)',
                fontSize: '13.5px',
                outline: 'none',
                transition: 'border-color 0.15s ease'
              }}
              onFocus={(e) => e.currentTarget.style.borderColor = 'var(--sinc-brand)'}
              onBlur={(e) => e.currentTarget.style.borderColor = 'var(--sinc-border-strong)'}
            />
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '10px 18px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-surface-secondary)',
                color: 'var(--text-secondary)',
                border: 'none',
                fontWeight: '600',
                fontSize: '13.5px',
                cursor: submitting ? 'not-allowed' : 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '10px 22px',
                borderRadius: '10px',
                backgroundColor: 'var(--sinc-brand)',
                color: '#ffffff',
                border: 'none',
                fontWeight: '700',
                fontSize: '13.5px',
                cursor: submitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                transition: 'all 0.15s ease'
              }}
            >
              {submitting ? 'Saving...' : (isEditing ? 'Save Changes' : 'Add Update')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Renders nothing while closed; the body mounts fresh (with fresh state) on each open. */
export default function ProfileItemUpdateModal(props: ProfileItemUpdateModalProps) {
  if (!props.isOpen || !props.item) return null;
  return <ProfileItemUpdateModalBody {...props} />;
}
