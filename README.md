# Pharos gasless sponsorship tool (work in progress)

Reusable sponsorship policy layer for the Build Gasless on Pharos
Developer Challenge (7–17 December 2026). Prepared 8 December 2026;
address pack received 9 December 2026, Step 2 sponsorship pending
(see update at the bottom).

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
  Run: `npm test` (14/14 passing, re-verified 13 December 2026)
- `.env.example` — variable names only; `.env` is gitignored.

## What is intentionally not built yet

The sponsor broadcast adapter. Assigned accounts, RPC/explorer, and
the type-0x53 envelope shape are known (see 2026-12-09 update), but
the official PaymentContext schema and sponsorship instructions come
with the Step 2 email — guessing them now risks building against the
wrong interface. When Step 2 arrives:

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

## Update 2026-12-17 — Step 2 live, on-chain proof complete

Track: **Preflight Guard / Monitor (SDK or CLI)**. This repo is the
reusable deliverable: a sponsorship policy + preflight layer
(allowlists, per-tx gas cap, daily quota, replay guard, validity
window, read-only Atlantic chain checks, type-0x53 envelope guard)
that decides *before signing* whether a sponsored call should be
sent, so quota is never burned on calls the sponsor will decline or
that will revert after approval.

Step 2 proof was produced on Atlantic Testnet (chainId 688689)
against the official `ChallengeSponsor`
`0xfa219F1493D5ee63cEbC266327E40F0A299D431B` and `ReferenceApp`
`0x8C8bd92385A2945b1C9Dc3e6E33b4b24E09c0983` with the cohort_10
A/B/C wallets, using the official starter kit v0.20.0 katas.
Full table with explorer links: `SUBMISSION_PROOF.md`; raw evidence
JSON in `evidence/`.

- **Control (Account B, clean):** sponsored `run(1)` succeeded,
  gas paid by payer — tx
  `0x7597fc61f20cd2a98bc8e3fe6af70c2341012f4c75fad4e1b3e128f6a33fe60a`.
- **Boundary 1 — identity/call isolation (on-chain):** zero-quota
  Account C spoof attempt declined
  (`0x8870e28c31ac49443f485ed78b0f92ddf7753a4068b2c1217198438ce67fc00a`)
  and Account A tamper attempt declined
  (`0x7ce1690eeb0faa9f4e106bad64d108541ee859983105b8340738c980d9d99714`);
  sender paid the declined gas, budgets intact. Kata verdict:
  `allPassed: true`.
- **Boundary 2 — revert still burns quota (on-chain):** Account A's
  approved `run(0)` reverted but quota was spent and payer charged
  (`0x835cd5bdfbb3326a75bea216a5ae66c3468c3a73c41d8c908ace745516a33319`),
  while a direct self-paid call
  (`0x091e894cbd7b334d6688aeaa44727f01548a3eee6ad6012754b969e3d1be6448`)
  left the sponsor budget untouched and B's budget stayed
  independent of A. Kata verdict: `allPassed: true`.

Why this matters for the guard: a decline costs the sender gas and
an approved revert costs quota, so the preflight decision (policy
evaluate → reserve only when broadcast is justified) is exactly
where both losses are prevented. Tests: `npm test` — 14/14 passing.
No private keys or `.env` in this repo (secret scan passed).
