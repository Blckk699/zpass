// Registers the demo organizer's watch-only wallet in the zecd fleet.
// UFVK comes from DEMO_UFVK, or is exported from the container's spending wallet "default".
// Usage: npm run seed
import { execFileSync } from "node:child_process";
import { Zecd } from "../src/lib/zecd";

const WALLET = "org-demo";

function exportUfvkFromContainer(): string {
  const out = execFileSync("docker", ["compose", "exec", "-T", "zecd", "zecd", "--conf", "/data/zecd.toml", "export-ufvk"], {
    encoding: "utf8",
  });
  const ufvk = out.split(/\s+/).find((w) => w.startsWith("uview"));
  if (!ufvk) throw new Error("could not find a UFVK in export-ufvk output");
  return ufvk;
}

async function main() {
  const zecd = new Zecd();
  const ufvk = process.env.DEMO_UFVK || exportUfvkFromContainer();
  const tip = await zecd.blockCount();
  const birthday = Number(process.env.DEMO_BIRTHDAY) || tip - 1000;
  const wallets = await zecd.listWallets();
  if (wallets.includes(WALLET)) {
    console.log(`wallet ${WALLET} already registered`);
  } else {
    await zecd.createWallet(WALLET, ufvk, birthday);
    console.log(`registered ${WALLET} (birthday ${birthday})`);
  }
  console.log(`DEMO_UFVK=${ufvk}`);
  console.log(`DEMO_BIRTHDAY=${birthday}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
