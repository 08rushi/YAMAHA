# FORGE Public Website Work — Independent Review

**Review date:** 2026-10-17  
**Reviewed worktree:** `C:\\Core\\yamaha-dealer-management-system`  
**Expected assignment label:** `feature/WorkInProgress`  
**Actual checked-out branch:** `feature/forge-public-redesign`  
**SENTINEL worktree:** `C:\\Core\\YAMAHA`, checked out on `feature/Laptop-B-BackendWork`

## Review method

Reviewed the actual working tree and diffs, inspected route/component/data changes, checked the public enquiry disclosure language, and ran the following commands in FORGE's worktree:

- `npx tsc --noEmit` — passed (exit code 0).
- `npm run build` — passed (exit code 0); Next.js compiled and generated all 14 static/dynamic route entries.
- `git diff --check` — passed (exit code 0). Git emitted line-ending normalization warnings, not whitespace errors.

No application files were edited during this review. No branch switch, reset, clean, commit, push, or merge was performed.

## Findings

### High — Vehicle colour/variant data was removed or consolidated

**File:** `utils/bikeData.ts`

The redesign diff changes the customer-facing colour catalogue, including removing entries that existed before the work:

- R15M: 3 colour entries reduced to 2.
- XSR 155: 2 reduced to 1.
- FZ-X: 2 reduced to 1.
- Fascino: 2 reduced to 1.
- EC-06: two distinct colour labels (“Electric Pearl White” and “Cyber Stealth Cyan”) consolidated into one “Pearl White & Cyan Dual-Tone” entry.

Some other models have added or renamed colours and changed image URLs. The build does not validate whether these images depict the corresponding colour/variant. This conflicts with the requirement to preserve owner-verified showroom data and the existing intentional EC-06 two-option mapping.

**Recommendation:** Restore all existing verified colour options and preserve the EC-06's two separately selectable colour labels unless a verified OEM source supports a change. Validate each new image-to-colour mapping before accepting it. Do not invent or silently delete variants as part of a visual redesign.

### High — Showroom verification status is inconsistent between files and worktrees

**File in FORGE worktree:** `utils/showroomData.ts`

FORGE's current file replaces pending-verification placeholders with a concrete address, hours, phone/WhatsApp number, and email, and sets `isVerified: true` with a notice stating that the official credentials and contact lines are verified. However, `brandAffiliation` still says “Showroom Affiliation Pending Verification”.

**Cross-worktree difference:** SENTINEL's `C:\\Core\\YAMAHA\\utils\\showroomData.ts` still contains pending-verification placeholders. The two worktrees therefore do not currently agree on public showroom data.

I have not independently established whether the new values or the claim of official dealership verification are approved facts. This is a consistency/verification gate, not a conclusion that the contact details are false.

**Recommendation:** Preserve the owner's personally verified contact details, but make the verification flags and wording internally consistent with the exact facts the owner has verified. Do not state that Yamaha authorization or official dealership credentials are verified unless that specific claim has been confirmed.

### Medium — Worktree/branch identity does not match the stated assignment

The FORGE directory is currently checked out on `feature/forge-public-redesign`, not `feature/WorkInProgress`. Both local directories show the same latest commit (`855ee54`) and have extensive uncommitted changes. The two working trees share many modified source files, but they are not identical: for example, showroom data differs, and the SENTINEL worktree also has changes to `layouts/Footer.tsx` and `package-lock.json` that are not present in the FORGE worktree's status.

**Recommendation:** Keep the two directories as-is for now. Before any integration, explicitly reconcile the branch labels, changed-file ownership, and differing local data. Do not assume a clean separation merely because the folders have different names.

### Medium — Build reports a repository-root/lockfile warning

The production build succeeds, but Next.js reports that it ignored `C:\\Core\\package-lock.json` because that lockfile is outside the FORGE Git repository at `C:\\Core\\yamaha-dealer-management-system`.

**Recommendation:** Review the Next.js/Turbopack root configuration and parent-level lockfile arrangement so the intended application root is unambiguous. Do not change dependencies or lockfiles as part of this review without approval.

### Medium — No automated test suite or API routes were found in the reviewed app tree

The reviewed project has no `app/api` directory and no `.test.*`/`.spec.*` files under `app`. TypeScript and the production build pass, but those checks do not exercise browser interactions, navigation, filter/compare state, modal accessibility, or responsive behavior.

This is consistent with the project's documented prototype status: public forms explicitly disclose that they are demonstrations and do not transmit or persist submissions. No live backend should be inferred from the UI.

**Recommendation:** Before production readiness, add or run browser-level regression coverage for key public journeys and integrate forms only against an approved backend contract. Keep the demonstration disclosures until real persistence is implemented and verified.

### Low — Content changes are mostly trust-oriented, but should be checked against approved copy

The blog diff removes synthetic first-person/customer claims and changes author labels to “Editorial Team”, which is a positive trust correction. The homepage has been recomposed around a flagship showcase, buyer's guide, comparison, finance, accessories, gallery, testimonials notice, location, and FAQs. Several earlier homepage sections are no longer rendered directly on the homepage.

**Recommendation:** Confirm that removed homepage sections remain accessible through intended routes and that no owner-approved copy or information was lost during consolidation.

## Positive observations

- The current code passes TypeScript checking and the production build.
- Invalid bike IDs still call Next.js `notFound()` in the bike detail view.
- Catalogue search, series filtering, sorting, reset, and empty-state logic are present.
- Comparison UI now communicates the estimated/indicative nature of specs and prices rather than claiming every figure is official.
- Test-ride, service, finance, and parts flows include explicit front-end demonstration disclosures.
- Public review content is presented as pending verified feedback rather than fabricated testimonials.

## Overall assessment

**Status: Build-green prototype; not yet approved for integration/release.**

The most important review gates are preserving all existing owner-verified vehicle variants, reconciling showroom verification claims and data across the two worktrees, and resolving the branch/worktree ownership mismatch. The passing build is useful evidence of compilation, but it is not proof of complete responsive, accessibility, or end-to-end behavior.

## Verification boundaries

This review did not independently verify OEM specifications, vehicle colour imagery, the showroom's address/contact information, Yamaha authorization, or live browser behavior at every viewport. Those require authoritative source verification and/or dedicated browser tests.
