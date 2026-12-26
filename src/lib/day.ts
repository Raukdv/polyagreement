/*
 * Calendar days as "YYYY-MM-DD" strings (review dates, reminders). They have
 * no time or time zone: format them in UTC so they never shift a day.
 */

export function formatDay(lang: string, day: string, style: "medium" | "long" = "medium"): string {
  return new Intl.DateTimeFormat(lang, { dateStyle: style, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
}

function toDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today in the person's own calendar, plus some days or months. */
export function dayFromToday({ days = 0, months = 0 }: { days?: number; months?: number }): string {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  if (months) date.setMonth(date.getMonth() + months);
  if (days) date.setDate(date.getDate() + days);
  return toDay(date);
}
