'use client';

import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { ACCOUNT_DELETION_CONFIRM_WORD, ACCOUNT_DELETION_SUMMARY } from '@sinc/shared';
import Dialog from '../moderation/Dialog';
import { deleteMyAccount } from '../../lib/moderationService';

/** Settings card that permanently deletes the signed-in account (store requirement). */
export default function DeleteAccountCard() {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setConfirm('');
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await deleteMyAccount(confirm.trim());
    if (result.ok) {
      window.location.replace('/login?accountDeleted=1');
      return;
    }
    setBusy(false);
    setError(result.error);
  };

  return (
    <div className="settings-card sinc-danger-card">
      <h3 className="card-heading">Delete account</h3>
      <p className="card-subheading">
        Permanently delete your SINC account and everything in it. This cannot be undone.
      </p>
      <button type="button" className="sinc-btn sinc-btn-danger" onClick={() => setOpen(true)}>
        <Trash2 size={15} aria-hidden="true" />
        <span>Delete my account</span>
      </button>

      <Dialog
        open={open}
        onClose={close}
        tone="danger"
        title="Delete your account?"
        description="This permanently deletes your account. You cannot undo it."
        footer={
          <>
            <button type="button" className="sinc-btn sinc-btn-ghost" onClick={close} disabled={busy}>Cancel</button>
            <button
              type="submit"
              form="sinc-delete-account-form"
              className="sinc-btn sinc-btn-danger"
              disabled={busy || confirm.trim() !== ACCOUNT_DELETION_CONFIRM_WORD}
            >
              {busy ? 'Deleting…' : 'Delete permanently'}
            </button>
          </>
        }
      >
        <form id="sinc-delete-account-form" onSubmit={submit} noValidate>
          <p className="sinc-dialog-text">This removes:</p>
          <ul className="sinc-dialog-list">
            {ACCOUNT_DELETION_SUMMARY.map((line) => <li key={line}>{line}</li>)}
          </ul>
          <p className="sinc-dialog-text">
            Reports you filed are kept without your name so our team can finish reviewing them.
          </p>
          <label className="sinc-field">
            <span className="sinc-field-label">Type <strong>{ACCOUNT_DELETION_CONFIRM_WORD}</strong> to confirm</span>
            <input
              className="sinc-input"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={Boolean(error)}
            />
          </label>
          {error && <p className="sinc-form-error" role="alert">{error}</p>}
        </form>
      </Dialog>
    </div>
  );
}
