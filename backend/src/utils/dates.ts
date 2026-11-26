export function dayKey(d: Date | number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const asUtc = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const daysBetween = (a: string, b: string): number => Math.round((asUtc(b) - asUtc(a)) / 86_400_000);

/** Postgres DATE columns come back as midnight-UTC Date objects. */
export const dateOnlyKey = (d: Date | null | undefined): string | null => (d ? d.toISOString().slice(0, 10) : null);

export const keyToDate = (key: string): Date => new Date(asUtc(key));

export const addDays = (key: string, n: number): string => new Date(asUtc(key) + n * 86_400_000).toISOString().slice(0, 10);
