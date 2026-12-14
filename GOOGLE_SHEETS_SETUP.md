# Google Sheets visitor tracking

The site already has an Apps Script web app URL in `visitors.js`. Keep that URL when updating the current deployment. The sheet ID and recipient in the repository are placeholders. Preserve the existing private values in the Apps Script editor.

## Update the existing deployment

1. Open the current spreadsheet and select **Extensions → Apps Script**. Save the existing project and note the configured sheet ID, tab name and optional email privately.
2. Copy the contents of `google-sheet-backend.js` into the editor. Restore the deployment’s `SHEET_ID`, `SHEET_NAME` and optional `ADMIN_EMAIL`. Leave the email placeholder unchanged if Web3Forms alone should deliver visit notes.
3. Confirm that the tab uses the original 15 columns and has an empty column P for **Visit ID**. The script adds the heading when it encounters the original layout. Keep any custom columns after P. Set the Apps Script time zone to the time zone used for daily totals.
4. Save the script. Choose **Deploy → Manage deployments**, edit the existing web app, select **New version** and deploy. Retaining the deployment preserves its URL.
5. Follow the checks below on a test copy before relying on live totals. Pushing this repository does not change the running Apps Script.

The existing endpoint can continue to accept one append per session. Until the update is deployed, notes added after the first append are sent through Web3Forms and kept locally with the visitor’s consent. The frontend avoids appending a second row on older deployments.

## Set up a new sheet

1. Create a private spreadsheet at [Google Sheets](https://sheets.google.com/). Copy the ID between `/d/` and `/edit` in its address.
2. Open **Extensions → Apps Script**, paste the backend file and set the sheet ID there. The default tab name is `Visitors`. The script creates the tab and its headings if needed.
3. Choose **Deploy → New deployment → Web app**. Select execution as the owner and allow **Anyone** if you want unsigned portfolio visitors to log visits. Review the requested permissions before authorizing. Keep the spreadsheet itself private.
4. Paste the resulting web app URL ending in `/exec` into `SHEET_CONFIG.sheetScriptUrl` in `visitors.js`. An empty string disables cloud sync. Leave the existing URL in place for the current site.

## What happens when someone visits

- Analytics starts only after **Allow analytics**. A visitor can decline or change the choice later in **Privacy settings**. The age calculator and converter do not log visits.
- The portfolio creates one random ID per tab session and stores up to 1,000 visits in that browser. A location request to ipapi.co is optional and can fail without blocking page use.
- A JSON message travels as a `text/plain` POST to Apps Script. The backend records the visit. The current version recognizes repeat IDs and can attach an explicit note to the existing row.
- The contact form and **Leave a visit note** send to Web3Forms only on submission. When analytics is off, no visit record is created. Setting an Apps Script recipient enables a second optional notification for an explicitly submitted note. Passive visits in the updated backend do not trigger email.
- GET returns aggregate counts and the update capability. No visitor rows are returned. A browser-local dashboard and CSV use records on that browser only.

| Columns | Data |
| --- | --- |
| A–C | Server timestamp, visitor-local date and time |
| D–F | Optional name, email and purpose from a visit note |
| G–H | IP and approximate location, when available |
| I–K | Device class, screen resolution and browser |
| L–M | Page without query parameters, referring origin |
| N–P | Notification choice, reserved fingerprint column, random visit ID |

## Check a test deployment

1. Use a private window. Open the portfolio and decline analytics. Check that no visit or location request occurs.
2. In **Privacy settings**, allow analytics. Check that one row appears in the intended tab, then reload to confirm it stays at one.
3. Activate the copyright in the portfolio footer seven times within three seconds. Open **Visit dashboard**, set a local passphrase on first use and select **Refresh**. Check that the totals agree with the sheet.
4. With a test Web3Forms recipient, leave a visit note. In the updated deployment the same row should gain the details. A legacy row without an ID remains unchanged.
5. To test the Apps Script editor independently, run `testDoPost` on a test spreadsheet. This writes a sample row. Running `doPost` by itself has no request body.

## Troubleshooting and privacy

If totals fail to refresh, confirm the web app URL, deployment access, sheet ID, tab permissions, script time zone and execution logs. A failed network response can follow a successful append. Inspect the sheet before trying again. A blocked IP lookup leaves location blank.

A public web app URL is visible in client code and can receive unsolicited requests. Keep the sheet private, restrict editor access, monitor quotas and define a retention period. Clearing browser data removes the local dashboard lock and history. It does not remove previously stored sheet entries. Remove those from the private sheet if needed.
