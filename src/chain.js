// Read-only Pharos Atlantic Testnet JSON-RPC client.
// Verified 2026-12-09: eth_chainId at the public RPC returns 0xa8231
// (688689), matching the official challenge brief. No signing, no
// broadcast: sponsored type-0x53 submission waits for the Step 2
// sponsorship instructions from Pharos.

export const ATLANTIC = {
  chainId: 688689,
  rpcUrl: "https://atlantic.dplabs-internal.com",
  explorerUrl: "https://atlantic.pharosscan.xyz",
  gasToken: "PHRS",
};

const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

export class AtlanticClient {
  constructor({ rpcUrl = ATLANTIC.rpcUrl, fetchImpl = fetch } = {}) {
    this.rpcUrl = rpcUrl;
    this.fetchImpl = fetchImpl;
    this.nextId = 1;
  }

  async call(method, params = []) {
    const res = await this.fetchImpl(this.rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: this.nextId++, method, params }),
    });
    if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
    const body = await res.json();
    if (body.error) throw new Error(`RPC ${method}: ${body.error.message ?? JSON.stringify(body.error)}`);
    return body.result;
  }

  async chainId() {
    return Number(BigInt(await this.call("eth_chainId")));
  }

  async assertAtlantic() {
    const id = await this.chainId();
    if (id !== ATLANTIC.chainId) {
      throw new Error(`expected Atlantic chainId ${ATLANTIC.chainId}, RPC reports ${id}; refusing to continue`);
    }
    return id;
  }

  async accountState(address) {
    if (!ADDRESS_RE.test(address)) throw new TypeError(`invalid address: ${address}`);
    const [balanceWei, nonce] = await Promise.all([
      this.call("eth_getBalance", [address, "latest"]),
      this.call("eth_getTransactionCount", [address, "latest"]),
    ]);
    return {
      address,
      balanceWei: BigInt(balanceWei).toString(),
      balancePhrs: Number(BigInt(balanceWei)) / 1e18,
      nonce: Number(BigInt(nonce)),
      explorerUrl: `${ATLANTIC.explorerUrl}/address/${address}`,
    };
  }

  async receipt(txHash) {
    if (!/^0x[0-9a-fA-F]{64}$/.test(txHash)) throw new TypeError(`invalid tx hash: ${txHash}`);
    const r = await this.call("eth_getTransactionReceipt", [txHash]);
    if (!r) return null;
    return {
      txHash,
      status: r.status === "0x1" ? "success" : "reverted",
      blockNumber: Number(BigInt(r.blockNumber)),
      gasUsed: BigInt(r.gasUsed).toString(),
      explorerUrl: `${ATLANTIC.explorerUrl}/tx/${txHash}`,
    };
  }
}
