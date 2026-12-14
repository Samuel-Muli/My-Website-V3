// Exercise the deployable Apps Script without writing to a live Sheet or inbox.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSheet } from './helpers/sheet.mjs';

test('visit notes enrich one record and do not duplicate visits or repeat notifications', () => {
  const { rows, messages, get, post } = createSheet();
  const visit = { visitId: 'a'.repeat(32), page: '/', isMobile: true };
  assert.equal(post(visit).success, true);
  assert.equal(messages.length, 0);
  const note = { ...visit, name: 'Sam', purpose: '=1+2', notify_me: true };
  assert.equal(post(note).today, 1);
  assert.equal(post(note).total, 1);
  assert.equal(rows[1][3], 'Sam');
  assert.equal(rows[1][5], "'=1+2");
  assert.equal(messages.length, 1);
  assert.deepEqual(get(), { total: 1, today: 1, supportsUpdate: true, supportsDetails: true });
});
test('existing clients and 15-column sheets keep their original data', () => {
  const { rows, get, post } = createSheet();
  post({ visitor_name: 'Original' });
  rows.forEach(row => row.pop());
  assert.equal(post({ visitor_name: 'Second' }).total, 2);
  assert.equal(rows[0][15], 'Visit ID');
  assert.equal(rows[1][3], 'Original');
  assert.equal(rows[2][3], 'Second');
  assert.equal(get().today, 2);
});
test('decline bot and oversized submissions without creating rows', () => {
  const { post, get } = createSheet();
  assert.equal(post({ botcheck: 'yes' }).success, false);
  assert.equal(post({ content: 'a'.repeat(25000) }).success, false);
  assert.equal(get().total, 0);
});

test('extra details update only the intended columns, including when a note arrived first', () => {
  const { rows, post, messages } = createSheet();
  const visitId = 'b'.repeat(32);
  post({ visitId, page: '/contact', isMobile: true });
  post({ visitId, name: 'Hello', notify_me: true });
  const stamp = rows[1][0];
  const extra = {
    visitId, page: '/', includeDetails: true, ip: '192.0.2.5', location: 'Sample city',
    userAgent: 'Mozilla/5.0 Firefox/122.0', screenResolution: '360x720', referrer: 'https://example.org'
  };
  assert.equal(post(extra).total, 1);
  assert.equal(post({ visitId }).total, 1);
  assert.equal(rows[1][0], stamp);
  assert.equal(rows[1][3], 'Hello');
  assert.deepEqual(rows[1].slice(6), [
    '192.0.2.5', 'Sample city', 'Mobile', '360x720', 'Firefox', '/contact',
    'https://example.org', 'Yes', '', visitId
  ]);
  assert.equal(messages.length, 1);
});
