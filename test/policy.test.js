import { test } from "node:test";
import assert from "node:assert/strict";
import { SponsorshipPolicy } from "../src/policy.js";

const ACCOUNT = "0x1111111111111111111111111111111111111111";
const TARGET = "0x2222222222222222222222222222222222222222";
const NOW = Math.floor(Date.parse("2026-12-10T00:00:00Z") / 1000);

function makePolicy(overrides = {}) {
  return new SponsorshipPolicy({
    allowedAccounts: [ACCOUNT],
    allowedTargets: [TARGET],
    allowedMethods: ["0xa9059cbb"],
    maxGasPerTx: 200_000n,
    dailyQuotaPerAccount: 2,
    ...overrides,
  });
}

const ok = { account: ACCOUNT, target: TARGET, method: "0xa9059cbb", gasLimit: 100_000n, nonce: 1 };

test("allows an allowlisted request within caps", () => {
  assert.equal(makePolicy().evaluate(ok, NOW).allowed, true);
});

test("rejects non-allowlisted account, target, and method", () => {
  const p = makePolicy();
  assert.match(p.evaluate({ ...ok, account: TARGET }, NOW).reason, /account/);
  assert.match(p.evaluate({ ...ok, target: ACCOUNT }, NOW).reason, /target/);
  assert.match(p.evaluate({ ...ok, method: "0xdeadbeef" }, NOW).reason, /method/);
});

test("rejects gas above the per-transaction cap", () => {
  assert.match(makePolicy().evaluate({ ...ok, gasLimit: 200_001n }, NOW).reason, /cap/);
});

test("quota is consumed only on reserve and resets next UTC day", () => {
  const p = makePolicy();
  assert.equal(p.evaluate(ok, NOW).allowed, true);
  assert.equal(p.remainingQuota(ACCOUNT, NOW), 2);
  assert.equal(p.reserve(ok, NOW).remainingQuota, 1);
  assert.equal(p.reserve({ ...ok, nonce: 2 }, NOW).remainingQuota, 0);
  assert.match(p.reserve({ ...ok, nonce: 3 }, NOW).reason, /quota/);
  assert.equal(p.remainingQuota(ACCOUNT, NOW + 86_400), 2);
});

test("rejects a replayed nonce", () => {
  const p = makePolicy();
  p.reserve(ok, NOW);
  assert.match(p.evaluate(ok, NOW).reason, /replay/);
});

test("rejects outside the sponsorship window", () => {
  const p = makePolicy({ validFrom: NOW + 60, validUntil: NOW + 3600 });
  assert.match(p.evaluate(ok, NOW).reason, /not started/);
  assert.match(p.evaluate(ok, NOW + 7200).reason, /expired/);
});
