/* Words for ages and due dates on the Dues screen. */

/** "Due in 5 days" / "Due today" / "12 days overdue". */
export function dueText(daysPastDue: number): string {
  if (daysPastDue < 0) return `Due in ${-daysPastDue} day${daysPastDue === -1 ? "" : "s"}`;
  if (daysPastDue === 0) return "Due today";
  return `${daysPastDue} day${daysPastDue === 1 ? "" : "s"} overdue`;
}

/** "Owed for 45 days" / "Owed since today". */
export const owedText = (days: number): string => (days <= 0 ? "Owed since today" : `Owed for ${days} day${days === 1 ? "" : "s"}`);

/** "18 Dec 2026" for a calendar date. */
export function dateText(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
