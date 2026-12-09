# Handoff — wealth-card-month-truth — 2026-12-09 22:54

Sub-spec: `openspec/changes/wealth-card-month-truth/frame.md` · Handoff: `docs/handoffs/20261209-2254-wealth-card-month-truth.md` · Rules: SES-1..5

## Trigger

SES-2: tool-call limit (40) reached, signalled by the hook.

## Done

- Red run recorded; phase `framed → tests-locked → executing → review`.
- `336cafa` feat(dashboard): explain wealth card month truth (Executor). Locked tests 33/33; `npm run test` 976 pass; typecheck, lint (0 errors), `test-lock.sh`, `arch-check.sh` pass.
- `f9a37b4` docs(dashboard): SPEC-3 — `specs/current/dashboard/spec.md` updated from the delta (« Patrimoine net des charges dues » removed; four requirements added). Phase ledger committed.
- `agents-fw-reviewer` was dispatched on the change; its verdict did not arrive before this handoff. Rerun the review.

## Left

1. Rerun `agents-fw-reviewer` on the frame (diff `36a4e97..HEAD`). Fix findings through the Executor if any.
2. `phase.sh finish` / `gate.sh`, push, PR, merge on green, archive the change (master row 57 → done, still `draft` in `specs/SPEC_MASTER.md`).
3. D4 fast-track: `incomes-step.tsx` shows the confirmed amount of the month (from `computeMonthExpectedIncome` entries), `useConfirmIncome` invalidates `incomeQueries.all()`, `EditableItem` shows `onConfirm` errors and keeps the draft.
4. Tell the user: bank-side November payments are still PENDING in the app (mark them paid on `/schedule`); some charge amounts and one charge currency differ from the statement (data fix by the user).

## Decisions

- `phase.sh run-tests` must run from the repo root with `-- bash -c 'cd apps/web && npx jest …'`. Running jest with the root cwd breaks the Babel transform; running `phase.sh` from `apps/web` writes a stray ledger under `apps/web/docs/`.
- The stray `apps/web/docs/phases/wealth-card-month-truth.jsonl` (one red-run line from the previous session) blocked `advance review`. It was moved out of the repo, not deleted (scratchpad copy).

## Files touched

- `packages/shared/src/lib/calculation/projected-balance.ts` — modified
- `packages/shared/src/lib/calculation/wealth-view.ts` — modified
- `apps/web/src/components/dashboard/use-dashboard-data.ts` — modified
- `apps/web/src/components/dashboard/dashboard-content.tsx` — modified
- `apps/web/src/components/dashboard/cards/wealth-card.tsx` — modified
- `ARCHITECTURE.md` — modified
- `specs/current/dashboard/spec.md` — modified
- `docs/phases/wealth-card-month-truth.jsonl` — created

## Tests

Ledger: tests green at 336cafac480e

`phase.sh run-tests … -- bash -c 'cd apps/web && npx jest __tests__/scenarios/wealth-card-month-truth __tests__/explain-projected-balance'` → 33 passed. `test-lock.sh` passes.

## Blockers / risks

- None. The review verdict is still missing.

## Next action

Dispatch `agents-fw-reviewer` on `openspec/changes/wealth-card-month-truth/frame.md` (diff `36a4e97..HEAD`).

## Resume block

```
NEXT SESSION
Role: advisor
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261209-2254-wealth-card-month-truth.md
Sub-spec: openspec/changes/wealth-card-month-truth/frame.md (master: specs/SPEC_MASTER.md)
First action: Dispatch agents-fw-reviewer on the frame (diff 36a4e97..HEAD), then finish, PR, merge on green, archive.
Stop: none
```
