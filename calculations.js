// Each multiplier is the number of base units in ONE source unit.
// The original converter used reciprocal factors for everything except time.
export const factors = {
  length: {
    meters: 1, kilometers: 1000, centimeters: .01, millimeters: .001,
    miles: 1609.344, yards: .9144, feet: .3048, inches: .0254
  },
  weight: {
    kilograms: 1, grams: .001, milligrams: .000001, pounds: .45359237,
    ounces: .45359237 / 16, tons: 907.18474, tonnes: 1000
  },
  temperature: { celsius: null, fahrenheit: null, kelvin: null },
  area: {
    'square meters': 1, 'square kilometers': 1e6, 'square miles': 1609.344 ** 2,
    'square feet': .3048 ** 2, acres: 4046.8564224, hectares: 10000
  },
  volume: {
    liters: 1, milliliters: .001, 'cubic meters': 1000, 'cubic feet': 28.316846592,
    gallons: 3.785411784, pints: 3.785411784 / 8
  },
  time: {
    seconds: 1, minutes: 60, hours: 3600, days: 86400,
    weeks: 604800, months: 2628000, years: 31536000
  }
};

export function convert(value, category, from, to) {
  const units = factors[category];
  if (!Number.isFinite(value) || !units || !Object.hasOwn(units, from) || !Object.hasOwn(units, to)) {
    throw new RangeError('Choose units and enter a finite number.');
  }
  if (from === to) return value;
  if (category !== 'temperature') return value * (units[from] / units[to]);
  let celsius = value;
  if (from === 'fahrenheit') celsius = (value - 32) * 5 / 9;
  if (from === 'kelvin') celsius = value - 273.15;
  if (to === 'fahrenheit') return celsius * 9 / 5 + 32;
  if (to === 'kelvin') return celsius + 273.15;
  return celsius;
}

// Adding a month to January 31 should end in February, not spill into March.
// A February 29 birthday is observed on February 28 in shorter years.
export function addMonths(date, months) {
  const next = new Date(date);
  next.setMonth(date.getMonth() + months + 1, 0);
  next.setDate(Math.min(date.getDate(), next.getDate()));
  return next;
}

export function calculateNextBirthday(dob, now) {
  const months = (now.getFullYear() - dob.getFullYear()) * 12;
  const anniversary = addMonths(dob, months);
  return anniversary > now ? anniversary : addMonths(dob, months + 12);
}

export function calculateDetailedDifference(start, end) {
  if (!(start <= end)) throw new RangeError('Check the date and time.');
  let months = 12 * (end.getFullYear() - start.getFullYear()) + end.getMonth() - start.getMonth();
  if (addMonths(start, months) > end) months--;
  const anchor = addMonths(start, months);
  const midnight = date => new Date(date).setHours(0, 0, 0, 0);
  let days = Math.round((midnight(end) - midnight(anchor)) / 86400000);
  const day = new Date(anchor);
  day.setDate(anchor.getDate() + days);
  if (day > end) {
    days--;
    day.setTime(anchor.getTime());
    day.setDate(anchor.getDate() + days);
  }
  const ms = end - day;
  return {
    years: Math.floor(months / 12), months: months % 12, days,
    hours: Math.floor(ms / 3600000), minutes: Math.floor(ms / 60000) % 60,
    seconds: Math.floor(ms / 1000) % 60, milliseconds: ms % 1000
  };
}

const signs = [
  ['Capricorn', '♑', 22], ['Aquarius', '♒', 20], ['Pisces', '♓', 19],
  ['Aries', '♈', 21], ['Taurus', '♉', 20], ['Gemini', '♊', 21],
  ['Cancer', '♋', 21], ['Leo', '♌', 23], ['Virgo', '♍', 23],
  ['Libra', '♎', 23], ['Scorpio', '♏', 23], ['Sagittarius', '♐', 22]
];
export function getZodiacSign(date) {
  const month = date.getMonth();
  const index = date.getDate() >= signs[(month + 1) % 12][2] ? (month + 1) % 12 : month;
  const [name, glyph, start] = signs[index];
  const shortMonth = n => new Date(2000, n, 1).toLocaleDateString('en', { month: 'short' });
  const end = signs[(index + 1) % 12][2] - 1;
  return { name, glyph, dates: shortMonth(index - 1) + ' ' + start + ' – ' + shortMonth(index) + ' ' + end };
}
