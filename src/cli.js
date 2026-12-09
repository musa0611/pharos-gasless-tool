#!/usr/bin/env node
// Read-only CLI. Commands:
//   node src/cli.js chain-info
//   node src/cli.js check-address <0x...>
//   node src/cli.js receipt <0xtxhash>
// Signing/broadcast commands are intentionally absent until Pharos
// Step 2 sponsorship instructions arrive.
import { AtlanticClient, ATLANTIC } from "./chain.js";

const [cmd, arg] = process.argv.slice(2);
const client = new AtlanticClient({ rpcUrl: process.env.PHAROS_RPC_URL || ATLANTIC.rpcUrl });

try {
  if (cmd === "chain-info") {
    const chainId = await client.assertAtlantic();
    console.log(JSON.stringify({ network: "Pharos Atlantic Testnet", chainId, rpcUrl: client.rpcUrl, explorerUrl: ATLANTIC.explorerUrl, gasToken: ATLANTIC.gasToken }, null, 2));
  } else if (cmd === "check-address" && arg) {
    await client.assertAtlantic();
    console.log(JSON.stringify(await client.accountState(arg), null, 2));
  } else if (cmd === "receipt" && arg) {
    await client.assertAtlantic();
    console.log(JSON.stringify(await client.receipt(arg), null, 2));
  } else {
    console.error("usage: cli.js chain-info | check-address <0x...> | receipt <0xtxhash>");
    process.exit(2);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
