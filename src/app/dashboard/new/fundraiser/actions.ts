"use server";
// Create a fundraiser for the logged-in organizer (ticket #8).
import { redirect } from "next/navigation";
import { getDb, schema } from "@/db";
import { newId, slugify } from "@/lib/ids";
import { getOrganizer } from "@/lib/session";
import { parseFundraiserForm, transliterate, type FundraiserFormState } from "./validate";

export async function createFundraiser(_prev: FundraiserFormState, formData: FormData): Promise<FundraiserFormState> {
  const org = await getOrganizer();
  if (!org) return { error: "loggedOut" };

  const str = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  const values = { title: str("title"), description: str("description"), goal: str("goal") };
  const parsed = parseFundraiserForm(values);
  if ("error" in parsed) return { error: parsed.error, values };

  const slug = slugify(transliterate(parsed.title));
  getDb()
    .insert(schema.offers)
    .values({
      id: newId(),
      organizerId: org.id,
      type: "fundraiser",
      slug,
      title: parsed.title,
      descriptionMd: parsed.description,
      priceKzt: null,
      goalKzt: parsed.goalKzt,
      createdAt: Date.now(),
    })
    .run();
  redirect(`/o/${encodeURIComponent(slug)}`); // slugs may be Cyrillic; headers must be ASCII
}
