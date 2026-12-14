import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { createSheet } from './helpers/sheet.mjs';

const source = readFileSync(new URL('../visit-log.js', import.meta.url), 'utf8');
const storage = () => ({ localStorage: new Map(), sessionStorage: new Map() });

// Run the real visitor script and Apps Script together, with no network access.
function openPage({ path = '/', sheet = createSheet(), stores = storage(), online = true, request } = {}) {
  const document = new EventTarget();
  document.getElementById = key => key === 'home' && !path.endsWith('calculator/') && !path.endsWith('converter/');
  document.referrer = 'https://example.org/entry?private=yes';
  const events = new EventTarget();
  const calls = [];
  let choice;
  const navigator = { onLine: online, userAgent: 'Mozilla/5.0 Mobile Firefox/120' };
  const site = {
    read: (key, type = 'localStorage') => stores[type].get(key),
    write: (key, value, type = 'localStorage') => stores[type].set(key, value),
    records: key => JSON.parse(stores.localStorage.get(key) || '[]'),
    consent: () => choice,
    async request(url, options = {}) {
      const body = options.body && JSON.parse(options.body);
      calls.push({ url, options, body });
      if (request) return request(url, body);
      if (url.includes('ipapi.co')) return { ip: '192.0.2.1', city: 'Test', country_name: 'Example' };
      return body ? sheet.post(body) : sheet.get();
    }
  };
  const context = {
    site, crypto, navigator, document, URL, Event, screen: { width: 390, height: 844 },
    addEventListener: events.addEventListener.bind(events),
    location: { origin: 'https://example.test', protocol: 'https:', pathname: path, search: '?private=yes' }
  };
  const log = vm.runInNewContext(source + '\nvisitLog', context);
  return { sheet, calls, log, stores, choose: value => { choice = value; },
    reconnect() { navigator.onLine = true; events.dispatchEvent(new Event('online')); } };
}

test('the portfolio and both standalone tools load the same logger after navigation setup', () => {
  for (const entry of ['index.html', 'unit-converter/index.html', 'age-calculator/index.html']) {
    const page = readFileSync(new URL('../' + entry, import.meta.url), 'utf8');
    const scripts = [...page.matchAll(/<script src="(?:\.\.\/)?(.*?)" defer>/g)].map(m => m[1]);
    assert.deepEqual(scripts.slice(0, 2), ['script.js', 'visit-log.js']);
  }
});

test('a new visit starts immediately, without a welcome interaction, form or IP lookup', async () => {
  const { log, sheet, calls } = openPage({ path: '/about' });
  assert.equal(calls.length, 1);
  const { url, options, body } = calls[0];
  assert.ok(url.startsWith('https://script.google.com/') && url.endsWith('/exec'));
  assert.equal(options.keepalive, true);
  assert.equal(options.referrerPolicy, 'no-referrer');
  assert.equal(options.headers['Content-Type'], 'text/plain');
  assert.equal(body.page, 'https://example.test/about');
  assert.match(body.visitId, /^[0-9a-f]{32}$/);
  assert.equal(body.notify_me, false);
  for (const key of ['name', 'email', 'userAgent', 'ip', 'location', 'referrer', 'screenResolution']) {
    assert.ok(!(key in body));
  }
  await log.ready;
  assert.equal(sheet.get().total, 1);
  assert.equal(sheet.messages.length, 0);
  assert.equal(log.delivery, 'sent');
});

test('a calculator landing, refresh and portfolio navigation share one row, new sessions add rows', async () => {
  const stores = storage();
  const sheet = createSheet();
  for (const path of ['/age-calculator/', '/age-calculator/', '/', '/unit-converter/', '/contact']) {
    const { log } = openPage({ path, sheet, stores });
    await log.ready;
    assert.equal(sheet.get().total, 1);
  }
  assert.equal(sheet.rows[1][11], 'https://example.test/age-calculator/');
  stores.sessionStorage.clear();
  const next = openPage({ path: '/unit-converter/', stores, sheet });
  await next.log.ready;
  assert.equal(sheet.get().total, 2);
  assert.notEqual(sheet.rows[1][15], sheet.rows[2][15]);
});

test('optional location and a submitted note enrich the counted visit without an extra row', async () => {
  const { log, sheet, choose, calls } = openPage();
  choose('accepted');
  await log.collectDetails();
  await log.attachNote({ visitor_name: 'Sam', visitor_email: '', visitor_purpose: 'Projects' });
  assert.equal(sheet.get().total, 1);
  assert.equal(sheet.rows[1][3], 'Sam');
  assert.equal(sheet.rows[1][6], '192.0.2.1');
  assert.equal(sheet.rows[1][12], 'https://example.org');
  assert.equal(sheet.messages.length, 1);
  choose('rejected');
  await log.collectDetails();
  await log.attachNote({ visitor_name: 'Another' });
  assert.equal(calls.length, 4);
  assert.equal(sheet.get().total, 1);
});

test('withdrawing permission during a lookup prevents sending extra information', async () => {
  const { log, choose, calls, sheet } = openPage();
  choose('accepted');
  const lookup = log.collectDetails();
  choose('rejected');
  await lookup;
  await log.ready;
  assert.equal(calls.length, 2);
  assert.equal(sheet.rows[1][6], '');
  assert.equal(sheet.get().total, 1);
});

test('offline arrivals are queued until the browser reconnects', async () => {
  const { log, sheet, reconnect, calls } = openPage({ online: false });
  await log.ready;
  assert.equal(calls.length, 0);
  assert.equal(log.delivery, 'queued');
  reconnect();
  await log.ready;
  assert.equal(sheet.get().total, 1);
  assert.equal(log.delivery, 'sent');
});

test('a lost response retries with the same ID only for a backend with row matching', async () => {
  const sheet = createSheet();
  let writes = 0;
  const { log, calls } = openPage({ request: (url, body) => {
    if (!body) return sheet.get();
    const result = sheet.post(body);
    if (++writes === 1) throw new Error('Lost response after append');
    return result;
  } });
  await log.ready;
  assert.equal(calls[0].body.visitId, calls[2].body.visitId);
  assert.equal(sheet.get().total, 1);
  assert.equal(log.delivery, 'sent');
});

test('a legacy deployment without ID matching never receives a second append', async () => {
  for (const lost of [false, true]) {
    const { log, calls, choose } = openPage({ request: (url, body) => {
      if (url.includes('ipapi.co')) return {};
      if (!body) return { total: 9, today: 2 };
      if (lost) throw new Error('Lost response');
      return { success: true, total: 9 };
    } });
    await log.ready;
    choose('accepted');
    await log.collectDetails();
    await log.attachNote({ visitor_name: '', visitor_email: '', visitor_purpose: 'Testing' });
    assert.equal(calls.filter(call => call.body).length, 1);
    assert.equal(log.sheetTotals.total, 9);
    assert.equal(log.delivery, lost ? 'pending' : 'sent');
  }
});
