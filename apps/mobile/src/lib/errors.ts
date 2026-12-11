/** Turns Supabase / network errors into short, user-facing copy. */
export function friendlyError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const message = typeof error === 'object' && error && 'message' in error ? String((error as { message: unknown }).message) : '';
  const m = message.toLowerCase();
  if (!message) return fallback;
  if (m.includes('network request failed') || m.includes('failed to fetch') || m.includes('fetch failed')) return 'You appear to be offline. Check your connection and try again.';
  if (m.includes('invalid login credentials')) return 'That email and password do not match.';
  if (m.includes('email not confirmed')) return 'Confirm your email first. We sent you a link when you signed up.';
  if (m.includes('user already registered')) return 'An account with this email already exists. Try signing in.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Wait a minute and try again.';
  if (m.includes('jwt expired')) return 'Your session expired. Please sign in again.';
  if (m.includes('row-level security') || m.includes('permission denied')) return 'You do not have permission to do that.';
  return message.length < 140 ? message : fallback;
}
