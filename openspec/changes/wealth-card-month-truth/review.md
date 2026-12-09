# Review — wealth-card-month-truth

Reviewer: `agents-fw-reviewer`, diff `36a4e97..HEAD`.

Verdict: approve
O1: pass — `explainProjectedBalance` shares `projectionPaths` with `computeProjectedBalance`; `end` uses the same start and deltas; null for non-ACTIVE or unknown account; locked suites 33/33.
O2: pass — `classifyTransaction`: income, then SOURCE/TARGET, then payment `transactionId`, then other; card settlements to `card`; every key present via `emptyFlows`, each cent-rounded.
O3: pass — `windowFlows` feeds the summed per-category deltas to `computeProjectedBalance`; only D5 changes a balance; existing tests green.
O4: pass — `computeWealthView` fills `summary` and `explanations` for past/current months; future month keeps `summary: null`, `explanations: {}`; `computeOverdue` filters and sorts as specified.
O5: pass — checked by reading `wealth-card.tsx` (no app run): « Reste à vivre fin <mois> », « dont épargne », overdue banner only when `count > 0` with `/schedule` link, `<details>` account lines; old props, « today » `<dl>` and `pendingUntil` query removed.

Checks: test-lock, `gate.sh`, `arch-check`, typecheck pass; lint 0 errors (3 warnings in the locked test file).

## Findings

- LOW — `packages/shared/src/lib/calculation/wealth-view.ts:90`: local `roundCents` duplicates the one in `projected-balance.ts`.
- LOW — `apps/web/src/components/dashboard/cards/wealth-card.tsx:34`: `selectedMonth` prop comment is stale.
- LOW — `wealth-card.tsx` account list stays hidden until hover/focus; `<details>` lines hard to reach on touch (pre-existing). Follow-up.
