# SENTINEL — FORGE Worktree Review & Fixes

**Date:** 2026-10-17  
**Reviewed worktree:** `C:\Core\yamaha-dealer-management-system`  
**Branch:** `feature/forge-public-redesign`  
**Baseline:** `855ee54`  
**Status:** Targeted fixes applied; production-build browser smoke checks passed; full public-site readiness remains unproven.

## Decisions on FORGE's four questions
1. **R15M colours:** Keep the two entries currently mapped to dedicated R15M CDN assets (`Carbon Edition`, `Metallic Grey`). Do not invent a third colour or reuse another model's image. The current-market lineup still needs owner-approved/OEM reconciliation before production.
2. **Branch:** Keep `feature/forge-public-redesign` during review. Do not switch, merge, commit, or push without explicit coordination.
3. **Showroom copy:** Direct contact links may use the owner-supplied phone and email. Keep Yamaha affiliation/authorization explicitly pending unless verified. Do not claim OEM dealer agreements are on file based solely on the current repository.
4. **Turbopack root warning:** Leave `next.config.mjs` unchanged for now. The warning is non-fatal and concerns a parent-level lockfile outside this repository; do not change external lockfiles or config just to suppress it without checking the intended workspace layout.

## Changes applied in the FORGE worktree
- Restored the separately selectable XSR 155 `Metallic Blue`, FZ-X `Dark Matte Blue`, and Fascino `Matte Blue` entries removed by the current diff.
- Restored EC-06's two distinct labels: `Electric Pearl White` and `Cyber Stealth Cyan`. Both intentionally retain the same official thumbnail because separate official colour cutouts were not established.
- Restored RayZR's prior `Cyan Blue` label instead of substituting an unverified `Metallic Grey` option.
- Corrected Aerox 155 Version S colour-to-thumbnail mapping so `Silver Star Version S` maps to the Version S thumbnail and `Racing Blue` maps to the standard Aerox thumbnail.
- Replaced the failed Unsplash hero-background URL with a URL that returned HTTP 200 and loaded successfully in production Chromium.
- Corrected weekday showroom hours to `10:00 AM - 6:00 PM`, matching the owner-approved project information.
- Populated `phone` and `email` fields to match the existing display/contact data, making `getPhoneLink()` and `getEmailLink()` capable of returning their links when `isVerified` is true.
- Reworded the showroom verification notice to separate verified direct contact/premises details from Yamaha franchise authorization. `brandAffiliation` remains pending verification.
- Fixed the service preview's default date so it initializes to the user's local current date and rejects earlier dates via the date input's `min` constraint.
- Associated service form labels with control IDs and moved the minimum date to state initialized on mount, avoiding server/client timezone differences in the date constraint.
- Aligned the displayed service sessions to the stated 10:00 AM–6:00 PM showroom hours.
- Converted service-session selection cards from clickable `div` elements to keyboard-operable buttons with `aria-pressed`.
- Replaced the generic service-location “Verification pending” suffix with a specific Yamaha-affiliation caveat.
- Added an upfront demonstration-mode notice to the finance enquiry form so users are told before submission that details are not transmitted/stored and no loan application or approval is created.

No API, database, authentication, or dashboard behavior was added. No commit, push, merge, branch switch, reset, or clean was performed.

## Verification performed
- `npx tsc --noEmit`: PASS (exit 0).
- `npm run build`: PASS; all 14 App Router routes compiled and generated.
- `git diff --check`: PASS (exit 0; Git emits line-ending normalization warnings).
- Production HTTP route smoke test: all expected public routes returned HTTP 200; valid `/bike/yamaha-r15m` and `/bike/yamaha-ec06` returned 200; a deliberately invalid path returned 404. `/dashboard/owner` and `/dashboard/user` resolve to the staff-portal/login notice rather than an active dashboard.
- Production Chromium/CDP smoke test at 1440px and 390px: no JavaScript/runtime errors captured; no broken image elements remained after the hero background URL correction; mobile document width equalled the 390px viewport width.
- Mobile menu interaction: opening the menu exposed expected catalogue, service, and EV links.
- Service form interaction: empty form failed native validation; after entering synthetic QA values, validation passed and submission displayed the preview with the “no real appointment was sent” disclosure.
- Accessory enquiry interaction: selecting an item opened the enquiry preview dialog, with a close control and demonstration disclosure.
- Browser test limitation: this was a smoke test, not exhaustive journey testing. Full keyboard/focus, screen-reader, cross-browser, and 320/375/430/768/1024px responsive testing was not completed.
- Build continues to emit the non-fatal parent `C:\Core\package-lock.json` / Turbopack root warning. No configuration change was made solely to suppress it.

## OEM colour verification findings
Official Yamaha e-shop pages were checked during review. They show trim- and availability-dependent colour lists that do not fully match the simplified local arrays:
- XSR 155 lists Metallic Grey, Vivid Red, Greyish Green Metallic, Metallic Blue, and Metallic Black: https://shop.yamaha-motor-india.com/products/xsr-155
- MT-15 Ver 2.0 lists Standard/Deluxe trims and several colours: https://shop.yamaha-motor-india.com/products/buy-mt-15-ver2
- FZ-S FI Ver 4.0 DLX lists six colour choices: https://shop.yamaha-motor-india.com/products/buy-fz-s-fi-v4
- Fascino 125 FI lists variant-dependent colours: https://shop.yamaha-motor-india.com/products/new-fascino-125-fi
- RayZR Street Rally lists colours by screen/trim: https://shop.yamaha-motor-india.com/products/buy-rayzr-street-rally-125-fi-hybrid
- FZ-X and Aerox 155 Version S also have separate official product listings: https://shop.yamaha-motor-india.com/products/buy-fzx-1 and https://shop.yamaha-motor-india.com/products/buy-aerox155version-s

These sources establish that the colour catalogues need another deliberate pass; they do not establish what this particular showroom has in stock. Do not bulk-add all colours until the data model can represent trim-specific options and the project owner confirms whether the public catalogue should show all OEM options or only locally verified options. Keep all pricing/availability disclaimers and do not claim showroom stock.

## Remaining blockers before public-site readiness
1. Reconcile the remaining changed colour names/assets for R15 V4, MT-15, FZ-S and other models against official OEM product variants, then decide how trim-specific colours should be represented.
2. Test catalog search/filter/sort/reset, compare selection and query/back-forward sync, bike colour selectors, all public forms, carousel controls, modals, footer/contact links, and invalid bike IDs in a browser.
3. Check viewport widths 320, 375, 430, 768, 1024, and 1440 pixels; test keyboard focus order, modal focus/escape behavior, and screen-reader semantics.
4. Confirm disclosures are visible before every public form submission, including test ride, accessories, spare-parts, and finance previews.
5. Keep owner/employee dashboard implementation blocked until the public-site readiness matrix is evidence-backed and the shared auth/persistence contract is agreed.

## Readiness statement
Type checks and production build pass. The route and initial browser interaction smoke checks pass, and the broken hero background, showroom hours, and service-form accessibility/date issues have been corrected. **The public website is not yet certified ready** because the OEM colour catalogue is not reconciled and exhaustive journey, responsive, and accessibility checks remain outstanding.
