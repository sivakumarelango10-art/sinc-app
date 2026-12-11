import { z } from 'zod';

export const POST_MAX_LENGTH = 3000;
export const COMMENT_MAX_LENGTH = 1000;
export const MESSAGE_MAX_LENGTH = 4000;
export const BIO_MAX_LENGTH = 600;
export const HEADLINE_MAX_LENGTH = 120;

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be 30 characters or fewer')
  .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers and underscores only');

export const postSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Write something before posting')
    .max(POST_MAX_LENGTH, `Posts can be up to ${POST_MAX_LENGTH} characters`),
  domain: z.string().trim().min(1).max(40).optional(),
});

export const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(COMMENT_MAX_LENGTH, `Comments can be up to ${COMMENT_MAX_LENGTH} characters`),
});

export const messageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(MESSAGE_MAX_LENGTH, `Messages can be up to ${MESSAGE_MAX_LENGTH} characters`),
});

export const profileBasicsSchema = z.object({
  name: z.string().trim().min(2).max(80),
  headline: z.string().trim().max(HEADLINE_MAX_LENGTH).optional().or(z.literal('')),
  bio: z.string().trim().max(BIO_MAX_LENGTH).optional().or(z.literal('')),
});

export type PostInput = z.infer<typeof postSchema>;
export type CommentInput = z.infer<typeof commentSchema>;
export type MessageInput = z.infer<typeof messageSchema>;
export type ProfileBasicsInput = z.infer<typeof profileBasicsSchema>;

/** Flattens a zod error into `{ field: firstMessage }` for form UIs on either platform. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_form';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
