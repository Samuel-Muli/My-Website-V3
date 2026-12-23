import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { convert, factors } from '../calculations.js';

const source = readFileSync(new URL('../converter.js', import.meta.url), 'utf8')
  .replace(/^import .*?;\n/, '');
const row = (category, value, fromUnit, toUnit, result) =>
  ({ category, value, fromUnit, toUnit, result, timestamp: '2026-01-01T00:00:00Z' });

// Exercise the actual entry module and its event handlers, without analytics
// or access to a real browser profile.
function openConverter(entries) {
  class Element extends EventTarget {
    constructor() { super(); this.children = []; this.valueAsNumber = NaN; this.value = ''; }
    replaceChildren() { this.children = []; }
    append(...children) { this.children.push(...children); }
    add(option) { this.children.push(option); }
    setAttribute() {}
    querySelectorAll() { return this.children.flatMap(el => el.children.slice(1)); }
    focus() {}
  }
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, new Element());
    return nodes.get(id);
  };
  let storage = JSON.stringify(entries);
  let writes = 0;
  const document = Object.assign(new EventTarget(), {
    getElementById: get, querySelectorAll: () => [],
    createElement: () => new Element(),
  });
  const site = {
    records: () => JSON.parse(storage || '[]'),
    write: (_key, value) => { writes++; storage = value; },
  };
  vm.runInNewContext(source, {
    site, document, factors, convert, Intl, Option: class { constructor(text, value) { this.value = value; } },
  });
  return {
    get, writes: () => writes, stored: () => JSON.parse(storage || '[]'),
    history: () => get('history-list').children.map(li => li.children[0]?.textContent ?? li.textContent),
    click: el => el.dispatchEvent(new Event('click')),
  };
}

test('legacy answers are recomputed across all six categories, in order, without a storage write', () => {
  const entries = [
    row('length', 1, 'inches', 'millimeters', '0.03937'),
    row('weight', 1, 'kilograms', 'grams', '0.001'),
    row('area', 1, 'hectares', 'square meters', '0.0001'),
    row('volume', 1, 'liters', 'milliliters', '0.001'),
    row('time', 1, 'hours', 'minutes', '60'),
    row('temperature', 32, 'fahrenheit', 'celsius', '0'),
  ];
  const app = openConverter(entries);
  assert.deepEqual(app.history(), [
    '1 inch → 25.4 millimeters', '1 kilogram → 1,000 grams',
    '1 hectare → 10,000 square meters', '1 liter → 1,000 milliliters',
    '1 hour → 60 minutes', '32 °F → 0 °C',
  ]);
  assert.deepEqual(app.stored(), entries);
  assert.equal(app.writes(), 0);
});

test('invalid rows and overflow are ignored, while valid recent results and the ten-entry limit remain', () => {
  const good = row('length', 1000, 'meters', 'kilometers', '1');
  const app = openConverter([null, { value: 1 }, row('length', 1, 'fake', 'meters', '1'),
    row('length', 1e308, 'kilometers', 'millimeters', 'Infinity'),
    ...Array.from({ length: 11 }, () => good)]);
  assert.equal(app.history().length, 10);
  assert.ok(app.history().every(line => line === '1000 meters → 1 kilometer'));
  assert.equal(app.writes(), 0);
});

test('save, remove, reload and clear retain corrected values and original timestamps', () => {
  const old = row('length', 1, 'inches', 'millimeters', '0.03937');
  const other = row('length', 1, 'meters', 'centimeters', '0.01');
  const app = openConverter([old, other]);
  app.get('value').valueAsNumber = 1;
  app.get('unit-from').value = 'meters';
  app.get('unit-to').value = 'centimeters';
  app.get('converter').dispatchEvent(new Event('submit', { cancelable: true }));
  assert.equal(app.stored().length, 3);
  assert.deepEqual(app.stored()[1], { ...old, result: '25.4' });
  assert.deepEqual(app.stored()[2], { ...other, result: '100' });
  app.click(app.get('history-list').children[0].children[1]);
  assert.equal(app.stored().length, 2);
  const reopened = openConverter(app.stored());
  assert.deepEqual(reopened.history(), ['1 inch → 25.4 millimeters', '1 meter → 100 centimeters']);
  reopened.click(reopened.get('clear-history'));
  assert.deepEqual(reopened.stored(), []);
  assert.deepEqual(reopened.history(), ['No saved conversions yet.']);
});
