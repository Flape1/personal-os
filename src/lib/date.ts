export const todayKey = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

/** Whole days from today until `due` (negative = overdue). */
export function daysUntil(due: string) {
  const [y, m, d] = due.split("-").map(Number);
  const t = new Date();
  const a = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - a) / 86_400_000);
}

export function dueLabel(due: string) {
  const n = daysUntil(due);
  if (n < -1) return `${-n} days overdue`;
  if (n === -1) return "1 day overdue";
  if (n === 0) return "due today";
  if (n === 1) return "due tomorrow";
  if (n < 7) return `in ${n} days`;
  const [y, m, d] = due.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function dueTone(due: string) {
  const n = daysUntil(due);
  if (n < 0) return "text-red-400";
  if (n <= 1) return "text-amber-400";
  if (n <= 3) return "text-yellow-200/80";
  return "text-neutral-500";
}

/** The 7 day keys (Mon–Sun) of the week `offset` weeks from this one. */
export function weekDays(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(d);
    x.setDate(d.getDate() + i);
    return todayKey(x);
  });
}

export function shortDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
