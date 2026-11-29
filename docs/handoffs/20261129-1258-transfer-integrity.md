# Handoff — transfer-integrity — 2026-11-29 12:58

Sub-spec: `openspec/changes/transfer-integrity/frame.md` · Handoff: `docs/handoffs/20261129-1258-transfer-integrity.md` · Rules: SES-1..5

## Trigger

Sub-spec delivered (SES-1): change B merged as PR #120. Changes A (#119) and the audit (#118) merged earlier.

## Done

- Change B (T1, T4, T5, T6) implemented, reviewed, merged (squash d58747e). Row 54 of the master is `done`.

## Left

- Change C (accounts: A1, A2, A3), then D (month preparation), then E (form error states). See `docs/audits/20261129-functional-audit.md`.
- Optional follow-ups from review: read the closed-target account inside the phase 2 `$transaction` (tiny race window); latent risk if zod is upgraded to 4 (`.partial()` + `.default(null)` on `transferId`/`transferRole` would make every leg edit 422).

## Decisions

- T4: closing an ESTIMATED transfer is refused (409), not reopened; an abandoned send cannot be archived until delete/edit of transfers exists. Reversible in `checkTransferClose`. Written in the change `design.md`.
- T6: negative fees kept (favourable rate); « Clore » confirmation and silent phase 2 form go to change E.
- T1: only accounts and transactions invalidated; the `['dashboard']` key is dead (audit B6, change D).

## Files touched

- Change folder `openspec/changes/transfer-integrity/` — created; production code in `packages/shared/src/domain/transfer-*.ts`, `transfer.service.ts`, `transaction.service.ts`, `use-transfers.ts`, `transfers-content.tsx` — modified.

## Tests

`npm run test` 82 suites, 860 tests pass; typecheck and lint clean; `test-lock.sh` passes. No CI configured on the repository.

## Blockers / risks

- `openspec` CLI unavailable offline: `openspec validate` was not run, files checked by hand. The change folder is not archived yet (`openspec-archive-change`).

## Next action

Propose change C (`openspec/changes/<id>/`, `frame.md`, red tests first) from audit items A1, A2, A3.

## Resume block

```
NEXT SESSION
Role: advisor
Read: AGENTS.md, ARCHITECTURE.md, docs/audits/20261129-functional-audit.md, docs/handoffs/20261129-1258-transfer-integrity.md
Sub-spec: none yet, to create as openspec/changes/<id>/ for change C (A1, A2, A3; master: specs/SPEC_MASTER.md, next row 55)
First action: read the account routes and services, then run the openspec propose step for change C with frame.md and red tests first.
Stop: none
```
