// Minimal Telegram Bot API client over plain fetch (#39, #40). The bot only depends on the `TgCall` function
// type, so tests inject a mock that records calls and returns canned results. The token never appears in logs.

export type TgCall = <T = unknown>(method: string, params?: Record<string, unknown>) => Promise<T>;

export class TgError extends Error {
  constructor(
    public method: string,
    public code: number | undefined,
    public description: string,
  ) {
    super(`telegram ${method}: ${code ?? "?"} ${description}`);
  }
}

export function createTgCall(token: string, fetchImpl: typeof fetch = fetch, base = "https://api.telegram.org"): TgCall {
  return async <T,>(method: string, params: Record<string, unknown> = {}): Promise<T> => {
    const res = await fetchImpl(`${base}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
      // Long polling holds the request open up to `timeout` seconds; leave room on top.
      signal: AbortSignal.timeout(((Number(params.timeout) || 0) + 15) * 1000),
    });
    const body = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; error_code?: number; description?: string } | null;
    if (!body?.ok) throw new TgError(method, body?.error_code ?? res.status, body?.description ?? "bad response");
    return body.result as T;
  };
}

// ---- the subset of Bot API types the bot reads ----

export interface TgUser {
  id: number;
  is_bot?: boolean;
  username?: string;
  first_name?: string;
  language_code?: string;
}

export interface TgChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
  title?: string;
}

export interface TgMessage {
  message_id: number;
  from?: TgUser;
  chat: TgChat;
  text?: string;
}

export interface TgInlineQuery {
  id: string;
  from: TgUser;
  query: string;
}

export interface TgChatJoinRequest {
  chat: TgChat;
  from: TgUser;
  user_chat_id: number;
}

export interface TgUpdate {
  update_id: number;
  message?: TgMessage;
  channel_post?: TgMessage;
  inline_query?: TgInlineQuery;
  chat_join_request?: TgChatJoinRequest;
}

export interface TgChatMember {
  status: "creator" | "administrator" | "member" | "restricted" | "left" | "kicked";
  can_invite_users?: boolean;
}

export type InlineKeyboard = { inline_keyboard: { text: string; url: string }[][] };
