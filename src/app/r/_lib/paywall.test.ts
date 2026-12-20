import { beforeEach, describe, expect, it } from "vitest";
import { openDb, schema, type DB } from "../../../db";
import { generatePassKey, signChallenge } from "../../../lib/crypto";
import { createChallenge, respond } from "../../../lib/challenges";
import { embedSnippet, loadReaderItem, mediaFor, organizerItems, parseRange, readerContent } from "./paywall";

const T0 = 1_700_000_000_000;
let db: DB;

function addOrder(id: string, offerId: string, pubkey: string, status: "paid" | "awaiting" = "paid") {
  db.insert(schema.orders)
    .values({ id, offerId, pubkey, address: `utest1${id}`, quoteZat: 1, quoteRateKzt: 1, quoteExpiresAt: T0, amountKzt: 1000, status, createdAt: T0 })
    .run();
}

async function accessToken(offerId: string, orderId: string, status: "paid" | "awaiting" = "paid") {
  const k = await generatePassKey();
  addOrder(orderId, offerId, k.pubkeyHex, status);
  const ch = createChallenge(offerId, "access", null, { db, now: T0 });
  if (!ch.ok) throw new Error(ch.error);
  const sig = await signChallenge(k.secretHex, "access", ch.id, offerId);
  return respond(ch.id, { orderId, pubkey: k.pubkeyHex, sig }, { db, now: T0 + 1 });
}

/** A live access token for a paid order of `offerId`, and when it expires. */
async function session(offerId: string, orderId: string) {
  const r = await accessToken(offerId, orderId);
  if (!r || !r.ok || !r.accessToken || !r.accessExpiresAt) throw new Error("no session");
  return { token: r.accessToken, expiresAt: r.accessExpiresAt };
}

beforeEach(() => {
  db = openDb(":memory:");
  db.insert(schema.organizers)
    .values([
      { id: "org", profileName: "Author", ufvk: "u", birthday: 1, zecdWallet: "w", addressVerified: true, createdAt: T0 },
      { id: "other", profileName: "Other", ufvk: "u2", birthday: 1, zecdWallet: "w2", createdAt: T0 },
    ])
    .run();
  const base = { organizerId: "org", type: "course" as const, descriptionMd: "Free part.", priceKzt: 500, createdAt: T0 };
  db.insert(schema.offers)
    .values([
      { ...base, id: "page", slug: "essay", title: "Essay", contentKind: "page", contentMd: "Paid **part**." },
      { ...base, id: "video", slug: "clip", title: "Clip", contentKind: "file", contentFilePath: "a".repeat(32), contentFileName: "talk.MP4", createdAt: T0 + 1 },
      { ...base, id: "pdf", slug: "doc", title: "Doc", contentKind: "file", contentFilePath: "b".repeat(32), contentFileName: "doc.pdf", createdAt: T0 + 2 },
      { ...base, id: "ev", slug: "ev", title: "Event", type: "event" },
      { ...base, id: "fund", slug: "fund", title: "Fund", type: "fundraiser", priceKzt: null },
      { ...base, id: "theirs", slug: "theirs", title: "Theirs", organizerId: "other" },
    ])
    .run();
});

describe("mediaFor", () => {
  it("shows video, audio and images inline, case-insensitively", () => {
    expect(mediaFor("talk.MP4")).toEqual({ kind: "video", type: "video/mp4" });
    expect(mediaFor("a.webm")?.kind).toBe("video");
    expect(mediaFor("song.mp3")).toEqual({ kind: "audio", type: "audio/mpeg" });
    expect(mediaFor("x.m4a")?.kind).toBe("audio");
    expect(mediaFor("pic.jpeg")).toEqual({ kind: "image", type: "image/jpeg" });
  });
  it("keeps active or unknown formats as downloads", () => {
    for (const n of ["x.svg", "x.html", "x.pdf", "x.zip", "noext", "x.mp4.exe"]) expect(mediaFor(n)).toBeNull();
  });
});

describe("loadReaderItem", () => {
  it("returns only the public part of a priced course", () => {
    const item = loadReaderItem("essay", { db });
    expect(item).toEqual({ id: "page", slug: "essay", title: "Essay", teaser: "Free part.", priceKzt: 500, orgName: "Author", verified: true });
    expect(JSON.stringify(item)).not.toContain("Paid");
  });
  it("refuses events, fundraisers and unknown slugs", () => {
    expect(loadReaderItem("ev", { db })).toBeNull();
    expect(loadReaderItem("fund", { db })).toBeNull();
    expect(loadReaderItem("nope", { db })).toBeNull();
  });
});

describe("readerContent", () => {
  it("is null without a session, with an unpaid order or for another offer", async () => {
    expect(readerContent("page", undefined, { db, now: T0 + 2 })).toBeNull();
    const unpaid = await accessToken("page", "o1", "awaiting");
    expect(unpaid?.ok).toBe(false);
    const other = await session("video", "o2");
    expect(readerContent("page", other.token, { db, now: T0 + 2 })).toBeNull();
  });
  it("opens the page with a live session and closes after it expires", async () => {
    const s = await session("page", "o3");
    expect(readerContent("page", s.token, { db, now: T0 + 2 })).toEqual({ kind: "page", markdown: "Paid **part**." });
    expect(readerContent("page", s.token, { db, now: s.expiresAt + 1 })).toBeNull();
  });
  it("gives files a media kind but never the stored name", async () => {
    const v = await session("video", "o4");
    const c = readerContent("video", v.token, { db, now: T0 + 2 });
    expect(c).toEqual({ kind: "file", fileName: "talk.MP4", media: "video" });
    expect(JSON.stringify(c)).not.toContain("a".repeat(32));
    const p = await session("pdf", "o5");
    expect(readerContent("pdf", p.token, { db, now: T0 + 2 })).toEqual({ kind: "file", fileName: "doc.pdf", media: null });
  });
});

describe("organizerItems", () => {
  it("lists own courses newest first with paid counts", () => {
    addOrder("p1", "page", "k1");
    addOrder("p2", "page", "k2");
    addOrder("p3", "page", "k3", "awaiting");
    const items = organizerItems("org", { db });
    expect(items.map((i) => i.id)).toEqual(["pdf", "video", "page"]);
    expect(items.find((i) => i.id === "page")?.paid).toBe(2);
    expect(organizerItems("other", { db }).map((i) => i.id)).toEqual(["theirs"]);
  });
});

describe("embedSnippet", () => {
  it("links to the reader and escapes the label and slug", () => {
    const s = embedSnippet("https://zpass.example/", "a b", `Read "it" <now> & pay`);
    expect(s).toContain('href="https://zpass.example/r/a%20b"');
    expect(s).toContain("Read &quot;it&quot; &lt;now&gt; &amp; pay</a>");
    expect(s).not.toMatch(/<script/i);
  });
});

describe("parseRange", () => {
  it("handles open, closed and suffix ranges", () => {
    expect(parseRange(null, 100)).toBe("none");
    expect(parseRange("bytes=0-", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("bytes=10-19", 100)).toEqual({ start: 10, end: 19 });
    expect(parseRange("bytes=90-500", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=-500", 100)).toEqual({ start: 0, end: 99 });
  });
  it("rejects what it cannot serve", () => {
    for (const h of ["bytes=100-", "bytes=20-10", "bytes=-", "bytes=-0", "bytes=0-1,5-6", "items=0-1", "bytes=a-b"])
      expect(parseRange(h, 100)).toBe("invalid");
    expect(parseRange("bytes=0-", 0)).toBe("invalid");
  });
});
