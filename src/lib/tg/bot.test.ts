// Bot flows end to end against an in-memory DB and a mocked Telegram API (no network).
import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { openDb, schema, type DB } from "../../db";
import { generatePassKey, type PassKey } from "../crypto";
import { fingerprint } from "../protocol";
import type { TgCall, TgUpdate } from "./api";
import {
  botUsername,
  consumeLinkCode,
  createJoin,
  createLinkCode,
  getJoinView,
  joinCode,
  linkChat,
  organizerForTgUser,
  respondJoin,
} from "./access";
import { ZpassBot } from "./bot";
import { applySlotTxs, claimSlot, createRequest, getRequestView, pickSlot, CLAIM_TTL_MS } from "./requests";
import { signTgJoin } from "./sign";
import type { ZTx } from "../zecd";

const T0 = 1_700_000_000_000;
const OFFER = "a".repeat(32);
const CHAT = "-1001234567890";
const BUYER = 555;
const ORGUSER = 777;
let db: DB;
let key: PassKey;
let calls: { method: string; params: Record<string, unknown> }[];
let now: number;
let bot: ZpassBot;
let memberStatus: string;

const call: TgCall = async <T,>(method: string, params: Record<string, unknown> = {}) => {
  calls.push({ method, params });
  const r: Record<string, unknown> = {
    getMe: { id: 42, is_bot: true, username: "zpass_test_bot" },
    getChatMember: { status: memberStatus, can_invite_users: true },
    createChatInviteLink: { invite_link: "https://t.me/+invite123" },
  };
  return (r[method] ?? true) as T;
};
const sent = (m = "sendMessage") => calls.filter((c) => c.method === m);
const pm = (text: string, from = BUYER): TgUpdate => ({
  update_id: 1,
  message: { message_id: 1, from: { id: from, language_code: "en" }, chat: { id: from, type: "private" }, text },
});

function addOrder(id: string, pubkey: string, status: "paid" | "awaiting" = "paid") {
  db.insert(schema.orders)
    .values({ id, offerId: OFFER, pubkey, address: `utest1${id}`, quoteZat: 1, quoteRateKzt: 1, quoteExpiresAt: T0, amountKzt: 1000, status, createdAt: T0 })
    .run();
}

beforeEach(async () => {
  db = openDb(":memory:");
  key = await generatePassKey();
  calls = [];
  now = T0;
  memberStatus = "administrator";
  db.insert(schema.organizers).values({ id: "org", profileName: "Aigerim", ufvk: "uviewtest", birthday: 1, zecdWallet: "w1", createdAt: T0 }).run();
  db.insert(schema.offers).values({ id: OFFER, organizerId: "org", type: "course", slug: "club", title: "Club", priceKzt: 1000, createdAt: T0 }).run();
  bot = new ZpassBot({ call, db, publicUrl: "https://zpass.example", now: () => now, log: () => {} });
  await bot.init();
});

describe("link codes", () => {
  it("are single-use, typed and expire", () => {
    const { code } = createLinkCode(db, { organizerId: "org", kind: "user" }, T0);
    expect(consumeLinkCode(db, code, "chat", T0)).toBeNull();
    expect(consumeLinkCode(db, code, "user", T0)?.organizerId).toBe("org");
    expect(consumeLinkCode(db, code, "user", T0)).toBeNull();
    const late = createLinkCode(db, { organizerId: "org", kind: "user" }, T0);
    expect(consumeLinkCode(db, late.code, "user", T0 + 16 * 60_000)).toBeNull();
  });
});

describe("#39 paid chat access", () => {
  it("stores the bot username from getMe", () => {
    expect(botUsername(db)).toBe("zpass_test_bot");
  });

  it("links a chat with /link <code> only when the bot can invite", async () => {
    const { code } = createLinkCode(db, { organizerId: "org", kind: "chat", offerId: OFFER }, T0);
    const post: TgUpdate = { update_id: 2, channel_post: { message_id: 1, chat: { id: Number(CHAT), type: "channel", title: "Club chat" }, text: `/link ${code}` } };
    memberStatus = "member";
    await bot.handleUpdate(post);
    expect(String(sent().at(-1)!.params.text)).toMatch(/admin/);
    memberStatus = "administrator";
    await bot.handleUpdate(post);
    expect(db.select().from(schema.tgChats).get()).toMatchObject({ offerId: OFFER, chatId: CHAT, chatTitle: "Club chat" });
    expect(String(sent().at(-1)!.params.text)).toContain(`https://t.me/zpass_test_bot?start=j_${OFFER}`);
  });

  it("deep link → signed challenge → single-use invite; one pass binds one account", async () => {
    linkChat(db, OFFER, CHAT, "Club chat", T0);
    addOrder("o1", key.pubkeyHex);
    await bot.handleUpdate(pm(`/start j_${OFFER}`));
    const join = db.select().from(schema.tgJoins).get()!;
    expect(join.tgUserId).toBe(String(BUYER));
    expect(String(sent().at(-1)!.params.text)).toContain(`https://zpass.example/tg/join/${join.id}`);
    expect(String(sent().at(-1)!.params.text)).toMatch(/channel owner will see the Telegram account/);

    const sig = await signTgJoin(key.secretHex, join.id, OFFER);
    expect(await respondJoin(db, join.id, { orderId: "o1", pubkey: key.pubkeyHex, sig }, now)).toEqual({ ok: true, fingerprint: fingerprint(key.pubkeyHex) });
    expect(getJoinView(db, join.id, now)?.status).toBe("ok");
    // answered once
    expect(await respondJoin(db, join.id, { orderId: "o1", pubkey: key.pubkeyHex, sig }, now)).toEqual({ ok: false, reason: "expired" });

    await bot.tick();
    const inv = calls.find((c) => c.method === "createChatInviteLink")!;
    // #66: a join-request link; the bot approves only the bound account, so forwarding it admits nobody else.
    expect(inv.params).toMatchObject({ chat_id: CHAT, creates_join_request: true });
    expect(inv.params).not.toHaveProperty("member_limit");
    expect(Number(inv.params.expire_date)).toBeGreaterThan(T0 / 1000);
    expect(sent().at(-1)!.params).toMatchObject({ chat_id: String(BUYER) });
    expect(String(sent().at(-1)!.params.text)).toContain("https://t.me/+invite123");
    await bot.tick();
    expect(calls.filter((c) => c.method === "createChatInviteLink")).toHaveLength(1);

    // The same pass from another Telegram account is refused.
    const other = createJoin(db, OFFER, "999", now);
    if (!other.ok) throw new Error();
    const sig2 = await signTgJoin(key.secretHex, other.id, OFFER);
    expect(await respondJoin(db, other.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: sig2 }, now)).toEqual({ ok: false, reason: "bound_elsewhere" });
    const row = db.select().from(schema.tgPassBindings).get()!;
    expect(row).toMatchObject({ passFingerprint: fingerprint(key.pubkeyHex), tgUserId: String(BUYER) });
  });

  it("rejects unpaid passes, wrong keys and expired challenges", async () => {
    linkChat(db, OFFER, CHAT, null, T0);
    addOrder("o2", key.pubkeyHex, "awaiting");
    const j = createJoin(db, OFFER, "1", T0);
    if (!j.ok) throw new Error();
    const sig = await signTgJoin(key.secretHex, j.id, OFFER);
    expect(await respondJoin(db, j.id, { orderId: "o2", pubkey: key.pubkeyHex, sig }, T0)).toEqual({ ok: false, reason: "not_paid" });

    addOrder("o3", key.pubkeyHex.replace(/.$/, (c) => (c === "0" ? "1" : "0")));
    const j2 = createJoin(db, OFFER, "1", T0);
    if (!j2.ok) throw new Error();
    const s2 = await signTgJoin(key.secretHex, j2.id, OFFER);
    expect(await respondJoin(db, j2.id, { orderId: "o3", pubkey: key.pubkeyHex, sig: s2 }, T0)).toEqual({ ok: false, reason: "bad_signature" });

    const j3 = createJoin(db, OFFER, "1", T0);
    if (!j3.ok) throw new Error();
    expect(await respondJoin(db, j3.id, { orderId: "o2", pubkey: key.pubkeyHex, sig }, T0 + 16 * 60_000)).toEqual({ ok: false, reason: "expired" });
  });

  it("tells the buyer when the offer has no chat", async () => {
    await bot.handleUpdate(pm(`/start j_${OFFER}`));
    expect(String(sent().at(-1)!.params.text)).toMatch(/no Telegram chat/);
  });

  it("approves join requests of bound accounts, DMs the deep link to others", async () => {
    linkChat(db, OFFER, CHAT, "Club chat", T0);
    db.insert(schema.tgPassBindings).values({ passFingerprint: "f1", offerId: OFFER, tgUserId: String(BUYER), boundAt: T0 }).run();
    const req = (id: number): TgUpdate => ({
      update_id: 3,
      chat_join_request: { chat: { id: Number(CHAT), type: "supergroup", title: "Club chat" }, from: { id }, user_chat_id: id },
    });
    await bot.handleUpdate(req(BUYER));
    expect(calls.at(-1)).toMatchObject({ method: "approveChatJoinRequest", params: { user_id: BUYER } });
    await bot.handleUpdate(req(1000));
    expect(calls.at(-1)!.method).toBe("sendMessage");
    expect(String(calls.at(-1)!.params.text)).toContain(`start=j_${OFFER}`);
  });
});

describe("#40 payment requests", () => {
  async function linkOrg() {
    const { code } = createLinkCode(db, { organizerId: "org", kind: "user" }, T0);
    await bot.handleUpdate(pm(`/start o_${code}`, ORGUSER));
    expect(organizerForTgUser(db, String(ORGUSER))?.id).toBe("org");
  }

  it("refuses requests from accounts that are not linked organizers", async () => {
    await bot.handleUpdate(pm("/request 5000 dinner", 1));
    expect(String(sent().at(-1)!.params.text)).toMatch(/for ZPass organizers/);
    await bot.handleUpdate({ update_id: 9, inline_query: { id: "q", from: { id: 1 }, query: "5000" } });
    expect(calls.at(-1)).toMatchObject({ method: "answerInlineQuery", params: { results: [] } });
  });

  it("answers an inline query with a request card and reuses it while typing the same text", async () => {
    await linkOrg();
    const q = (query: string): TgUpdate => ({ update_id: 5, inline_query: { id: "q1", from: { id: ORGUSER, language_code: "en" }, query } });
    await bot.handleUpdate(q("20000 for dinner x4"));
    const ans = calls.at(-1)!;
    expect(ans.method).toBe("answerInlineQuery");
    const res = (ans.params.results as { title: string; input_message_content: { message_text: string } }[])[0];
    expect(res.title).toBe("Split 20,000 ₸ among 4");
    expect(res.input_message_content.message_text).toMatch(/Aigerim requests 20,000 ₸ — dinner\. Split among 4: 5,000 ₸ each\./);
    await bot.handleUpdate(q("20000 for dinner x4"));
    expect(db.select().from(schema.tgRequests).all()).toHaveLength(1);
    expect(db.select().from(schema.tgRequestSlots).all()).toHaveLength(4);
  });

  it("/request in a private chat is the fallback", async () => {
    await linkOrg();
    await bot.handleUpdate(pm("/request 0.01 zec pizza", ORGUSER));
    const r = db.select().from(schema.tgRequests).get()!;
    expect(r).toMatchObject({ currency: "zec", amountZat: 1_000_000, note: "pizza", parts: 1 });
    expect(String(sent().at(-1)!.params.text)).toContain(`https://zpass.example/tg/r/${r.id}`);
  });

  it("claims shares to fresh addresses of the requester's wallet, marks paid by watch-only sync, notifies once", async () => {
    await linkOrg();
    const { id } = createRequest(db, { organizerId: "org", tgUserId: String(ORGUSER), parsed: { ok: true, currency: "kzt", amountKzt: 9000, parts: 3, note: "kino" } }, T0);
    let n = 0;
    const wallets: string[] = [];
    const zecd = { newAddress: async (w: string) => (wallets.push(w), `utest1share${++n}`) };
    const a = await claimSlot(db, id, undefined, { zecd, rate: async () => 150_000, now: T0 });
    const b = await claimSlot(db, id, undefined, { zecd, rate: async () => 150_000, now: T0 });
    if (!a.ok) throw new Error();
    const again = await claimSlot(db, id, { idx: 0, token: a.slot.claimToken }, { zecd, rate: async () => 150_000, now: T0 });
    if (!a.ok || !b.ok || !again.ok) throw new Error();
    expect(wallets).toEqual(["w1", "w1"]);
    expect([a.slot.idx, b.slot.idx, again.slot.idx]).toEqual([0, 1, 0]);
    expect(a.slot.quoteZat).toBe(2_000_000); // 3000 ₸ at 150 000 ₸/ZEC
    expect(a.slot.uri).toBe("zcash:utest1share1?amount=0.02&message=kino");

    const tx = (address: string, amountZat: number, confirmations: number): ZTx => ({ txid: address, category: "receive", amountZat, address, outindex: 0, confirmations });
    expect(applySlotTxs(db, "org", [tx("utest1share1", 2_000_000, 0)], T0)).toBe(1);
    expect(getRequestView(db, id)!.slots[0].status).toBe("seen");
    applySlotTxs(db, "org", [tx("utest1share1", 2_000_000, 1), tx("utest1share2", 1_000, 3)], T0);
    const view = getRequestView(db, id)!;
    expect(view.slots.map((s) => s.status)).toEqual(["paid", "seen", "open"]);
    expect(view.paid).toBe(1);
    expect(JSON.stringify(view)).not.toContain("utest1");

    await bot.notifyPaid();
    await bot.notifyPaid();
    const notes = sent().filter((c) => c.params.chat_id === String(ORGUSER) && String(c.params.text).startsWith("Paid"));
    expect(notes).toHaveLength(1);
    expect(String(notes[0].params.text)).toMatch(/share 1 of 3 for “kino” \(0\.02 ZEC\)\. 1 of 3 paid/);
  });

  it("picks the browser's own share, then open ones, then abandoned claims", () => {
    const s = (idx: number, status: "open" | "awaiting" | "seen" | "paid", claimedAt: number | null = null, receivedZat = 0) => ({ idx, status, claimedAt, receivedZat });
    expect(pickSlot([s(0, "paid"), s(1, "open")], T0, 0)).toBe(1);
    expect(pickSlot([s(0, "awaiting", T0), s(1, "open")], T0, 0)).toBe(0);
    expect(pickSlot([s(0, "awaiting", T0), s(1, "seen", T0, 5)], T0 + 1000)).toBeNull();
    expect(pickSlot([s(0, "awaiting", T0), s(1, "awaiting", T0 - 1)], T0 + CLAIM_TTL_MS + 1)).toBe(1);
  });
});

it("ignores commands addressed to another bot", async () => {
  await bot.handleUpdate(pm("/start@other_bot"));
  expect(sent()).toHaveLength(0);
  expect(db.select().from(schema.tgJoins).where(eq(schema.tgJoins.offerId, OFFER)).all()).toHaveLength(0);
});

describe("#66 hardening", () => {
  const join = async (user: string, t = now) => {
    const j = createJoin(db, OFFER, user, t);
    if (!j.ok) throw new Error(j.error);
    return { id: j.id, sig: await signTgJoin(key.secretHex, j.id, OFFER) };
  };
  const request = (from: number) => ({
    update_id: 9,
    chat_join_request: { chat: { id: Number(CHAT), type: "supergroup" as const, title: "Club chat" }, from: { id: from }, user_chat_id: from, date: 0 },
  });

  beforeEach(() => {
    linkChat(db, OFFER, CHAT, "Club chat", T0);
    addOrder("o1", key.pubkeyHex);
  });

  it("shows the same check code in the bot and on the page", async () => {
    await bot.handleUpdate(pm(`/start j_${OFFER}`));
    const j = db.select().from(schema.tgJoins).get()!;
    expect(String(sent().at(-1)!.params.text)).toContain(joinCode(j.id));
    expect(getJoinView(db, j.id, now)?.code).toBe(joinCode(j.id));
    expect(joinCode(j.id)).toMatch(/^[A-Z2-9]{4}$/);
  });

  it("approves join requests only for the bound account; a forwarded link admits nobody else", async () => {
    const a = await join(String(BUYER));
    expect(await respondJoin(db, a.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: a.sig }, now)).toMatchObject({ ok: true });
    await bot.handleUpdate(request(BUYER) as unknown as TgUpdate);
    await bot.handleUpdate(request(4242) as unknown as TgUpdate);
    const approved = calls.filter((c) => c.method === "approveChatJoinRequest");
    expect(approved.map((c) => c.params.user_id)).toEqual([BUYER]);
  });

  it("does not make a second invite while the first is fresh", async () => {
    const a = await join(String(BUYER));
    await respondJoin(db, a.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: a.sig }, now);
    await bot.tick();
    const b = await join(String(BUYER));
    await respondJoin(db, b.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: b.sig }, now);
    await bot.tick();
    expect(calls.filter((c) => c.method === "createChatInviteLink")).toHaveLength(1);
    expect(String(sent().at(-1)!.params.text)).toMatch(/still valid/);
  });

  it("moves a pass only on request, and removes the old account from the chat", async () => {
    const a = await join(String(BUYER));
    await respondJoin(db, a.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: a.sig }, now);
    const b = await join("999");
    expect(await respondJoin(db, b.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: b.sig }, now)).toEqual({ ok: false, reason: "bound_elsewhere" });
    expect(await respondJoin(db, b.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: b.sig, rebind: true }, now)).toMatchObject({ ok: true });
    expect(db.select().from(schema.tgPassBindings).get()).toMatchObject({ tgUserId: "999" });
    await bot.tick();
    const ban = calls.find((c) => c.method === "banChatMember")!;
    expect(ban.params).toMatchObject({ chat_id: CHAT, user_id: BUYER });
    expect(calls.find((c) => c.method === "unbanChatMember")!.params).toMatchObject({ user_id: BUYER, only_if_banned: true });
    calls = [];
    now += 6 * 60_000;
    await bot.tick();
    expect(calls.filter((c) => c.method === "banChatMember")).toHaveLength(0); // done once
  });

  it("refuses expired memberships and removes their members", async () => {
    db.update(schema.offers).set({ type: "event", validityDays: 30 }).where(eq(schema.offers.id, OFFER)).run();
    db.update(schema.orders).set({ blockTime: T0, paidAt: T0 }).where(eq(schema.orders.id, "o1")).run();
    const a = await join(String(BUYER));
    expect(await respondJoin(db, a.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: a.sig }, now)).toMatchObject({ ok: true });

    now = T0 + 31 * 24 * 60 * 60_000; // the 30 days are over
    await bot.handleUpdate(request(BUYER) as unknown as TgUpdate);
    expect(calls.filter((c) => c.method === "approveChatJoinRequest")).toHaveLength(0);
    const late = await join(String(BUYER), now);
    expect(await respondJoin(db, late.id, { orderId: "o1", pubkey: key.pubkeyHex, sig: late.sig }, now)).toEqual({ ok: false, reason: "membership_expired" });
    await bot.tick();
    expect(calls.find((c) => c.method === "banChatMember")!.params).toMatchObject({ chat_id: CHAT, user_id: BUYER });
  });
});

describe("#66 split shares", () => {
  it("never gives one share to two payers, and needs the claim token to ask for a share again", async () => {
    db.insert(schema.tgOrganizerUsers).values({ tgUserId: String(ORGUSER), organizerId: "org", linkedAt: T0 }).run();
    const { id } = createRequest(db, { organizerId: "org", tgUserId: String(ORGUSER), parsed: { ok: true, currency: "zec", amountZat: 3_000_000n, parts: 2, note: "" } }, T0);
    let n = 0;
    const zecd = { newAddress: async () => `utest1race${++n}` };
    const d = { zecd, rate: async () => 150_000, now: T0 };
    const [a, b] = await Promise.all([claimSlot(db, id, undefined, d), claimSlot(db, id, undefined, d)]);
    if (!a.ok || !b.ok) throw new Error();
    expect(new Set([a.slot.idx, b.slot.idx]).size).toBe(2);
    expect(await claimSlot(db, id, undefined, d)).toEqual({ ok: false, error: "full" });
    // Someone with the link guesses the index: without the token they get nothing of a's share.
    const guess = await claimSlot(db, id, { idx: a.slot.idx, token: "0".repeat(64) }, d);
    expect(guess).toEqual({ ok: false, error: "full" });
    const mine = await claimSlot(db, id, { idx: a.slot.idx, token: a.slot.claimToken }, d);
    expect(mine.ok && mine.slot.uri).toBe(a.slot.uri);
  });
});

