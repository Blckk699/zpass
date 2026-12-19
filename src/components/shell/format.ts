// Tenge: "5 000 ₸" with a thin no-break space between groups and before the sign, sign after, never in mono (README "Numbers").
export function formatKzt(amount: number, locale: string): string {
  const n = new Intl.NumberFormat(locale === "en" ? "en-US" : "ru-RU", { maximumFractionDigits: 0 })
    .format(amount)
    .replace(/[\s,\u00a0\u202f]/g, "\u202f");
  return `${n}\u202f₸`;
}

/** ZEC with 8 decimals and a point: "0.01584862". */
export function formatZec(zec: number): string {
  return zec.toFixed(8);
}
