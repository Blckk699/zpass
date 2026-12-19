import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDb, schema, type DB } from "../../../db";
import { generatePassKey, signChallenge } from "../../../lib/crypto";
import { createChallenge, respond } from "../../../lib/challenges";
import {
  MAX_FILE_BYTES,
  checkFile,
  cleanFileName,
  contentDisposition,
  contentTypeFor,
  getAccessInfo,
  getCourseContent,
  getCourseMeta,
  insertCourse,
  resolveStoredFile,
  storeFile,
  validateCourseFields,
  validateUrl,
} from "./content";

const T0 = 1_700_000_000_000;
let db: DB;
let dir: string;

function addOrder(id: string, offerId: string, pubkey: string, status: "paid" | "awaiting" = "paid") {
  db.insert(schema.orders)
    .values({ id, offerId, pubkey, address: `utest1${id}`, quoteZat: 1, quoteRateKzt: 1, quoteExpiresAt: T0, amountKzt: 1000, status, createdAt: T0 })
    .run();
}

beforeEach(() => {
  db = openDb(":memory:");
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "zpass-files-"));
  db.insert(schema.organizers).values({ id: "org", profileName: "Org", ufvk: "u", birthday: 1, zecdWallet: "w", createdAt: T0 }).run();
  const base = { organizerId: "org", type: "course" as const, descriptionMd: "", priceKzt: 1000, createdAt: T0 };
  db.insert(schema.offers)
    .values([
      { ...base, id: "page", slug: "page", title: "Page", contentKind: "page", contentMd: "# Hi" },
      { ...base, id: "file", slug: "file", title: "File", contentKind: "file", contentFilePath: "a".repeat(32), contentFileName: "notes.pdf" },
      { ...base, id: "link", slug: "link", title: "Link", contentKind: "link", contentUrl: "https://example.com/secret" },
      { ...base, id: "ev", slug: "ev", title: "Event", type: "event" },
    ])
    .run();
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

async function accessToken(offerId: string, orderId: string, status: "paid" | "awaiting" = "paid") {
  const k = await generatePassKey();
  addOrder(orderId, offerId, k.pubkeyHex, status);
  const ch = createChallenge(offerId, "access", null, { db, now: T0 });
  if (!ch.ok) throw new Error(ch.error);
  const sig = await signChallenge(k.secretHex, "access", ch.id, offerId);
  return respond(ch.id, { orderId, pubkey: k.pubkeyHex, sig }, { db, now: T0 + 1 });
}

describe("access gating", () => {
  it("reports the session expiry and the pass number only with a live session", async () => {
    const p = await accessToken("page", "o1");
    if (!p?.ok) throw new Error("respond failed");
    const info = getAccessInfo("page", p.accessToken, { db, now: T0 + 2 });
    expect(info?.fingerprint).toMatch(/^[0-9a-f]{16}$/);
    expect(info!.expiresAt).toBeGreaterThan(T0 + 2);
    expect(getAccessInfo("link", p.accessToken, { db, now: T0 + 2 })).toBeNull();
    expect(getAccessInfo("page", "bogus", { db, now: T0 + 2 })).toBeNull();
    expect(getAccessInfo("page", p.accessToken, { db, now: T0 + 25 * 3600_000 })).toBeNull();
  });

  it("returns no content without a token or with a bogus token", () => {
    expect(getCourseContent("page", undefined, { db, now: T0 })).toBeNull();
    expect(getCourseContent("page", "", { db, now: T0 })).toBeNull();
    expect(getCourseContent("page", "f".repeat(64), { db, now: T0 })).toBeNull();
  });

  it("serves each kind with a live session of a paid order", async () => {
    const p = await accessToken("page", "o1");
    const f = await accessToken("file", "o2");
    const l = await accessToken("link", "o3");
    if (!p?.ok || !f?.ok || !l?.ok) throw new Error("respond failed");
    expect(getCourseContent("page", p.accessToken, { db, now: T0 + 2 })).toEqual({ kind: "page", markdown: "# Hi" });
    expect(getCourseContent("file", f.accessToken, { db, now: T0 + 2 })).toEqual({ kind: "file", storedName: "a".repeat(32), fileName: "notes.pdf" });
    expect(getCourseContent("link", l.accessToken, { db, now: T0 + 2 })).toEqual({ kind: "link", url: "https://example.com/secret" });
  });

  it("does not open another course with the same session", async () => {
    const p = await accessToken("page", "o1");
    if (!p?.ok) throw new Error("respond failed");
    expect(getCourseContent("link", p.accessToken, { db, now: T0 + 2 })).toBeNull();
  });

  it("refuses an expired session", async () => {
    const p = await accessToken("page", "o1");
    if (!p?.ok) throw new Error("respond failed");
    expect(getCourseContent("page", p.accessToken, { db, now: T0 + 25 * 3600_000 })).toBeNull();
  });

  it("an unpaid pass gets no session at all", async () => {
    const r = await accessToken("page", "o1", "awaiting");
    expect(r).toEqual({ ok: false, reason: "not_paid" });
  });

  it("getCourseMeta only knows courses", () => {
    expect(getCourseMeta("page", { db })?.kind).toBe("page");
    expect(getCourseMeta("ev", { db })).toBeNull();
    expect(getCourseMeta("nope", { db })).toBeNull();
  });
});

describe("link validation", () => {
  it("accepts http and https", () => {
    expect(validateUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(validateUrl("  http://example.com ")).toBe("http://example.com/");
  });
  it("rejects other schemes, relative and credential URLs", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "ftp://x.com", "/relative", "example.com", "", "https://user:pw@example.com", 42, null])
      expect(validateUrl(bad)).toBeNull();
    expect(validateUrl("https://e.com/" + "a".repeat(3000))).toBeNull();
  });
});

describe("upload validation", () => {
  it("checks file size bounds", () => {
    expect(checkFile(0)).toEqual({ ok: false, error: "file_missing" });
    expect(checkFile(undefined)).toEqual({ ok: false, error: "file_missing" });
    expect(checkFile(1)).toEqual({ ok: true });
    expect(checkFile(MAX_FILE_BYTES)).toEqual({ ok: true });
    expect(checkFile(MAX_FILE_BYTES + 1)).toEqual({ ok: false, error: "file_too_large" });
  });
  it("validates the form fields", () => {
    const base = { title: "T", description: "", price: "1500" };
    expect(validateCourseFields({ ...base, kind: "page", contentMd: "x" })).toMatchObject({ ok: true, value: { priceKzt: 1500, kind: "page", contentMd: "x" } });
    expect(validateCourseFields({ ...base, kind: "page", contentMd: "  " })).toEqual({ ok: false, error: "content_required" });
    expect(validateCourseFields({ ...base, kind: "link", url: "javascript:alert(1)" })).toEqual({ ok: false, error: "bad_url" });
    expect(validateCourseFields({ ...base, kind: "link", url: "https://x.io" })).toMatchObject({ ok: true, value: { url: "https://x.io/" } });
    expect(validateCourseFields({ ...base, kind: "file" })).toMatchObject({ ok: true });
    expect(validateCourseFields({ ...base, kind: "zip" })).toEqual({ ok: false, error: "bad_kind" });
    expect(validateCourseFields({ ...base, title: " ", kind: "page", contentMd: "x" })).toEqual({ ok: false, error: "title_required" });
    for (const price of ["0", "-5", "1.5", "abc", "", "99999999999"])
      expect(validateCourseFields({ ...base, price, kind: "page", contentMd: "x" })).toEqual({ ok: false, error: "bad_price" });
  });
  it("inserts a course and stores only the random name", async () => {
    const stored = await storeFile(new TextEncoder().encode("hello"), dir);
    expect(stored).toMatch(/^[0-9a-f]{32}$/);
    expect(fs.readFileSync(path.join(dir, stored), "utf8")).toBe("hello");
    const v = validateCourseFields({ title: "C", price: "10", kind: "file" });
    if (!v.ok) throw new Error(v.error);
    const { id } = insertCourse("org", v.value, { storedName: stored, originalName: "../../evil\u0000.pdf" }, { db });
    const row = getCourseMeta(id, { db });
    expect(row?.kind).toBe("file");
    const o = db.select().from(schema.offers).all().find((x) => x.id === id)!;
    expect(o.contentFilePath).toBe(stored);
    expect(o.contentFileName).toBe("evil.pdf");
    expect(o.contentUrl).toBeNull();
  });
});

describe("file path safety", () => {
  it("resolves only generated names inside the files dir", () => {
    const name = "0123456789abcdef0123456789abcdef";
    expect(resolveStoredFile(name, dir)).toBe(path.join(path.resolve(dir), name));
    for (const bad of ["../etc/passwd", "..", "/etc/passwd", "a/b", "..%2f..%2fetc", "0123456789abcdef0123456789abcdeF", `${name}/..`, "", null, undefined])
      expect(resolveStoredFile(bad as string, dir)).toBeNull();
  });
  it("cleans original names for headers", () => {
    expect(cleanFileName("C:\\Users\\x\\report.pdf")).toBe("report.pdf");
    expect(cleanFileName("../../..")).toBe("file");
    expect(cleanFileName('a"b\r\n.txt')).toBe("ab.txt");
    expect(contentDisposition("курс.pdf")).toBe(`attachment; filename="____.pdf"; filename*=UTF-8''${encodeURIComponent("курс.pdf")}`);
  });
  it("never serves active content types", () => {
    expect(contentTypeFor("a.pdf")).toBe("application/pdf");
    expect(contentTypeFor("a.html")).toBe("application/octet-stream");
    expect(contentTypeFor("a.svg")).toBe("application/octet-stream");
    expect(contentTypeFor("noext")).toBe("application/octet-stream");
  });
});
