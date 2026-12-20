// #63: periodic cleanup of rows nobody can use any more. Run by the worker (scripts/worker.ts) about once an hour.
// Deletes only what is provably dead: never a paid order, an order that received anything, or a row another row
// still points to. Server-side only.
import { sql } from "drizzle-orm";
import { getDb, type DB } from "../db";
import { ORDER_MAX_AGE_MS } from "./payment";

/**
 * An unpaid order whose address never received anything is removed this long after creation. Twice the order
 * deadline: a payment that arrives late still finds its order and is shown as late instead of vanishing.
 */
export const UNPAID_ORDER_RETENTION_MS = 2 * ORDER_MAX_AGE_MS;
/** Finished or expired challenges, Telegram joins and link codes are kept a day for support, then removed. */
export const SHORT_LIVED_RETENTION_MS = 24 * 60 * 60 * 1000;
/** Telegram payment requests where no share received anything are removed after 30 days. */
export const TG_REQUEST_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

export interface CleanupResult {
  orders: number;
  challenges: number;
  accessSessions: number;
  accountSessions: number;
  tgJoins: number;
  tgLinkCodes: number;
  tgRequests: number;
}

const changes = (r: unknown) => Number((r as { changes?: number | bigint }).changes ?? 0);

export function cleanup(db: DB = getDb(), now = Date.now()): CleanupResult {
  return db.transaction((tx) => {
    const orders = changes(
      tx.run(sql`
        DELETE FROM orders
        WHERE status = 'awaiting' AND received_zat = 0 AND first_seen_at IS NULL AND txid IS NULL
          AND created_at < ${now - UNPAID_ORDER_RETENTION_MS}
          AND NOT EXISTS (SELECT 1 FROM checkins c WHERE c.order_id = orders.id)
          AND NOT EXISTS (SELECT 1 FROM access_sessions a WHERE a.order_id = orders.id)`),
    );
    const accessSessions = changes(tx.run(sql`DELETE FROM access_sessions WHERE expires_at < ${now}`));
    // Membership entries reference their challenge (the entry log), so those challenges stay.
    const challenges = changes(
      tx.run(sql`
        DELETE FROM challenges
        WHERE expires_at < ${now - SHORT_LIVED_RETENTION_MS}
          AND NOT EXISTS (SELECT 1 FROM membership_entries m WHERE m.challenge_id = challenges.id)`),
    );
    const accountSessions = changes(tx.run(sql`DELETE FROM account_sessions WHERE expires_at < ${now}`));
    const tgJoins = changes(tx.run(sql`DELETE FROM tg_joins WHERE expires_at < ${now - SHORT_LIVED_RETENTION_MS}`));
    const tgLinkCodes = changes(
      tx.run(sql`DELETE FROM tg_link_codes WHERE expires_at < ${now - SHORT_LIVED_RETENTION_MS}`),
    );
    const deadRequest = sql`
      tg_requests.created_at < ${now - TG_REQUEST_RETENTION_MS}
      AND NOT EXISTS (SELECT 1 FROM tg_request_slots s WHERE s.request_id = tg_requests.id AND (s.received_zat > 0 OR s.status IN ('seen', 'paid')))`;
    tx.run(sql`DELETE FROM tg_request_slots WHERE request_id IN (SELECT id FROM tg_requests WHERE ${deadRequest})`);
    const tgRequests = changes(tx.run(sql`DELETE FROM tg_requests WHERE ${deadRequest}`));
    return { orders, challenges, accessSessions, accountSessions, tgJoins, tgLinkCodes, tgRequests };
  });
}
