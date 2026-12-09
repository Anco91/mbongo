# Handoff — wealth-card-month-truth (tests locked, phase not advanced)

Branch: `feat/wealth-card-month-truth`. Change folder written: `openspec/changes/wealth-card-month-truth/` (proposal, design, tasks, frame, `specs/dashboard/spec.md` delta); `openspec validate` passes (one length warning). Master row 57 added (status draft → set ready).

## Done

- Decisions in `design.md` (overdue = anchored accounts only; D4 split out as a fast-track; no mark-paid UI; fictional fixture, no personal data).
- Stubs + locked tests committed in `fa3ce67`; `locked_at: fa3ce67` set in `frame.md`.
- Red run: 29 failing, 4 passing guards (see frame « Proof of failure »).
- Phase: `framed`. `phase.sh advance … tests-locked` refused: « no red run of the locked tests recorded (TEST-4) ». `phase.sh run-tests` was called from `apps/web` with a relative frame path; it likely did not record. Rerun it from the repo root:
  `.agents-fw/scripts/phase.sh run-tests openspec/changes/wealth-card-month-truth/frame.md -- npm --prefix apps/web exec jest -- __tests__/scenarios/wealth-card-month-truth __tests__/explain-projected-balance`
  then `phase.sh advance … tests-locked`.

## NEXT SESSION

1. Fix the red-run record and advance to `tests-locked`; run `test-lock.sh` on the frame.
2. Dispatch `agents-fw-executor` on `openspec/changes/wealth-card-month-truth/frame.md`.
3. Review (`agents-fw-reviewer`), update `specs/current/dashboard/spec.md` (SPEC-3), PR, merge on green, archive.
4. Then the D4 fast-track: `incomes-step.tsx` shows the confirmed amount of the month (from `computeMonthExpectedIncome` entries), `useConfirmIncome` invalidates `incomeQueries.all()`, `EditableItem` shows `onConfirm` errors and keeps the draft.
5. Tell the user: bank-side November payments are still PENDING in the app (mark them paid on `/schedule`); some charge amounts and one charge currency differ from the statement (data fix by the user).
