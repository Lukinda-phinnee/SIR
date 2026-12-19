import { CURRENCY, LOCALE } from "./localization";
export const DISPLAY_TIME_ZONE = "Africa/Lubumbashi";

type DateInput = Date | string | null | undefined;
type NumericInput = number | string | { toString(): string } | null | undefined;

function asDate(value: DateInput): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: DateInput): string {
  const date = asDate(value);
  if (!date) return "—";

  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

export function formatDateTime(value: DateInput): string {
  const date = asDate(value);
  if (!date) return "—";

  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

export function formatDateInput(value: DateInput): string {
  const date = asDate(value);
  if (!date) return "";

  return new Intl.DateTimeFormat("fr-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

export function formatTimeInput(value: DateInput): string {
  const date = asDate(value);
  if (!date) return "";

  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}

export function formatCurrency(value: NumericInput): string {
  if (value === null || value === undefined || value === "") return "—";
  const amount = typeof value === "object" ? Number(value.toString()) : Number(value);
  if (!Number.isFinite(amount)) return "—";

  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }

  return new Intl.NumberFormat(LOCALE).format(value);
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(LOCALE, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatRelativeTime(
  value: DateInput,
  now: Date = new Date(),
): string {
  const date = asDate(value);
  if (!date) return "—";

  const diffSeconds = Math.round((now.getTime() - date.getTime()) / 1000);

  if (diffSeconds < 60) return "à l'instant";
  if (diffSeconds < 3600) {
    const minutes = Math.floor(diffSeconds / 60);
    return `il y a ${minutes} min`;
  }
  if (diffSeconds < 86_400) {
    const hours = Math.floor(diffSeconds / 3600);
    return `il y a ${hours} h`;
  }
  if (diffSeconds < 604_800) {
    const days = Math.floor(diffSeconds / 86_400);
    return `il y a ${days} j`;
  }

  return formatDate(date);
}

export function formatMonthLabel(value: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    month: "short",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(value);
}

export function formatLongMonthLabel(value: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    month: "long",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(value);
}

export function formatDateLong(value: DateInput): string {
  const date = asDate(value);
  if (!date) return "—";

  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  }).format(date);
}
