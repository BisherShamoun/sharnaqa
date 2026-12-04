// Normalise any date to UTC midnight so @db.Date comparisons are exact.
export function toDay(d: Date): Date {
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
  );
}

export function today(): Date {
  return toDay(new Date());
}

export function daysBetween(start: Date, end: Date): number {
  return (
    Math.round((toDay(end).getTime() - toDay(start).getTime()) / 86_400_000) + 1
  );
}
