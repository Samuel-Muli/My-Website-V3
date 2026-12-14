# Samuel Muli’s portfolio

A personal site for mechanical design, web development and automation, with a live age calculator and a unit converter. It runs on plain HTML, CSS and JavaScript. There is no package install or build step.

## Run locally

From the project directory, start a static web server.

```sh
python -m http.server 8000
```

Open [localhost:8000](http://localhost:8000/). On Windows, `py -m http.server 8000` also works. Use HTTP locally so the browser can load the calculator modules and SVG symbols.

## Pages and links

| Page | Entry |
| --- | --- |
| Home | `/` |
| Projects | `/portfolio` |
| About | `/about` |
| Services | `/services` |
| Contact | `/contact` |
| Age calculator | [Age calculator](https://www.mulisamuel.name.ng/age-calculator/) |
| Unit converter | [Unit converter](https://www.mulisamuel.name.ng/unit-converter/) |

The portfolio links use the History API, keep unrelated query parameters, and support Back and Forward. Old bookmarks such as `/#services` open the corresponding clean path. Apache serves the portfolio through `.htaccess`. The four section directories support direct visits and refreshes on static servers such as GitHub Pages. Keep them when publishing to a subdirectory.

The tool URLs are `/age-calculator/` and `/unit-converter/`. Each directory has a real index page. Keep the original files `Your Age.html` and `unit converter.html` as redirects for old bookmarks on static hosts. Apache also redirects the older extensionless forms. The tools link back to Projects.

For new pages on any static host, create a file such as `my-project/index.html` and link to `/my-project/`. On Apache with rewriting enabled, a standalone file such as `work/design.html` is also available at `/work/design`. Requests for the filename redirect to the clean path and keep the query string. Use lowercase words separated by hyphens, and give each page a unique path.

## Social previews

The homepage, four section entry pages and both tools contain Open Graph and X card metadata in their HTML. Each includes the page’s own title, summary and absolute canonical URL. The portfolio sections share one 1200 × 630 JPEG. Each tool has its own image of the same size. All three live in `img/social/`. The age calculator shares its clean public URL without a birth date or tracking parameters.

Production links use [www.mulisamuel.name.ng](https://www.mulisamuel.name.ng/). Upload the section and tool directories and the entire `img/social/` directory. Public previews require the production HTML and images to be reachable over HTTPS without signing in. If the production domain changes, update the absolute URLs in the HTML files and `tests/sharing.test.mjs`, then re-export the JPEGs with the new domain.

After deployment, paste a clean address into a WhatsApp draft and check the card before sending. Previously shared links may still display a cached preview.

## What visitors can do

- Browse eight projects by category, explore the rest on GitHub and send a question about a particular service.
- See a short “Karibu!” greeting on the first portfolio visit in a tab. Close it by scrolling, pressing Escape, choosing the close button or tapping outside. The greeting disappears automatically and **Leave a note** opens the optional form.
- Pause or resume the five rotating job titles. Reduced motion shows a static introduction.
- Choose a light or dark theme and use the mobile menu with a keyboard. Motion follows the device setting.
- Calculate a live age and birthday countdown, see the zodiac sign and day of birth, and copy the result. February 29 anniversaries use February 28 in non-leap years. Birth dates stay in memory.
- Convert length, weight, temperature, area, volume or time. The preview updates instantly. **Convert & save** keeps up to ten results in this browser. The time estimates use a 365-day year and its average month. Gallons, pints and short tons use US units. Metric tonnes are separate.
- Send a message or leave a visit note without sharing extra visit details.

| Converter shortcut | Action |
| --- | --- |
| Enter in the value field | Convert and save |
| Ctrl + Shift + S | Swap units |
| Ctrl + Shift + C | Clear history |
| ? outside an input | Toggle help |

Some browsers reserve keyboard shortcuts. The visible controls work independently.

## Design and source files

| File | Responsibility |
| --- | --- |
| `index.html` | Portfolio, project cards, form and visitor dialogs |
| `styles.css` | Shared colors, spacing, typography, controls, responsive layout and motion |
| `theme.js` and `script.js` | Theme, privacy, typing, welcome message, navigation, filters and Kenya time |
| `visit-log.js` | Session counting, optional visit details and Google Sheets requests on all three pages |
| `visitors.js` | Portfolio Web3Forms submissions, dashboard and CSV export |
| `tools.css`, `age.js`, `converter.js` | Tool layout and interactions |
| `calculations.js` | Calendar arithmetic and unit conversions |
| `google-sheet-backend.js` | Optional Google Apps Script, deployed separately |
| `server-log.php` | Original optional PHP logger, unused by the frontend |
| `img/` | Responsive WebP rotor illustration, SVG artwork, monogram and icon sprite |
| `fonts/` | Local Inter Latin subsets and SIL Open Font License |
| `tests/` | Regression tests using Node’s built-in test runner |

The rotor is an illustrative rendering. The original four PNGs are retained for compatibility and are no longer loaded. There are no runtime font, icon or animation CDNs.

## Forms, privacy and dashboard

The contact form posts to Web3Forms and keeps a native form action as a fallback. The visit note shares its public form key. Update the hidden `access_key` in `index.html` if the recipient changes. Use the provider’s domain restrictions where available. Never put a private mail or Sheets credential in browser code.

A new tab session on the portfolio or either tool sends one basic visit to the existing Google Sheets endpoint immediately. The record includes a random session ID, date and time, entry URL without query or fragment, and mobile or desktop category. Refreshing, following a section link or switching tools in that tab keeps the same visit. Calculator values stay on the device. Only visitors who allow extra details on the portfolio trigger an IP and location lookup. The footer has a **Privacy settings** control. See [Google Sheets setup](GOOGLE_SHEETS_SETUP.md) for deployment, data handling and compatibility.

To open the dashboard, activate the footer copyright seven times in three seconds, then choose **Visit dashboard**. On first use, set a local passphrase of at least eight characters. The local lock replaces the passwords formerly visible in the JavaScript. It is a convenience for this browser. It does not encrypt browser storage or authorize access to the private sheet.

Only totals and today's count can come from the sheet. Recent rows, unique IPs, detailed visits and CSV export are local to this browser. Open the private Google Sheet for records across devices.

## Deployment

- **GitHub Pages or another static host** — publish the site at the domain root or a project subdirectory. Include the section directories, both tool directories, legacy redirects, all frontend scripts, styles, fonts and images. Exclude PHP, Apps Script source, logs, tests and Git metadata from the public upload where possible.
- **Apache or cPanel** — retain `.htaccess`, enable rewriting and configure working HTTPS. The existing cPanel handler is left intact. If using the optional PHP logger, configure a supported PHP version on the host, restrict access to the log and configure its email recipient separately. The main site does not call this script.
- **Google Sheets** — keep the current endpoint. Older deployments can accept basic visits. To add optional details and notes to existing rows, redeploy the updated Apps Script using the existing deployment and sheet settings.

## Verification

With Node 22.12 or newer, run the dependency-free tests from the project root.

```sh
node --test tests/*.mjs
```

The tests check conversion factors, round trips, leap days, month boundaries, zodiac dates, static sharing tags, local paths, legacy redirects, visit deduplication, offline recovery, optional details and the Apps Script contract using an in-memory sheet. They do not deliver mail or change a live spreadsheet.

Before release, open each section directly, refresh, follow an old hash bookmark, and use Back and Forward. Verify the phone menu, keyboard focus, project filters, theme persistence, form errors, privacy choices and both tools. Test a real delivery only with an intended recipient and a designated test sheet.
