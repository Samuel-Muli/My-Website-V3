// Exercise the deployable Apps Script without writing to a live Sheet or inbox.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function createSheet() {
  const rows = [];
  const messages = [];
  let locked = false;
  const sheet = {
    appendRow(row) { rows.push([...row]); },
    getLastRow: () => rows.length,
    getLastColumn: () => rows[0]?.length || 0,
    getMaxColumns: () => 26,
    setFrozenRows() {},
    getRange(row, column, height = 1, width = 1) {
      return {
        getValues: () => rows.slice(row - 1, row - 1 + height).map(r => r.slice(column - 1, column - 1 + width)),
        setValues: data => rows[row - 1].splice(column - 1, width, ...data[0]),
        getValue: () => rows[row - 1][column - 1],
        setValue(value) { rows[row - 1][column - 1] = value; return this; },
        setFontWeight() {},
        createTextFinder(id) {
          const index = rows.findIndex(r => r[column - 1] === id);
          return {
            matchEntireCell() { return this; },
            findNext: () => index < 0 ? null : { getRow: () => index + 1 }
          };
        }
      };
    }
  };
  const api = {
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => rows.length ? sheet : null, insertSheet: () => sheet }), flush() {} },
    LockService: {
      getScriptLock: () => ({
        waitLock() { locked = true; },
        releaseLock() { locked = false; },
        hasLock: () => locked
      })
    },
    Utilities: { formatDate: date => date.toISOString().slice(0, 10) },
    Session: { getScriptTimeZone: () => 'UTC' },
    MailApp: { sendEmail: data => messages.push(data) },
    Logger: { log() {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: body => ({ setMimeType: () => JSON.parse(body) }) }
  };
  vm.runInNewContext(readFileSync(new URL('../google-sheet-backend.js', import.meta.url), 'utf8'), api);
  api.ADMIN_EMAIL = 'test@example.invalid';
  return { rows, messages, get: api.doGet, post: data => api.doPost({ postData: { contents: JSON.stringify(data) } }) };
}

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
  assert.deepEqual(get(), { total: 1, today: 1, supportsUpdate: true });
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
