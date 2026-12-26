import React, { useState, useRef } from 'react';
import AuthInput from '../AuthInput';
import { useToast } from '../../context/ToastContext';

export interface ProjectModalProps {
  project?: any;
  onSave: (payload: any, projectId?: string) => Promise<void> | void;
  onClose: () => void;
}

export default function ProjectModal({
  project = null,
  onSave,
  onClose
}: ProjectModalProps) {
  const toast = useToast();
  const isEditing = Boolean(project?.id);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(project?.title || '');
  const [description, setDescription] = useState(project?.description || '');
  const [imageUrl, setImageUrl] = useState(project?.image_url || project?.imageUrl || '');
  const [projectUrl, setProjectUrl] = useState(project?.project_url || project?.projectUrl || '');
  
  // Format technologies as comma-separated string for easy input
  const initialTech = Array.isArray(project?.technologies)
    ? project.technologies.join(', ')
    : (project?.technologies || '');
  const [technologies, setTechnologies] = useState(initialTech);

  const [startDate, setStartDate] = useState(project?.start_date || project?.startDate || '');
  const [endDate, setEndDate] = useState(project?.end_date || project?.endDate || '');
  const [isCurrent, setIsCurrent] = useState(Boolean(project?.is_current ?? project?.isCurrent ?? false));

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.warning('Please select an image smaller than 5MB');
        setError('Please select an image smaller than 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a project title.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const techArray = technologies
        .split(',')
        .map((t: string) => t.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        description: description.trim(),
        image_url: imageUrl || null,
        project_url: projectUrl.trim() || null,
        technologies: techArray,
        start_date: startDate || null,
        end_date: isCurrent ? null : (endDate || null),
        is_current: isCurrent
      };

      await onSave(payload, project?.id);
      onClose();
    } catch (err: any) {
      console.error('[ProjectModal] Submit error:', err);
      setError(err.message || 'Failed to save project.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px'
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderRadius: '24px',
          width: '100%',
          maxWidth: '540px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
          border: '1.5px solid var(--border-app, #b5d2fd)',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-surface-secondary)'
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--text-main, #1e3860)' }}>
              {isEditing ? 'Edit Project' : 'Add Project'}
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              {isEditing ? 'Update details of your project' : 'Showcase your work and technologies'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              transition: 'background-color 0.15s'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--sinc-border)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            ✕
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflowY: 'auto' }}>
          <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {error && (
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sinc-danger-surface)',
                  border: '1px solid var(--danger-border)',
                  color: 'var(--sinc-danger)',
                  fontSize: '13px',
                  fontWeight: '600'
                }}
              >
                {error}
              </div>
            )}

            {/* Project Title */}
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Project Title *
              </label>
              <AuthInput
                type="text"
                placeholder="e.g. Distributed Task Engine"
                value={title}
                onChange={(e: any) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Short Description */}
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what this project does, key features, and your contribution..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  border: '1.5px solid var(--border-app, #b5d2fd)',
                  fontSize: '13.5px',
                  fontFamily: 'inherit',
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            {/* Technologies */}
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Technologies / Skills (comma separated)
              </label>
              <AuthInput
                type="text"
                placeholder="e.g. React, Supabase, Tailwind, Node.js"
                value={technologies}
                onChange={(e: any) => setTechnologies(e.target.value)}
              />
            </div>

            {/* Project URL */}
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Project URL (Optional)
              </label>
              <AuthInput
                type="url"
                placeholder="https://example.com or GitHub repo URL"
                value={projectUrl}
                onChange={(e: any) => setProjectUrl(e.target.value)}
              />
            </div>

            {/* Project Image / Thumbnail */}
            <div>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                Project Thumbnail / Image (Optional)
              </label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageFile}
                  accept="image/*"
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--sinc-brand-surface)',
                    border: '1.5px solid var(--brand-border)',
                    color: 'var(--text-link)',
                    fontSize: '12.5px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Upload Image
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl('');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '10px',
                      backgroundColor: 'transparent',
                      border: '1px solid var(--sinc-border-strong)',
                      color: 'var(--text-muted)',
                      fontSize: '12.5px',
                      fontWeight: '600',
                      cursor: 'pointer'
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              {imageUrl && (
                <div style={{ marginTop: '10px', width: '100%', height: '110px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <img src={imageUrl} alt="Project Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}
            </div>

            {/* Date Range & In Progress checkbox */}
            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '130px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1.5px solid var(--border-app, #b5d2fd)',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: '130px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  disabled={isCurrent}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1.5px solid var(--border-app, #b5d2fd)',
                    fontSize: '13px',
                    color: isCurrent ? 'var(--text-muted)' : 'var(--text-primary)',
                    backgroundColor: isCurrent ? 'var(--bg-surface-secondary)' : 'var(--bg-input)',
                    outline: 'none',
                    boxSizing: 'border-box',
                    cursor: isCurrent ? 'not-allowed' : 'auto'
                  }}
                />
              </div>
            </div>

            {/* Currently working on it */}
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--text-secondary)' }}>
              <input
                type="checkbox"
                checked={isCurrent}
                onChange={(e) => setIsCurrent(e.target.checked)}
                style={{ width: '16px', height: '16px', cursor: 'pointer' }}
              />
              <span style={{ fontWeight: '600' }}>Currently working on this project</span>
            </label>
          </div>

          {/* Modal Footer */}
          <div
            style={{
              padding: '16px 24px',
              borderTop: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-surface-secondary)',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px'
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '9px 18px',
                borderRadius: '12px',
                border: '1.5px solid var(--sinc-border-strong)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-secondary)',
                fontSize: '13.5px',
                fontWeight: '700',
                cursor: isSubmitting ? 'not-allowed' : 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '9px 24px',
                borderRadius: '12px',
                border: 'none',
                backgroundColor: 'var(--sinc-brand)',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: '700',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.25)'
              }}
            >
              {isSubmitting ? 'Saving...' : (isEditing ? 'Update Project' : 'Add Project')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
