export function naira(kobo: number, options: { compact?: boolean; decimals?: boolean } = {}): string {
  const amount = kobo / 100;
  if (options.compact) {
    const abs = Math.abs(amount);
    if (abs >= 1_000_000) {
      const value = amount / 1_000_000;
      return `₦${value % 1 === 0 ? value : value.toFixed(1)}M`;
    }
    if (abs >= 10_000) {
      const value = amount / 1_000;
      return `₦${value % 1 === 0 ? value : value.toFixed(0)}K`;
    }
  }
  return `₦${amount.toLocaleString("en-NG", {
    maximumFractionDigits: options.decimals ? 2 : 0,
    minimumFractionDigits: options.decimals ? 2 : 0,
  })}`;
}

export function dateLabel(iso: string): string {
  const date = new Date(iso.length === 10 ? iso + "T00:00:00Z" : iso);
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function dateTimeLabel(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return dateLabel(iso);
}

export function weeksBetween(startISO: string, endISO: string): number {
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  return Math.max(1, Math.round((end - start) / (7 * 86_400_000)));
}

export function monthInputValue(month?: string): string {
  if (month) return month;
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function todayInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function amountInput(kobo: number): string {
  return String(Math.round(kobo / 100));
}

export function parseNairaToKobo(value: string): number {
  const cleaned = value.replace(/[₦,\s]/g, "");
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function phoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 11);
}
