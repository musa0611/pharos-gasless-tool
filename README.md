# Pharos gasless sponsorship tool (work in progress)

Reusable sponsorship policy layer for the Build Gasless on Pharos
Developer Challenge (7–17 December 2026). Prepared 8 December 2026,
before the assigned address pack arrives.

## What exists now

- `src/policy.js` — SDK-agnostic policy layer: account/target/method
  allowlists, per-transaction gas cap, daily quota per account, replay
  (nonce) guard, and sponsorship validity window. Quota is consumed
  only on `reserve()`, i.e. when the adapter is about to broadcast.
- `src/sponsor.js` — transport-agnostic orchestration: policy reserve
  → injected `broadcast(request)` → evidence record (timestamp,
  outcome, tx hash, explorer link). Rejections never reach broadcast
  and consume no quota; a failed broadcast keeps the quota unit
  consumed and is recorded.
- `test/policy.test.js`, `test/sponsor.test.js` — node:test suites
  covering allow/reject paths, quota consumption and daily reset,
  replay, window expiry, broadcast success/failure, and evidence.
  Run: `node --test` (10/10 passing as of 9 December 2026)
- `.env.example` — variable names only; `.env` is gitignored.

## What is intentionally not built yet

The sponsor adapter. The official mechanism (native Pharos sponsorship
vs ERC-4337 paymaster), assigned Account B, track, RPC/explorer, and
evidence format must come from the address pack / official brief —
guessing an API now risks building against the wrong interface.
When it arrives:

1. Implement `broadcast(request) -> { txHash }` with the official
   mechanism and pass it to `SponsorService` (evaluate → reserve →
   broadcast → evidence is already wired and tested).
2. Configure allowlists with the assigned Account B and the brief's
   target/method; set caps from the brief.
3. Produce evidence: one sponsored tx from Account B (hash + explorer
   link), plus one quota/allowlist rejection (on-chain hash if the
   rejection is on-chain, otherwise timestamped error output).
4. Audit the repo (no `.env`, private keys, seed phrases, API keys),
   push public, record repo URL + commit hash for the submission form.

Testnet only. No mainnet transactions, deposits, or payments.

## Update 2026-12-09 — address pack received, sponsorship pending

- Assigned A/B/C wallets (cohort_10) received by email; each holds
  0.019979 PHRS with nonce 1 on Atlantic (verified read-only).
  Organizer instruction: save attached wallets for Step 2; warmup
  with your own Atlantic wallet; sponsorship email to follow.
- `src/chain.js` — read-only Atlantic RPC client (chainId guard
  688689, balance/nonce, receipt). `src/cli.js` — `chain-info`,
  `check-address`, `receipt` commands.
- `src/payment-context.js` — type-0x53 envelope shape guard. It
  refuses to build a broadcastable envelope until the official
  8-field PaymentContext schema is configured from Step 2.
- `SUBMISSION_PROOF.md` — evidence draft with public addresses;
  control/sponsored/boundary tx hashes are filled after Step 2.
- Tests: `node --test` — 14/14 passing.
