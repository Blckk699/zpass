// ZPass Telegram bot (#39 paid chat access, #40 payment requests). Long polling over the Bot API, no webhook.
// Usage: npm run bot. Needs TELEGRAM_BOT_TOKEN; exits cleanly with a log line if it is unset.
// Only one process may long-poll a bot token at a time.
import { getDb } from "../src/db";
import { createTgCall, TgError, type TgUpdate } from "../src/lib/tg/api";
import { ZpassBot } from "../src/lib/tg/bot";
import { Zecd } from "../src/lib/zecd";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!token) {
  console.log("bot: TELEGRAM_BOT_TOKEN is not set, the Telegram bot is off");
  process.exit(0);
}
const publicUrl = process.env.ZPASS_PUBLIC_URL?.trim() || `http://localhost:${process.env.PORT ?? 3000}`;
const TICK_MS = 3000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

let running = true;
for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => (running = false));

async function main() {
  const call = createTgCall(token!);
  const bot = new ZpassBot({ call, db: getDb(), publicUrl, zecd: new Zecd() });
  const me = await bot.init();
  console.log(`bot: @${me.username} polling, links to ${publicUrl}`);

  // Periodic work runs beside the long poll.
  (async () => {
    while (running) {
      await bot.tick().catch((e) => console.error("bot: tick failed:", e instanceof Error ? e.message : e));
      await sleep(TICK_MS);
    }
  })();

  let offset = 0;
  while (running) {
    try {
      const updates = await call<TgUpdate[]>("getUpdates", {
        offset,
        timeout: 20,
        allowed_updates: ["message", "channel_post", "inline_query", "chat_join_request"],
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        await bot.handleUpdate(u).catch((e) => console.error("bot: update failed:", e instanceof Error ? e.message : e));
      }
    } catch (e) {
      if (e instanceof TgError && e.code === 409) console.error("bot: another process is polling this token");
      else console.error("bot: poll failed:", e instanceof Error ? e.message : e);
      await sleep(5000);
    }
  }
  console.log("bot: stopped");
  process.exit(0);
}

main().catch((e) => {
  console.error("bot: fatal:", e instanceof Error ? e.message : e);
  process.exit(1);
});
