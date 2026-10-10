# Yamaha Motorcycle Showroom & Service — Project Context

**Repository:** `c:\Core\yamaha-dealer-management-system`
**Active Working Branch:** `feature/WorkInProgress`
**Latest Milestone Status:** UI Prototype Checkpoint (Non-Production Prototype)

---

## 1. Project Goal & Current Prototype Status

This repository hosts a web portal prototype for a Yamaha motorcycle showroom and service dealership in India.

The site is currently a **front-end UI prototype**. It provides a high-fidelity visual experience for browsing the vehicle catalogue, viewing telemetry specifications, comparing models, inspecting workshop services, and reviewing genuine accessories.

> [!WARNING]
> **Prototype Only — Not Production Ready**
> The site does not yet possess a production backend, real authentication, live database persistence, transactional messaging, or verified dealership contracts. All interactive user forms are front-end previews.

---

## 2. Technical Stack & Architecture

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5+ (Strict mode)
- **Styling:** CSS Modules (`.module.css`) alongside scoped CSS and modern CSS variables defined in `globals.css`
- **UI & Motion Libraries:** React 19, Lucide React, React Icons (`react-icons/fi`, `react-icons/fa`), Framer Motion, Lenis Smooth Scroll, Swiper
- **Active Codebase Location:** Root `app/`, `components/`, `sections/`, `layouts/`, `context/`, `utils/`, and `hooks/` directories.
- **Legacy Structures (Preserved):** Legacy single-file Vite/React Router prototype assets (`src/main.jsx`, `src/styles.css`, and `dist/`) remain in the repository for historical prototype reference. The active, production-built application is driven exclusively by Next.js App Router (`app/`).

---

## 3. Completed Milestones & Public Routes

The current working tree incorporates completed UI milestones:
- **Milestone 1:** Initial Next.js App Router migration, homepage experience, hero showcase, and staff dashboard containment.
- **Milestone 2A:** Responsive vehicle catalogue grids and dynamic bike detail views (`/motorcycles`, `/scooters`, `/bike/[id]`) with genuine HTTP 404 error handling for invalid slugs.
- **Milestone 2B:** Responsive motorcycle telemetry comparison matrix (`/compare`) with sticky headers, mobile touch-scroll, model swapping, and empty/selected/invalid states.
- **Milestone 2C:** Public-page trust cleanups across `/services`, `/about`, and `/accessories`, converting dead forms into honest demonstration previews.
- **Priority 1 Trust Remediation:** Neutralization of synthetic customer reviews on `/blogs` and homepage; removal of unverified GYTR/Ducati assets; neutralization of unverified dealership authorization claims.
- **Remaining Public-Site Cleanup:** Top-speed qualification (`(Est.)` / `(Claimed)`), neutralization of dead footer and navigation links, and default `currentUser` set to `null`.

### Active Routes
| Route | Type | Description |
|---|---|---|
| `/` | Static | Homepage (Hero, Featured Bikes, Chooser, Finance Preview, Testimonials notice, FAQs, Location). |
| `/motorcycles` | Static | Motorcycle catalogue grid with category filtering and spec teasers. |
| `/scooters` | Static | Scooter and hybrid catalogue grid. |
| `/bike/[id]` | Dynamic | Individual model telemetry, color selector, estimated specs, and test-ride modal. Returns HTTP 404 on invalid IDs. |
| `/compare` | Static | Multi-bike comparison matrix with dynamic selector and mobile-optimized table. |
| `/services` | Static | Workshop service packages, slot preview checker, and spare-parts reference catalogue. |
| `/about` | Static | Showroom story, Yamaha brand philosophy, and pending dealership contact card. |
| `/accessories` | Static | Illustrative riding gear and accessories carousel with preview modal. |
| `/blogs` | Static | Informational articles and maintenance guides with customer review collection notice. |
| `/login` | Static | Staff portal notice explicitly stating authentication is not yet implemented. |
| `/dashboard/owner` | Redirect | Server-side HTTP 307 redirect to `/login`. |
| `/dashboard/user` | Redirect | Server-side HTTP 307 redirect to `/login`. |

---

## 4. Known Technical & Operational Limitations

1. **No Backend or Database:** There is currently no active database (neither Supabase nor PostgreSQL) attached to the application.
2. **No User Authentication:** Dashboard routes (`/dashboard/owner`, `/dashboard/user`) redirect to `/login`. This is **containment only**, not real authentication or session control.
3. **No Enquiry Persistence:** Public forms (Test Ride, Finance Consultation, Service Booking, Spare Parts, Accessories) validate inputs and display interactive confirmation summaries with explicit `[Demonstration Mode: ...]` notices. No requests are stored, emailed, or sent to showroom staff.
4. **Mock-Data Client-Bundle Delivery:** While `currentUser` is initialized to `null` to prevent synthetic customer profiles from mounting in the public UI, mock records from `utils/dataStore.ts` (inquiries, job cards, financial figures) are bundled into the client JS chunk via `AppProvider` in `app/layout.tsx`. Decoupling this bundle is an open follow-up task.
5. **Unverified Business Claims:**
   - **Dealership Identity:** Showroom address, phone numbers, WhatsApp, and Yamaha franchise code are pending real dealer confirmation (`utils/showroomData.ts`).
   - **Vehicle Pricing:** Displayed prices are indicative ex-showroom figures. On-road prices (RTO, insurance, road taxes) are pending dealer price sheets.
   - **Local Inventory:** All models note that local showroom unit allocations are to be confirmed.
   - **Top Speed Figures:** Top speed is not published by Yamaha Motor India for petrol models; displayed numbers are third-party automotive press road-test estimates.

---

## 5. Future Backend Direction

- **Preferred Database / Auth Stack:** Supabase (PostgreSQL with Row Level Security and Supabase Auth) has been discussed as the preferred direction.
- **Approval Status:** **No database schema, migrations, or auth implementations have been approved.** Do not install Supabase packages or create database tables without explicit authorization.

---

## 6. Collaboration & Two-Laptop Ownership Plan

To avoid merge conflicts, concurrent edits, and divergent Git history, all future work must adhere to this task split:

### Laptop A — Primary Integration & Application Code
- **Scope:** Owns all application source files under `app/`, `components/`, `sections/`, `layouts/`, `context/`, `utils/`, and `hooks/`.
- **Responsibilities:** Code modifications, bug fixes, UI enhancements, build verification, and regression audits.
- **Immediate Candidate Task:** Investigate and plan decoupling of mock CRM datasets from public client bundles (requires separate authorization before coding).
- **Rule:** Works exclusively on designated code branches; never edits documentation concurrently with Laptop B.

### Laptop B — Documentation & Backend Readiness
- **Scope:** Owns `PROJECT_CONTEXT.md`, `AGENTS.md`, and planning/architecture documents only.
- **Responsibilities:** Backend requirements, threat models, RLS policy criteria, backup/recovery strategies, deployment evaluation, and showroom owner checklist.
- **Rule:** Must never touch application code (`.tsx`, `.ts`, `.css`), `package.json`, or lockfiles. Works on documentation branches and submits PRs/reviews.

---

## 7. Verification & Safe Git Commands

Always run these verification commands before presenting changes:
```powershell
# Typecheck
npx tsc --noEmit

# Production build
npm run build

# Git whitespace and hygiene check
git diff --check

# Check status and current branch
git status --short --branch
```

**Git Safety Rules:**
- Never run `git reset --hard`, `git clean -fd`, or force-push (`git push --force`).
- Do not commit or push unless explicitly requested for that specific assignment.
- Always verify remote status with `git fetch` before pushing to avoid overwriting remote changes.
