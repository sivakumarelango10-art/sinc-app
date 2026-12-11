'use client';

import React, { useCallback, useRef, useState } from 'react';
import Dialog from './Dialog';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

/**
 * One-time, explicit acceptance of the Terms and Community Guidelines before a member's first
 * post (Google Play user-generated content policy; Apple guideline 1.2). Recorded on the member's
 * profile (profiles.community_terms_accepted_at), the same flag the story composers and the
 * database use.
 *
 *   const terms = useCommunityTermsGate();
 *   if (!(await terms.ensureAccepted(user.id))) return;   // before creating content
 *   ...render {terms.dialog}
 */
export function useCommunityTermsGate() {
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef<{ userId: string; resolve: (ok: boolean) => void } | null>(null);
  const accepted = useRef<Set<string>>(new Set());

  const ensureAccepted = useCallback(async (userId: string): Promise<boolean> => {
    if (!isSupabaseConfigured || !userId || accepted.current.has(userId)) return true;
    const { data, error: readError } = await supabase.from('profiles').select('community_terms_accepted_at').eq('id', userId).maybeSingle();
    if (readError) return true; // the database is the final check for stories; posts fall back to the sign-up notice
    if ((data as { community_terms_accepted_at?: string | null } | null)?.community_terms_accepted_at) {
      accepted.current.add(userId);
      return true;
    }
    return new Promise<boolean>((resolve) => {
      pending.current = { userId, resolve };
      setAgreed(false);
      setError(null);
      setOpen(true);
    });
  }, []);

  const finish = (ok: boolean) => {
    pending.current?.resolve(ok);
    pending.current = null;
    setOpen(false);
  };

  const confirm = async () => {
    if (!pending.current) return;
    setSaving(true);
    const { error: writeError } = await supabase
      .from('profiles')
      .update({ community_terms_accepted_at: new Date().toISOString() })
      .eq('id', pending.current.userId);
    setSaving(false);
    if (writeError) return setError('Could not save your agreement. Check your connection and try again.');
    accepted.current.add(pending.current.userId);
    finish(true);
  };

  const dialog = (
    <Dialog
      open={open}
      onClose={() => finish(false)}
      title="Before you post"
      description="SINC is a professional community. Everything you share must follow the Terms and Community Guidelines."
      footer={
        <>
          <button type="button" className="sinc-btn sinc-btn-secondary" onClick={() => finish(false)} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="sinc-btn sinc-btn-primary" onClick={confirm} disabled={!agreed || saving}>
            {saving ? 'Saving…' : 'Agree and continue'}
          </button>
        </>
      }
    >
      <ul className="terms-gate-list">
        <li>No harassment, hate speech, threats or bullying.</li>
        <li>No sexual content, graphic violence or content that endangers children.</li>
        <li>No spam, scams or impersonation.</li>
        <li>Anyone can report content. Reported content is reviewed and removed if it breaks the rules, and repeat offenders lose access.</li>
      </ul>
      <label className="story-composer-terms">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>
          <strong>
            I agree to the{' '}
            <a href="/terms" target="_blank" rel="noreferrer">
              Terms and Community Guidelines
            </a>
          </strong>
          You only need to do this once.
        </span>
      </label>
      {error ? (
        <p className="story-composer-error" role="alert">
          {error}
        </p>
      ) : null}
    </Dialog>
  );

  return { ensureAccepted, dialog };
}
