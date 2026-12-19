// Live check of every zecd adapter method against the running testnet node (ticket #1).
// Usage: npm run spike
import { Zecd } from "../src/lib/zecd";

const WALLET = "org-demo";

async function main() {
  const zecd = new Zecd();
  console.log("blockCount     ", await zecd.blockCount());
  console.log("listWallets    ", await zecd.listWallets());

  const a1 = await zecd.newAddress(WALLET);
  const a2 = await zecd.newAddress(WALLET);
  console.log("newAddress x2  ", a1.slice(0, 24) + "…", a2.slice(0, 24) + "…", a1 !== a2 ? "(distinct)" : "(SAME!)");

  const v1 = await zecd.validateAddress(WALLET, a1);
  console.log("validate own   ", { isvalid: v1.isvalid, ismine: v1.ismine, type: v1.address_type, idx: v1.diversifier_index });

  // An address from the spending wallet (same UFVK) must be ismine for the watch-only wallet too.
  const fromSpending = await zecd.newAddress("default");
  console.log("ismine (same UFVK, other wallet's address)", await zecd.isMine(WALLET, fromSpending));

  // A syntactically valid foreign testnet address must not be ours.
  const foreign = process.env.SPIKE_FOREIGN_ADDRESS;
  if (foreign) console.log("ismine (foreign)", await zecd.isMine(WALLET, foreign));

  const txs = await zecd.listTx(WALLET, 50);
  console.log(`listTx         ${txs.length} entries`);
  for (const t of txs.slice(0, 10)) {
    console.log(
      `  ${t.category.padEnd(7)} ${String(t.amountZat).padStart(10)} zat conf=${t.confirmations} idx=${t.diversifier_index ?? "-"} memo=${JSON.stringify(t.memoStr ?? null)}`,
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
