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

class VisitDashboard {
  constructor() {
    this.dashboard = document.getElementById('visitorDashboard');
    this.refresh = document.getElementById('refreshDashboard');
    this.refresh.addEventListener('click', () => visitLog.refresh());
    document.getElementById('exportVisits').addEventListener('click', () => this.exportVisitorData());
    const note = document.getElementById('openVisitor');
    note.hidden = false;
    note.addEventListener('click', () => {
      visitorForm.querySelector('[role="status"]').textContent = '';
      document.getElementById('visitorPopup').showModal();
    });
    document.addEventListener('visitchange', () => this.updateDisplay());
    this.updateDisplay();
  }

  updateDisplay() {
    const { sheetTotals, refreshing, syncFailed, lastSync } = visitLog;
    const rows = visitLog.getStoredVisits();
    const total = sheetTotals?.total ?? rows.length;
    const today = sheetTotals?.today ?? rows.filter(v => v.date === new Date().toLocaleDateString()).length;
    const set = (id, value) => { document.getElementById(id).textContent = value; };
    document.getElementById('visitCounter').hidden = !sheetTotals;
    document.getElementById('todayCounter').hidden = !Number.isSafeInteger(sheetTotals?.today);
    set('siteVisits', total);
    set('totalVisits', today);
    set('visitLabel', total === 1 ? 'visit' : 'visits');
    set('todayLabel', today === 1 ? 'visit' : 'visits');
    if (!this.dashboard.open) return;
    this.refresh.hidden = !SHEET_CONFIG.enabled();
    this.refresh.disabled = !!refreshing;
    let status = 'Local history only · Sheet not configured';
    if (SHEET_CONFIG.enabled()) {
      if (refreshing) status = 'Refreshing counts…';
      else if (syncFailed) status = 'Sync failed · Showing last available counts';
      else if (visitLog.delivery === 'pending' && sheetTotals) status = 'Counts loaded · This visit is unconfirmed';
      else status = sheetTotals ? 'Google Sheets connected' : 'Waiting for counts…';
    }
    set('sheetStatus', status);
    set('lastSyncInfo', lastSync ? 'Last sync ' + lastSync.toLocaleString() : '');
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
    const rows = visitLog.getStoredVisits();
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

const visitDashboard = new VisitDashboard();
bindMessageForm(visitorForm, data => ({
  access_key: contactForm.elements.access_key.value,
  subject: 'New portfolio visit note',
  from_name: 'Portfolio visitor',
  message: [
    'Name: ' + (data.visitor_name || 'Anonymous'),
    'Email: ' + (data.visitor_email || 'Not provided'),
    'Reason for visiting: ' + (data.visitor_purpose || 'Not provided')
  ].join('\n')
}), 'Thanks for stopping by! Your note was sent.', data => visitLog.attachNote(data));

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
      visitDashboard.dashboard.showModal();
      visitDashboard.updateDisplay();
    } catch {
      status.textContent = 'Local access needs a secure browser connection. Use HTTPS or localhost.';
    } finally { submit.disabled = false; }
  });
}
setupDashboard();
