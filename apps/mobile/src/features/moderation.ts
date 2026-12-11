import {
  ACCOUNT_DELETION_CONFIRM_WORD,
  reportErrorMessage,
  reportSchema,
  type ReportInput,
} from '@sinc/shared';
import { supabase } from '@/lib/supabase';

export type Result = { ok: true } | { ok: false; error: string };

/** Files a content report. The database sets the reporter, the content owner and the status. */
export async function submitReport(input: ReportInput): Promise<Result> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Check the form and try again' };
  const { error } = await supabase.from('content_reports').insert({
    target_type: parsed.data.target_type,
    target_id: parsed.data.target_id,
    reason: parsed.data.reason,
    details: parsed.data.details || null,
  });
  return error ? { ok: false, error: reportErrorMessage(error) } : { ok: true };
}

/** Blocks a member. RLS hides their content and messages from then on. */
export async function blockMember(myId: string, memberId: string): Promise<Result> {
  if (myId === memberId) return { ok: false, error: 'You cannot block yourself.' };
  const { error } = await supabase.from('blocked_users').insert({ blocker_user_id: myId, blocked_user_id: memberId });
  if (error && error.code !== '23505') return { ok: false, error: 'Could not block this member. Try again.' };
  return { ok: true };
}

/** Permanently deletes the signed-in account through the delete-account Edge Function. */
export async function deleteMyAccount(confirmWord: string): Promise<Result> {
  if (confirmWord !== ACCOUNT_DELETION_CONFIRM_WORD) return { ok: false, error: `Type ${ACCOUNT_DELETION_CONFIRM_WORD} to confirm` };
  const { data, error } = await supabase.functions.invoke('delete-account', { body: { confirm: confirmWord } });
  if (error || !data?.deleted) {
    let message = 'We could not delete your account. Check your connection and try again.';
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
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  return { ok: true };
}
