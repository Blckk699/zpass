// The gold block beside organizer sign-in (/dashboard logged out, /login): what an organizer gets, so the second
// column carries the offer and the page has no empty half.
import { getTranslations } from "next-intl/server";
import { TicketStack } from "@/components/art";
import { Icon } from "@/components/ui/Icon";

const POINTS = ["wallet", "buyers", "door"] as const;

export async function OrganizerPitch({ as: As = "h2" }: { as?: "h1" | "h2" }) {
  const t = await getTranslations("dashboard");
  return (
    <aside className="zp-block zp-block--accent gap-6 overflow-hidden lg:min-h-[440px]">
      <As className="text-display-md lg:text-display-lg">{t("pitchTitle")}</As>
      <ul className="zp-ticks text-body-lg">
        {POINTS.map((p) => (
          <li key={p}>
            <span className="zp-tick" aria-hidden><Icon name="check" /></span>
            {t(`pitchPoints.${p}`)}
          </li>
        ))}
      </ul>
      <TicketStack className="mt-auto -mb-10 ml-auto !w-[220px] max-lg:hidden lg:-mr-4 lg:!w-[280px]" />
    </aside>
  );
}
