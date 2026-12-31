# TEMBUS project instructions

Repo: `E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE`

This file applies to this repo and refines the global `AGENTS.md`. Where the two conflict, this file wins.

## Business context

TEMBUS is the delivery system. Every shipment runs on it, from on-demand delivery through aggregator integration. Use this context when naming modules, writing docs, or deciding whether a feature belongs in scope. Do not invent delivery flows that have not been specified by the user.

## Repo layout

```text
brand-store-app/    backend API (Hono + TypeScript + Drizzle + PostgreSQL)
brand-store-prd/    PRD v2.0.0
admin-console/      admin UI (Vite + React 19 + TanStack Query)
docs/               production readiness and operating notes
TASK-CHECKLIST.md   per-item status
VERIFY-LOG.md       command output evidence (also brand-store-app/VERIFY-LOG.md)
AUDIT-REPORT.md     code audit + smoke test
docker-compose.yml  api, postgres, redis, minio
```

## Project profile

| Item | Value |
|---|---|
| Stack | Hono + TypeScript + Drizzle + PostgreSQL + Redis (backend), React 19 + Vite (admin-console) |
| Backend commands | `npx tsc --noEmit`, `npm run lint`, `npm test` (cwd `brand-store-app`) |
| Console commands | `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` (cwd `admin-console`) |
| Task source of truth | `TASK-CHECKLIST.md` |
| Evidence location | `brand-store-app/VERIFY-LOG.md` and `docs/task-evidence/` for new work |
| Integration branch | `main`; push directly to `origin main`, no PR unless the owner asks |
| Environments | local only; live DB/Redis proofs use a temporary cluster, never production |
| Design system | `admin-console/src/styles.css` tokens + `src/components/ui` components |
| Owner-only resources | production payment credentials, `TOTP_ENCRYPTION_KEY`, `SUPER_ADMIN_*`, vault paths |

Current production-readiness plan and role matrix: `docs/PRODUCTION-READINESS.md`.

## Frozen graphify locations

Confirmed on 2026-11-12:

- App folder owning the graph: `brand-store-app`
- Graph state: `brand-store-app\.engram\graph.json`
- Obsidian vault: `E:\antigraviti google\SUDAH DEPLOY\vault` (the path registered in `%APPDATA%\obsidian\obsidian.json`)
- Vault notes: `01 Projects\TEMBUS\`
- Project index: `01 Projects\TEMBUS\00 Index TEMBUS.md`
- Generated mirror: `03 Resources\Graphify\brand-store-app\`
- Binary: `engram` (v0.19.1). `graphify` is accepted as a deprecated alias. Set `ENGRAM_QUIET_DEPRECATION=1` to silence the notice.

Do not mirror into any other vault. Treat everything under `03 Resources\Graphify\brand-store-app\` as generated output and never hand-edit it.

## Commands

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
$env:ENGRAM_QUIET_DEPRECATION="1"
graphify update --no-description --no-label
graphify export obsidian --dir "E:\antigraviti google\SUDAH DEPLOY\vault\03 Resources\Graphify\brand-store-app"
```

## Vault note naming

`<TASK-ID> - <Judul Singkat> (YYYY-MM-DD).md` inside `01 Projects\TEMBUS\`. Then append one row to `00 Index TEMBUS.md`:

```markdown
| YYYY-MM-DD | TASK-ID | Judul | Status | [[TASK-ID - Judul Singkat (YYYY-MM-DD)]] |
```

## Evidence gate

```powershell
Get-Item "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app\.engram\graph.json" | Select-Object FullName, Length, LastWriteTime
Get-ChildItem "E:\antigraviti google\SUDAH DEPLOY\vault\01 Projects\TEMBUS" -Filter *.md | Select-Object Name, LastWriteTime
```

## Close-out

Update `TASK-CHECKLIST.md` and `VERIFY-LOG.md` in the same turn as the code change, then run the graph refresh, the vault mirror, and the note. No em dash in any note.

## Working rules (adapted from LANCAR contract)

### Labels and no guessing

- Every non-trivial claim carries a label: `VERIFIED` (observed in this run with source), `INFERRED` (state the chain), `ASSUMED` (say what verifies it), `UNKNOWN` (say what is needed and from whom).
- Read the file before describing it. Never infer behavior from a name. Negative claims need a positive control and two independent methods.
- Numbers (thresholds, limits, prices, timeouts) come from a cited source or are labelled `UNCALIBRATED` and put in configuration.
- Synthetic or seeded data is labelled wherever it appears and never presented as production data.
- Use Indonesian in user-facing copy and notes; no em dash anywhere in written output or vault notes.

### Cross-layer impact

Before implementing, map producers and consumers: database, backend/API, admin console, config/env, observability, security/privacy, docs, tests. A change type is `ADDITIVE`, `BEHAVIORAL`, or `BREAKING`. Every affected surface gets one decision: `MUST_CHANGE` (part of the same task), `SHOULD_CHANGE`, `NO_IMPACT` (with concrete reason and search evidence), `FOLLOW_UP`, or `OWNER_QUESTION`. A task is not complete while a `MUST_CHANGE` surface is unverified.

### Verification and evidence

- Run the project's own commands (`npx tsc --noEmit`, `npm run lint`, `npm test` in `brand-store-app`; `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` in `admin-console`). Record exact command and actual result in `brand-store-app/VERIFY-LOG.md`.
- `AUDIT-REPORT.md` and earlier `COMPLETE` notes are leads, not facts. Re-verify before building on them.
- Do not fabricate test, CI, browser, provider, or migration results. Not run is `NOT_RUN`, partly proven is `PARTIAL`, failed is `FAIL`.
- Evidence for a new task goes to `docs/task-evidence/<TASK-ID>.md` with a Cross-Layer Impact Map table and a Claims table (claim, label, source). Keep `TASK-CHECKLIST.md` in sync in the same turn.
- A UI change needs loading, empty, error, and success states and must be verified with the available browser tooling or reported as a gap.

### Domain and standards

- TEMBUS operates in Indonesian logistics and delivery. Applicable references: UU PDP and UU ITE (existing gap analysis in `brand-store-app/docs/COMPLIANCE-UU-ITE-PDP.md`), OWASP ASVS for auth/payment input handling, WCAG AA for the admin console. Verify current requirements from official sources when web access is available; otherwise label `UNVERIFIED`.
- Money and payment state stay server-authoritative. Credentials are never stored in source, evidence, logs, or screenshots. Payment provider behavior is verified from the provider's own docs before claiming it.
- Compliance questions are raised as `OWNER_QUESTION`, not answered as legal advice.

### Multi-party verification

Flows with more than one actor (customer, branch_admin, admin, super_admin, payment provider) need three levels of proof:

1. One party: per endpoint, wrong-actor, wrong-state, and validation tests.
2. Two parties: state transitions visible to both actors, cancellation matrix, races (double submit, cancel vs accept).
3. Three parties and environment: happy path plus top failure paths end to end, including duplicate or out-of-order callbacks and timeouts.

For money flows assert at the end: entries balance, charge equals sum of parts, refund reverses once, no negative balance, idempotent replay changes nothing, one actor cannot read or act on another actor's data. A scenario not run is `NOT_RUN`.

### Team mode

When more than one agent works in this repo: one LEAD owns shared files (CI baselines, workflows, build files, indexes, graph and vault notes), builders edit only their area, a different agent verifies. Every agent pulls with rebase, runs tests for touched services, pushes to `main`, and reads CI for its SHA. Changes touching money, authorization, personal data, or schema are tagged in the commit and need owner clearance before production. A builder never marks a task `COMPLETE`; a verifier or lead does.

### Owner overrides and context budget

- The owner's explicit instruction overrides the defaults above. Record the override and the reason in the evidence note.
- Keep the active task packet small: read only files needed for the task, do not dump full logs into context, and summarize command output to the lines that prove the claim.
- Do not widen scope silently. If a needed layer is outside the task, report it as `FOLLOW_UP` or `OWNER_QUESTION` and proceed with the proven scope.
