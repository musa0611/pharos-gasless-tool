// Guard for the native sponsored-transaction envelope.
//
// The official brief states sponsored transactions are type 0x53 and
// use an 8-field PaymentContext interface, but the exact field names,
// order, sponsor contract, and signing flow are delivered in the
// Step 2 sponsorship email. This module therefore validates shape
// only and refuses to build a broadcastable envelope until the
// official schema is supplied via config — guessing field order here
// would produce invalid or misattributed transactions.

export const SPONSORED_TX_TYPE = 0x53;
export const PAYMENT_CONTEXT_FIELD_COUNT = 8;

export function validatePaymentContext(context, schema) {
  if (!Array.isArray(schema) || schema.length !== PAYMENT_CONTEXT_FIELD_COUNT) {
    throw new Error(
      "official 8-field PaymentContext schema not configured yet; waiting for Pharos Step 2 sponsorship instructions",
    );
  }
  if (context === null || typeof context !== "object" || Array.isArray(context)) {
    throw new TypeError("PaymentContext must be an object keyed by the official field names");
  }
  const missing = schema.filter((f) => !(f in context));
  const extra = Object.keys(context).filter((k) => !schema.includes(k));
  if (missing.length) throw new TypeError(`PaymentContext missing fields: ${missing.join(", ")}`);
  if (extra.length) throw new TypeError(`PaymentContext has unknown fields: ${extra.join(", ")}`);
  // Preserve official field order for later RLP/ABI encoding.
  return schema.map((f) => context[f]);
}

export function buildSponsoredEnvelope({ sender, target, valueWei = 0n, data = "0x", paymentContext, schema }) {
  const orderedContext = validatePaymentContext(paymentContext, schema);
  return {
    type: SPONSORED_TX_TYPE,
    chainId: 688689,
    sender,
    target,
    valueWei: BigInt(valueWei).toString(),
    data,
    paymentContext: orderedContext,
    broadcastable: false,
    note: "Envelope shape only. Signing/broadcast adapter is wired after Step 2 confirms schema, sponsor contract, and fee attribution.",
  };
}
