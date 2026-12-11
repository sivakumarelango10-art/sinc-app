'use client';

import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import {
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
  REPORT_TARGET_LABEL,
  type ReportReason,
  type ReportTargetType,
} from '@sinc/shared';
import Dialog from './Dialog';
import { submitReport } from '../../lib/moderationService';

interface ReportDialogProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  targetId: string;
  /** Optional: offered after a successful report, e.g. to block the author. */
  onBlockAuthor?: () => void;
  authorName?: string;
}

export default function ReportDialog({ open, onClose, targetType, targetId, onBlockAuthor, authorName }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const noun = REPORT_TARGET_LABEL[targetType];

  const close = () => {
    onClose();
    // Reset after the close so the next open starts clean.
    setTimeout(() => {
      setReason(null);
      setDetails('');
      setError(null);
      setDone(false);
    }, 0);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) {
      setError('Choose a reason');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await submitReport({ target_type: targetType, target_id: targetId, reason, details: details.trim() || undefined });
    setSubmitting(false);
    if (result.ok) setDone(true);
    else setError(result.error);
  };

  if (done) {
    return (
      <Dialog
        open={open}
        onClose={close}
        title="Thanks for letting us know"
        footer={
          <>
            {onBlockAuthor && (
              <button type="button" className="sinc-btn sinc-btn-secondary" onClick={() => { onBlockAuthor(); close(); }}>
                Block {authorName || 'this member'}
              </button>
            )}
            <button type="button" className="sinc-btn sinc-btn-primary" onClick={close}>Done</button>
          </>
        }
      >
        <div className="sinc-report-done">
          <CheckCircle2 size={28} aria-hidden="true" />
          <p>
            Our team reviews reports within 24 hours. The member is not told who reported them.
            {onBlockAuthor ? ' You can also block them so you no longer see their content.' : ''}
          </p>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title={`Report ${noun}`}
      description={`Why are you reporting this ${noun}? Reports are confidential.`}
      footer={
        <>
          <button type="button" className="sinc-btn sinc-btn-ghost" onClick={close}>Cancel</button>
          <button type="submit" form="sinc-report-form" className="sinc-btn sinc-btn-danger" disabled={submitting || !reason}>
            {submitting ? 'Sending…' : 'Submit report'}
          </button>
        </>
      }
    >
      <form id="sinc-report-form" onSubmit={submit} noValidate>
        <fieldset className="sinc-reason-list">
          <legend className="sinc-visually-hidden">Reason</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r.value} className={`sinc-reason${reason === r.value ? ' is-selected' : ''}`}>
              <input type="radio" name="report-reason" value={r.value} checked={reason === r.value} onChange={() => setReason(r.value)} />
              <span className="sinc-reason-text">
                <span className="sinc-reason-label">{r.label}</span>
                <span className="sinc-reason-hint">{r.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="sinc-field">
          <span className="sinc-field-label">Details {reason === 'other' ? '(required)' : '(optional)'}</span>
          <textarea
            className="sinc-textarea"
            rows={3}
            maxLength={REPORT_DETAILS_MAX_LENGTH}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Anything that helps us understand the problem"
          />
          <span className="sinc-field-hint">{details.length}/{REPORT_DETAILS_MAX_LENGTH}</span>
        </label>
        {error && <p className="sinc-form-error" role="alert">{error}</p>}
      </form>
    </Dialog>
  );
}
