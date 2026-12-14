const SHEET_CONFIG = {
    sheetScriptUrl: 'https://script.google.com/macros/s/AKfycbx05R50tPDK5zuN-iA5AcTm3APKztJexr5Z2D14Dld7JDewTyw10H-kh7QIkCYGL8xe/exec',
    enabled: function () { return !!this.sheetScriptUrl; }
};

const contactForm = document.getElementById('contactForm');
const visitorForm = document.getElementById('visitorForm');

// Both forms use the existing Web3Forms integration. Preserve input after failure.
function bindMessageForm(form, buildPayload, successMessage, onSuccess) {
  const button = form.querySelector('[type="submit"]');
  const label = button.querySelector('span');
  const idleLabel = label.textContent;
  const feedback = form.querySelector('[role="status"]');
  form.addEventListener('input', event => {
    feedback.textContent = '';
    event.target.setCustomValidity('');
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    if (data.botcheck) return;
    for (const field of form.querySelectorAll('[required]')) {
      if (!field.value.trim()) {
        field.setCustomValidity('Enter a value, not just spaces.');
        field.reportValidity();
        return;
      }
    }
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    label.textContent = 'Sending…';
    feedback.textContent = '';
    const fields = form.querySelectorAll('input,textarea');
    fields.forEach(field => { field.readOnly = true; });
    try {
      const response = await site.request(contactForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(buildPayload(data))
      });
      if (response.success !== true) throw new Error('Unable to send');
      form.reset();
      feedback.dataset.state = 'success';
      feedback.textContent = successMessage;
      onSuccess?.(data);
    } catch {
      feedback.dataset.state = 'error';
      feedback.textContent = 'Delivery could not be confirmed. Check your connection and try again.';
    } finally {
      fields.forEach(field => { field.readOnly = false; });
      form.removeAttribute('aria-busy');
      button.disabled = false;
      label.textContent = idleLabel;
    }
  });
}

bindMessageForm(contactForm, data => data, 'Thanks! Your message was sent.');

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

class VisitorTracker {
  constructor() {
    this.storageKey = 'samuel_muli_visitor_data';
    this.sessionKey = 'visitor_session';
    this.dashboard = document.getElementById('visitorDashboard');
    this.refresh = document.getElementById('refreshDashboard');
    this.refresh.addEventListener('click', () => this.fetchSheetTotals());
    document.getElementById('exportVisits').addEventListener('click', () => this.exportVisitorData());
    const note = document.getElementById('openVisitor');
    note.hidden = false;
    note.addEventListener('click', () => {
      visitorForm.querySelector('[role="status"]').textContent = '';
      document.getElementById('visitorPopup').showModal();
    });
    document.addEventListener('analyticschange', () => this.initialize());
    addEventListener('storage', event => {
      if (!event.key || event.key === 'portfolioAnalyticsV2') this.initialize();
    });
    this.initialize();
  }

  getStoredVisits() {
    return site.records(this.storageKey);
  }

  save(visit) {
    const rows = this.getStoredVisits();
    const index = rows.findIndex(item => item.visitId === visit.visitId);
    if (index < 0) rows.push(visit);
    else rows[index] = visit;
    site.write(this.storageKey, JSON.stringify(rows.slice(-1000)));
  }

  collectVisitData() {
    const now = new Date();
    return {
      visitId: randomId(),
      timestamp: now.toISOString(),
      date: now.toLocaleDateString(),
      time: now.toLocaleTimeString(),
      page: location.origin + location.pathname,
      referrer: document.referrer ? new URL(document.referrer).origin : 'Direct',
      userAgent: navigator.userAgent,
      screenResolution: screen.width + 'x' + screen.height,
      language: navigator.language,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      isMobile: /Mobi|Android/i.test(navigator.userAgent),
      ip: '', location: '', notify_me: false
    };
  }

  async initialize() {
    if (site.consent() !== 'accepted') {
      this.current = null;
      this.sheetTotals = null;
      this.lastSync = null;
      site.write(this.sessionKey, null, 'sessionStorage');
      this.updateDisplay();
      return;
    }
    if (this.current) return;
    const session = site.read(this.sessionKey, 'sessionStorage');
    const existing = this.getStoredVisits().find(row => row.visitId && row.visitId === session);
    const visit = this.current = existing || this.collectVisitData();
    if (!existing) {
      site.write(this.sessionKey, visit.visitId, 'sessionStorage');
      this.save(visit);
    }
    this.updateDisplay();
    if (existing) {
      this.postedId = visit.visitId;
      await this.fetchSheetTotals();
      return;
    }
    try {
      const info = await site.request('https://ipapi.co/json/', {}, 4000);
      if (typeof info.ip === 'string') {
        visit.ip = info.ip;
        visit.location = [info.city, info.country_name].filter(Boolean).join(', ');
      }
    } catch { /* A blocked lookup should not prevent an opted-in visit. */ }
    if (!this.isCurrent(visit)) return;
    this.save(visit);
    this.updateDisplay();
    if (this.isCurrent(visit)) await this.logToSheet(visit);
  }

  isCurrent(visit) {
    return visit && this.current === visit && site.consent() === 'accepted';
  }

  async attachNote(data) {
    const visit = this.current;
    if (!this.isCurrent(visit)) return;
    Object.assign(visit, {
      name: data.visitor_name.trim(), email: data.visitor_email.trim(),
      purpose: data.visitor_purpose.trim(), notify_me: true
    });
    this.save(visit);
    this.updateDisplay();
    // Older deployments only append rows. Never send a second visit to those.
    if (this.sending) await this.sending.catch(() => {});
    if (this.isCurrent(visit) && this.supportsUpdate && this.postedId === visit.visitId) {
      await this.logToSheet(visit);
    }
  }

  async logToSheet(visit) {
    if (!SHEET_CONFIG.enabled() || !this.isCurrent(visit)) return;
    const url = SHEET_CONFIG.sheetScriptUrl;
    this.postedId = visit.visitId;
    this.sending = site.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ ...visit, botcheck: '' }),
      keepalive: true
    });
    try {
      const result = await this.sending;
      if (!this.isCurrent(visit)) return;
      if (!result.success || !Number.isSafeInteger(result.total)) throw new Error('Visit was not confirmed');
      this.sheetTotals = { total: result.total, today: result.today };
      this.supportsUpdate = result.supportsUpdate === true;
      this.lastSync = new Date();
      this.syncFailed = false;
      if (!Number.isSafeInteger(result.today)) await this.fetchSheetTotals();
    } catch {
      // A response can be lost after a successful append. Never blindly retry.
      this.syncFailed = true;
    } finally {
      this.sending = null;
      this.updateDisplay();
    }
  }

  async fetchSheetTotals() {
    const visit = this.current;
    if (!this.isCurrent(visit) || !SHEET_CONFIG.enabled()) return;
    this.refresh.disabled = true;
    this.updateDisplay();
    try {
      const data = await site.request(SHEET_CONFIG.sheetScriptUrl, { cache: 'no-store' }, 6000);
      if (!this.isCurrent(visit)) return;
      if (data.error || !Number.isSafeInteger(data.total) || !Number.isSafeInteger(data.today)) {
        throw new Error('Missing visit counts');
      }
      this.sheetTotals = data;
      this.supportsUpdate = data.supportsUpdate === true;
      this.lastSync = new Date();
      this.syncFailed = false;
    } catch {
      this.syncFailed = true;
      this.sheetTotals = null;
    } finally {
      this.refresh.disabled = false;
      this.updateDisplay();
    }
  }

  updateDisplay() {
    const rows = this.getStoredVisits();
    const total = this.sheetTotals?.total ?? rows.length;
    const today = this.sheetTotals?.today ?? rows.filter(v => v.date === new Date().toLocaleDateString()).length;
    const set = (id, value) => { document.getElementById(id).textContent = value; };
    const connected = this.isCurrent(this.current) && SHEET_CONFIG.enabled();
    document.getElementById('visitCounter').hidden = !this.sheetTotals;
    document.getElementById('todayCounter').hidden = !this.sheetTotals;
    set('siteVisits', total);
    set('totalVisits', today);
    if (!this.dashboard.open) return;
    this.refresh.hidden = !connected;
    let status = 'Analytics off · Local history only';
    if (connected) {
      if (this.refresh.disabled) status = 'Refreshing counts…';
      else if (this.syncFailed) status = 'Sync failed · Showing last available counts';
      else status = this.sheetTotals ? 'Google Sheets connected' : 'Waiting for counts…';
    } else if (this.current) status = 'Local history only · Sheet not configured';
    set('sheetStatus', status);
    set('lastSyncInfo', this.lastSync ? 'Last sync ' + this.lastSync.toLocaleString() : '');
    set('totalVisitsCount', total);
    set('todayVisitsCount', today);
    const ips = rows.map(v => v.ip).filter(ip => ip && ip !== 'Unknown' && ip !== 'Fetching...');
    set('uniqueVisitors', new Set(ips).size);
    set('detailedVisits', rows.filter(v => v.name || v.email || v.purpose || v.visitor_name || v.visitor_email || v.visitor_purpose).length);
    const list = document.getElementById('visitorList');
    list.replaceChildren();
    for (const visit of rows.slice(-20).reverse()) {
      const tr = list.insertRow();
      const values = [visit.time, visit.name || visit.visitor_name || 'Anonymous',
        visit.location || visit.city || 'Unknown', visit.isMobile ? 'Mobile' : 'Desktop'];
      values.forEach(value => { tr.insertCell().textContent = value; });
    }
    if (!rows.length) {
      const cell = list.insertRow().insertCell();
      cell.colSpan = 4;
      cell.textContent = 'No visits saved on this browser.';
    }
    document.getElementById('exportVisits').hidden = !rows.length;
  }

  exportVisitorData() {
    const rows = this.getStoredVisits();
    const headers = [...new Set(rows.flatMap(row => Object.keys(row)))];
    function quote(value) {
      let text = String(value ?? '');
      if (/^\s*[=+@-]/.test(text)) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    }
    const csv = [headers, ...rows.map(row => headers.map(key => row[key]))]
      .map(row => row.map(quote).join(',')).join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    link.download = 'visitor-data-' + new Date().toISOString().slice(0, 10) + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}

const visitorTracker = new VisitorTracker();
bindMessageForm(visitorForm, data => ({
  access_key: contactForm.elements.access_key.value,
  subject: 'New portfolio visit note',
  from_name: 'Portfolio visitor',
  message: [
    'Name: ' + (data.visitor_name || 'Anonymous'),
    'Email: ' + (data.visitor_email || 'Not provided'),
    'Reason for visiting: ' + (data.visitor_purpose || 'Not provided')
  ].join('\n')
}), 'Thanks for stopping by! Your note was sent.', data => visitorTracker.attachNote(data));

// This is a local screen lock. The public sheet endpoint only returns totals.
// No browser credential ever grants access to the private Google Sheet.
function setupDashboard() {
  const button = document.getElementById('adminAccessBtn');
  const dialog = document.getElementById('localAccess');
  const form = document.getElementById('accessForm');
  const field = form.elements.passphrase;
  const help = document.getElementById('access-help');
  const status = form.querySelector('[role="status"]');
  const key = 'portfolioLocalLock';
  let clicks = 0;
  let timer;
  document.addEventListener('click', event => {
    if (!event.target.closest('.copyright')) {
      clicks = 0;
      return;
    }
    if (!clicks) {
      clearTimeout(timer);
      timer = setTimeout(() => { clicks = 0; }, 3000);
    }
    if (++clicks >= 7) {
      clicks = 0;
      button.hidden = false;
      button.focus();
    }
  });
  button.addEventListener('click', () => {
    form.reset();
    status.textContent = '';
    const configured = Boolean(site.read(key));
    field.autocomplete = configured ? 'current-password' : 'new-password';
    help.textContent = configured
      ? 'Enter the passphrase you set on this browser.'
      : 'Choose at least 8 characters to lock this view on this browser. It shows only local records and public totals. Local records are not encrypted.';
    dialog.showModal();
  });
  dialog.addEventListener('close', () => form.reset());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const saved = site.read(key);
      const [salt, expected] = saved ? saved.split('.') : [randomId()];
      const encoder = new TextEncoder();
      const material = await crypto.subtle.importKey('raw', encoder.encode(field.value), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({
        name: 'PBKDF2', salt: encoder.encode(salt), iterations: 600000, hash: 'SHA-256'
      }, material, 256);
      if (!dialog.open) return;
      const hash = btoa(String.fromCharCode(...new Uint8Array(bits)));
      if (saved && hash !== expected) {
        status.textContent = 'That passphrase did not match. Try again.';
        field.select();
        return;
      }
      if (!saved) site.write(key, salt + '.' + hash);
      dialog.close();
      visitorTracker.dashboard.showModal();
      visitorTracker.updateDisplay();
    } catch {
      status.textContent = 'Local access needs a secure browser connection. Use HTTPS or localhost.';
    } finally { submit.disabled = false; }
  });
}
setupDashboard();
