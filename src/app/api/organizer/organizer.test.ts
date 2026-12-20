import { hashToken } from "@/lib/session";
import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { organizers } from "../../../db/schema";
import { ORG, seededDb } from "../../../lib/orders.fixtures";
import {
  bindingRetry,
  createOrganizer,
  NO_UFVK,
  OnboardingError,
  organizerView,
  recheckBinding,
  registerWallet,
  upsertZcashMeOrganizer,
  validateBindingAddress,
  validateBirthday,
  validateUfvk,
  type ZecdLike,
} from "./organizer";

const UFVK = "uviewtest1" + "q".repeat(300);
const MINE = "utest1" + "m".repeat(100);
const FOREIGN = "utest1" + "f".repeat(100);

function mockZecd(opts: { failCreate?: boolean; tip?: number } = {}) {
  const wallets: { name: string; ufvk: string; birthday: number }[] = [];
  const zecd: ZecdLike & { wallets: typeof wallets } = {
    wallets,
    blockCount: async () => opts.tip ?? 4_762_000,
    listWallets: async () => wallets.map((w) => w.name),
    createWallet: async (name: string, ufvk: string, birthday: number) => {
      if (opts.failCreate) throw new Error(`zecd createwallet: bad key ${ufvk}`);
      wallets.push({ name, ufvk, birthday });
      return null;
    },
    isMine: async (wallet: string, address: string) => wallets.some((w) => w.name === wallet) && address === MINE,
  };
  return zecd;
}

bindingRetry.delayMs = 0;

const row = (db: ReturnType<typeof seededDb>, id: string) => db.select().from(organizers).where(eq(organizers.id, id)).get()!;
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return (e as OnboardingError).code;
  }
  return "ok";
};

describe("validation", () => {
  it("UFVK: testnet full viewing keys only, with precise reasons", () => {
    expect(validateUfvk(`  ${UFVK.toUpperCase()} `)).toBe(UFVK);
    expect(code(() => validateUfvk("uview1" + "q".repeat(300)))).toBe("mainnet_key");
    expect(code(() => validateUfvk("uivktest1" + "q".repeat(300)))).toBe("not_full_viewing_key");
    expect(code(() => validateUfvk("zxviewtestsapling1" + "q".repeat(300)))).toBe("not_full_viewing_key");
    expect(code(() => validateUfvk("uviewtest1short"))).toBe("bad_ufvk");
    expect(code(() => validateUfvk("uviewtest1" + "b".repeat(300)))).toBe("bad_ufvk"); // 'b' is not bech32
    expect(code(() => validateUfvk(42))).toBe("bad_ufvk");
  });

  it("birthday: integer between Sapling activation and the tip", () => {
    expect(validateBirthday("4761000", 4_762_000)).toBe(4_761_000);
    for (const bad of [100, 4_762_001, 1.5, "abc", null]) expect(code(() => validateBirthday(bad, 4_762_000))).toBe("bad_birthday");
  });

  it("binding address: shielded testnet only", () => {
    expect(validateBindingAddress(` ${MINE} `)).toBe(MINE);
    expect(code(() => validateBindingAddress("u1" + "q".repeat(100)))).toBe("mainnet_address");
    expect(code(() => validateBindingAddress("tmXyz123"))).toBe("transparent_address");
    expect(code(() => validateBindingAddress("hello"))).toBe("bad_address");
  });
});

describe("createOrganizer", () => {
  it("creates an organizer without a wallet; returns a 256-bit sign-in token and stores only its hash (#64)", () => {
    const db = seededDb();
    const { id, adminToken } = createOrganizer(db, "  Almaty   Club ");
    expect(adminToken).toMatch(/^[0-9a-f]{64}$/);
    const r = row(db, id);
    expect(r).toMatchObject({ profileName: "Almaty Club", ufvk: NO_UFVK, adminToken: null, adminTokenHash: hashToken(adminToken), zecdWallet: `org-${id}`, addressVerified: false });
    expect(JSON.stringify(r)).not.toContain(adminToken);
    expect(organizerView(r).hasWallet).toBe(false);
  });

  it("rejects bad names and enforces the organizer limit", () => {
    const db = seededDb();
    expect(code(() => createOrganizer(db, "   "))).toBe("bad_name");
    expect(code(() => createOrganizer(db, "x".repeat(61)))).toBe("bad_name");
    expect(code(() => createOrganizer(db, "Second", { limit: 1 }))).toBe("limit_reached"); // seeded db already has one
  });
});

describe("registerWallet + strict binding", () => {
  it("registers the fleet wallet once; matching address → verified; UFVK never in the result", async () => {
    const db = seededDb();
    const zecd = mockZecd();
    const { id, adminToken } = createOrganizer(db, "Club");
    const view = await registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: 4_761_500, address: MINE });
    expect(zecd.wallets).toEqual([{ name: `org-${id}`, ufvk: UFVK, birthday: 4_761_500 }]);
    expect(view).toMatchObject({ hasWallet: true, walletName: `org-${id}`, birthday: 4_761_500, addressVerified: true });
    expect(JSON.stringify(view)).not.toContain(UFVK);
    expect(JSON.stringify(view)).not.toContain(adminToken);
    expect(JSON.stringify(view)).not.toContain(row(db, id).adminTokenHash!);
    expect(row(db, id)).toMatchObject({ ufvk: UFVK, addressVerified: true });

    await expect(registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: 4_761_500 })).rejects.toMatchObject({ code: "wallet_exists" });
  });

  it("foreign address → registered but not verified; default birthday is tip − 1000", async () => {
    const db = seededDb();
    const zecd = mockZecd({ tip: 4_800_000 });
    const { id } = createOrganizer(db, "Club");
    const view = await registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: undefined, address: FOREIGN });
    expect(view.addressVerified).toBe(false);
    expect(zecd.wallets[0].birthday).toBe(4_799_000);
  });

  it("zecd errors are mapped without echoing the key", async () => {
    const db = seededDb();
    const { id } = createOrganizer(db, "Club");
    const err = await registerWallet(db, mockZecd({ failCreate: true }), row(db, id), { ufvk: UFVK, birthday: 4_761_500 }).catch((e) => e);
    expect(err).toBeInstanceOf(OnboardingError);
    expect(err.code).toBe("zecd_rejected");
    expect(err.message).not.toContain(UFVK);
    expect(row(db, id).ufvk).toBe(NO_UFVK);
  });

  it("refuses a UFVK already registered by another organizer", async () => {
    const db = seededDb();
    const zecd = mockZecd();
    const a = createOrganizer(db, "A");
    const b = createOrganizer(db, "B");
    await registerWallet(db, zecd, row(db, a.id), { ufvk: UFVK, birthday: 4_761_500 });
    await expect(registerWallet(db, zecd, row(db, b.id), { ufvk: UFVK, birthday: 4_761_500 })).rejects.toMatchObject({ code: "wallet_exists" });
  });

  it("retries the binding while a freshly created wallet is still loading", async () => {
    const db = seededDb();
    const zecd = mockZecd();
    let fails = 2;
    const real = zecd.isMine;
    zecd.isMine = async (w, a) => {
      if (fails-- > 0) throw new Error("wallet loading");
      return real(w, a);
    };
    const { id } = createOrganizer(db, "Club");
    expect((await registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: 4_761_500, address: MINE })).addressVerified).toBe(true);
  });

  it("recheckBinding flips the badge both ways and needs a wallet", async () => {
    const db = seededDb();
    const zecd = mockZecd();
    const { id } = createOrganizer(db, "Club");
    await expect(recheckBinding(db, zecd, row(db, id), MINE)).rejects.toMatchObject({ code: "no_wallet" });
    await registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: 4_761_500 });
    expect((await recheckBinding(db, zecd, row(db, id), MINE)).addressVerified).toBe(true);
    expect((await recheckBinding(db, zecd, row(db, id), FOREIGN)).addressVerified).toBe(false);
    expect(row(db, id).addressVerified).toBe(false);
  });

  it("a testnet zcash.me sub is used for the binding when no address is pasted", async () => {
    const db = seededDb();
    const zecd = mockZecd();
    const { id } = upsertZcashMeOrganizer(db, { sub: MINE, name: "Alice" });
    expect((await registerWallet(db, zecd, row(db, id), { ufvk: UFVK, birthday: 4_761_500 })).addressVerified).toBe(true);
  });
});

describe("upsertZcashMeOrganizer", () => {
  it("creates once per sub and refreshes the name; no sign-in link token for zcash.me organizers (#64)", () => {
    const db = seededDb();
    const first = upsertZcashMeOrganizer(db, { sub: "u1abc", name: "Alice" });
    const again = upsertZcashMeOrganizer(db, { sub: "u1abc", name: null, username: "alice_z" });
    expect(first.created).toBe(true);
    expect(again).toEqual({ id: first.id, created: false });
    expect(row(db, first.id)).toMatchObject({ adminToken: null, adminTokenHash: null });
    expect(row(db, first.id)).toMatchObject({ zcashmeSub: "u1abc", profileName: "alice_z", ufvk: NO_UFVK });
    expect(organizerView(row(db, first.id))).not.toHaveProperty("zcashmeSub");
    expect(row(db, ORG).zcashmeSub).toBeNull();
  });
});
