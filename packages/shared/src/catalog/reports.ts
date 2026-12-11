import { z } from 'zod';

/** Must match the CHECK constraints on public.content_reports. */
export const REPORT_TARGET_TYPES = ['post', 'comment', 'profile', 'message', 'domain_message', 'update'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or scam', hint: 'Misleading links, fake offers, repetitive posts' },
  { value: 'harassment', label: 'Harassment or bullying', hint: 'Targeting, insulting or threatening someone' },
  { value: 'hate', label: 'Hate speech', hint: 'Attacks on people for who they are' },
  { value: 'violence', label: 'Violence or threats', hint: 'Threats, glorifying violence' },
  { value: 'sexual', label: 'Sexual content', hint: 'Nudity or sexual content' },
  { value: 'self_harm', label: 'Self-harm or suicide', hint: 'Someone may be at risk' },
  { value: 'misinformation', label: 'False information', hint: 'Deliberately misleading content' },
  { value: 'impersonation', label: 'Impersonation', hint: 'Pretending to be someone else' },
  { value: 'intellectual_property', label: 'Copyright or trademark', hint: 'Using someone else’s work without permission' },
  { value: 'other', label: 'Something else', hint: 'Tell us more below' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

export const REPORT_DETAILS_MAX_LENGTH = 1000;

export const reportSchema = z
  .object({
    target_type: z.enum(REPORT_TARGET_TYPES),
    target_id: z.string().uuid(),
    reason: z.enum(REPORT_REASONS.map((r) => r.value) as [ReportReason, ...ReportReason[]]),
    details: z.string().trim().max(REPORT_DETAILS_MAX_LENGTH, `Keep details under ${REPORT_DETAILS_MAX_LENGTH} characters`).optional(),
  })
  .refine((r) => r.reason !== 'other' || (r.details ?? '').length >= 5, {
    message: 'Tell us briefly what is wrong',
    path: ['details'],
  });
export type ReportInput = z.infer<typeof reportSchema>;

export const REPORT_TARGET_LABEL: Record<ReportTargetType, string> = {
  post: 'post',
  comment: 'comment',
  profile: 'profile',
  message: 'message',
  domain_message: 'message',
  update: 'story',
};

/** Maps database errors from content_reports to plain language. */
export function reportErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return 'Something went wrong. Please try again.';
  if (error.code === '23505') return 'You have already reported this. Our team will review it.';
  if (error.code === '54000') return 'You have sent a lot of reports recently. Please try again later.';
  if (error.code === 'P0002') return 'That content is no longer available.';
  if (error.code === '22023') return 'You cannot report your own content.';
  return error.message && error.message.length < 140 ? error.message : 'Something went wrong. Please try again.';
}

/** Account deletion: the word the user must type, and what the deletion covers. */
export const ACCOUNT_DELETION_CONFIRM_WORD = 'DELETE';
export const ACCOUNT_DELETION_SUMMARY = [
  'Your profile, posts, comments, likes and saved posts',
  'Your messages in direct conversations and domain channels',
  'Photos and videos you uploaded',
  'Your follows, blocks and notifications',
] as const;
