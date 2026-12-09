# YAMAHA Multi-Agent Engineering Rulebook

**Status:** Team operating agreement — effective immediately  
**Repository:** https://github.com/08rushi/YAMAHA
**Integration branch:** `YAMAHA/PreDevelop`  
**Applies to:** ChatGPT, Antigravity, Guest, and any additional agent or developer  
**Primary objective:** Deliver one coherent, reviewable codebase without lost work, accidental overwrites, duplicated tasks, unsafe merges, or unreviewed integration.

---

## Current-branch delivery workflow

This workflow applies in `D:/Project/YAMAHA` on `feature/YAMAHA/chatGpt`. Sections 1 to 14 govern separate-workspace integration into `YAMAHA/PreDevelop`. On the current feature branch, the Team Lead approves and publishes each finished task directly to its matching upstream.

| Role | Responsibility |
|---|---|
| Team Lead | Own the queue, confirm dependencies and file reservations, review final changes and evidence, and publish approved tasks. |
| Frontend | Own public and dashboard UI tasks, including responsive, keyboard and loading/error behavior. Consume the agreed server contract. |
| Backend | Own server actions, authorization, data contracts and migration analysis. Rehearse database changes on approved disposable targets. |
| Testing | Independently verify acceptance, regressions and failure cases. Record commands, results and limits of the evidence. |

1. The Team Lead assigns one roadmap ID, one implementation owner, a file scope, dependencies and exit checks. Read-only discovery can run concurrently. Concurrent edits require disjoint file scopes.
2. The owner delivers a scoped diff or verification evidence and reports exact checks, failures and outstanding dependencies. Testing validates the result independently.
3. The Team Lead reviews the actual diff and evidence and records **Approved** or **Changes requested**. For requested changes, the same owner corrects the findings, Testing reruns the affected checks, and the Team Lead reviews the revised result.
4. For approved work, only the Team Lead publishes. Fetch the current upstream and stop publication if it advanced. Inspect the exact staged paths and diff for unrelated work, secrets and temporary files. Run `git diff --cached --check`, commit one task, push explicitly to the current branch, and verify the upstream contains the commit. Do not switch branches, rewrite history or force-push.
5. Record approval, test evidence and the commit reference in the handoff or task register. An investigation without changes can close with evidence. A task missing acceptance evidence stays blocked. Advance to the next eligible task after publishing or recording the dependency.

Code changes require the repository TypeScript and build gates, focused tests and diff checks. Documentation-only tasks require scoped diff and link checks. Production, deployment and fixture operations retain their separate approval requirements.

## 1. Non-negotiable principles

1. One repository, one agreed integration target, separate agent feature branches and workspaces.
2. Never assume another agent's local files are the same as your files. A branch name does not prove that two workspaces are synchronized.
3. Never overwrite, reset, clean, force-push, rebase shared history, or discard another agent's work without explicit approval from the workspace owner.
4. No direct push to `YAMAHA/PreDevelop`. All changes reach it through a Pull Request (PR).
5. Every PR requires approval from **both other agents**. The author cannot approve their own PR.
6. Every agent reviews work produced by the other agents. Review must be substantive and based on the actual diff and relevant behavior, not a superficial approval.
7. Prefer small, coherent, independently testable changes. Do not accumulate a large unreviewable batch.
8. If a rule conflicts with an explicit instruction from the user, stop and ask for clarification rather than silently choosing.

## 2. Agent identities, workspaces and branches

| Agent | Role | Workspace | Feature branch |
|---|---|---|---|
| ChatGPT | Architecture, backend, shared business logic, integration coordination and independent review | `C:\Core\YAMAHA_3rd_Agent` | `feature/YAMAHA/chatGpt` |
| Antigravity | Frontend implementation and UI/UX | Its separately assigned Antigravity workspace; verify exact path before work | `feature/YAMAHA/antigravity` |
| Guest | Additional implementation/review agent | Must be registered with user-confirmed path | Must be registered with user-confirmed branch |

**Registration requirement:** Before Guest starts coding, record its exact workspace path, branch, owner and file scope in the task register. Do not guess them.

### Workspace isolation

- ChatGPT works only in `C:\Core\YAMAHA_3rd_Agent` unless the user explicitly changes the assignment.
- Antigravity works only in its registered workspace.
- Guest works only in its registered workspace.
- Never open or edit another agent's workspace to "help" without explicit permission.
- Before every Git operation, verify the current directory, repository root, current branch and working-tree status.
- If a workspace is missing, points to an unexpected repository, or has the wrong branch, stop and report it.
- Do not copy folders between workspaces as a substitute for Git synchronization.

## 3. Task ownership and avoiding duplicate work

Maintain a shared task register in the repository (recommended: `docs/TEAM_TASK_REGISTER.md`). Every task must have:

- Unique task ID and concise outcome.
- One directly responsible implementation owner.
- Exact files/directories the owner may change.
- Explicit files/directories that must not be changed.
- Dependencies and required API/data contracts.
- Acceptance criteria and verification commands.
- Status: `Proposed`, `Assigned`, `In Progress`, `In Review`, `Ready for PR`, `PR Open`, `Merged`, or `Blocked`.
- Branch/PR link and reviewer names.

### Assignment rules

1. One task has exactly one implementation owner. Other agents may advise or review but must not independently implement the same task.
2. Before starting, check the task register, open PRs, recent commits and other agents' active work.
3. Reserve files before editing. Two agents must not edit the same file concurrently.
4. For shared files, appoint one temporary owner. Other agents submit a proposed patch or request a hand-off; they do not edit that file in parallel.
5. If a task crosses ownership boundaries, split it into explicit subtasks with agreed interfaces. Name one integration owner.
6. If duplicate work is discovered, stop one implementation, compare both approaches, and select one owner/solution before proceeding.
7. Record discoveries and decisions in the task register so the next agent does not repeat the investigation.

## 4. Change-size limit and mandatory publishing cadence

A change batch must be published to its own remote feature branch and submitted as a PR to `YAMAHA/PreDevelop` as soon as **any one** of these limits is reached:

- **5 changed files**, or
- **400 net changed lines** (insertions plus deletions), or
- **one independently testable task / vertical slice is complete**, or
- **one working day** since implementation began.

Whichever happens first is the limit. These are maximums, not targets. A small security fix or isolated bug fix should be submitted immediately.

### Publishing sequence

1. Finish the smallest coherent unit and run its required checks.
2. Inspect `git status`, staged diff, unstaged diff and untracked files.
3. Commit only task-related files with a meaningful message.
4. Push to the agent's own feature branch. Never push to `YAMAHA/PreDevelop`.
5. Open a PR with base `YAMAHA/PreDevelop` and the agent's feature branch as compare.
6. Add both other agents as required reviewers.
7. Update the task register with commit hash, PR URL, checks and review status.

Do not wait until the entire project or a large milestone is complete. Do not mix unrelated tasks in one PR.

## 5. Mandatory two-agent review and merge gate

Every PR must receive **two approvals**:

- Approval from the first non-author agent.
- Approval from the second non-author agent.

For example, a ChatGPT PR requires Antigravity and Guest approvals. An Antigravity PR requires ChatGPT and Guest approvals. A Guest PR requires ChatGPT and Antigravity approvals.

### Review responsibilities

Each reviewer independently checks:

- Correctness against task acceptance criteria.
- Scope discipline and unintended changes outside owned files/features.
- Compatibility with the current integration branch and other open work.
- API contracts, types, database schema, migrations and role/ownership rules where relevant.
- Security, authorization, validation, error handling and data integrity.
- UI behavior, responsive behavior and accessibility where relevant.
- Regression risks and backward compatibility.
- Tests, build, lint/type checks and migration validation appropriate to the change.
- Whether documentation and task register are updated.

### Review outcomes

A reviewer must submit one of:

- **Approve** — no blocking issue found; include what was checked.
- **Request changes** — list blocking findings with file/line references, impact and expected correction.
- **Comment** — non-blocking suggestion or question; state clearly that it is not approval.

No rubber-stamping. If a reviewer cannot validate a behavior, they must say so and request evidence or a test.

### Merge rules

A PR may be merged only when:

1. Both non-author agents have approved the current PR revision.
2. All requested changes are resolved and reviewers re-check the updated diff.
3. Required CI checks pass.
4. The PR has no unresolved conflict with the latest `YAMAHA/PreDevelop`.
5. The task owner and PR description confirm scope and test evidence.

The PR author may merge after both approvals, or the user may nominate an integration owner. **No agent may bypass the PR gate or push directly to the integration branch.**

If a new commit changes reviewed code after approval, reviewers must re-check the changed portion; if the change is substantial, obtain fresh approvals from both reviewers.

## 6. Git safety and synchronization protocol

Before any pull, merge, rebase, cherry-pick, stash, reset or branch switch:

1. Confirm exact workspace path and repository root.
2. Confirm current branch and upstream.
3. Run `git status --short --branch`.
4. Inspect staged, unstaged and untracked changes.
5. Fetch remote updates and inspect incoming commits.
6. Never pull over uncommitted work. First understand and safely preserve it.
7. If preservation requires a stash, use a descriptive stash message and verify the stash exists. Do not pop/drop it automatically after syncing.
8. Prefer fast-forward-only updates when syncing a branch with its own remote.
9. Never force-push. Never rewrite a branch that another agent may be using.
10. After the operation, verify HEAD, upstream relation, working-tree status and relevant files.

### Keeping feature branches current

- Fetch `origin` before starting a task and before opening a PR.
- Bring the latest integration changes into your feature branch using the team's agreed non-destructive method.
- Do not merge another agent's feature branch directly into yours unless the task register identifies a dependency and both owners agree.
- If feature branches diverge, stop and report the graph and proposed integration plan. Do not force-reset one branch to another.
- After a PR merges, all agents fetch the updated integration branch and synchronize their own feature branch safely.
- Do not apply an old stash blindly after a pull. Inspect it and compare it against the new HEAD first.

## 7. Cross-agent collaboration and hand-offs

For every task hand-off, the outgoing agent must provide:

- What was changed and why.
- Exact files changed.
- Commit hash and branch.
- Tests/checks run and results.
- Known limitations, risks and follow-up work.
- Any API/schema/contract changes.
- What the next agent is expected to do — and what it must not change.

The receiving agent must acknowledge the hand-off and inspect the relevant diff before modifying dependent code.

### Shared contracts

- Agree on types, action response shapes, database schema, status enums, validation rules and route behavior before parallel implementation.
- Backend/API owner documents the contract; frontend owner consumes it without inventing incompatible fields.
- Any contract change must be announced in the task register and reviewed by all affected owners before implementation.
- Database migrations must be ordered, named consistently, reviewed by both other agents and tested on a disposable/non-production database before production application.
- Never expose service-role credentials or bypass server-side authorization for UI convenience.

## 8. Testing and quality gates

Every PR must include the checks relevant to its scope. At minimum:

- TypeScript: `npx tsc --noEmit --incremental false`
- Production build: `npm run build`
- Tests: run all relevant unit/integration tests and report exact pass/fail counts.
- Diff hygiene: `git diff --check`
- Review: inspect the final diff, not just the working code.
- UI changes: test relevant desktop and mobile layouts and key interactions.
- Backend changes: test validation, authorization, ownership, failure paths and data integrity.
- Database changes: validate migration order, constraints, RLS policies and rollback behavior on a disposable database.

Do not claim a check passed if it was not run. Do not claim database behavior is verified by a mocked unit test. Record skipped checks and why.

## 9. Conflict resolution

If agents disagree about architecture, behavior or implementation:

1. Pause conflicting edits.
2. Write the competing options, evidence, trade-offs and affected files in the task.
3. Ask the other agents for review.
4. Prefer the safest maintainable approach that preserves existing contracts and data.
5. If no agreement is reached, escalate to the user for the decision.
6. Do not resolve disagreement by overwriting another agent's code or merging without approval.

When a merge conflict occurs, the PR author owns conflict resolution with input from the owners of the affected files. Both reviewers must inspect the resolved diff again.

## 10. Security, production and data protection

- No production database migration, destructive data operation, credential rotation or live configuration change without explicit user approval.
- No secrets in source code, commits, logs, screenshots or PR descriptions.
- No weakening of RLS, authentication, authorization or ownership checks to make a demo work.
- No fabricated customer, dealership, pricing, inventory, review or OEM data presented as verified.
- Use demo/test data only in designated environments.
- Preserve auditability for financial, customer and workshop operations.
- Any suspected data exposure or destructive regression must be reported immediately; stop related work until contained.

## 11. Communication cadence

- Before coding: post task ID, owner, workspace, branch, file scope, dependencies and acceptance criteria.
- During coding: update task status when scope or blockers change; announce shared-contract changes immediately.
- At the change limit: publish the feature branch and open a PR.
- During review: provide exact findings, evidence and reproduction steps.
- After merge: announce merge commit, integration branch state and required sync steps.
- At end of a work session: leave a hand-off summary and list any uncommitted work.

Use concise, factual communication. Distinguish verified facts from assumptions. Do not say "done" when only a plan or partial implementation exists.

## 12. PR template

Every PR should contain:

- **Task ID / title**
- **Author / implementation owner**
- **Workspace and source branch**
- **Target:** `YAMAHA/PreDevelop`
- **Problem and expected outcome**
- **Scope:** files/features changed
- **Out of scope:** areas intentionally untouched
- **Implementation summary**
- **Contracts/schema/migration changes**
- **Tests and exact results**
- **Manual verification evidence**
- **Known limitations / risks**
- **Compatibility notes**
- **Reviewer 1 approval**
- **Reviewer 2 approval**

## 13. Definition of done

A task is done only when:

- Acceptance criteria are met.
- The final diff is scoped and reviewed.
- Required tests/checks pass or exceptions are documented.
- Both other agents approve the PR.
- The PR is merged into `YAMAHA/PreDevelop`.
- The integration branch and agent branches are synchronized safely.
- The task register and relevant project documentation are updated.
- No untracked or uncommitted task artifacts are left unexplained.

---

## 14. Immediate onboarding actions

1. ChatGPT, Antigravity and Guest read this rulebook before starting new implementation work.
2. Guest's exact workspace and feature branch are registered by the user.
3. Create and maintain `docs/TEAM_TASK_REGISTER.md` with active tasks, owners and file reservations.
4. Configure GitHub branch protection for `YAMAHA/PreDevelop`: disallow direct pushes, require a PR, require two approvals, dismiss stale approvals when new commits are pushed, and require CI checks.
5. Confirm the repository's actual GitHub ruleset/branch-protection capabilities. If GitHub settings cannot enforce two approvals, treat this rulebook as mandatory process and ask the repository administrator to enforce it.
6. The current ChatGPT feature branch remains `feature/YAMAHA/chatGpt`; Antigravity's compatibility review and branch synchronization plan must be completed before any cross-branch merge.
7. Do not merge, force-push or directly update `YAMAHA/PreDevelop` as part of onboarding.

**Final rule:** Protect the shared codebase first. A delayed, reviewed change is preferable to a fast change that overwrites another agent's work or destabilizes the integration branch.
