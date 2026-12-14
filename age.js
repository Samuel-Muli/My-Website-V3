import { addMonths, calculateDetailedDifference, calculateNextBirthday, getZodiacSign } from './calculations.js';

const dob = document.getElementById('dob');
const form = document.getElementById('age-form');
const error = document.getElementById('date-error');
const message = document.getElementById('age-message');
const copy = document.getElementById('shareAgeBtn');
const shareText = document.getElementById('share-text');
const extra = document.querySelector('.age-extras');
const birthdayPopup = document.getElementById('birthdayPopup');
const current = document.querySelectorAll('#current-age dd');
const countdown = document.querySelectorAll('#next-birthday dd');
const weekday = new Intl.DateTimeFormat('en', { weekday: 'long' });
let birthDate;
let timer;
let lastBirthday;
let lastDay;

function updateCard(elements, age) {
  elements.forEach(element => {
    const value = age ? String(age[element.dataset.unit]) : '—';
    if (element.textContent !== value) element.textContent = value;
  });
}

function celebrate(anniversary) {
  if (lastBirthday === anniversary.toDateString()) return;
  lastBirthday = anniversary.toDateString();
  document.getElementById('birthdayFact').textContent = 'You were born on a ' + weekday.format(birthDate) + '. Wishing you a wonderful year ahead!';
  birthdayPopup.showModal();
  if (site.reduced.matches) return;
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('i');
    piece.className = 'confetti';
    piece.setAttribute('aria-hidden', 'true');
    piece.style.left = Math.random() * 100 + '%';
    piece.style.animationDelay = Math.random() * .75 + 's';
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
    birthdayPopup.append(piece);
  }
}
birthdayPopup.addEventListener('close', () => birthdayPopup.querySelectorAll('i').forEach(el => el.remove()));

function renderAge() {
  const now = new Date();
  if (now < birthDate) return reset();
  const next = calculateNextBirthday(birthDate, now);
  const age = calculateDetailedDifference(birthDate, now);
  updateCard(current, age);
  updateCard(countdown, calculateDetailedDifference(now, next));
  if (lastDay !== now.toDateString()) {
    lastDay = now.toDateString();
    message.textContent = 'Your age is ' + age.years + 'y ' + age.months + 'm ' + age.days + 'd.';
    const anniversary = addMonths(birthDate, (now.getFullYear() - birthDate.getFullYear()) * 12);
    if (anniversary.toDateString() === lastDay) celebrate(anniversary);
    document.getElementById('fun-fact').textContent =
      'You were born on a ' + weekday.format(birthDate) + '. Your next birthday falls on a ' + weekday.format(next) + '.';
  }
}

function startClock() {
  clearInterval(timer);
  if (!birthDate || document.hidden) return;
  renderAge();
  if (birthDate) timer = setInterval(renderAge, 100);
}
document.addEventListener('visibilitychange', startClock);

function reset() {
  clearInterval(timer);
  birthDate = null;
  lastDay = null;
  error.textContent = message.textContent = '';
  dob.removeAttribute('aria-invalid');
  copy.hidden = shareText.hidden = extra.hidden = true;
  updateCard(current);
  updateCard(countdown);
}

function calculateAge() {
  reset();
  const entered = new Date(dob.value);
  if (!dob.validity.valid || !Number.isFinite(entered.getTime()) || entered > new Date()) {
    error.textContent = entered > new Date() ? 'Choose a date and time in the past.' : 'Enter a complete birth date and time.';
    dob.setAttribute('aria-invalid', 'true');
    dob.focus();
    return;
  }
  birthDate = entered;
  const sign = getZodiacSign(birthDate);
  document.getElementById('zodiac-sign').textContent = sign.glyph + ' ' + sign.name;
  document.getElementById('zodiac-dates').textContent = sign.dates;
  copy.hidden = extra.hidden = false;
  startClock();
}

function adjustDate(direction, event) {
  let date = dob.value ? new Date(dob.value) : new Date();
  if (event.shiftKey || event.ctrlKey) date = addMonths(date, direction * (event.ctrlKey ? 12 : 1));
  else date.setDate(date.getDate() + direction);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  dob.value = local.toISOString().slice(0, 16);
  calculateAge();
}
dob.addEventListener('input', reset);
dob.addEventListener('wheel', event => {
  if (event.ctrlKey || document.activeElement !== dob || !event.deltaY) return;
  event.preventDefault();
  adjustDate(-Math.sign(event.deltaY), event);
}, { passive: false });
document.getElementById('scrollUp').addEventListener('click', e => adjustDate(1, e));
document.getElementById('scrollDown').addEventListener('click', e => adjustDate(-1, e));
form.addEventListener('submit', event => {
  event.preventDefault();
  calculateAge();
});

copy.addEventListener('click', async () => {
  if (!birthDate) return;
  const age = calculateDetailedDifference(birthDate, new Date());
  const label = (value, unit) => value + ' ' + unit + (value === 1 ? '' : 's');
  const text = 'I’m ' + label(age.years, 'year') + ', ' + label(age.months, 'month') + ' and ' + label(age.days, 'day')
    + ' old. My zodiac sign is ' + getZodiacSign(birthDate).name + '. Calculate yours at ' + document.querySelector('link[rel=canonical]').href;
  try {
    await navigator.clipboard.writeText(text);
    message.textContent = 'Copied to clipboard.';
  } catch {
    shareText.value = text;
    shareText.hidden = false;
    shareText.select();
    message.textContent = 'Select and copy the text below to share your age.';
  }
});
