import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { isPushAllowedByPreferences } = require('../../src/lib/serverPushDispatcher.cjs');

test('each notification switch turns off only its own pushes', () => {
  const cases = {
    direct_messages: ['message'],
    follow_requests: ['follow_request', 'follow_accepted'],
    interactions: ['post_like', 'post_comment', 'post_share'],
  };
  const allTypes = Object.values(cases).flat();
  for (const [key, types] of Object.entries(cases)) {
    for (const type of allTypes) {
      assert.equal(isPushAllowedByPreferences(type, { [key]: false }), !types.includes(type), `${key} / ${type}`);
    }
  }
});

test('pushes are sent when nothing is switched off', () => {
  assert.equal(isPushAllowedByPreferences('message', null), true);
  assert.equal(isPushAllowedByPreferences('message', {}), true);
  assert.equal(isPushAllowedByPreferences('system', { interactions: false }), true);
});
