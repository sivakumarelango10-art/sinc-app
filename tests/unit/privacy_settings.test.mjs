import test from 'node:test';
import assert from 'node:assert/strict';
import { isPrivateVisibility, normalizePrivacySettings } from '../../src/lib/privacySettings.ts';

test('every choice narrower than everyone makes the account private', () => {
  for (const v of ['followers_only', 'verified_profile', 'followers', 'private']) assert.equal(isPrivateVisibility(v), true, v);
  for (const v of ['everyone', 'public', '', null, undefined]) assert.equal(isPrivateVisibility(v), false, String(v));
});

test('the enforced account flag wins over the stored label', () => {
  assert.equal(normalizePrivacySettings({ profile_visibility: 'everyone' }, true).profile_visibility, 'followers_only');
  assert.equal(normalizePrivacySettings(null, true).profile_visibility, 'followers_only');
  assert.equal(normalizePrivacySettings({ profile_visibility: 'followers_only' }, false).profile_visibility, 'everyone');
  assert.equal(normalizePrivacySettings({ profile_visibility: 'verified_profile' }, true).profile_visibility, 'verified_profile');
});

test('older spellings are understood and field choices are kept', () => {
  const s = normalizePrivacySettings({ profile_visibility: 'followers', dob_visibility: 'only_me', gender_visibility: 'everyone' });
  assert.deepEqual(s, {
    profile_visibility: 'followers_only',
    dob_visibility: 'only_me',
    gender_visibility: 'everyone',
    location_visibility: 'followers',
  });
});
