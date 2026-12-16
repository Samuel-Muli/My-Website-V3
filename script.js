'use strict';

// Keep the interface usable in private windows and when storage is full.
const site = (() => {
  const memory = new Map();
  function read(key, storage = 'localStorage') {
    if (memory.has(key)) return memory.get(key);
    try { return window[storage].getItem(key); } catch { return null; }
  }
  function write(key, value, storage = 'localStorage') {
    try {
      if (value === null) window[storage].removeItem(key);
      else window[storage].setItem(key, value);
      memory.delete(key);
    } catch { memory.set(key, value); }
  }
  function records(key) {
    try {
      const data = JSON.parse(read(key));
      if (Array.isArray(data)) return data.filter(row => row && typeof row === 'object');
    } catch { /* An invalid old entry should not disable the page. */ }
    return [];
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = document.getElementById('themeToggle');
  function applyTheme(value) {
    document.documentElement.dataset.theme = value;
    theme.title = value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', theme.title);
    document.querySelector('meta[name="theme-color"]').content = value === 'dark' ? '#141514' : '#fafaf8';
  }
  theme.hidden = false;
  applyTheme(document.documentElement.dataset.theme || 'light');
  theme.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    write('theme', next);
  });

  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('main').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  document.addEventListener('click', event => {
    event.target.closest('[data-close]')?.closest('dialog')?.close();
  });

  // The optional permission only covers extra details on the portfolio.
  const consentKey = 'portfolioAnalyticsV2';
  const consent = () => read(consentKey) || (read('cookieConsent') === 'rejected' ? 'rejected' : null);
  const privacy = document.createElement('dialog');
  privacy.setAttribute('aria-labelledby', 'privacy-title');
  privacy.innerHTML = `
    <h2 id="privacy-title">Privacy settings</h2>
    <p>Your theme, privacy choice and conversion history stay in this browser. The age calculator never sends your birth date.</p>
    <p>Each tab session counts once in Google Sheets. The site records the time, entry page, mobile or desktop category and a random visit ID. Calculator inputs and URL parameters stay private.</p>
    <p>On the portfolio, you can also share your IP address, approximate location through ipapi.co, screen size, browser and referring site. These details are saved in this browser and can be added to the same row in Google Sheets.</p>
    <p>Contact messages and visit notes go to Web3Forms when you submit them. If you allow extra details, I can also attach your visit note to that row.</p>
    <p id="privacy-status"></p>
    <div class="actions">
      <button class="button button-dark" data-choice="accepted">Allow extra details</button>
      <button class="button button-outline" data-choice="rejected">Basic only</button>
      <button class="text-link" data-close>Close</button>
    </div>`;
  document.body.append(privacy);

  const banner = document.createElement('aside');
  banner.id = 'cookieBanner';
  banner.className = 'consent';
  banner.setAttribute('aria-label', 'Optional analytics');
  banner.innerHTML = `
    <div class="wrap">
      <p>Visits are counted in Google Sheets. Share extra details, including your approximate location? <button class="text-link" data-privacy>Details</button></p>
      <div class="actions">
        <button class="button button-outline" id="cookieReject" data-choice="rejected">Basic only</button>
        <button class="button button-dark" id="cookieAccept" data-choice="accepted">Allow extra details</button>
      </div>
    </div>`;
  banner.hidden = !!consent() || !document.getElementById('home');
  document.querySelector('.footer').before(banner);
  document.querySelectorAll('[data-privacy]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      document.getElementById('privacy-status').textContent = consent() === 'accepted'
        ? 'Extra details are on.' : 'Only basic visits are counted.';
      privacy.showModal();
    });
  });
  document.querySelectorAll('[data-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const choice = button.dataset.choice;
      write(consentKey, choice);
      write('cookieConsent', choice);
      privacy.close();
      banner.hidden = true;
      document.dispatchEvent(new Event('analyticschange'));
      document.querySelector('.footer [data-privacy]').focus({ preventScroll: true });
    });
  });

  async function request(url, options = {}, timeout = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      if (!response.ok) throw new Error('Request failed');
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }
  return { read, write, records, consent, reduced, request };
})();

function setupPortfolio() {
  const sections = [...document.querySelectorAll('main > section')];
  const nav = document.getElementById('navigation');
  const toggle = document.getElementById('menu-icon');
  const header = document.querySelector('.site-header');
  const navLinks = header.querySelectorAll('[data-section]:not(.brand)');
  const filters = document.querySelector('.filters');
  const projects = [...document.querySelectorAll('.project')];
  const root = new URL('.', document.currentScript.src || location.href);
  const subject = document.querySelector('#contactForm [name="subject"]');
  let suggestedSubject = '';
  let active;

  function menu(open) {
    if (nav.classList.contains('is-open') === open) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    toggle.querySelector('use').setAttribute('href', 'img/icons.svg#' + (open ? 'close' : 'menu'));
    nav.classList.toggle('is-open', open);
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    menu(open);
    if (open) nav.querySelector('a').focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) menu(false);
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) menu(false);
  });
  matchMedia('(max-width: 760px)').addEventListener('change', () => menu(false));

  function highlight() {
    const offset = header.offsetHeight + Math.min(160, innerHeight * .25);
    const last = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const current = last ? 'contact' : sections.filter(el => el.getBoundingClientRect().top <= offset).pop()?.id || 'home';
    if (active === current) return;
    active = current;
    navLinks.forEach(link => {
      if (link.dataset.section === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function sectionURL(id) {
    const url = new URL(id === 'home' ? './' : id, root);
    url.search = location.search;
    url.searchParams.delete('section');
    return url;
  }
  function visit(id, animate) {
    const section = document.getElementById(id);
    section.focus({ preventScroll: true });
    section.scrollIntoView({ behavior: animate && !site.reduced.matches ? 'smooth' : 'instant' });
    highlight();
  }
  function route() {
    const url = new URL(location.href);
    const path = url.pathname.slice(root.pathname.length).replace(/\/$/, '');
    const supported = id => sections.some(section => section.id === id);
    const id = [url.hash.slice(1), url.searchParams.get('section'), path].find(supported) || 'home';
    if (location.protocol !== 'file:' && url.href !== sectionURL(id).href) {
      history.replaceState(null, '', sectionURL(id));
    }
    if (id !== 'home' || url.hash || history.state?.section) visit(id, false);
    else highlight();
  }
  document.querySelectorAll('a[data-section]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const id = link.dataset.section;
      const url = sectionURL(id);
      if (id === 'contact' && (!subject.value || subject.value === suggestedSubject)) {
        suggestedSubject = link.closest('.service-list article')?.querySelector('h3').textContent || '';
        subject.value = suggestedSubject;
      }
      if (location.protocol !== 'file:' && location.href !== url.href) {
        history.replaceState({ section: active }, '', location.href);
        history.pushState({ section: id }, '', url);
      }
      visit(id, true);
    });
  });
  // Re-align the destination after the browser restores its previous scroll position.
  addEventListener('popstate', () => requestAnimationFrame(route));
  addEventListener('hashchange', route);
  addEventListener('scroll', highlight, { passive: true });
  addEventListener('resize', highlight);
  filters.hidden = false;
  route();
  // Avoid late font swaps moving a deep-linked heading behind the header.
  if (location.pathname !== root.pathname && location.protocol !== 'file:') {
    const initialPath = location.href;
    document.fonts.ready.then(() => {
      if (location.href === initialPath && document.activeElement?.matches('main > section')) route();
    });
  }

  filters.addEventListener('click', event => {
    const filter = event.target.closest('[data-filter]');
    if (!filter) return;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === filter)));
    let count = 0;
    projects.forEach(project => {
      project.hidden = filter.dataset.filter !== 'all' && filter.dataset.filter !== project.dataset.type;
      if (!project.hidden && project.dataset.type !== 'all') count++;
    });
    document.getElementById('project-count').textContent = count + ' projects shown';
  });

  const clock = document.getElementById('localTime');
  const kenya = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit' });
  function tick() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = kenya.format(now) + ' EAT';
    setTimeout(tick, 60000 - Date.now() % 60000);
  }
  tick();
}

// One stable phrase for assistive technology, and a visual typewriter for the hero.
function setupTyping() {
  const role = document.querySelector('.role');
  const fallback = role.querySelector('.role-static');
  const typed = role.querySelector('.typed-text');
  const button = role.querySelector('button');
  const roles = ['Mechanical Engineer.', 'Software Developer.', 'Website Developer.', 'Designer.', 'Freelancer.', 'Coder.'];
  let index = 0;
  let length = 0;
  let deleting = false;
  let paused = false;
  let visible = true;
  let timer;

  function type() {
    const word = roles[index];
    length += deleting ? -1 : 1;
    typed.textContent = word.slice(0, length);
    let delay = deleting ? 70 : 80;
    if (length === word.length) {
      deleting = true;
      delay = 1200;
    } else if (length === 0) {
      deleting = false;
      index = (index + 1) % roles.length;
      delay = 220;
    }
    timer = setTimeout(type, delay);
  }

  function update() {
    clearTimeout(timer);
    const reduced = site.reduced.matches;
    fallback.classList.toggle('sr-only', !reduced);
    typed.hidden = button.hidden = reduced;
    button.title = paused ? 'Resume typing' : 'Pause typing';
    button.setAttribute('aria-label', button.title);
    button.querySelector('use').setAttribute('href', 'img/icons.svg#' + (paused ? 'play' : 'pause'));
    const running = !paused && !reduced && !document.hidden && visible;
    role.classList.toggle('is-typing', running);
    if (running) timer = setTimeout(type, 80);
  }

  button.addEventListener('click', () => {
    paused = !paused;
    if (paused) {
      typed.textContent = roles[index];
      length = roles[index].length;
      deleting = true;
    }
    update();
  });
  site.reduced.addEventListener('change', update);
  document.addEventListener('visibilitychange', update);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(role);
  }
  update();
}

// This greeting never blocks the page or controls whether a visit is counted.
function setupWelcome() {
  const key = 'portfolioWelcomed';
  if (site.read(key, 'sessionStorage')) return;
  const welcome = document.getElementById('welcomePopup');
  const close = welcome.querySelector('.welcome-close');
  let timer;

  function dismiss() {
    clearTimeout(timer);
    welcome.hidden = true;
    document.removeEventListener('keydown', escape);
    document.removeEventListener('pointerdown', outside);
    window.removeEventListener('scroll', dismiss);
  }
  function escape(event) {
    if (event.key === 'Escape') dismiss();
  }
  function outside(event) {
    if (!welcome.contains(event.target)) dismiss();
  }
  function schedule() {
    clearTimeout(timer);
    if (!welcome.matches(':hover, :focus-within')) timer = setTimeout(dismiss, 10000);
  }
  close.addEventListener('click', dismiss);
  document.getElementById('welcomeNote').addEventListener('click', () => {
    dismiss();
    document.getElementById('openVisitor').click();
  });
  welcome.addEventListener('pointerenter', () => clearTimeout(timer));
  welcome.addEventListener('pointerleave', schedule);
  welcome.addEventListener('focusin', () => clearTimeout(timer));
  welcome.addEventListener('focusout', event => {
    if (!welcome.contains(event.relatedTarget)) dismiss();
  });
  timer = setTimeout(() => {
    if (document.querySelector('dialog[open], .navbar.is-open, input:focus, textarea:focus')) return;
    site.write(key, '1', 'sessionStorage');
    welcome.hidden = false;
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', dismiss, { passive: true });
    schedule();
  }, 900);
}

if (document.getElementById('home')) {
  setupPortfolio();
  setupTyping();
  setupWelcome();
}
