// Seeds the demo: registers the demo organizer's watch-only wallet in the zecd fleet, upserts the organizer row
// and three demo offers (stable slugs demo-meetup, demo-course, demo-fundraiser). Safe to re-run.
// UFVK comes from DEMO_UFVK, or is exported from the compose zecd container's spending wallet "default".
// Usage: npm run seed
import { execFileSync } from "node:child_process";
import { eq } from "drizzle-orm";
import { getDb } from "../src/db";
import { offers, organizers } from "../src/db/schema";
import { newId, newSecret } from "../src/lib/ids";
import { Zecd } from "../src/lib/zecd";

const WALLET = "org-demo";
const DAY = 24 * 60 * 60 * 1000;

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
    if (existing.adminToken) {
      console.log(`organizer ${existing.id} already exists (admin token unchanged)`);
      return existing.id;
    }
  }
  const id = existing?.id ?? newId();
  const adminToken = newSecret();
  if (existing) {
    db.update(organizers).set({ adminToken }).where(eq(organizers.id, id)).run();
  } else {
    db.insert(organizers)
      .values({ id, profileName: "Demo Organizer", ufvk, birthday, zecdWallet: WALLET, adminToken, createdAt: now })
      .run();
  }
  console.log(`organizer ${id} created`);
  console.log(`admin link (shown once, keep it private): /dashboard?k=${adminToken}`);
  return id;
}

function upsertOffers(organizerId: string) {
  const db = getDb();
  const now = Date.now();
  type OfferInsert = typeof offers.$inferInsert;
  const demo: Omit<OfferInsert, "id" | "organizerId" | "createdAt">[] = [
    {
      type: "event",
      slug: "demo-meetup",
      title: "Zcash Almaty Meetup",
      descriptionMd: "An evening meetup about private payments on Zcash. Entry by anonymous pass, no registration.",
      priceKzt: 5000,
      capacity: 50,
      startsAt: now + 7 * DAY,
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
    {
      // ZPass AI credit pack (#38): the pass holds 20 signed AI requests; contentMd is the tutor's course context.
      type: "ai",
      slug: "demo-ai",
      title: "ZPass AI: course tutor and translator",
      descriptionMd: "20 anonymous AI requests: a tutor for the Shielded Zcash course and EN/RU/KZ translation.",
      priceKzt: 500,
      aiCredits: 20,
      contentMd:
        "Course: Shielded Zcash in 30 minutes.\n" +
        "1. Unified addresses bundle several receivers (Orchard, Sapling, transparent) in one string; wallets pick the most private one.\n" +
        "2. Viewing keys (UFVK) let you show incoming payments without giving spend authority; an organizer can watch sales with one.\n" +
        "3. Memos carry up to 512 bytes of encrypted text with a shielded payment; ZPass puts the buyer's pass key in it.\n" +
        "4. Shielded payments hide sender, receiver and amount on chain; only key holders can see them.\n",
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
