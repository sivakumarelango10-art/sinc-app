// Unit tests for packages/shared (run with: node --test tests/unit/*.test.mjs).
// Imports TypeScript source directly via Node's built-in type stripping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signInSchema, signUpSchema, validatePassword, resetPasswordSchema } from '../../packages/shared/src/validation/auth.ts';
import { postSchema, fieldErrors, POST_MAX_LENGTH } from '../../packages/shared/src/validation/content.ts';
import { getCategoryMatchValues, categoryForDomainValue, categoryLabel, DOMAINS, FEED_CATEGORIES } from '../../packages/shared/src/catalog/domains.ts';
import { initials, relativeTime, compactNumber } from '../../packages/shared/src/format.ts';
import { colors } from '../../packages/shared/src/tokens/tokens.ts';
import { contrastRatio } from '../../packages/shared/src/tokens/contrast.ts';

test('password policy matches the documented rules', () => {
  assert.equal(validatePassword('Short1'), 'Password must be at least 8 characters');
  assert.match(validatePassword('alllowercase1'), /uppercase/);
  assert.match(validatePassword('ALLUPPERCASE1'), /lowercase/);
  assert.match(validatePassword('NoNumbersHere'), /number/);
  assert.equal(validatePassword('Valid1Password'), null);
  assert.match(validatePassword('A1' + 'a'.repeat(80)), /72/);
});

test('sign-in only requires presence; sign-up enforces policy and confirmation', () => {
  assert.equal(signInSchema.safeParse({ email: 'a@b.co', password: 'x' }).success, true);
  assert.equal(signInSchema.safeParse({ email: 'not-an-email', password: 'x' }).success, false);
  const mismatch = signUpSchema.safeParse({ name: 'Ada', email: 'ada@example.com', password: 'Valid1Password', confirmPassword: 'Other1Password' });
  assert.equal(mismatch.success, false);
  assert.equal(fieldErrors(mismatch.error).confirmPassword, 'Passwords do not match');
  assert.equal(signUpSchema.safeParse({ name: 'Ada', email: ' ada@example.com ', password: 'Valid1Password', confirmPassword: 'Valid1Password' }).data?.email, 'ada@example.com');
  assert.equal(resetPasswordSchema.safeParse({ password: 'Valid1Password', confirmPassword: 'Valid1Password' }).success, true);
});

test('post validation trims and bounds content', () => {
  assert.equal(postSchema.safeParse({ content: '   ' }).success, false);
  assert.equal(postSchema.safeParse({ content: 'x'.repeat(POST_MAX_LENGTH + 1) }).success, false);
  assert.equal(postSchema.safeParse({ content: ' hello ' }).data?.content, 'hello');
});

test('category matching covers legacy spellings and never mislabels', () => {
  assert.deepEqual(getCategoryMatchValues('all'), []);
  assert.ok(getCategoryMatchValues('ai').includes('artificial intelligence'));
  assert.equal(categoryForDomainValue('Machine Learning')?.id, 'ml');
  assert.equal(categoryLabel('social_media'), 'Social Media');
  assert.equal(categoryLabel(''), null);
  assert.equal(categoryLabel(null), null);
  assert.equal(categoryLabel('unknown-topic'), null);
  assert.equal(new Set(DOMAINS.map((d) => d.id)).size, DOMAINS.length, 'domain ids are unique');
  assert.equal(new Set(FEED_CATEGORIES.map((c) => c.id)).size, FEED_CATEGORIES.length, 'category ids are unique');
});

test('format helpers', () => {
  assert.equal(initials('Ada Lovelace'), 'AL');
  assert.equal(initials('ada'), 'AD');
  assert.equal(initials(''), '?');
  const now = new Date('2026-12-11T12:00:00Z');
  assert.equal(relativeTime('2026-12-11T11:59:40Z', now), 'now');
  assert.equal(relativeTime('2026-12-11T11:55:00Z', now), '5m');
  assert.equal(relativeTime('2026-12-11T09:00:00Z', now), '3h');
  assert.equal(relativeTime('2026-12-09T12:00:00Z', now), '2d');
  assert.equal(compactNumber(950), '950');
  assert.equal(compactNumber(1200), '1.2k');
  assert.equal(compactNumber(25_000), '25k');
  assert.equal(compactNumber(1_500_000), '1.5M');
});

test('design tokens meet WCAG AA for body text in both themes', () => {
  for (const theme of ['dark', 'light']) {
    const c = colors[theme];
    for (const text of [c.textPrimary, c.textSecondary, c.textMuted]) {
      for (const surface of [c.bgApp, c.bgSurface, c.bgCard, c.bgInput]) {
        assert.ok(contrastRatio(text, surface) >= 4.5, `${theme}: ${text} on ${surface}`);
      }
    }
    assert.ok(contrastRatio(c.textOnBrand, c.brand) >= 4.5, `${theme}: button text`);
  }
});

test('report schema validates reasons, ids and details', async () => {
  const { reportSchema, REPORT_REASONS, reportErrorMessage } = await import('../../packages/shared/src/catalog/reports.ts');
  const id = '22222222-2222-4222-8222-222222222222';
  assert.equal(reportSchema.safeParse({ target_type: 'post', target_id: id, reason: 'spam' }).success, true);
  assert.equal(reportSchema.safeParse({ target_type: 'post', target_id: 'nope', reason: 'spam' }).success, false);
  assert.equal(reportSchema.safeParse({ target_type: 'video', target_id: id, reason: 'spam' }).success, false);
  assert.equal(reportSchema.safeParse({ target_type: 'post', target_id: id, reason: 'other' }).success, false, 'other needs details');
  assert.equal(reportSchema.safeParse({ target_type: 'post', target_id: id, reason: 'other', details: 'fake giveaway' }).success, true);
  assert.equal(REPORT_REASONS.length, 10, 'matches the database CHECK list');
  assert.match(reportErrorMessage({ code: '23505' }), /already reported/);
});
