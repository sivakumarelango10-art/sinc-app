import {
  ACCOUNT_DELETION_CONFIRM_WORD,
  reportErrorMessage,
  reportSchema,
  type ReportInput,
} from '@sinc/shared';
import { supabase, isSupabaseConfigured } from './supabase';

export type ModerationResult = { ok: true } | { ok: false; error: string; field?: string };

/** Files a content report. The database fills in the reporter, owner and status. */
export async function submitReport(input: ReportInput): Promise<ModerationResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue?.message ?? 'Check the form and try again', field: issue?.path?.[0]?.toString() };
  }
  if (!isSupabaseConfigured) return { ok: false, error: 'Reporting is unavailable right now.' };
  const { error } = await supabase.from('content_reports').insert({
    target_type: parsed.data.target_type,
    target_id: parsed.data.target_id,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  });
  if (error) return { ok: false, error: reportErrorMessage(error) };
  return { ok: true };
}

/** Permanently deletes the signed-in account through the delete-account Edge Function. */
export async function deleteMyAccount(confirmWord: string): Promise<ModerationResult> {
  if (confirmWord !== ACCOUNT_DELETION_CONFIRM_WORD) {
    return { ok: false, error: `Type ${ACCOUNT_DELETION_CONFIRM_WORD} to confirm`, field: 'confirm' };
  }
  if (!isSupabaseConfigured) return { ok: false, error: 'Account deletion is unavailable right now.' };
  const { data, error } = await supabase.functions.invoke('delete-account', { body: { confirm: confirmWord } });
  if (error || !data?.deleted) {
    let message = 'We could not delete your account. Please try again, or contact support.';
    const ctx = (error as { context?: Response } | null)?.context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = await ctx.json();
        if (body?.error) message = body.error;
      } catch {
        // keep the generic message
      }
    }
    return { ok: false, error: message };
  }
  // The auth user no longer exists; clear the local session.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  return { ok: true };
}
