# Guidelines for Autonomous Coding Agents

**Project:** Yamaha Motorcycle Showroom Website
**Repository:** `c:\Core\yamaha-dealer-management-system`
**Governing Context:** [`PROJECT_CONTEXT.md`](file:///c:/Core/yamaha-dealer-management-system/PROJECT_CONTEXT.md)

All AI coding assistants, automated agents, and subagents operating on this repository must strictly adhere to the rules below.

---

## 1. Mandatory Pre-Flight Rules

1. **Read Project Context First:** You must thoroughly read [`PROJECT_CONTEXT.md`](file:///c:/Core/yamaha-dealer-management-system/PROJECT_CONTEXT.md) before planning or executing any modifications.
2. **Inspect Git Baseline:** Always inspect `git status --short --branch`, `git log -1 --oneline`, `git remote -v`, and current diffs before taking any action.
3. **Preserve Accumulated Work:** Do not discard, overwrite, reformat, or revert uncommitted changes in the working tree unless explicitly instructed to revert specific lines.
4. **Zero Destructive Git Commands:** Never execute `git reset --hard`, `git clean`, forced checkouts, or forced pushes (`git push --force`).

---

## 2. Business Trust & Content Integrity

1. **Do Not Invent Business Data:** Never invent dealership names, physical addresses, phone numbers, GSTIN, owner credentials, or Yamaha Motor India authorization agreements. Use [`utils/showroomData.ts`](file:///c:/Core/yamaha-dealer-management-system/utils/showroomData.ts) constants with neutral fallback notices.
2. **Do Not Invent OEM Claims or Prices:**
   - Do not claim unverified vehicle specifications are official factory numbers. Top speeds for ICE models must remain qualified as estimates (`(Est.)`).
   - Do not invent on-road pricing, discounts, or local availability. Use `"Price on enquiry"` or `"Showroom allocation to be confirmed"` when data is unverified.
3. **No Synthetic Reviews:** Never inject fake customer names, ratings, or testimonials into public UI components.
4. **Honest Preview Disclosures:** All public enquiry controls (Test Ride, Finance, Workshop Service, Spare Parts, Accessories) must clearly disclose front-end demonstration mode with zero claim of network transmission or storage.
5. **No Fake Authentication:** Never reactivate mock demo credentials or describe dashboard redirects as authentication. The `/dashboard/*` redirect to `/login` is containment only.

---

## 3. Scope & Architectural Boundaries

1. **Narrow Scope:** Implement only the changes authorized in the active prompt. Do not perform gratuitous refactors or rewrite working UI.
2. **No Unapproved Dependencies:** Do not run `npm install`, add packages, or modify `package.json` without explicit approval.
3. **No Unapproved Backends:** Do not connect Supabase, configure database clients, write SQL schemas, or implement authentication until authorized in an approved backend milestone.
4. **Preserve Legacy Assets:** Do not delete or rename legacy prototype files (`src/main.jsx`, `src/styles.css`, `dist/`).

---

## 4. Verification & Reporting Obligations

1. **Always Verify Code Changes:** Before concluding your turn, run:
   - `npx tsc --noEmit` (TypeScript compilation check)
   - `npm run build` (Next.js production build verification)
   - `git diff --check` (Whitespace and merge conflict check)
2. **Report Genuine Test Output:** Never report tests as passing without running them. If a test cannot be executed or fails, report the error honestly.
3. **Document Known Risks:** Clearly highlight remaining unverified claims or prototype limitations in your summary.

---

## 5. Two-Laptop Ownership Protocol

To maintain team velocity without merge conflicts or duplicate work, respect the following domain split:

### Laptop A — Primary Integration & Application Code
- **Exclusive Ownership:** `app/`, `components/`, `sections/`, `layouts/`, `context/`, `utils/`, `hooks/`.
- **Responsibilities:** Front-end implementation, bug fixes, UI regressions, performance tuning, and integration validation.
- **Candidate Next Task:** Research and plan decoupling mock CRM datasets from public client bundles. **Do not begin coding this until a separate task is explicitly approved.**

### Laptop B — Documentation & Backend Readiness
- **Exclusive Ownership:** `PROJECT_CONTEXT.md`, `AGENTS.md`, and planning/architecture documents only.
- **Responsibilities:** Backend specifications, Supabase RLS policies, threat models, schema designs, disaster recovery plans, and showroom owner checklist.
- **Strict Boundary:** Must never edit application source (`.tsx`, `.ts`, `.css`), `package.json`, or lockfiles.

### Branching Rule
Both laptops must work on separate feature branches after synchronization. **Never push concurrent changes to the same branch simultaneously.**

---

## 6. Commit & Push Permissions

- **Default Stance:** Do not stage (`git add`), commit (`git commit`), or push (`git push`) unless the user explicitly authorizes you to do so for that specific prompt.
- **Safety Gate:** Before committing, verify that no `.env` files, credentials, secrets, or temporary logs are staged.
- **Push Rule:** Always verify remote tracking branches with `git fetch` before pushing. If the remote has advanced, stop and report rather than forcing.
