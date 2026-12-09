// Sponsorship policy layer for the Pharos Developer Challenge tool.
// Deliberately SDK-agnostic: the official Pharos sponsor mechanism
// (native vs ERC-4337 paymaster) is only confirmed when the address
// pack / brief arrives, so this module decides *whether* a request may
// be sponsored and leaves *how* to a separate adapter.

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

function normAddress(value, field) {
  if (typeof value !== "string" || !ADDRESS_RE.test(value)) {
    throw new TypeError(`${field} must be a 0x-prefixed 20-byte address`);
  }
  return value.toLowerCase();
}

function toBigInt(value, field) {
  try {
    const v = BigInt(value);
    if (v < 0n) throw new RangeError("negative");
    return v;
  } catch {
    throw new TypeError(`${field} must be a non-negative integer`);
  }
}

export class SponsorshipPolicy {
  /**
   * @param {object} config
   * @param {string[]} config.allowedAccounts  sender addresses that may be sponsored
   * @param {string[]} config.allowedTargets   contract addresses that may be called
   * @param {string[]} config.allowedMethods   4-byte selectors, e.g. "0xa9059cbb"
   * @param {bigint|string|number} config.maxGasPerTx  per-transaction gas cap
   * @param {number} config.dailyQuotaPerAccount  sponsored txs per account per UTC day
   * @param {number} [config.validFrom]  unix seconds; sponsorship inactive before
   * @param {number} [config.validUntil] unix seconds; sponsorship inactive after
   */
  constructor(config) {
    this.allowedAccounts = new Set(config.allowedAccounts.map((a) => normAddress(a, "allowedAccounts")));
    this.allowedTargets = new Set(config.allowedTargets.map((a) => normAddress(a, "allowedTargets")));
    this.allowedMethods = new Set(
      config.allowedMethods.map((m) => {
        if (!/^0x[0-9a-fA-F]{8}$/.test(m)) throw new TypeError(`invalid method selector: ${m}`);
        return m.toLowerCase();
      }),
    );
    this.maxGasPerTx = toBigInt(config.maxGasPerTx, "maxGasPerTx");
    if (!Number.isInteger(config.dailyQuotaPerAccount) || config.dailyQuotaPerAccount < 1) {
      throw new TypeError("dailyQuotaPerAccount must be a positive integer");
    }
    this.dailyQuotaPerAccount = config.dailyQuotaPerAccount;
    this.validFrom = config.validFrom ?? null;
    this.validUntil = config.validUntil ?? null;
    this.usage = new Map(); // `${account}|${utcDay}` -> count
    this.seenNonces = new Set(); // `${account}|${nonce}` replay guard
  }

  #dayKey(account, nowSeconds) {
    const day = new Date(nowSeconds * 1000).toISOString().slice(0, 10);
    return `${account}|${day}`;
  }

  remainingQuota(account, nowSeconds = Math.floor(Date.now() / 1000)) {
    const acct = normAddress(account, "account");
    const used = this.usage.get(this.#dayKey(acct, nowSeconds)) ?? 0;
    return Math.max(0, this.dailyQuotaPerAccount - used);
  }

  /**
   * Evaluate a sponsorship request without consuming quota.
   * Returns { allowed: true } or { allowed: false, reason }.
   */
  evaluate(request, nowSeconds = Math.floor(Date.now() / 1000)) {
    const account = normAddress(request.account, "account");
    const target = normAddress(request.target, "target");
    const method = String(request.method ?? "").toLowerCase();
    const gasLimit = toBigInt(request.gasLimit, "gasLimit");

    if (this.validFrom !== null && nowSeconds < this.validFrom) {
      return { allowed: false, reason: "sponsorship window has not started" };
    }
    if (this.validUntil !== null && nowSeconds > this.validUntil) {
      return { allowed: false, reason: "sponsorship window has expired" };
    }
    if (!this.allowedAccounts.has(account)) {
      return { allowed: false, reason: "account is not on the allowlist" };
    }
    if (!this.allowedTargets.has(target)) {
      return { allowed: false, reason: "target is not on the allowlist" };
    }
    if (!this.allowedMethods.has(method)) {
      return { allowed: false, reason: "method is not on the allowlist" };
    }
    if (gasLimit > this.maxGasPerTx) {
      return { allowed: false, reason: `gasLimit ${gasLimit} exceeds per-transaction cap ${this.maxGasPerTx}` };
    }
    if (request.nonce !== undefined && this.seenNonces.has(`${account}|${request.nonce}`)) {
      return { allowed: false, reason: "nonce already sponsored (replay)" };
    }
    if (this.remainingQuota(account, nowSeconds) < 1) {
      return { allowed: false, reason: "daily sponsorship quota exhausted" };
    }
    return { allowed: true };
  }

  /**
   * Evaluate and, if allowed, consume one unit of quota and record the
   * nonce. Call this only when the adapter is about to broadcast, so a
   * rejected or abandoned request never burns quota.
   */
  reserve(request, nowSeconds = Math.floor(Date.now() / 1000)) {
    const verdict = this.evaluate(request, nowSeconds);
    if (!verdict.allowed) return verdict;
    const account = normAddress(request.account, "account");
    const key = this.#dayKey(account, nowSeconds);
    this.usage.set(key, (this.usage.get(key) ?? 0) + 1);
    if (request.nonce !== undefined) this.seenNonces.add(`${account}|${request.nonce}`);
    return { allowed: true, remainingQuota: this.remainingQuota(account, nowSeconds) };
  }
}
