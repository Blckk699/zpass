// Seeds the demo: registers the demo organizer's watch-only wallet in the zecd fleet, upserts the organizer row
// and the demo offers (stable slugs demo-meetup, demo-club, demo-course, demo-fundraiser, demo-stream), then adds
// demo activity marked as seed data (src/lib/demo-seed.ts). Safe to re-run: nothing is duplicated, the admin token
// and the demo dates stay.
// UFVK comes from DEMO_UFVK, or is exported from the compose zecd container's spending wallet "default".
// Usage: npm run seed
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { offers, organizers } from "../src/db/schema";
import { demoStart, seedDemoActivity } from "../src/lib/demo-seed";
import { newId, newSecret } from "../src/lib/ids";
import { getKztPerZec } from "../src/lib/rates";
import { Zecd } from "../src/lib/zecd";

const WALLET = "org-demo";

function exportUfvkFromContainer(): string {
  // -p: the compose project of the main checkout, so this also works from other directories (worktrees).
  const project = process.env.COMPOSE_PROJECT_NAME ?? "zpass";
  const out = execFileSync(
    "docker",
    ["compose", "-p", project, "exec", "-T", "zecd", "zecd", "--conf", "/data/zecd.toml", "export-ufvk"],
    { encoding: "utf8" },
  );
  const ufvk = out.split(/\s+/).find((w) => w.startsWith("uview"));
  if (!ufvk) throw new Error("could not find a UFVK in export-ufvk output");
  return ufvk;
}

async function registerWallet(zecd: Zecd, ufvk: string, birthday: number) {
  const wallets = await zecd.listWallets();
  if (wallets.includes(WALLET)) {
    console.log(`wallet ${WALLET} already registered`);
  } else {
    await zecd.createWallet(WALLET, ufvk, birthday);
    console.log(`registered ${WALLET} (birthday ${birthday})`);
  }
}

function upsertOrganizer(ufvk: string, birthday: number): string {
  const db = getDb();
  const now = Date.now();
  const existing = db.select().from(organizers).where(eq(organizers.zecdWallet, WALLET)).get();
  if (existing) {
    db.update(organizers).set({ ufvk, profileName: "Demo Organizer" }).where(eq(organizers.id, existing.id)).run();
    if (existing.adminTokenHash || existing.adminToken) {
      console.log(`organizer ${existing.id} already exists (sign-in link unchanged; replace it in /dashboard/wallet)`);
      return existing.id;
    }
  }
  const id = existing?.id ?? newId();
  const adminToken = newSecret();
  const adminTokenHash = createHash("sha256").update(adminToken).digest("hex"); // #64: only the hash is stored
  if (existing) {
    db.update(organizers).set({ adminTokenHash, adminToken: null }).where(eq(organizers.id, id)).run();
  } else {
    db.insert(organizers)
      .values({ id, profileName: "Demo Organizer", ufvk, birthday, zecdWallet: WALLET, adminTokenHash, createdAt: now })
      .run();
  }
  console.log(`organizer ${id} created`);
  console.log(`admin link (shown once, keep it private): /login/link#k=${adminToken}`);
  return id;
}

function upsertOffers(organizerId: string) {
  const db = getDb();
  const now = Date.now();
  type OfferInsert = typeof offers.$inferInsert;
  const startOf = (slug: string, days: number) =>
    demoStart(now, days, db.select({ startsAt: offers.startsAt }).from(offers).where(eq(offers.slug, slug)).get()?.startsAt);
  const demo: Omit<OfferInsert, "id" | "organizerId" | "createdAt">[] = [
    {
      type: "event",
      slug: "demo-meetup",
      title: "Zcash Almaty Meetup",
      descriptionMd: "An evening meetup about private payments on Zcash. Entry by anonymous pass, no registration.",
      priceKzt: 5000,
      capacity: 50,
      startsAt: startOf("demo-meetup", 7), // 19:00 Astana time, kept across re-seeds while it is still ahead
      venue: "SmArt.Point, Almaty",
    },
    {
      // Membership (#41): passes valid 30 days from payment, multi-entry at the door, renewable with the same key.
      type: "event",
      slug: "demo-club",
      title: "Almaty Privacy Club",
      descriptionMd: "Weekly evenings for people who care about private money. One membership pass gets you into every evening for 30 days. Renew it with the same pass.",
      priceKzt: 2000,
      capacity: 100,
      startsAt: startOf("demo-club", 1),
      venue: "SmArt.Point, Almaty",
      validityDays: 30,
    },
    {
      type: "course",
      slug: "demo-course",
      title: "Shielded Zcash in 30 minutes",
      descriptionMd: "A short course: shielded addresses, viewing keys and memos, explained with examples.",
      priceKzt: 3000,
      contentKind: "page",
      contentMd:
        "# Shielded Zcash in 30 minutes\n\n1. **Unified addresses** bundle several receivers in one string.\n" +
        "2. **Viewing keys** let you show incoming payments without giving spend authority.\n" +
        "3. **Memos** carry up to 512 bytes of encrypted text with a shielded payment.\n",
    },
    {
      type: "fundraiser",
      slug: "demo-fundraiser",
      title: "Open-source privacy tools for Kazakhstan",
      descriptionMd: "Help fund translations and workshops on privacy tools. Every donation and spend is public.",
      goalKzt: 200_000,
    },
    {
      // Stream donations (#36): a fundraiser with an overlay token; minConf 0 so alerts fire from the mempool.
      type: "fundraiser",
      slug: "demo-stream",
      title: "Zcash dev stream",
      descriptionMd: "Live coding on private payments. Send a shielded tip with a message and it pops up on stream.",
      minConf: 0,
    },
  ];
  for (const o of demo) {
    const existing = db.select().from(offers).where(eq(offers.slug, o.slug)).get();
    if (existing) {
      // Keep an existing overlay token (the streamer's OBS link); give a stream one if it has none.
      const overlayToken = o.slug === "demo-stream" ? (existing.overlayToken ?? newSecret()) : existing.overlayToken;
      db.update(offers).set({ ...o, organizerId, overlayToken }).where(eq(offers.id, existing.id)).run();
      console.log(`offer ${o.slug} updated (${existing.id})`);
    } else {
      const id = newId();
      db.insert(offers)
        .values({
          ...o,
          id,
          organizerId,
          checkerToken: o.type === "event" ? newSecret() : null,
          overlayToken: o.slug === "demo-stream" ? newSecret() : null,
          createdAt: now,
        })
        .run();
      console.log(`offer ${o.slug} created (${id})`);
    }
  }
}

async function main() {
  const zecd = new Zecd();
  const fromEnv = Boolean(process.env.DEMO_UFVK);
  const ufvk = process.env.DEMO_UFVK || exportUfvkFromContainer();
  const tip = await zecd.blockCount();
  const birthday = Number(process.env.DEMO_BIRTHDAY) || tip - 1000;
  await registerWallet(zecd, ufvk, birthday);
  const organizerId = upsertOrganizer(ufvk, birthday);
  upsertOffers(organizerId);
  const rateKzt = await getKztPerZec().catch(() => Number(process.env.ZPASS_FALLBACK_RATE) || 25_000);
  const seeded = seedDemoActivity(getDb(), organizerId, { now: Date.now(), rateKzt });
  console.log(`demo activity: +${seeded.ordersInserted} orders, +${seeded.spendsInserted} spends, +${seeded.checkinsInserted} check-ins (marked seed-demo)`);
  if (!fromEnv) {
    console.log("Add these to .env so later runs need no docker access:");
    console.log(`DEMO_UFVK=${ufvk}`);
    console.log(`DEMO_BIRTHDAY=${birthday}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
