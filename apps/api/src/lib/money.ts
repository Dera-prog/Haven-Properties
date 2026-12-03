export const KOBO = 100;
export const AGENT_FEE_RATE = 0.05;

export function todayISO(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = new Date(fromISO + "T00:00:00Z").getTime();
  const to = new Date(toISO + "T00:00:00Z").getTime();
  return Math.round((to - from) / 86_400_000);
}

export function monthLabel(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function addMonthsISO(iso: string, months: number): string {
  const d = new Date(iso + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
}

export function monthlyEquivalentKobo(rentKobo: number, frequency: string): number {
  switch (frequency) {
    case "annual":
      return Math.round(rentKobo / 12);
    case "biannual":
      return Math.round(rentKobo / 6);
    case "quarterly":
      return Math.round(rentKobo / 3);
    default:
      return rentKobo;
  }
}

export function frequencyMonths(frequency: string): number {
  switch (frequency) {
    case "annual":
      return 12;
    case "biannual":
      return 6;
    case "quarterly":
      return 3;
    default:
      return 1;
  }
}

export function receiptReference(): string {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `HVN-${year}-${suffix}`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
