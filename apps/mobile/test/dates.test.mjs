// Chat timestamp helpers used by the conversation screen's day separators.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockTime, dayKey, dayLabel } from '../src/lib/dates.ts';

const now = new Date(2026, 11, 11, 15, 30); // Fri 11 Dec 2026, local time

test('dayLabel: today, yesterday, this year, other year', () => {
  assert.equal(dayLabel(new Date(2026, 11, 11, 0, 5).toISOString(), now), 'Today');
  assert.equal(dayLabel(new Date(2026, 11, 10, 23, 59).toISOString(), now), 'Yesterday');
  assert.equal(dayLabel(new Date(2026, 11, 7, 9, 0).toISOString(), now), 'Mon 7 Dec');
  assert.equal(dayLabel(new Date(2025, 0, 3, 9, 0).toISOString(), now), 'Fri 3 Jan 2025');
});

test('clockTime pads hours and minutes', () => {
  assert.equal(clockTime(new Date(2026, 11, 11, 7, 4).toISOString()), '07:04');
});

test('dayKey groups by calendar day, not by 24 h window', () => {
  assert.equal(dayKey(new Date(2026, 11, 11, 0, 1).toISOString()), dayKey(new Date(2026, 11, 11, 23, 59).toISOString()));
  assert.notEqual(dayKey(new Date(2026, 11, 10, 23, 59).toISOString()), dayKey(new Date(2026, 11, 11, 0, 1).toISOString()));
});
