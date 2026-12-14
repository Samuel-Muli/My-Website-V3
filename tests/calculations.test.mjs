import test from 'node:test';
import assert from 'node:assert/strict';
import { factors, convert, addMonths, calculateDetailedDifference as between, calculateNextBirthday, getZodiacSign } from '../calculations.js';

const examples = [
  ['length', 1000, 'meters', 'kilometers', 1],
  ['length', 1, 'feet', 'inches', 12],
  ['weight', 1, 'kilograms', 'grams', 1000],
  ['weight', 1, 'tons', 'pounds', 2000],
  ['temperature', 32, 'fahrenheit', 'celsius', 0],
  ['temperature', 0, 'celsius', 'kelvin', 273.15],
  ['area', 1, 'hectares', 'square meters', 10000],
  ['volume', 1, 'liters', 'milliliters', 1000],
  ['volume', 1, 'gallons', 'pints', 8],
  ['time', 2, 'hours', 'seconds', 7200]
];
for (const [category, input, from, to, expected] of examples) {
  test(input + ' ' + from + ' → ' + expected + ' ' + to, () => {
    assert.ok(Math.abs(convert(input, category, from, to) - expected) < 1e-9);
  });
}
test('all unit pairs convert in both directions', () => {
  for (const [category, group] of Object.entries(factors)) {
    for (const from of Object.keys(group)) {
      for (const to of Object.keys(group)) {
        const result = convert(32.75, category, from, to);
        assert.ok(Math.abs(convert(result, category, to, from) - 32.75) < 1e-9);
      }
    }
  }
  assert.throws(() => convert(Infinity, 'length', 'feet', 'meters'));
});
test('a date before the time of birth does not count a full day', () => {
  assert.deepEqual(between(new Date(2020, 3, 30, 15), new Date(2020, 4, 1, 14, 59, 59, 999)),
    { years: 0, months: 0, days: 0, hours: 23, minutes: 59, seconds: 59, milliseconds: 999 });
});
test('calendar differences clamp month ends', () => {
  const jan = new Date(2025, 0, 31, 10);
  assert.equal(addMonths(jan, 1).getDate(), 28);
  assert.equal(between(jan, new Date(2025, 2, 1, 10)).days, 1);
  assert.equal(between(jan, new Date(2025, 2, 1, 10)).months, 1);
});
test('leap-day birthdays clamp to Feb 28, then return to Feb 29 in a leap year', () => {
  const feb29 = new Date(2000, 1, 29, 10);
  const birthday = new Date(2023, 1, 28, 10);
  const before = new Date(birthday - 1);
  assert.equal(between(feb29, before).years, 22);
  assert.equal(between(feb29, birthday).years, 23);
  assert.deepEqual(calculateNextBirthday(feb29, before), birthday);
  assert.deepEqual(calculateNextBirthday(feb29, birthday), new Date(2024, 1, 29, 10));
});
test('zodiac boundaries include the year transition', () => {
  assert.equal(getZodiacSign(new Date(2000, 11, 22)).name, 'Capricorn');
  assert.equal(getZodiacSign(new Date(2000, 0, 19)).name, 'Capricorn');
  assert.equal(getZodiacSign(new Date(2000, 0, 20)).name, 'Aquarius');
  assert.equal(getZodiacSign(new Date(2000, 11, 1)).name, 'Sagittarius');
});
