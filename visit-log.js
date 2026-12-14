'use strict';

const SHEET_CONFIG = {
  sheetScriptUrl: 'https://script.google.com/macros/s/AKfycbx05R50tPDK5zuN-iA5AcTm3APKztJexr5Z2D14Dld7JDewTyw10H-kh7QIkCYGL8xe/exec',
  enabled() { return !!this.sheetScriptUrl && /^https?:$/.test(location.protocol); }
};

function randomId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
}

// A session begins on the first portfolio or tool page in a tab. No form,
// location lookup or welcome action is required for the initial POST.
class VisitLog {
  constructor() {
    this.storageKey = 'samuel_muli_visitor_data';
    this.portfolio = !!document.getElementById('home');
    const session = site.read('visitor_session', 'sessionStorage');
    const returning = /^[0-9a-f]{32}$/.test(session || '');
    const id = returning ? session : randomId();
    const previous = returning && this.getStoredVisits().find(row => row.visitId === id);
    const now = new Date();
    this.visit = previous || {
      visitId: id, timestamp: now.toISOString(),
      date: now.toLocaleDateString(), time: now.toLocaleTimeString(),
      page: location.origin + location.pathname,
      isMobile: /Mobi|Android/i.test(navigator.userAgent)
    };
    if (!returning) {
      site.write('visitor_session', id, 'sessionStorage');
      this.delivery = 'queued';
      this.save();
    }

    this.ready = this.connect();
    addEventListener('online', () => {
      if (this.delivery === 'queued' || this.delivery === 'pending') {
        this.ready = this.ready.then(() => this.connect());
      }
    });
    if (this.portfolio) {
      document.addEventListener('analyticschange', () => this.collectDetails());
      addEventListener('storage', event => {
        if (!event.key || event.key === 'portfolioAnalyticsV2') this.collectDetails();
      });
      this.collectDetails();
    }
  }

  get delivery() { return site.read('visitDelivery', 'sessionStorage'); }
  set delivery(value) { site.write('visitDelivery', value, 'sessionStorage'); }
  getStoredVisits() { return site.records(this.storageKey); }
  changed() { document.dispatchEvent(new Event('visitchange')); }

  save() {
    const rows = this.getStoredVisits();
    const index = rows.findIndex(item => item.visitId === this.visit.visitId);
    if (index < 0) rows.push(this.visit);
    else rows[index] = this.visit;
    site.write(this.storageKey, JSON.stringify(rows.slice(-1000)));
    this.changed();
  }

  async connect() {
    if (!SHEET_CONFIG.enabled()) return;
    if (navigator.onLine === false) {
      this.syncFailed = true;
      this.changed();
      return;
    }
    if (this.delivery === 'queued') {
      this.delivery = 'pending';
      if (await this.post('visit')) return;
    }
    // A lost response might follow a successful append. Retry only when the
    // deployed endpoint confirms it can match the session's ID to a row.
    if (this.portfolio || this.delivery === 'pending') {
      const counts = await this.refresh();
      if (this.delivery === 'pending' && counts?.supportsUpdate === true) {
        await this.post('visit');
      }
    }
  }

  setCounts(result) {
    if (result.error || !Number.isSafeInteger(result.total)) throw new Error('Missing visit count');
    this.sheetTotals = { total: result.total, today: result.today };
    this.supportsUpdate = result.supportsUpdate === true;
    this.supportsDetails = result.supportsDetails === true;
    this.lastSync = new Date();
    this.syncFailed = false;
  }

  async refresh() {
    if (!SHEET_CONFIG.enabled() || this.refreshing) return;
    this.refreshing = true;
    this.changed();
    try {
      const result = await site.request(SHEET_CONFIG.sheetScriptUrl, {
        cache: 'no-store', referrerPolicy: 'no-referrer'
      }, 8000);
      if (!Number.isSafeInteger(result.today)) throw new Error('Missing daily count');
      this.setCounts(result);
      return result;
    } catch {
      this.syncFailed = true;
    } finally {
      this.refreshing = false;
      this.changed();
    }
  }

  async post(kind) {
    if (!SHEET_CONFIG.enabled()) return false;
    // Whitelist basic fields even if a previous visit had optional details.
    const { visitId, timestamp, date, time, page, isMobile } = this.visit;
    const payload = { visitId, timestamp, date, time, page, isMobile, notify_me: false, botcheck: '' };
    if (kind !== 'visit') {
      if (site.consent() !== 'accepted' || !this.supportsUpdate) return false;
      if (kind === 'note') {
        const { name, email, purpose } = this.visit;
        Object.assign(payload, { name, email, purpose, notify_me: true });
      } else {
        if (!this.supportsDetails) return false;
        const { ip, location, screenResolution, userAgent, referrer } = this.visit;
        Object.assign(payload, { ip, location, screenResolution, userAgent, referrer, includeDetails: true });
      }
    }
    try {
      const result = await site.request(SHEET_CONFIG.sheetScriptUrl, {
        method: 'POST', headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload), keepalive: true, referrerPolicy: 'no-referrer'
      }, 20000);
      if (result.success !== true) throw new Error('Visit was not confirmed');
      this.setCounts(result);
      this.delivery = 'sent';
      if (this.portfolio && !Number.isSafeInteger(result.today)) await this.refresh();
      return true;
    } catch {
      this.syncFailed = true;
      return false;
    } finally {
      this.changed();
    }
  }

  async collectDetails() {
    if (site.consent() !== 'accepted' || this.collecting || this.visit.userAgent) return;
    this.collecting = true;
    let info;
    try {
      info = await site.request('https://ipapi.co/json/', { referrerPolicy: 'no-referrer' }, 4000);
    } catch { /* The basic visit is independent of this optional lookup. */ }
    this.collecting = false;
    if (site.consent() !== 'accepted') return;
    Object.assign(this.visit, {
      ip: typeof info?.ip === 'string' ? info.ip : '',
      location: [info?.city, info?.country_name].filter(Boolean).join(', '),
      screenResolution: screen.width + 'x' + screen.height,
      userAgent: navigator.userAgent,
      referrer: document.referrer ? new URL(document.referrer).origin : 'Direct'
    });
    this.save();
    await this.ready;
    await this.post('details');
  }

  async attachNote(data) {
    if (site.consent() !== 'accepted') return;
    Object.assign(this.visit, {
      name: data.visitor_name.trim(), email: data.visitor_email.trim(),
      purpose: data.visitor_purpose.trim()
    });
    this.save();
    await this.ready;
    await this.post('note');
  }
}

const visitLog = new VisitLog();
