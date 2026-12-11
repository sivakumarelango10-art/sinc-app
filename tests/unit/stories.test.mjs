// Shared story helpers (packages/shared/src/catalog/stories.ts), used by web and mobile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storyMediaPath, storyMediaPathFromUrl, storyTimeLeft, validateStoryMedia } from '../../packages/shared/src/catalog/stories.ts';

test('new media paths live in the author folder and are sanitised', () => {
  assert.equal(storyMediaPath('u1', 's1', 'My Photo (1).JPG'), 'updates/u1/s1/My-Photo--1-.JPG');
});

test('legacy public URLs and plain paths both resolve to the storage path', () => {
  assert.equal(storyMediaPathFromUrl('updates/u1/s1/a.jpg'), 'updates/u1/s1/a.jpg');
  assert.equal(
    storyMediaPathFromUrl('https://x.supabase.co/storage/v1/object/public/updates-media/updates/u1/s1/a%20b.jpg?t=1'),
    'updates/u1/s1/a b.jpg',
  );
  assert.equal(storyMediaPathFromUrl('https://elsewhere.example/updates-media/../etc/passwd'), null);
  assert.equal(storyMediaPathFromUrl(null), null);
});

test('media validation: type, size and video length', () => {
  assert.equal(validateStoryMedia({ type: 'image/jpeg', size: 1000 }), null);
  assert.match(validateStoryMedia({ type: 'application/pdf', size: 10 }) ?? '', /photo/);
  assert.match(validateStoryMedia({ type: 'video/mp4', size: 60 * 1024 * 1024 }) ?? '', /50 MB/);
  assert.match(validateStoryMedia({ type: 'video/mp4', size: 10, durationMs: 90_000 }) ?? '', /60 seconds/);
});

test('time left', () => {
  const now = new Date('2026-12-11T10:00:00Z');
  assert.equal(storyTimeLeft('2026-12-12T09:30:00Z', now), '23h left');
  assert.equal(storyTimeLeft('2026-12-11T10:20:00Z', now), '20m left');
  assert.equal(storyTimeLeft('2026-12-11T09:00:00Z', now), 'Expired');
});
