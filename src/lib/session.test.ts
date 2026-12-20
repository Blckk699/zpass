import { beforeEach, describe, expect, it } from "vitest";
import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openDb, schema, type DB } from "@/db";
import {
  ORG_SESSION_TTL_MS,
  createOrgSession,
  endOrgSession,
  hashToken,
  loginLinkPath,
  newToken,
  organizerForLinkToken,
  organizerForSessionToken,
  rotateLinkToken,
} from "./session";

const T0 = 1_800_000_000_000;
let db: DB;
let link: string;

function addOrg(id: string, token: string | null) {
  db.insert(schema.organizers)
    .values({ id, profileName: id, ufvk: "", birthday: 0, zecdWallet: `w-${id}`, adminTokenHash: token ? hashToken(token) : null, createdAt: T0 })
    .run();
}

beforeEach(() => {
  db = openDb(":memory:");
  link = newToken();
  addOrg("org", link);
  addOrg("other", newToken());
});

describe("sign-in link", () => {
  it("resolves by hash only and puts the token in the fragment", () => {
    expect(organizerForLinkToken(link, db)?.id).toBe("org");
    expect(organizerForLinkToken(newToken(), db)).toBeNull();
    expect(organizerForLinkToken("not-hex", db)).toBeNull();
    expect(organizerForLinkToken(hashToken(link), db)).toBeNull(); // the stored hash is not a credential
    expect(loginLinkPath(link)).toBe(`/login/link#k=${link}`);
  });
});

describe("sessions", () => {
  it("are random, stored hashed, expire and end on logout", () => {
    const s = createOrgSession("org", { db, now: T0 });
    expect(s.token).not.toBe(link);
    const rows = db.select().from(schema.organizerSessions).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).toBe(hashToken(s.token));
    expect(JSON.stringify(rows)).not.toContain(s.token);
    expect(organizerForSessionToken(s.token, { db, now: T0 + 1 })?.id).toBe("org");
    expect(organizerForSessionToken(s.token, { db, now: T0 + ORG_SESSION_TTL_MS + 1 })).toBeNull();
    endOrgSession(s.token, db);
    expect(organizerForSessionToken(s.token, { db, now: T0 + 1 })).toBeNull();
  });

  it("still accept a pre-#64 cookie that holds the link token, until the link is rotated", () => {
    expect(organizerForSessionToken(link, { db, now: T0 })?.id).toBe("org");
    rotateLinkToken("org", null, db);
    expect(organizerForSessionToken(link, { db, now: T0 })).toBeNull();
  });

  it("rotation replaces the link and ends every session except the one kept", () => {
    const keep = createOrgSession("org", { db, now: T0 });
    const other = createOrgSession("org", { db, now: T0 });
    const foreign = createOrgSession("other", { db, now: T0 });
    const fresh = rotateLinkToken("org", keep.token, db);
    expect(organizerForLinkToken(link, db)).toBeNull();
    expect(organizerForLinkToken(fresh, db)?.id).toBe("org");
    expect(organizerForSessionToken(keep.token, { db, now: T0 + 1 })?.id).toBe("org");
    expect(organizerForSessionToken(other.token, { db, now: T0 + 1 })).toBeNull();
    expect(organizerForSessionToken(foreign.token, { db, now: T0 + 1 })?.id).toBe("other");
    expect(db.select().from(schema.organizers).where(eq(schema.organizers.id, "org")).get()?.adminToken).toBeNull();
  });
});

describe("legacy plaintext tokens", () => {
  it("are hashed and cleared when the database opens", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zpass-db-"));
    const file = path.join(dir, "t.sqlite");
    const first = openDb(file);
    const legacy = newToken();
    first.insert(schema.organizers).values({ id: "old", profileName: "Old", ufvk: "", birthday: 0, zecdWallet: "w-old", adminToken: legacy, createdAt: T0 }).run();
    const raw = new Database(file);
    expect(raw.prepare("select admin_token from organizers where id='old'").get()).toEqual({ admin_token: legacy });
    raw.close();
    const reopened = openDb(file);
    const row = reopened.select().from(schema.organizers).where(eq(schema.organizers.id, "old")).get()!;
    expect(row.adminToken).toBeNull();
    expect(row.adminTokenHash).toBe(hashToken(legacy));
    expect(organizerForLinkToken(legacy, reopened)?.id).toBe("old");
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
