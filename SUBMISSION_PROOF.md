# Submission Boundary & Fee Attribution Proof

- **Environment**: Pharos Atlantic Testnet (Chain ID `688689`)
- **Secret Scan**: Passed configured-key and assignment checks
- **Attribution Method**: Per-transaction `0x53` envelope, `receipt.gasUsed * effectiveGasPrice`, sender balance delta, and decoded Payer policy logs (independent of shared Vault balance noise).

## Confirmed On-Chain Transactions

| Step / Boundary | Type | Receipt Status | Sender | Actual Gas Fee | Fee Bearer | Explorer Link |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `01-identity-and-call-isolation/cSpoofAttempt` | `0x53` | REVERTED (0x0) | `0x81B384eC...` | `0.00002912 PROS` | Sender (0x81B384eC708D0557d74A6966Cfc62c8191f7F076) | [0x8870e28c31...](https://atlantic.pharosscan.xyz/tx/0x8870e28c31ac49443f485ed78b0f92ddf7753a4068b2c1217198438ce67fc00a) |
| `01-identity-and-call-isolation/aTamperAttempt` | `0x53` | REVERTED (0x0) | `0xb65F9861...` | `0.000027399 PROS` | Sender (0xb65F98616c4801CDf24026Abaa109eD6Bea5E5d8) | [0x7ce1690eeb...](https://atlantic.pharosscan.xyz/tx/0x7ce1690eeb0faa9f4e106bad64d108541ee859983105b8340738c980d9d99714) |
| `01-identity-and-call-isolation/bControlAttempt` | `0x53` | SUCCESS (0x1) | `0x30627bA9...` | `0.000034266 PROS` | Payer (0xfa219F1493D5ee63cEbC266327E40F0A299D431B) via SponsorRegistry | [0x7597fc61f2...](https://atlantic.pharosscan.xyz/tx/0x7597fc61f20cd2a98bc8e3fe6af70c2341012f4c75fad4e1b3e128f6a33fe60a) |
| `02-revert-and-ledger-forensics/aRevertStep` | `0x53` | REVERTED (0x0) | `0xb65F9861...` | `0.000034233 PROS` | Payer (0xfa219F1493D5ee63cEbC266327E40F0A299D431B) via SponsorRegistry | [0x835cd5bdfb...](https://atlantic.pharosscan.xyz/tx/0x835cd5bdfbb3326a75bea216a5ae66c3468c3a73c41d8c908ace745516a33319) |
| `02-revert-and-ledger-forensics/aDirectWillPayStep` | `0x2` | SUCCESS (0x1) | `0xb65F9861...` | `0.00002995 PROS` | Sender (0xb65F98616c4801CDf24026Abaa109eD6Bea5E5d8) | [0x091e894cbd...](https://atlantic.pharosscan.xyz/tx/0x091e894cbd7b334d6688aeaa44727f01548a3eee6ad6012754b969e3d1be6448) |

## Reproduction Commands

```bash
cp .env.example .env   # Reviewer populates held-back A / B / C test keys
npm ci
./lab preflight
npm run challenge:01 -- --broadcast
npm run challenge:02 -- --broadcast
```
