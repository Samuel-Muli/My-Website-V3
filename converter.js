import { factors, convert } from './calculations.js';

const categories = document.querySelectorAll('[data-category]');
const fromSelect = document.getElementById('unit-from');
const toSelect = document.getElementById('unit-to');
const input = document.getElementById('value');
const result = document.getElementById('result');
const message = document.getElementById('save-message');
const note = document.getElementById('unit-note');
const list = document.getElementById('history-list');
const clearButton = document.getElementById('clear-history');
const shortcuts = document.getElementById('shortcuts-panel');
const number = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 12 });
const labels = { tons: 'US tons', tonnes: 'Metric tonnes', gallons: 'US gallons', pints: 'US pints', celsius: '°C', fahrenheit: '°F', kelvin: 'K' };
const label = unit => labels[unit] || unit;
function unitLabel(unit, value) {
  const name = label(unit);
  if (Math.abs(value) !== 1) return name;
  if (unit === 'feet') return 'foot';
  if (unit === 'square feet') return 'square foot';
  if (unit === 'cubic feet') return 'cubic foot';
  if (unit === 'inches') return 'inch';
  return name.replace(/s$/, '');
}
const format = n => Math.abs(n) >= 1e12 || (n !== 0 && Math.abs(n) < 1e-7) ? n.toExponential(7) : number.format(n);
const historyKey = 'conversionHistory';
// Older releases saved incorrect results for some unit pairs. Trust the
// recorded inputs, not the saved answer, and use the same math as preview().
function refreshHistoryRow(row) {
  if (!row || !Object.hasOwn(factors, row.category) || !Number.isFinite(row.value)) return null;
  try {
    const corrected = convert(row.value, row.category, row.fromUnit, row.toUnit);
    return Number.isFinite(corrected) ? { ...row, result: format(corrected) } : null;
  } catch {
    // An invalid or obsolete entry must not prevent the tool from loading.
    return null;
  }
}
// Don't write or clear browser storage on page load. Normal save/remove actions
// persist the refreshed entries with their original timestamps and input data.
let conversions = site.records(historyKey).map(refreshHistoryRow).filter(Boolean).slice(0, 10);
let category;

function setCategory(next) {
  category = next;
  categories.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === next)));
  for (const select of [fromSelect, toSelect]) {
    select.replaceChildren();
    Object.keys(factors[category]).forEach(unit => {
      const name = label(unit);
      select.add(new Option(name.charAt(0).toUpperCase() + name.slice(1), unit));
    });
  }
  toSelect.selectedIndex = 1;
  preview();
}

function preview() {
  const fromUnit = fromSelect.value;
  const toUnit = toSelect.value;
  note.hidden = category !== 'time' || ![fromUnit, toUnit].some(unit => ['months', 'years'].includes(unit));
  if (!note.hidden) note.textContent = 'Estimates use 365 days per year and one twelfth of a year per month.';
  message.textContent = '';
  result.value = '—';
  if (!Number.isFinite(input.valueAsNumber)) return null;
  const value = input.valueAsNumber;
  const converted = convert(value, category, fromUnit, toUnit);
  if (!Number.isFinite(converted)) {
    result.value = 'Try a smaller value.';
    return null;
  }
  const formatted = format(converted);
  result.value = formatted + ' ' + unitLabel(toUnit, Number(formatted));
  return { category, value, fromUnit, toUnit, result: formatted, timestamp: new Date().toISOString() };
}

function swapUnits() {
  [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
  preview();
}

function renderHistory() {
  list.replaceChildren();
  clearButton.hidden = !conversions.length;
  if (!conversions.length) {
    const li = document.createElement('li');
    li.textContent = 'No saved conversions yet.';
    list.append(li);
  }
  conversions.forEach((item, index) => {
    const li = document.createElement('li');
    const text = document.createElement('span');
    text.textContent = item.value + ' ' + unitLabel(item.fromUnit, item.value) + ' → ' + item.result + ' ' + unitLabel(item.toUnit, Number(item.result.replaceAll(',', '')));
    const remove = document.createElement('button');
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Remove ' + text.textContent);
    remove.addEventListener('click', () => {
      conversions.splice(index, 1);
      saveHistory('Removed from history.');
      const remaining = list.querySelectorAll('button');
      (remaining[index] || remaining[index - 1] || input).focus();
    });
    li.append(text, remove);
    list.append(li);
  });
}

function saveHistory(feedback) {
  site.write(historyKey, conversions.length ? JSON.stringify(conversions) : null);
  renderHistory();
  message.textContent = feedback;
}

function clearHistory() {
  if (!conversions.length) return;
  conversions = [];
  saveHistory('History cleared.');
  input.focus();
}

function saveConversion() {
  const entry = preview();
  if (!entry) return;
  conversions.unshift(entry);
  conversions.length = Math.min(10, conversions.length);
  saveHistory('Saved to history.');
}

categories.forEach(button => button.addEventListener('click', () => setCategory(button.dataset.category)));
input.addEventListener('input', preview);
fromSelect.addEventListener('change', preview);
toSelect.addEventListener('change', preview);
document.getElementById('converter').addEventListener('submit', event => {
  event.preventDefault();
  saveConversion();
});
document.getElementById('swap-btn').addEventListener('click', swapUnits);
clearButton.addEventListener('click', clearHistory);
document.addEventListener('keydown', event => {
  if (event.repeat || document.querySelector('dialog[open]')) return;
  if (event.ctrlKey && event.shiftKey && ['c', 's'].includes(event.key.toLowerCase())) {
    event.preventDefault();
    if (event.key.toLowerCase() === 's') swapUnits();
    else clearHistory();
  } else if (event.key === '?' && !event.target.matches('input,select,textarea')) {
    event.preventDefault();
    shortcuts.open = !shortcuts.open;
  } else if (event.key === 'Enter' && event.target === document.body) {
    document.getElementById('converter').requestSubmit();
  }
});
setCategory('length');
renderHistory();
