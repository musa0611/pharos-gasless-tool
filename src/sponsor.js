// Transport-agnostic sponsor orchestration for the Pharos tool.
//
// The official sponsorship mechanism (native Pharos vs ERC-4337
// paymaster) is only confirmed when the address pack / brief arrives,
// so this module takes the actual broadcast step as an injected
// function. Wiring the real mechanism later means supplying one
// `broadcast(request) -> { txHash }` implementation; policy checks,
// quota consumption, and evidence records stay as tested here.

const TX_HASH_RE = /^0x[0-9a-fA-F]{64}$/;

export class SponsorService {
  /**
   * @param {object} deps
   * @param {import("./policy.js").SponsorshipPolicy} deps.policy
   * @param {(request: object) => Promise<{txHash: string}>} deps.broadcast
   *   Performs the sponsored broadcast via the official mechanism.
   * @param {string} [deps.explorerBaseUrl] e.g. "https://atlantic.pharosscan.xyz"
   *   (verify against the official brief before use)
   * @param {() => number} [deps.nowSeconds] clock injection for tests
   */
  constructor({ policy, broadcast, explorerBaseUrl = null, nowSeconds = null }) {
    if (!policy || typeof policy.reserve !== "function") {
      throw new TypeError("policy with reserve() is required");
    }
    if (typeof broadcast !== "function") {
      throw new TypeError("broadcast function is required");
    }
    this.policy = policy;
    this.broadcast = broadcast;
    this.explorerBaseUrl = explorerBaseUrl ? String(explorerBaseUrl).replace(/\/+$/, "") : null;
    this.nowSeconds = nowSeconds ?? (() => Math.floor(Date.now() / 1000));
  }

  #evidence(request, now, extra) {
    return {
      timestamp: new Date(now * 1000).toISOString(),
      account: request.account,
      target: request.target,
      method: request.method,
      gasLimit: String(request.gasLimit),
      nonce: request.nonce ?? null,
      ...extra,
    };
  }

  /**
   * Sponsor one request: policy reserve (consumes quota + records the
   * nonce) -> broadcast -> evidence record. A policy rejection never
   * reaches broadcast and never consumes quota. If broadcast itself
   * fails after reserving, the quota unit stays consumed (conservative
   * quota protection) and the failure is recorded as evidence.
   */
  async sponsor(request) {
    const now = this.nowSeconds();
    const verdict = this.policy.reserve(request, now);
    if (!verdict.allowed) {
      return {
        status: "rejected",
        reason: verdict.reason,
        evidence: this.#evidence(request, now, { outcome: "rejected", reason: verdict.reason }),
      };
    }
    try {
      const result = await this.broadcast(request);
      const txHash = result?.txHash;
      if (typeof txHash !== "string" || !TX_HASH_RE.test(txHash)) {
        throw new Error("broadcast did not return a valid tx hash");
      }
      const explorerUrl = this.explorerBaseUrl ? `${this.explorerBaseUrl}/tx/${txHash}` : null;
      return {
        status: "broadcast",
        txHash,
        explorerUrl,
        remainingQuota: verdict.remainingQuota,
        evidence: this.#evidence(request, now, { outcome: "broadcast", txHash, explorerUrl }),
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      return {
        status: "broadcast_failed",
        reason,
        remainingQuota: verdict.remainingQuota,
        evidence: this.#evidence(request, now, { outcome: "broadcast_failed", reason }),
      };
    }
  }
}
