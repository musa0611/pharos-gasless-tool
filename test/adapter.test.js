import { test } from "node:test";
import assert from "node:assert/strict";
import { AtlanticClient } from "../src/chain.js";
import { validatePaymentContext, buildSponsoredEnvelope, SPONSORED_TX_TYPE } from "../src/payment-context.js";

function fakeFetch(results) {
  return async (_url, opts) => {
    const { method } = JSON.parse(opts.body);
    return { ok: true, json: async () => ({ jsonrpc: "2.0", id: 1, result: results[method] }) };
  };
}

test("assertAtlantic accepts chainId 688689 and rejects others", async () => {
  const ok = new AtlanticClient({ fetchImpl: fakeFetch({ eth_chainId: "0xa8231" }) });
  assert.equal(await ok.assertAtlantic(), 688689);
  const bad = new AtlanticClient({ fetchImpl: fakeFetch({ eth_chainId: "0x1" }) });
  await assert.rejects(() => bad.assertAtlantic(), /refusing/);
});

test("accountState reports balance and nonce read-only", async () => {
  const c = new AtlanticClient({ fetchImpl: fakeFetch({ eth_getBalance: "0x46facb6df7b000", eth_getTransactionCount: "0x1" }) });
  const s = await c.accountState("0x30627bA903FB8E2932E5a45159ff46534023D3B5");
  assert.equal(s.balancePhrs, 0.019979);
  assert.equal(s.nonce, 1);
});

test("PaymentContext guard refuses to guess the official schema", () => {
  assert.throws(() => validatePaymentContext({}, null), /Step 2/);
  assert.throws(() => validatePaymentContext({}, ["a", "b"]), /Step 2/);
});

test("PaymentContext validates exactly the 8 configured fields, in order", () => {
  const schema = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8"];
  const ctx = Object.fromEntries(schema.map((f, i) => [f, i]));
  assert.deepEqual(validatePaymentContext(ctx, schema), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.throws(() => validatePaymentContext({ ...ctx, extra: 1 }, schema), /unknown/);
  const env = buildSponsoredEnvelope({ sender: "0x1111111111111111111111111111111111111111", target: "0x2222222222222222222222222222222222222222", paymentContext: ctx, schema });
  assert.equal(env.type, SPONSORED_TX_TYPE);
  assert.equal(env.broadcastable, false);
});
