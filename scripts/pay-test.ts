// End-to-end payment check for ticket #1: the test "buyer" zecd pays a fresh demo-organizer address
// with a ZPass memo, then we wait until the watch-only fleet wallet sees it with the memo intact.
// Needs: `docker compose --profile test up -d` and TAZ on the buyer wallet.
// Usage: npm run pay-test
import { Zecd, configFromEnv } from "../src/lib/zecd";
import { encodeMemo, parseMemo } from "../src/lib/protocol";
import { generatePassKey } from "../src/lib/crypto";

const ORG_WALLET = "org-demo";
const AMOUNT_ZEC = 0.001;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const org = new Zecd();
  const buyer = new Zecd({ ...configFromEnv(), url: process.env.ZECD_BUYER_RPC_URL ?? "http://127.0.0.1:18233" });

  const key = await generatePassKey();
  const address = await org.newAddress(ORG_WALLET);
  const memo = encodeMemo(key.pubkeyHex);
  console.log("order address ", address.slice(0, 32) + "…");
  console.log("pubkey        ", key.pubkeyHex);

  const opid = await buyer.call<string>("z_sendmany", [
    "ANY_ORCHARD",
    [{ address, amount: AMOUNT_ZEC, memo: Buffer.from(memo, "utf8").toString("hex") }],
  ]);
  console.log("z_sendmany op ", opid);

  let txid: string | undefined;
  for (let i = 0; i < 60 && !txid; i++) {
    const [st] = await buyer.call<{ status: string; result?: { txid: string }; error?: { message: string } }[]>(
      "z_getoperationstatus",
      [[opid]],
    );
    if (st?.status === "success") txid = st.result?.txid;
    else if (st?.status === "failed") throw new Error(`send failed: ${st.error?.message}`);
    else await sleep(2000);
  }
  if (!txid) throw new Error("send did not finish");
  console.log("txid          ", txid);

  const t0 = Date.now();
  let seen = false;
  for (let i = 0; i < 120; i++) {
    const txs = await org.listTx(ORG_WALLET, 50);
    const hit = txs.find((t) => t.txid === txid && t.category === "receive" && t.address === address);
    if (hit) {
      const sec = ((Date.now() - t0) / 1000).toFixed(0);
      if (!seen) {
        console.log(`seen after ${sec}s: amountZat=${hit.amountZat} conf=${hit.confirmations} pool=${hit.pool}`);
        console.log("memo pubkey ok", parseMemo(hit.memoStr) === key.pubkeyHex, JSON.stringify(hit.memoStr));
        seen = true;
      }
      if (hit.confirmations >= 1) {
        console.log(`confirmed after ${sec}s (conf=${hit.confirmations})`);
        return;
      }
    }
    await sleep(5000);
  }
  throw new Error(seen ? "seen but not confirmed in 10 min" : "payment not seen by watch-only wallet in 10 min");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
