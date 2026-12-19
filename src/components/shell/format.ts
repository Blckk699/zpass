export function formatKzt(amount: number, locale: string): string {
  const tag = locale === "kk" ? "kk-KZ" : locale === "ru" ? "ru-RU" : "en-US";
  return `${new Intl.NumberFormat(tag).format(amount)} ₸`;
}
