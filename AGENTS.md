# Guidelines for Autonomous Coding Agents

**Project:** Yamaha Motorcycle Showroom Website
**Repository:** `C:\Core\YAMAHA(chatGpt)` (ChatGPT workspace)
**Governing Context:** [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md)

This file governs work performed in the ChatGPT workspace. The Antigravity workspace is a separate working copy at `C:\Core\YAMAHA(antigravity)` with its own branch and working tree. Do not assume files, commits or uncommitted changes are synchronized between the workspaces.

All AI coding assistants, automated agents, and subagents operating on this repository must strictly adhere to the rules below.

---

## 1. Mandatory Pre-Flight Rules

1. **Read Project Context First:** You must thoroughly read [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) before planning or executing any modifications.
2. **Inspect Git Baseline:** Always inspect `git status --short --branch`, `git log -1 --oneline`, `git remote -v`, and current diffs before taking any action.
3. **Preserve Accumulated Work:** Do not discard, overwrite, reformat, or revert uncommitted changes in the working tree unless explicitly instructed to revert specific lines.
4. **Zero Destructive Git Commands:** Never execute `git reset --hard`, `git clean`, forced checkouts, or forced pushes (`git push --force`).

---

## 2. Business Trust & Content Integrity

1. **Do Not Invent Business Data:** Never invent dealership names, physical addresses, phone numbers, GSTIN, owner credentials, or Yamaha Motor India authorization agreements. Use the repository's verified showroom-data source (inspect the current workspace before relying on a path) with neutral fallback notices.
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
3. **No Unapproved Backend Changes:** Supabase integration already exists in this workspace. Do not add or change database clients, SQL schemas/migrations, RLS/grants, authentication or production data behavior unless the active task explicitly authorizes that specific work.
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

## 5. Multi-Agent Workspace Protocol

The project currently uses separate working copies and agents. Treat each workspace as an independent Git working tree:

### ChatGPT workspace
- **Path:** `C:\Core\YAMAHA(chatGpt)`
- **Branch observed:** `feature/YAMAHA/chatGpt`
- **Primary responsibilities:** Architecture, backend, Supabase security, data workflows, integration, tests and technical review.
- **Governing context:** This workspace's `PROJECT_CONTEXT.md` and `AGENTS.md`.

### Antigravity workspace
- **Path:** `C:\Core\YAMAHA(antigravity)`
- **Branch observed:** `feature/YAMAHA/antigravity`
- **Primary responsibilities:** UI implementation, visual refinement and frontend prototype work.
- **Coordination:** Read the canonical project context and the task-specific integration contract before changing backend-connected UI. Do not assume its mock data, role switching or local state is production functionality.

### Guest developer / temporary agent
- Work only in the workspace and files explicitly named in the assigned task.
- Receive a self-contained task with exact scope, acceptance criteria and prohibited actions; do not require or assume broad project ownership.
- Do not edit files owned by another active task/agent. If a dependency or conflict is found, stop and report it.

### Synchronization rules
1. These workspaces have separate branches and may have diverged. Never assume one contains the other's latest changes.
2. Do not merge, cherry-pick, copy entire directories or overwrite another workspace without explicit approval and a reviewed file-level plan.
3. Agree on shared data contracts, role names, status values and business rules before UI/backend integration.
4. Coordinate changes to shared documentation; `PROJECT_CONTEXT.md` is the canonical project overview in the ChatGPT workspace.
5. Never have agents push concurrently to the same branch. Synchronize at agreed milestones and review diffs before integration.

---

## 6. Commit & Push Permissions

- **Default Stance:** Do not stage (`git add`), commit (`git commit`), or push (`git push`) unless the user explicitly authorizes you to do so for that specific prompt.
- **Safety Gate:** Before committing, verify that no `.env` files, credentials, secrets, or temporary logs are staged.
- **Push Rule:** Always verify remote tracking branches with `git fetch` before pushing. If the remote has advanced, stop and report rather than forcing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
