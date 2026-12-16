/**
 * google-sheet-backend.js  —  Google Apps Script
 *
 * HOW TO DEPLOY:
 *  1. Go to script.google.com → New Project
 *  2. Paste this entire file
 *  3. Replace YOUR_SHEET_ID_HERE with your Google Sheet ID
 *     (found in the Sheet URL: docs.google.com/spreadsheets/d/SHEET_ID/edit)
 *  4. Replace ADMIN_EMAIL_HERE with your email address
 *  5. Click Deploy → New Deployment → Web App
 *     - Execute as: Me
 *     - Who has access: Anyone
 *  6. Copy the Web App URL into visit-log.js → SHEET_CONFIG.sheetScriptUrl
 *
 * TO TEST WITHOUT A BROWSER:
 *  Select the function "testDoPost" from the dropdown next to Run, then click Run.
 *  Check the Google Sheet for a new test row.
 *
 * WHY text/plain IN THE FETCH CALL:
 *  Google Apps Script cannot handle the CORS OPTIONS preflight that browsers
 *  send for 'application/json' POST requests. Sending as 'text/plain' skips
 *  the preflight entirely. We parse the body manually as JSON on this side.
 */

var SHEET_ID    = 'YOUR_SHEET_ID_HERE';
var SHEET_NAME  = 'Visitors';
var ADMIN_EMAIL = 'ADMIN_EMAIL_HERE';

// The existing 15 columns stay in place. Column 16 holds a per-session ID so
// optional details and notes can update one row without counting a visit twice.
function textCell(value) {
  var text = String(value || '').slice(0, 1500);
  return /^\s*[-+=@]/.test(text) ? "'" + text : text;
}

function counts(sheet) {
  var total = Math.max(0, sheet.getLastRow() - 1);
  var zone = Session.getScriptTimeZone();
  var today = Utilities.formatDate(new Date(), zone, 'yyyy-MM-dd');
  var rows = total ? sheet.getRange(2, 1, total, 1).getValues() : [];
  var matches = 0;
  for (var i = 0; i < rows.length; i++) {
    var date = new Date(rows[i][0]);
    if (!isNaN(date.getTime()) && Utilities.formatDate(date, zone, 'yyyy-MM-dd') === today) matches++;
  }
  return { total: total, today: matches, supportsUpdate: true, supportsDetails: true };
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents || e.postData.contents.length > 24000) {
      return jsonResponse({ success: false, error: 'Missing or oversized data.' });
    }
    var data = JSON.parse(e.postData.contents);
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.botcheck) {
      return jsonResponse({ success: false, error: 'Invalid submission.' });
    }

    var id = typeof data.visitId === 'string' && /^[0-9a-f]{32}$/.test(data.visitId) ? data.visitId : '';
    var details = [data.name || data.visitor_name, data.email || data.visitor_email,
      data.purpose || data.visitor_purpose].map(textCell);
    var notify = data.notify_me === true || data.notify_me === 'on';
    lock.waitLock(10000);
    var sheet = getOrCreateSheet();
    var last = sheet.getLastRow();
    var match = id && last > 1 && sheet.getRange(2, 16, last - 1, 1)
      .createTextFinder(id).matchEntireCell(true).findNext();
    var emailRequested = notify;
    if (match) {
      var row = match.getRow();
      if (data.includeDetails === true) {
        // Preserve the original landing page, timestamp, note and visit ID.
        sheet.getRange(row, 7, 1, 2).setValues([[textCell(data.ip), textCell(data.location)]]);
        sheet.getRange(row, 10, 1, 2).setValues([[
          textCell(data.screenResolution), extractBrowser(String(data.userAgent || ''))
        ]]);
        sheet.getRange(row, 13).setValue(textCell(data.referrer));
      }
      if (notify) {
        emailRequested = sheet.getRange(row, 14).getValue() !== 'Yes';
        sheet.getRange(row, 4, 1, 3).setValues([details]);
        sheet.getRange(row, 14).setValue('Yes');
      }
    } else {
      sheet.appendRow([
        new Date().toISOString(),
        textCell(data.date || new Date().toLocaleDateString()),
        textCell(data.time || new Date().toLocaleTimeString()),
        details[0], details[1], details[2], textCell(data.ip), textCell(data.location),
        data.isMobile ? 'Mobile' : 'Desktop', textCell(data.screenResolution),
        extractBrowser(String(data.userAgent || '')), textCell(data.page), textCell(data.referrer),
        notify ? 'Yes' : 'No', textCell(data.fingerprint), id
      ]);
    }
    SpreadsheetApp.flush();
    lock.releaseLock();
    var result = counts(sheet);
    result.success = true;
    result.message = 'Visit logged';
    if (emailRequested && ADMIN_EMAIL && ADMIN_EMAIL !== 'ADMIN_EMAIL_HERE') {
      sendAdminEmail(data, result.total);
    }
    return jsonResponse(result);
  } catch (err) {
    Logger.log('doPost error: ' + err);
    return jsonResponse({ success: false, error: 'Could not record visit.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

// Public reads return aggregate counts only.
function doGet() {
  try {
    return jsonResponse(counts(getOrCreateSheet()));
  } catch (err) {
    Logger.log('doGet error: ' + err);
    return jsonResponse({ total: 0, today: 0, error: 'Could not load counts.' });
  }
}

/* ─── TEST FUNCTION (run this from the Apps Script editor) ─────── */
/*
 * HOW TO USE:
 *  1. In the Apps Script editor, click the function dropdown (next to Run)
 *  2. Select "testDoPost"
 *  3. Click Run
 *  4. Check your Google Sheet for a new row labelled "Test Visitor"
 *  5. This test does not send a notification (notify_me is false).
 */

function testDoPost() {
  var fakeEvent = {
    postData: {
      contents: JSON.stringify({
        timestamp:        new Date().toISOString(),
        date:             new Date().toLocaleDateString(),
        time:             new Date().toLocaleTimeString(),
        name:             'Test Visitor',
        email:            'test@example.com',
        purpose:          'Testing the sheet connection',
        ip:               '41.212.0.1',
        location:         'Nairobi, Kenya',
        isMobile:         false,
        screenResolution: '1920x1080',
        userAgent:        'Mozilla/5.0 (Test)',
        page:             'https://mulisamuel.name.ng/',
        referrer:         'Direct',
        notify_me:        false,
        botcheck:         '',
      })
    }
  };

  var result = doPost(fakeEvent);
  Logger.log('testDoPost result: ' + result.getContent());
}

/* ─── HELPERS ───────────────────────────────────────────────────── */

function getOrCreateSheet() {
  var ss    = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    // Write header row
    sheet.appendRow([
      'Timestamp', 'Date', 'Time', 'Name', 'Email', 'Purpose',
      'IP', 'Location', 'Device', 'Resolution', 'Browser',
      'Page', 'Referrer', 'Notified', 'Fingerprint', 'Visit ID',
    ]);
    // Freeze and bold the header
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 16).setFontWeight('bold');
  } else if (sheet.getLastColumn() === 15) {
    if (sheet.getMaxColumns() < 16) sheet.insertColumnAfter(15);
    sheet.getRange(1, 16).setValue('Visit ID').setFontWeight('bold');
  }

  return sheet;
}

function extractBrowser(ua) {
  if (!ua) return 'Unknown';
  if (/Edg\//.test(ua))     return 'Edge';
  if (/OPR\//.test(ua))     return 'Opera';
  if (/Chrome\//.test(ua))  return 'Chrome';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Safari\//.test(ua))  return 'Safari';
  return 'Other';
}

function sendAdminEmail(data, total) {
  try {
    var subject = '🚀 New Visit — Muli Samuel Portfolio';
    var body = [
      'New website visit recorded.',
      '',
      'Time:       ' + (data.time     || new Date().toLocaleTimeString()),
      'Date:       ' + (data.date     || new Date().toLocaleDateString()),
      'Location:   ' + (data.location || 'Unknown'),
      'Device:     ' + (data.isMobile ? 'Mobile' : 'Desktop'),
      'Page:       ' + (data.page     || ''),
      'Referrer:   ' + (data.referrer || 'Direct'),
      '',
      data.name    ? 'Name:    ' + data.name    : '',
      data.email   ? 'Email:   ' + data.email   : '',
      data.purpose ? 'Purpose: ' + data.purpose : '',
      '',
      'Total visits so far: ' + total,
    ].filter(Boolean).join('\n');

    MailApp.sendEmail({ to: ADMIN_EMAIL, subject: subject, body: body });
  } catch (err) {
    Logger.log('Email error: ' + err.toString());
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}