// Money and number formatting. Salaries are whole units of local currency.

// Locale per currency so amounts read the way people there write them
// (India groups in lakhs: 27,00,000).
const LOCALE_FOR_CURRENCY: Record<string, string> = { INR: "en-IN" };

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(currency: string, compact: boolean): Intl.NumberFormat {
  const key = `${currency}:${compact}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE_FOR_CURRENCY[currency] ?? "en-US", {
      style: "currency",
      currency,
      // compact keeps three significant figures: $1.03B, $863M, $39.2K
      ...(compact ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: 0, minimumFractionDigits: 0 }),
      notation: compact ? "compact" : "standard",
    });
    formatters.set(key, f);
  }
  return f;
}

export function formatMoney(
  amount: number | null | undefined,
  currency: string,
  { compact = false }: { compact?: boolean } = {},
): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return "—";
  return formatter(currency, compact).format(amount);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat("en-US").format(value);
}

/** 0.75 -> "25% below", 1.2 -> "20% above", 1 -> "at" the peer median. */
export function describeCompaRatio(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined) return "No peer data";
  const diff = Math.round((ratio - 1) * 100);
  if (diff === 0) return "At the peer median";
  return `${Math.abs(diff)}% ${diff < 0 ? "below" : "above"} the peer median`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

/** Whole years between an ISO date and today, for "4 years at the company". */
export function yearsSince(iso: string, today: Date = new Date()): number {
  const start = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  let years = today.getUTCFullYear() - start.getUTCFullYear();
  const beforeAnniversary =
    today.getUTCMonth() < start.getUTCMonth() ||
    (today.getUTCMonth() === start.getUTCMonth() && today.getUTCDate() < start.getUTCDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}

export const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Full-time",
  contractor: "Contractor",
};

export const WORK_MODE_LABELS: Record<string, string> = {
  onsite: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

// Country names that take "the" in running text: "in the United States".
const NEEDS_ARTICLE = new Set(["United States", "United Kingdom", "Netherlands"]);

export function countryInSentence(name: string): string {
  return NEEDS_ARTICLE.has(name) ? `the ${name}` : name;
}

/** "2026-11-01" -> "Nov" (or "Nov 2026" with the year). Parsed as a calendar date, not a UTC instant. */
export function formatMonth(iso: string, withYear = false): string {
  const [y, m] = iso.split("-").map(Number);
  const date = new Date(y!, (m ?? 1) - 1, 1);
  return date.toLocaleDateString("en-US", withYear ? { month: "short", year: "numeric" } : { month: "short" });
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined) return "—";
  return `${value.toFixed(digits)}%`;
}
