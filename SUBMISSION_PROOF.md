# Submission proof — Build Gasless on Pharos (DRAFT, awaiting Step 2)

Status 2026-12-09: address pack cohort_10 received; sponsorship not
ready yet. No sponsored transaction has been sent and the assigned
wallets have not been used, per the organizer's email. This file is
completed with on-chain evidence after the Step 2 email arrives.

## Network (verified read-only 2026-12-09)

- Pharos Atlantic Testnet, chain ID 688689 (`eth_chainId` = 0xa8231)
- RPC: https://atlantic.dplabs-internal.com
- Explorer: https://atlantic.pharosscan.xyz
- Gas token: PHRS

## Assigned accounts (public addresses only)

| Account | Address | Balance 2026-12-09 | Nonce |
| --- | --- | --- | --- |
| A | 0xb65F98616c4801CDf24026Abaa109eD6Bea5E5d8 | 0.019979 PHRS | 1 |
| B | 0x30627bA903FB8E2932E5a45159ff46534023D3B5 | 0.019979 PHRS | 1 |
| C | 0x81B384eC708D0557d74A6966Cfc62c8191f7F076 | 0.019979 PHRS | 1 |

Private keys are never committed to this repository.

## Evidence to fill after Step 2

- [ ] Account B control transaction hash + explorer link
- [ ] Sponsored (type 0x53) transaction hash + explorer link, with
      Account B balance before/after showing gas paid by sponsor
- [ ] Boundary 1 proof (e.g. quota exceeded rejection)
- [ ] Boundary 2 proof (e.g. non-allowlisted target/method rejection)
- [ ] Application-revert vs rejected-tx fee attribution notes
- [ ] Final commit hash matching the code that produced the evidence
