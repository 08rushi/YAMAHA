# GT-03 dashboard keyboard and responsive checks

24 December 2026 · Guest · baseline `d5e12db`

## Local results

The table covers the failed-read view for each role. A pass means the document fit the viewport, Tab reached the retry control in navigation order, and Tab → Enter on the skip link → Tab reached the same control with a visible outline.

| Role and control | 320 px | 390 px | 768 px | 1280 px |
| --- | --- | --- | --- | --- |
| Service Advisor · Retry appointments | Pass | Pass | Pass | Pass |
| Sales Consultant · Retry sales records | Pass | Pass | Pass | Pass |
| Customer · My Enquiries · Try again | Pass | Pass | Pass | Pass |

The local browser was Qt WebEngine 5.15.2 (Chromium 83) on Linux, with an 800 px viewport height. The fixtures used server-rendered React markup from the dashboard tests, synthetic records, long email addresses, local fonts, global CSS and the relevant dashboard CSS. Keyboard events came from Qt Test. The checks measured document width, focused elements, computed outlines and horizontal scroll positions.

## Findings and fixes

- With long email addresses at 320 and 390 px, the Advisor document measured 430 px wide and Sales measured 477 px. The staff header now wraps the identity text and places the role on a second row on mobile. Both documents fit after the change.
- The browser ignored the focus-visible rules and the global button reset hid focus. Dashboard controls now show a focus outline. The customer navigation draws its outline inside each tab so the scroll container cannot clip it.
- Appointments, assigned leads, unassigned leads and inventory tables now have named, focusable scroll regions. At 320 and 390 px, pressing Right Arrow moved each table by 40 px without widening the page. All four tables fit at 768 and 1280 px. Customer receipts also fit at all four widths.

## Recheck and outstanding work

Run `node --test tests/dashboard-*.test.mjs tests/service-advisor-states.test.mjs tests/sales-consultant-states.test.mjs tests/customer-enquiry-states.test.mjs` for the 57 automated checks. All passed, as did `git diff --check`. The local sparse checkout lacked Next.js, React type declarations and some application imports, so local type checking and production build verification remain open.

The keyboard checks used static fixtures. In authorized preview sessions, repeat the table above with hydrated controls. Activate each retry, verify a single read and no write, and check focus after recovery. Use a screen reader to confirm a single announcement for each outcome. These hosted and assistive technology checks remain open.
