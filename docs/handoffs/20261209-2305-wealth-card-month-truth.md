# Handoff — wealth-card-month-truth — 2026-12-09 23:05

Sub-spec: `openspec/changes/archive/2026-12-09-wealth-card-month-truth/frame.md` · Handoff: `docs/handoffs/20261209-2305-wealth-card-month-truth.md` · Rules: SES-1..5

## Trigger

SES-1: LOW follow-ups fast-track delivered (PR 130 merged).

## Done

- PR 130 squash-merged as `52d85b3` (`Track: fast`):
  - `projected-balance.ts` exports `roundCents`; `wealth-view.ts` imports it (duplicate removed). Registry line updated in `ARCHITECTURE.md`.
  - `wealth-card.tsx`: `selectedMonth` prop comment lists every label it drives.
  - `wealth-card.tsx`: account lines list adds `[@media(hover:none)]:block`, so it is always shown on touch screens; desktop keeps hover/focus.

## Left

1. User data: bank-side November payments are still PENDING in the app (mark them paid on `/schedule`); some charge amounts and one charge currency differ from the statement.
2. Manual checks: PR 128 (confirm an income with an adjusted amount in the budget wizard, row shows the confirmed amount); PR 130 (on a phone, account lines visible and each `<details>` opens on tap).
3. Other files still carry their own cent rounding (`sankey.ts`, `remaining-to-live.ts`, `consolidated.ts`, `month-journey.ts`, `donut.ts`, `due-charges.ts`). Out of scope; candidate for a later fast-track only if it becomes a real drift risk.

## Decisions

- `roundCents` lives in `projected-balance.ts` (already imported by `wealth-view.ts`), not a new module: WF-5 forbids a new module. It becomes public through the `@mbongo/shared` barrel; registered.
- Touch fix uses the `hover:none` media query, not a toggle: no new state, no change on desktop.

## Files touched

- `packages/shared/src/lib/calculation/projected-balance.ts` — modified
- `packages/shared/src/lib/calculation/wealth-view.ts` — modified
- `apps/web/src/components/dashboard/cards/wealth-card.tsx` — modified
- `ARCHITECTURE.md` — registry lines

## Tests

`npm run typecheck`, `npm run lint` pass. `npm run test`: 89 suites, 976 tests pass. `arch-check.sh` pass. No locked test touched.

## Blockers / risks

- None. No CI workflow; merge relied on local checks.

## Next action

No open sub-spec on this change. Pick the next row of `specs/SPEC_MASTER.md` (PM loop), or do the manual checks in Left 2.

## Resume block

```
NEXT SESSION
Role: advisor
Read: AGENTS.md, ARCHITECTURE.md, docs/handoffs/20261209-2305-wealth-card-month-truth.md
Sub-spec: none open (master: specs/SPEC_MASTER.md)
First action: Run the PM loop (.agents-fw/procedures/pm-loop.md): pick the next ready row of specs/SPEC_MASTER.md and kick it off.
Stop: none
```
