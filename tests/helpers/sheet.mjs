import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function createSheet() {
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
  vm.runInNewContext(readFileSync(new URL('../../google-sheet-backend.js', import.meta.url), 'utf8'), api);
  api.ADMIN_EMAIL = 'test@example.invalid';
  return { rows, messages, get: api.doGet, post: data => api.doPost({ postData: { contents: JSON.stringify(data) } }) };
}
