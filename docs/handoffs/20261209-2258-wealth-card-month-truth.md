# Handoff — wealth-card-month-truth — 2026-12-09 22:58

Sub-spec: `openspec/changes/archive/2026-12-09-wealth-card-month-truth/frame.md` · Handoff: `docs/handoffs/20261209-2258-wealth-card-month-truth.md` · Rules: SES-1..5

## Trigger

SES-1: sub-spec delivered (PR 126 merged), change archived.

## Done

- `Spec:` trailer added to the Advisor docs commits (non-interactive rebase, branch not yet pushed).
- `b238d49` reverted the master row on the change branch: `gate.sh` rejects `specs/SPEC_MASTER.md` there; the row moves in the archive commit, as for change D.
- `agents-fw-reviewer` rerun: approve, O1–O5 pass, 3 LOW findings, written to the change `review.md`.
- Phase `review → done` (`3d440c3`); `gate.sh` OK.
- PR 126 squash-merged as `48a7b2f`. The repo has no CI workflow; local gate, tests, typecheck and lint were green.
- Archive: change moved to `openspec/changes/archive/2026-12-09-wealth-card-month-truth/`; master row 57 → `done`, PR 126.

## Left

1. D4 fast-track: `incomes-step.tsx` shows the confirmed amount of the month (from `computeMonthExpectedIncome` entries), `useConfirmIncome` invalidates `incomeQueries.all()`, `EditableItem` shows `onConfirm` errors and keeps the draft.
2. LOW follow-ups from the review: share `roundCents` (`wealth-view.ts:90` duplicates `projected-balance.ts`); stale `selectedMonth` prop comment in `wealth-card.tsx:34`; account list in the wealth card is hover-only, so `<details>` lines are hard to reach on touch.
3. User data: bank-side November payments are still PENDING in the app (mark them paid on `/schedule`); some charge amounts and one charge currency differ from the statement.

## Decisions

- `specs/SPEC_MASTER.md` is edited only in the archive commit, never on the change branch (gate Frame check). Written here.
- `phase.sh advance … done` needs `review.md` with `Verdict: approve` and one `On: pass` line per obligation; a verdict quoted only in a handoff is not enough.

## Files touched

- `openspec/changes/wealth-card-month-truth/review.md` — created (now under the archive folder)
- `openspec/changes/wealth-card-month-truth/` — moved to `openspec/changes/archive/2026-12-09-wealth-card-month-truth/`
- `specs/SPEC_MASTER.md` — modified (row 57)
- `docs/phases/wealth-card-month-truth.jsonl` — modified (done)

## Tests

Ledger: tests green at 336cafac480e

Reviewer reran the locked suites: 33/33 pass; `test-lock.sh`, `arch-check`, typecheck pass; lint 0 errors.

## Blockers / risks

- None.

## Next action

Start the D4 fast-track on the income step (Left 1).

## Resume block

```
NEXT SESSION
Role: advisor
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261209-2258-wealth-card-month-truth.md
Sub-spec: openspec/changes/archive/2026-12-09-wealth-card-month-truth/frame.md (master: specs/SPEC_MASTER.md)
First action: Start the D4 fast-track on the income step: show the month's confirmed income, invalidate incomeQueries.all() on confirm, surface onConfirm errors in EditableItem.
Stop: none
```
