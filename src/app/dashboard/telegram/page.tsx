// /dashboard/telegram — Telegram bot settings (#39 paid channel access, #40 payment requests).
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { getDb, schema } from "@/db";
import { getOrganizer } from "@/lib/session";
import { bindingCount, botUsername, chatForOffer, tgUsersOfOrganizer } from "@/lib/tg/access";
import { Button, ButtonLink, Note, Status } from "@/components/ui";
import { Padlock } from "@/components/art";
import { ChatCodeButton, LinkAccountButton } from "./CodeButtons";
import { unlinkChatAction, unlinkUserAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TelegramPage() {
  const t = await getTranslations("telegram.dash");
  const td = await getTranslations("dashboard");
  const org = await getOrganizer();
  if (!org) {
    return (
      <main className="zp-center flex flex-col gap-4">
        <h1 className="text-display-md">{t("title")}</h1>
        <div>
          <ButtonLink href="/login" variant="primary" size="lg">{td("loginCta")}</ButtonLink>
        </div>
      </main>
    );
  }
  const db = getDb();
  const bot = botUsername(db);
  const linkedUsers = tgUsersOfOrganizer(db, org.id);
  const offers = db.select().from(schema.offers).where(eq(schema.offers.organizerId, org.id)).orderBy(schema.offers.createdAt).all();

  return (
    <main className="flex flex-col gap-8">
      <Link href="/dashboard" className="text-label text-text-muted underline underline-offset-3">← {t("back")}</Link>

      <section className="zp-block zp-block--ink gap-4 overflow-hidden lg:min-h-[260px]">
        <p className="text-label">{t("eyebrow")}{bot ? ` · @${bot}` : ""}</p>
        <h1 className="max-w-[40rem] text-display-md lg:text-display-lg text-balance">{t("title")}</h1>
        <p className="max-w-[36rem] text-body-lg text-text-muted">{t("lead")}</p>
        {!bot && <Status kind="warning">{t("botOff")}</Status>}
        <Padlock className="pointer-events-none absolute -right-4 -bottom-6 !w-44 max-lg:hidden" />
      </section>

      <div className="zp-split items-start">
        <section className="zp-panel">
          <h2 className="text-title-lg">{t("account")}</h2>
          <p className="text-text-muted">{t("accountBody", { bot: bot ?? "zpass_bot" })}</p>
          <Status kind={linkedUsers ? "verified" : "awaiting"}>{linkedUsers ? t("accountLinked", { n: linkedUsers }) : t("accountNone")}</Status>
          {!org.ufvk ? (
            <Note tone="alert">{t("noWallet")}</Note>
          ) : bot ? (
            <div className="flex flex-wrap items-center gap-3">
              <LinkAccountButton bot={bot} />
              {linkedUsers > 0 && (
                <form action={unlinkUserAction}>
                  <Button type="submit" variant="text">{t("unlink")}</Button>
                </form>
              )}
            </div>
          ) : null}
          <Note>{t("linkAccountHint")}</Note>
        </section>

        <section className="zp-block zp-block--accent gap-4">
          <h2 className="text-title-lg">{t("chats")}</h2>
          <p>{t("chatsBody")}</p>
          <p className="text-body-strong">{t("privacy")}</p>
        </section>
      </div>

      <section className="zp-panel">
        <h2 className="text-title-lg">{t("chats")}</h2>
        {offers.length === 0 ? (
          <p className="text-text-muted">{t("noOffers")}</p>
        ) : (
          <ul className="zp-list zp-list--flush">
            {offers.map((o) => {
              const chat = chatForOffer(db, o.id);
              const deep = bot ? `https://t.me/${bot}?start=j_${o.id}` : null;
              return (
                <li key={o.id} className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-body-strong break-words">{o.title}</span>
                    {chat ? (
                      <Status kind="verified">
                        {chat.chatTitle ?? chat.chatId} · {t("colJoined")}: {bindingCount(db, o.id)}
                      </Status>
                    ) : (
                      <Status kind="awaiting">{t("notLinked")}</Status>
                    )}
                    {chat && deep && (
                      <span className="flex flex-col">
                        <span className="text-caption text-text-muted">{t("buyerLink")}</span>
                        <code className="font-mono text-code break-all select-all">{deep}</code>
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {bot && <ChatCodeButton offerId={o.id} />}
                    {chat && (
                      <form action={unlinkChatAction}>
                        <input type="hidden" name="offerId" value={o.id} />
                        <Button type="submit" variant="text" size="sm">{t("unlinkChat")}</Button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
