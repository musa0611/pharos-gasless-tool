import { test } from "node:test";
import assert from "node:assert/strict";
import { SponsorshipPolicy } from "../src/policy.js";
import { SponsorService } from "../src/sponsor.js";

const ACCOUNT = "0x1111111111111111111111111111111111111111";
const TARGET = "0x2222222222222222222222222222222222222222";
const TX = "0x" + "ab".repeat(32);
const NOW = Math.floor(Date.parse("2026-12-10T00:00:00Z") / 1000);

function makeService(broadcast, overrides = {}) {
  const policy = new SponsorshipPolicy({
    allowedAccounts: [ACCOUNT],
    allowedTargets: [TARGET],
    allowedMethods: ["0xa9059cbb"],
    maxGasPerTx: 200_000n,
    dailyQuotaPerAccount: 2,
  });
  return new SponsorService({
    policy,
    broadcast,
    explorerBaseUrl: "https://explorer.example/",
    nowSeconds: () => NOW,
    ...overrides,
  });
}

const ok = { account: ACCOUNT, target: TARGET, method: "0xa9059cbb", gasLimit: 100_000n, nonce: 1 };

test("broadcasts an allowed request and records evidence with explorer link", async () => {
  let calls = 0;
  const svc = makeService(async () => { calls += 1; return { txHash: TX }; });
  const res = await svc.sponsor(ok);
  assert.equal(calls, 1);
  assert.equal(res.status, "broadcast");
  assert.equal(res.txHash, TX);
  assert.equal(res.explorerUrl, `https://explorer.example/tx/${TX}`);
  assert.equal(res.remainingQuota, 1);
  assert.equal(res.evidence.outcome, "broadcast");
  assert.equal(res.evidence.timestamp, "2026-12-10T00:00:00.000Z");
});

test("policy rejection never reaches broadcast and consumes no quota", async () => {
  let calls = 0;
  const svc = makeService(async () => { calls += 1; return { txHash: TX }; });
  const res = await svc.sponsor({ ...ok, method: "0xdeadbeef" });
  assert.equal(calls, 0);
  assert.equal(res.status, "rejected");
  assert.match(res.reason, /method/);
  assert.equal(res.evidence.outcome, "rejected");
  // Quota untouched: the same nonce is still usable afterwards.
  const after = await svc.sponsor(ok);
  assert.equal(after.status, "broadcast");
  assert.equal(after.remainingQuota, 1);
});

test("broadcast failure is recorded and quota stays consumed", async () => {
  const svc = makeService(async () => { throw new Error("rpc timeout"); });
  const res = await svc.sponsor(ok);
  assert.equal(res.status, "broadcast_failed");
  assert.match(res.reason, /rpc timeout/);
  assert.equal(res.remainingQuota, 1);
  assert.equal(res.evidence.outcome, "broadcast_failed");
});

test("invalid tx hash from broadcast is treated as failure", async () => {
  const svc = makeService(async () => ({ txHash: "0x1234" }));
  const res = await svc.sponsor(ok);
  assert.equal(res.status, "broadcast_failed");
  assert.match(res.reason, /valid tx hash/);
});
