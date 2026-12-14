# Google Sheets visitor tracking

The site already has an Apps Script web app URL in `visit-log.js`. Keep that URL when updating the current deployment. The sheet ID and recipient in the repository are placeholders. Preserve the existing private values in the Apps Script editor.

## Update the existing deployment

1. Open the current spreadsheet and select **Extensions → Apps Script**. Save the existing project and note the configured sheet ID, tab name and optional email privately.
2. Copy the contents of `google-sheet-backend.js` into the editor. Restore the deployment’s `SHEET_ID`, `SHEET_NAME` and optional `ADMIN_EMAIL`. Leave the email placeholder unchanged if Web3Forms alone should deliver visit notes.
3. Confirm that the tab uses the original 15 columns and has an empty column P for **Visit ID**. The script adds the heading when it encounters the original layout. Keep any custom columns after P. Set the Apps Script time zone to the time zone used for daily totals.
4. Save the script. Choose **Deploy → Manage deployments**, edit the existing web app, select **New version** and deploy. Retaining the deployment preserves its URL.
5. Follow the checks below on a test copy before relying on live totals. Pushing this repository does not change the running Apps Script.

The basic visit uses the original append format and works with a functioning legacy deployment. Its original notification settings still apply. Earlier versions may email the configured administrator on every append. The updated script emails only for an explicit note if a recipient is configured.

The frontend checks the server’s response before sending a follow-up. An append-only deployment receives no second submission. A deployment that returns `supportsUpdate` can attach a note. The current version also returns `supportsDetails` to allow optional location, browser and referral information to update the same row. Keep the original endpoint URL when deploying.

## Set up a new sheet

1. Create a private spreadsheet at [Google Sheets](https://sheets.google.com/). Copy the ID between `/d/` and `/edit` in its address.
2. Open **Extensions → Apps Script**, paste the backend file and set the sheet ID there. The default tab name is `Visitors`. The script creates the tab and its headings if needed.
3. Choose **Deploy → New deployment → Web app**. Select execution as the owner and allow **Anyone** if you want unsigned portfolio visitors to log visits. Review the requested permissions before authorizing. Keep the spreadsheet itself private.
4. Paste the resulting web app URL ending in `/exec` into `SHEET_CONFIG.sheetScriptUrl` in `visit-log.js`. An empty string disables cloud sync. Leave the existing URL in place for the current site.

## What happens when someone visits

- The portfolio and both tools share one random visit ID in session storage. The first page sends a basic record immediately, even if the visitor never touches the welcome message. The portfolio greeting appears once per tab session. Section changes, refreshes and navigation between tools do not count as new visits.
- Basic visits include the date and time, the landing page without query parameters or fragments, the mobile or desktop category, and the random ID. The totals represent browser sessions. Opening another tab can count another visit. If storage is unavailable, a reload can count again. Network blockers and disabled JavaScript can prevent delivery.
- The portfolio stores up to 1,000 local visits for the browser dashboard. **Allow extra details** enables ipapi.co, the IP and approximate location, screen size, browser and referring origin on the portfolio. **Basic only** stops further enrichment. Neither calculator sends inputs or performs an IP lookup.
- The scripts use a keepalive POST with JSON in a plain text body. If a tab starts offline it can send after reconnecting. After an uncertain response, the client checks for ID matching before retrying. The current backend checks column P under a lock to avoid duplicate rows for a given ID.
- The contact form and optional visit note send to Web3Forms on submission. With permission, the note can be saved with the same visit. GET returns aggregate counts and capability flags only. The local dashboard and CSV show records from that browser.

| Columns | Data |
| --- | --- |
| A–C | Server timestamp, visitor-local date and time |
| D–F | Optional name, email and purpose from a visit note |
| G–H | IP and approximate location, when available |
| I–K | Device class, screen resolution and browser |
| L–M | Page without query parameters, referring origin |
| N–P | Notification choice, reserved fingerprint column, random visit ID |

## Check a test deployment

1. Point a local test copy at a test deployment. Open a fresh tab on the portfolio. Before touching the welcome message, check that there is one new basic row. Confirm that closing the greeting, selecting **Basic only**, reloading and opening a tool in that tab produce no extra rows or location lookups.
2. Return to the portfolio. Open **Privacy settings** and choose **Allow extra details**. With the current backend, check that the same row receives the optional fields. A blocked IP lookup leaves location blank. In a fresh session, open a calculator first and check that the new row contains its clean URL and no calculator input.
3. Activate the copyright in the portfolio footer seven times within three seconds. Open **Visit dashboard**, set a local passphrase on first use and select **Refresh**. Check that the totals agree with the sheet.
4. With a test Web3Forms recipient, leave a visit note. In the updated deployment the same row should gain the details. A legacy row without an ID remains unchanged.
5. To test the Apps Script editor independently, run `testDoPost` on a test spreadsheet. This writes a sample row. Running `doPost` by itself has no request body.

## Troubleshooting and privacy

If totals fail to refresh, confirm the web app URL, deployment access, sheet ID, tab permissions, script time zone and execution logs. A failed network response can follow a successful append. Inspect the sheet before trying again. A blocked IP lookup leaves location blank.

A public web app URL is visible in client code and can receive unsolicited requests. Keep the sheet private, restrict editor access, monitor quotas and define a retention period. Clearing browser data removes the local dashboard lock and history. It does not remove previously stored sheet entries. Remove those from the private sheet if needed.
