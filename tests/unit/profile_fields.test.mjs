import test from 'node:test';
import assert from 'node:assert/strict';
import { loadProfileFields, saveProfileRow, toProfileColumns, unsavedNotice } from '../../src/lib/profileFields.ts';

/** A database that has only these columns. */
const database = (columns, message = (c) => ({ code: 'PGRST204', message: `Could not find the '${c}' column of 'profiles' in the schema cache` })) => {
  const calls = [];
  return {
    calls,
    run: async (updates) => {
      calls.push({ ...updates });
      const missing = Object.keys(updates).find((c) => !columns.includes(c));
      return missing ? { data: null, error: message(missing) } : { data: updates, error: null };
    }
  };
};

test('one missing column does not take the others with it', async () => {
  for (const message of [undefined, (c) => ({ code: '42703', message: `column "${c}" of relation "profiles" does not exist` }), (c) => ({ code: '42703', message: `column profiles.${c} does not exist` })]) {
    const db = database(['name', 'profession_type', 'github_url'], message);
    const res = await saveProfileRow({ name: 'A', languages: ['English'], profession_type: 'student', skills_soft: [], github_url: 'x' }, db.run);
    assert.equal(res.error, null);
    assert.deepEqual(res.data, { name: 'A', profession_type: 'student', github_url: 'x' });
    assert.deepEqual(res.unsaved, ['languages', 'skills_soft']);
  }
});

test('other errors are returned, not retried', async () => {
  let calls = 0;
  const error = { code: '23514', message: 'new row for relation "profiles" violates check constraint' };
  const res = await saveProfileRow({ name: 'A' }, async () => (calls++, { data: null, error }));
  assert.equal(res.error, error);
  assert.equal(calls, 1);
});

test('a photo that has not been uploaded is reported, not stored', async () => {
  const db = database(['name', 'professional_photo_url']);
  const res = await saveProfileRow({ name: 'A', professional_photo_url: 'data:image/png;base64,AAAA' }, db.run);
  assert.deepEqual(res.unsaved, ['professional_photo_url']);
  assert.deepEqual(db.calls, [{ name: 'A' }]);
});

test('the notice names what was not saved', () => {
  assert.equal(unsavedNotice([]), null);
  assert.equal(unsavedNotice(['profile_setup_completed_steps', 'onboarding_completed']), null);
  assert.equal(unsavedNotice(['github_url', 'portfolio_url']), 'Saved, except your links. Please try again later.');
  assert.equal(unsavedNotice(['languages', 'skills_soft'], true), 'Saved, except your languages, skill groups and private details. Please try again later.');
});

test('private and location fields never go to the public profile', () => {
  const fields = { name: 'A', avatarUrl: 'u', profession_details: {}, preferences: {}, preferred_work_location: [], location_city: 'X', gender: 'x', is_verified: true };
  assert.deepEqual(toProfileColumns(fields), { name: 'A', avatar_url: 'u' });
});

test('the account wins over what the device kept', () => {
  const f = loadProfileFields(
    { name: 'A B', first_name: 'A', last_name: 'B', languages: ['Tamil'], github_url: null, other_links: [] },
    { preferences: { roleTypes: ['Contract'] } },
    { languages: ['English'], github_url: 'cached', other_links: [{ url: 'u' }], preferences: {}, profession_details: { company: 'C' } }
  );
  assert.deepEqual(f.languages, ['Tamil']);
  assert.equal(f.github_url, 'cached');
  assert.deepEqual(f.other_links, [{ url: 'u' }]);
  assert.deepEqual(f.preferences, { roleTypes: ['Contract'] });
  assert.deepEqual(f.profession_details, { company: 'C' });
});

test('changes made in the mobile app are picked up', () => {
  const f = loadProfileFields({ name: 'New Name', first_name: 'Old', last_name: 'Name', skills: ['React', 'Cooking'], skills_technical: ['React'], skills_soft: ['Removed'] });
  assert.equal(f.first_name, undefined);
  assert.deepEqual(f.skills_technical, ['React', 'Cooking']);
  assert.deepEqual(f.skills_soft, []);
});

test('fields never filled in stay undefined so the forms use their defaults', () => {
  const f = loadProfileFields({ name: 'A', skills: ['React'], languages: null, skills_technical: null });
  assert.equal(f.languages, undefined);
  assert.equal(f.skills_technical, undefined);
});
