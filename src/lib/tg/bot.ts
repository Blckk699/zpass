// ZPass Telegram bot logic (#39 paid chat access, #40 payment requests). Transport-free: `handleUpdate` takes one
// Bot API update, `tick` does the periodic work (send invites for admitted passes, sync shares, notify requesters).
// Telegram I/O goes through the injected `call`, so tests run it against a mock. The bot never holds funds or keys.
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { schema, type DB } from "../../db";
import { fingerprint, zatToZec } from "../protocol";
import type { Zecd } from "../zecd";
import type { InlineKeyboard, TgCall, TgChatJoinRequest, TgChatMember, TgInlineQuery, TgMessage, TgUpdate, TgUser } from "./api";
import {
  INVITE_TTL_MS,
  consumeLinkCode,
  createJoin,
  hasBindingForChat,
  linkChat,
  linkOrganizerUser,
  markInviteSent,
  offersForChat,
  organizerForTgUser,
  peekLinkCode,
  pendingInvites,
  setState,
  hasFreshInvite,
  joinCode,
  pendingRemovals,
} from "./access";
import { isLinkCode, parseCommand, parseRequest, parseStartPayload, shareKzt, shareZat, type ParsedRequest } from "./parse";
import { createRequest, markNotified, organizersWithOpenShares, paidCountOf, pendingPaidNotices, syncShares } from "./requests";

type Lang = "en" | "ru" | "kk";
type Strings = Record<string, string>;

const cache = new Map<Lang, Strings>();
function strings(lang: Lang): Strings {
  let s = cache.get(lang);
  if (!s) {
    const read = (l: Lang): Strings => {
      try {
        return JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", l, "telegram.json"), "utf8")).bot ?? {};
      } catch {
        return {};
      }
    };
    s = lang === "en" ? read("en") : { ...read("en"), ...read(lang) };
    cache.set(lang, s);
  }
  return s;
}

export function langOf(user?: TgUser): Lang {
  const c = (user?.language_code ?? "").slice(0, 2).toLowerCase();
  return c === "ru" ? "ru" : c === "kk" ? "kk" : "en";
}

/** Bot message text in the user's language, `{name}` placeholders filled. */
export function tr(lang: Lang, key: string, vars: Record<string, string | number> = {}): string {
  const raw = strings(lang)[key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

export function formatAmount(p: Extract<ParsedRequest, { ok: true }> | { currency: "kzt" | "zec"; amountKzt?: number | null; amountZat?: bigint | number | null }, lang: Lang): string {
  if (p.currency === "zec") return `${zatToZec(BigInt(p.amountZat ?? 0))} ZEC`;
  const tag = lang === "kk" ? "kk-KZ" : lang === "ru" ? "ru-RU" : "en-GB";
  return `${new Intl.NumberFormat(tag).format(p.amountKzt ?? 0).replace(/\u00a0|\u202f/g, " ")} ₸`;
}

/** Telegram rejects URL buttons that point at localhost or plain http, so links go in the text then. */
function buttonOk(url: string): boolean {
  return /^https:\/\//.test(url) && !/^https:\/\/(localhost|127\.|\[::1\])/.test(url);
}

function keyboard(text: string, url: string): { reply_markup?: InlineKeyboard } {
  return buttonOk(url) ? { reply_markup: { inline_keyboard: [[{ text, url }]] } } : {};
}

export interface BotDeps {
  call: TgCall;
  db: DB;
  /** Public web origin for links, e.g. https://zpass.systm.kz (ZPASS_PUBLIC_URL). */
  publicUrl: string;
  zecd?: Pick<Zecd, "listTx">;
  now?: () => number;
  log?: (msg: string) => void;
  /** How often tick() syncs shares with the wallets. */
  shareSyncMs?: number;
  /** #66: how often expired members are removed from linked chats (default 5 min). */
  removalsMs?: number;
}

export class ZpassBot {
  username = "";
  botId = 0;
  private lastShareSync = 0;
  private lastRemovals = 0;
  constructor(private d: BotDeps) {}

  private now() {
    return (this.d.now ?? Date.now)();
  }
  private log(m: string) {
    (this.d.log ?? console.log)(m);
  }
  private url(p: string) {
    return this.d.publicUrl.replace(/\/$/, "") + p;
  }
  private send(chatId: number | string, text: string, extra: Record<string, unknown> = {}) {
    return this.d.call("sendMessage", { chat_id: chatId, text, link_preview_options: { is_disabled: true }, ...extra });
  }

  /** getMe; stores the username so the web app can build t.me links. */
  async init() {
    const me = await this.d.call<TgUser>("getMe");
    this.username = me.username ?? "";
    this.botId = me.id;
    setState(this.d.db, "username", this.username, this.now());
    return me;
  }

  joinDeepLink(offerId: string) {
    return `https://t.me/${this.username}?start=j_${offerId}`;
  }

  async handleUpdate(u: TgUpdate): Promise<void> {
    if (u.inline_query) return this.onInline(u.inline_query);
    if (u.chat_join_request) return this.onJoinRequest(u.chat_join_request);
    const msg = u.message ?? u.channel_post;
    if (!msg?.text) return;
    const cmd = parseCommand(msg.text);
    if (cmd?.to && cmd.to !== this.username.toLowerCase()) return; // addressed to another bot
    if (msg.chat.type === "private") return this.onPrivate(msg, cmd);
    if (cmd?.name === "link") return this.onLinkChat(msg, cmd.arg);
  }

  // ---- private chat ----

  private async onPrivate(msg: TgMessage, cmd: ReturnType<typeof parseCommand>) {
    const lang = langOf(msg.from);
    const userId = String(msg.from?.id ?? msg.chat.id);
    if (cmd?.name === "start") {
      const p = parseStartPayload(cmd.arg);
      if (p.kind === "join") return this.startJoin(msg.chat.id, userId, p.offerId, lang);
      if (p.kind === "link") return this.linkUser(msg.chat.id, userId, p.code, lang);
      return void (await this.send(msg.chat.id, tr(lang, "help", { bot: this.username })));
    }
    if (cmd?.name === "request") return this.commandRequest(msg.chat.id, userId, cmd.arg, lang);
    await this.send(msg.chat.id, tr(lang, "help", { bot: this.username }));
  }

  private async startJoin(chatId: number, userId: string, offerId: string, lang: Lang) {
    const r = createJoin(this.d.db, offerId, userId, this.now());
    if (!r.ok) return void (await this.send(chatId, tr(lang, r.error === "not_linked" ? "joinNotLinked" : "joinUnknown")));
    const link = this.url(`/tg/join/${r.id}`);
    // #66: the page shows the same code; whoever got this link from someone else will not see it in their own chat.
    await this.send(
      chatId,
      tr(lang, "joinIntro", { offer: r.offer.title, chat: r.chatTitle ?? "—", link, code: joinCode(r.id) }),
      keyboard(tr(lang, "joinButton"), link),
    );
  }

  private async linkUser(chatId: number, userId: string, code: string, lang: Lang) {
    const row = consumeLinkCode(this.d.db, code, "user", this.now());
    if (!row) return void (await this.send(chatId, tr(lang, "codeBad")));
    linkOrganizerUser(this.d.db, userId, row.organizerId, this.now());
    const org = this.d.db.select().from(schema.organizers).where(eq(schema.organizers.id, row.organizerId)).get();
    await this.send(chatId, tr(lang, "linkedUser", { name: org?.profileName ?? "", bot: this.username }));
  }

  private async commandRequest(chatId: number, userId: string, arg: string, lang: Lang) {
    const org = organizerForTgUser(this.d.db, userId);
    if (!org) return void (await this.send(chatId, tr(lang, "requestNotOrganizer")));
    if (!org.ufvk) return void (await this.send(chatId, tr(lang, "requestNoWallet")));
    const parsed = parseRequest(arg);
    if (!parsed.ok) return void (await this.send(chatId, tr(lang, "requestUsage")));
    const { id } = createRequest(this.d.db, { organizerId: org.id, tgUserId: userId, parsed }, this.now());
    const card = this.requestCard(parsed, org.profileName, id, lang);
    await this.send(chatId, card.text, keyboard(tr(lang, "requestButton"), card.link));
  }

  requestCard(parsed: Extract<ParsedRequest, { ok: true }>, who: string, id: string, lang: Lang) {
    const link = this.url(`/tg/r/${id}`);
    const amount = formatAmount(parsed, lang);
    const share =
      parsed.currency === "kzt"
        ? formatAmount({ currency: "kzt", amountKzt: shareKzt(parsed.amountKzt, parsed.parts) }, lang)
        : formatAmount({ currency: "zec", amountZat: shareZat(parsed.amountZat, parsed.parts) }, lang);
    const text = tr(lang, "requestCard", {
      who,
      amount,
      note: parsed.note ? ` — ${parsed.note}` : "",
      split: parsed.parts > 1 ? tr(lang, "requestSplit", { n: parsed.parts, share }) : "",
      link,
    });
    return { text, link, amount, share };
  }

  // ---- inline mode: `@bot 5000 for dinner` ----

  private async onInline(q: TgInlineQuery) {
    const lang = langOf(q.from);
    const userId = String(q.from.id);
    const base = { inline_query_id: q.id, cache_time: 0, is_personal: true };
    const org = organizerForTgUser(this.d.db, userId);
    if (!org || !org.ufvk) {
      return void (await this.d.call("answerInlineQuery", { ...base, results: [], button: { text: tr(lang, "inlineLink"), start_parameter: "help" } }));
    }
    const parsed = parseRequest(q.query);
    if (!parsed.ok) {
      return void (await this.d.call("answerInlineQuery", { ...base, results: [], button: { text: tr(lang, "inlineHint"), start_parameter: "help" } }));
    }
    const { id } = createRequest(this.d.db, { organizerId: org.id, tgUserId: userId, parsed }, this.now());
    const card = this.requestCard(parsed, org.profileName, id, lang);
    const title =
      parsed.parts > 1 ? tr(lang, "inlineSplitTitle", { amount: card.amount, n: parsed.parts }) : tr(lang, "inlineTitle", { amount: card.amount });
    await this.d.call("answerInlineQuery", {
      ...base,
      results: [
        {
          type: "article",
          id: id.slice(0, 32),
          title,
          description: tr(lang, "inlineDesc", { note: parsed.note || "ZPass" }),
          url: buttonOk(card.link) ? card.link : undefined,
          input_message_content: { message_text: card.text, link_preview_options: { is_disabled: true } },
          ...keyboard(tr(lang, "requestButton"), card.link),
        },
      ],
    });
  }

  // ---- linking a channel/group to an offer: `/link <code>` posted in the chat ----

  private async onLinkChat(msg: TgMessage, arg: string) {
    const lang = langOf(msg.from);
    const chatId = String(msg.chat.id);
    if (!isLinkCode(arg) || !peekLinkCode(this.d.db, arg, "chat", this.now())) {
      return void (await this.send(msg.chat.id, tr(lang, "codeBad")));
    }
    let member: TgChatMember | null = null;
    try {
      member = await this.d.call<TgChatMember>("getChatMember", { chat_id: msg.chat.id, user_id: this.botId });
    } catch {
      member = null;
    }
    const canInvite = member?.status === "creator" || (member?.status === "administrator" && member.can_invite_users !== false);
    if (!canInvite) return void (await this.send(msg.chat.id, tr(lang, "chatNoRights", { code: arg.trim().toLowerCase() })));
    const row = consumeLinkCode(this.d.db, arg, "chat", this.now());
    if (!row?.offerId) return void (await this.send(msg.chat.id, tr(lang, "codeBad")));
    linkChat(this.d.db, row.offerId, chatId, msg.chat.title ?? null, this.now());
    const offer = this.d.db.select().from(schema.offers).where(eq(schema.offers.id, row.offerId)).get();
    await this.send(msg.chat.id, tr(lang, "chatLinked", { offer: offer?.title ?? "", link: this.joinDeepLink(row.offerId) }));
  }

  // ---- join requests (chats with "approve new members") ----

  private async onJoinRequest(r: TgChatJoinRequest) {
    const chatId = String(r.chat.id);
    const offers = offersForChat(this.d.db, chatId);
    if (!offers.length) return; // not a ZPass chat: leave the request to the admins
    if (hasBindingForChat(this.d.db, chatId, String(r.from.id), this.now())) {
      await this.d.call("approveChatJoinRequest", { chat_id: r.chat.id, user_id: r.from.id });
      return;
    }
    const lang = langOf(r.from);
    const link = this.joinDeepLink(offers[0]);
    await this.send(r.user_chat_id, tr(lang, "joinRequestDm", { chat: r.chat.title ?? "—", link }), keyboard(tr(lang, "joinButton"), link)).catch(
      () => undefined,
    );
  }

  // ---- periodic work ----

  async tick(): Promise<void> {
    const now = this.now();
    setState(this.d.db, "heartbeat", String(now), now);
    await this.sendInvites();
    if (now - this.lastRemovals >= (this.d.removalsMs ?? 5 * 60_000)) {
      this.lastRemovals = now;
      await this.removeMembers();
    }
    if (this.d.zecd && now - this.lastShareSync >= (this.d.shareSyncMs ?? 15_000)) {
      this.lastShareSync = now;
      for (const orgId of organizersWithOpenShares(this.d.db)) {
        await syncShares(this.d.db, orgId, this.d.zecd, now).catch((e) => this.log(`bot: share sync failed: ${e instanceof Error ? e.message : e}`));
      }
    }
    await this.notifyPaid();
  }

  /**
   * #66: remove accounts whose membership expired or whose pass moved to another account (ban + unban = kick without a
   * lasting ban). Skipped if the account still holds another valid pass for that chat.
   */
  async removeMembers() {
    for (const r of pendingRemovals(this.d.db, this.now())) {
      if (hasBindingForChat(this.d.db, r.chatId, r.tgUserId, this.now())) {
        setState(this.d.db, r.doneKey, r.doneValue, this.now());
        continue;
      }
      try {
        await this.d.call("banChatMember", { chat_id: r.chatId, user_id: Number(r.tgUserId), until_date: Math.floor(this.now() / 1000) + 60 });
        await this.d.call("unbanChatMember", { chat_id: r.chatId, user_id: Number(r.tgUserId), only_if_banned: true });
        setState(this.d.db, r.doneKey, r.doneValue, this.now());
      } catch (e) {
        this.log(`bot: remove member failed: ${e instanceof Error ? e.message : e}`);
      }
    }
  }

  /**
   * For every admitted pass: an invite that only creates a join request (#66). Anyone can open it, but the bot
   * approves the request only for the Telegram account the pass is bound to, so a forwarded link admits nobody else.
   * While a fresh invite is outstanding for this account and offer, no new link is made.
   */
  async sendInvites() {
    for (const p of pendingInvites(this.d.db)) {
      const now = this.now();
      markInviteSent(this.d.db, p.id, now); // once, even if Telegram fails: the buyer can ask again via the deep link
      const lang: Lang = "en";
      if (hasFreshInvite(this.d.db, p.tgUserId, p.offerId, p.id, now)) {
        await this.send(p.tgUserId, tr(lang, "inviteStillValid", { chat: p.chatTitle ?? "—" })).catch(() => undefined);
        continue;
      }
      const order = this.d.db.select({ orderId: schema.tgJoins.orderId }).from(schema.tgJoins).where(eq(schema.tgJoins.id, p.id)).get();
      const pubkey = order?.orderId
        ? this.d.db.select({ pk: schema.orders.pubkey }).from(schema.orders).where(eq(schema.orders.id, order.orderId)).get()?.pk
        : undefined;
      try {
        const link = await this.d.call<{ invite_link: string }>("createChatInviteLink", {
          chat_id: p.chatId,
          name: `ZPass ${pubkey ? fingerprint(pubkey).slice(0, 8) : ""}`.trim(),
          creates_join_request: true,
          expire_date: Math.floor((now + INVITE_TTL_MS) / 1000),
        });
        await this.send(p.tgUserId, tr(lang, "inviteSent", { chat: p.chatTitle ?? "—", link: link.invite_link }), {
          reply_markup: { inline_keyboard: [[{ text: tr(lang, "inviteButton"), url: link.invite_link }]] },
        });
      } catch (e) {
        this.log(`bot: invite failed: ${e instanceof Error ? e.message : e}`);
        await this.send(p.tgUserId, tr(lang, "inviteFailed", { chat: p.chatTitle ?? "—" })).catch(() => undefined);
      }
    }
  }

  /** Tell the requester in Telegram when a share turns paid (watch-only sync). */
  async notifyPaid() {
    for (const { slot, request } of pendingPaidNotices(this.d.db)) {
      markNotified(this.d.db, request.id, slot.idx, this.now());
      const lang: Lang = "en";
      const paid = paidCountOf(this.d.db, request.id);
      const amount = zatToZec(slot.receivedZat);
      const note = request.note || "ZPass";
      const text =
        request.parts > 1
          ? tr(lang, "paidNotice", { i: slot.idx + 1, n: request.parts, note, amount, paid })
          : tr(lang, "paidNoticeSingle", { note, amount });
      const link = this.url(`/tg/r/${request.id}`);
      await this.send(request.tgUserId, `${text}\n${link}`).catch((e) => this.log(`bot: notice failed: ${e instanceof Error ? e.message : e}`));
    }
  }
}

