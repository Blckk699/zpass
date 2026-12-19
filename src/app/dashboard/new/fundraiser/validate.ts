// Pure validation for the new-fundraiser form (shared by the server action and tests).
export type FundraiserFormError = "errTitle" | "errDescription" | "errGoal" | "loggedOut";
/** `values` echoes the submitted fields so the form keeps them after a failed submit. */
export type FundraiserFormState = { error?: FundraiserFormError; values?: { title: string; description: string; goal: string } };

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 5000;
export const GOAL_MIN = 100;
export const GOAL_MAX = 1_000_000_000;

export interface FundraiserInput {
  title: string;
  description: string;
  goalKzt: number | null;
}

export function parseFundraiserForm(raw: { title: unknown; description: unknown; goal: unknown }):
  | FundraiserInput
  | { error: FundraiserFormError } {
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!title || title.length > TITLE_MAX) return { error: "errTitle" };
  const description = typeof raw.description === "string" ? raw.description.replace(/\r\n/g, "\n").trim() : "";
  if (description.length > DESCRIPTION_MAX) return { error: "errDescription" };
  const goalRaw = typeof raw.goal === "string" ? raw.goal.replace(/[\s\u00a0_]/g, "") : "";
  let goalKzt: number | null = null;
  if (goalRaw !== "") {
    if (!/^\d+$/.test(goalRaw)) return { error: "errGoal" };
    goalKzt = Number(goalRaw);
    if (goalKzt < GOAL_MIN || goalKzt > GOAL_MAX) return { error: "errGoal" };
  }
  return { title, description, goalKzt };
}

// Russian + Kazakh Cyrillic → Latin. Slugs stay ASCII: /o/<slug> currently 404s on percent-encoded
// non-ASCII params (see PR notes), and ASCII links survive copy-paste into any messenger.
const TRANSLIT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya", ә: "a", ғ: "g", қ: "q", ң: "n", ө: "o", ұ: "u", ү: "u", һ: "h", і: "i",
};

/** Title → ASCII text suitable for slugify(). Characters without a mapping are left to slugify (which drops them). */
export function transliterate(title: string): string {
  return [...title.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join("").replace(/[^\x00-\x7f]/g, "-");
}
