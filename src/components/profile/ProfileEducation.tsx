import React, { useState } from 'react';
import ProfileItemUpdatesSnippet from './ProfileItemUpdatesSnippet';
import { deleteUpdatesByItem } from '../../lib/profileItemUpdateService';

/**
 * Format a date string (YYYY-MM-DD or ISO) into readable Month Year
 */
function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length >= 2) {
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      if (months[monthIndex]) {
        return `${months[monthIndex]} ${year}`;
      }
    }
    const d = new Date(dateStr);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
}

export interface ProfileEducationProps {
  educationList?: any[];
  isOwnProfile?: boolean;
  onAddClick?: () => void;
  onEditClick?: (edu: any) => void;
  onDeleteClick?: (id: string) => Promise<any> | void;
  onOpenPostModal?: (...args: any[]) => void;
  onOpenUpdateModal?: (...args: any[]) => void;
  onViewAllUpdates?: (...args: any[]) => void;
}

export default function ProfileEducation({
  educationList = [],
  isOwnProfile = false,
  onAddClick,
  onEditClick,
  onDeleteClick,
  onOpenPostModal,
  onOpenUpdateModal,
  onViewAllUpdates
}: ProfileEducationProps) {
  const [deleteConfirmEdu, setDeleteConfirmEdu] = useState<any | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!deleteConfirmEdu || !onDeleteClick) return;
    setDeleting(true);
    try {
      deleteUpdatesByItem('education', deleteConfirmEdu.id);
      await onDeleteClick(deleteConfirmEdu.id);
      setDeleteConfirmEdu(null);
    } catch (err) {
      console.error('Delete education error:', err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: 'var(--bg-card)',
        borderRadius: '20px',
        border: '1.5px solid var(--border-color)',
        padding: '24px',
        boxShadow: '0 4px 20px -2px rgba(13, 110, 253, 0.05)',
        boxSizing: 'border-box',
        width: '100%',
        marginBottom: '24px'
      }}
    >
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: 'var(--sinc-brand-surface)',
              border: '1px solid var(--brand-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '18px'
            }}
          >
            🎓
          </div>
          <div>
            <h2
              style={{
                margin: 0,
                fontSize: '18px',
                fontWeight: '800',
                color: 'var(--text-primary)',
                letterSpacing: '-0.01em'
              }}
            >
              Education
            </h2>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              {educationList.length} {educationList.length === 1 ? 'school' : 'schools'}
            </span>
          </div>
        </div>

        {/* Owner-Only Add Button */}
        {isOwnProfile && (
          <button
            type="button"
            onClick={onAddClick}
            style={{
              backgroundColor: 'var(--sinc-brand)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 10px rgba(13, 110, 253, 0.25)',
              transition: 'transform 0.15s, background-color 0.15s'
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = 'var(--sinc-brand-hover)')}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'var(--sinc-brand)')}
          >
            <span style={{ fontSize: '16px', lineHeight: 1 }}>+</span> Add Education
          </button>
        )}
      </div>

      {/* Education List or Empty State */}
      {educationList.length === 0 ? (
        <div
          style={{
            padding: '36px 16px',
            textAlign: 'center',
            backgroundColor: 'var(--bg-surface-secondary)',
            borderRadius: '14px',
            border: '1px dashed var(--sinc-border-strong)'
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎓</div>
          <p style={{ margin: 0, fontSize: '14.5px', fontWeight: '600', color: 'var(--text-muted)' }}>
            No education added yet.
          </p>
          {isOwnProfile && (
            <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
              Add your degrees, college, or certifications to highlight your academic journey.
            </p>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }}>
          {educationList.map((edu, index) => {
            const startDate = formatDate(edu.start_date || edu.start_year);
            const endDate = edu.is_current ? 'Present' : (formatDate(edu.end_date || edu.end_year) || 'Completed');
            const dateRange = `${startDate || 'Started'} – ${endDate}`;
            const degreeText = [edu.degree, edu.field_of_study].filter(Boolean).join(' • ');

            return (
              <div
                key={edu.id || index}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1.5px solid var(--border-color)',
                  borderRadius: '16px',
                  padding: '20px',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.borderColor = 'var(--brand-border)';
                  e.currentTarget.style.boxShadow = '0 6px 18px -4px rgba(13, 110, 253, 0.08)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                {/* Header row */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}
                >
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3
                        style={{
                          margin: 0,
                          fontSize: '16px',
                          fontWeight: '800',
                          color: 'var(--text-primary)'
                        }}
                      >
                        {edu.institution}
                      </h3>
                      {edu.is_current && (
                        <span
                          style={{
                            backgroundColor: 'var(--sinc-success-surface)',
                            color: 'var(--sinc-success)',
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            letterSpacing: '0.04em',
                            border: '1px solid var(--success-border)'
                          }}
                        >
                          CURRENT
                        </span>
                      )}
                      {edu.grade && (
                        <span
                          style={{
                            backgroundColor: 'var(--sinc-brand-surface)',
                            color: 'var(--text-link)',
                            fontSize: '11.5px',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '8px',
                            border: '1px solid var(--brand-border)'
                          }}
                        >
                          Grade: {edu.grade}
                        </span>
                      )}
                    </div>

                    {degreeText && (
                      <div
                        style={{
                          marginTop: '4px',
                          fontWeight: '700',
                          color: 'var(--text-link)',
                          fontSize: '14px'
                        }}
                      >
                        {degreeText}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '12.5px',
                        color: 'var(--text-muted)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <span>🗓️ {dateRange}</span>
                      {edu.location && (
                        <>
                          <span style={{ color: 'var(--sinc-border-strong)' }}>•</span>
                          <span>📍 {edu.location}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Owner Controls */}
                  {isOwnProfile && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => onEditClick && onEditClick(edu)}
                        style={{
                          background: 'var(--bg-surface-secondary)',
                          border: '1px solid var(--sinc-border-strong)',
                          borderRadius: '8px',
                          padding: '5px 12px',
                          fontSize: '12px',
                          fontWeight: '700',
                          color: 'var(--text-secondary)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmEdu(edu)}
                        style={{
                          background: 'var(--sinc-danger-surface)',
                          border: '1px solid var(--danger-border)',
                          borderRadius: '8px',
                          padding: '5px 12px',
                          fontSize: '12px',
                          fontWeight: '700',
                          color: 'var(--sinc-danger)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Activities & Societies */}
                {edu.activities && (
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Activities: </span>
                    <span>{edu.activities}</span>
                  </div>
                )}

                {/* Description */}
                {edu.description && (
                  <p
                    style={{
                      margin: '4px 0 0 0',
                      fontSize: '13.5px',
                      lineHeight: '1.55',
                      color: 'var(--text-secondary)',
                      whiteSpace: 'pre-line'
                    }}
                  >
                    {edu.description}
                  </p>
                )}

                {/* Skills Learned */}
                {Array.isArray(edu.skills) && edu.skills.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {edu.skills.map((skill: string, sIdx: number) => (
                      <span
                        key={sIdx}
                        style={{
                          backgroundColor: 'var(--sinc-brand-surface)',
                          color: 'var(--text-link)',
                          border: '1px solid var(--brand-border)',
                          borderRadius: '10px',
                          padding: '3px 10px',
                          fontSize: '11.5px',
                          fontWeight: '600'
                        }}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {/* Owner Actions: [📢 Post] & [➕ Add Update] */}
                {isOwnProfile && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => onOpenPostModal && onOpenPostModal('education', edu)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--sinc-brand-surface)',
                        border: '1.5px solid var(--brand-border)',
                        color: 'var(--text-link)',
                        fontSize: '12.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      title="Share this education milestone to Feed"
                    >
                      <span>📢</span>
                      <span>Post</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenUpdateModal && onOpenUpdateModal('education', edu)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-surface-secondary)',
                        border: '1.5px solid var(--sinc-border-strong)',
                        color: 'var(--text-primary)',
                        fontSize: '12.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      title="Add a progress or milestone update"
                    >
                      <span>➕</span>
                      <span>Add Update</span>
                    </button>
                  </div>
                )}

                {/* Recent Updates Preview Snippet */}
                <ProfileItemUpdatesSnippet
                  itemType="education"
                  itemId={edu.id}
                  item={edu}
                  isOwner={isOwnProfile}
                  onViewAllUpdates={onViewAllUpdates}
                  onAddUpdate={onOpenUpdateModal}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation In-App Modal */}
      {deleteConfirmEdu && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteConfirmEdu(null);
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '18px',
              border: '1.5px solid var(--danger-border)',
              padding: '24px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 20px 40px -10px rgba(220, 38, 38, 0.2)',
              animation: 'fadeInModal 0.15s ease-out'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span style={{ fontSize: '24px' }}>🗑️</span>
              <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--sinc-danger)' }}>
                Delete Education
              </h3>
            </div>
            <p style={{ margin: '0 0 20px 0', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Are you sure you want to delete <strong>"{deleteConfirmEdu.institution}"</strong>
              {deleteConfirmEdu.degree ? ` (${deleteConfirmEdu.degree})` : ''}? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmEdu(null)}
                disabled={deleting}
                style={{
                  padding: '8px 16px',
                  borderRadius: '9px',
                  border: '1px solid var(--sinc-border-strong)',
                  background: 'var(--bg-card)',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                style={{
                  padding: '8px 18px',
                  borderRadius: '9px',
                  border: 'none',
                  background: '#dc2626',
                  fontSize: '13px',
                  fontWeight: '700',
                  color: '#ffffff',
                  cursor: deleting ? 'not-allowed' : 'pointer',
                  opacity: deleting ? 0.7 : 1
                }}
              >
                {deleting ? 'Deleting...' : 'Delete Education'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
