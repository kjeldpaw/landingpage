import { z } from 'astro/zod';

/**
 * A date known to the year or to the month, as written in content files:
 * `2015` or `2021-01`. Content often only knows the year.
 */
export interface Period {
  year: number;
  /** 1–12, or undefined when only the year is known. */
  month?: number;
}

/** A start and an optional end; no end means it is still running. */
export interface Span {
  start: Period;
  end?: Period;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

function parseYearMonth(value: string): Period {
  const [year, month] = value.split('-').map(Number);
  return { year, month };
}

/** Schema for a month, written `YYYY-MM` (quote it in YAML: `start: '2019-08'`). */
export const month = z
  .string()
  .regex(YEAR_MONTH, 'expected a month as YYYY-MM')
  .transform(parseYearMonth);

/** Schema for a year (`2015`) or year-month (`2021-01`) in YAML. */
export const period = z
  .union([
    z.number().int().min(1900).max(2100),
    z.string().regex(YEAR_MONTH, 'expected a year (2015) or year-month (2021-01)'),
  ])
  .transform((value): Period => (typeof value === 'number' ? { year: value } : parseYearMonth(value)));

/** The first moment after the period has ended (the start of the next month or year). */
function endOf({ year, month }: Period): Date {
  return month === undefined ? new Date(year + 1, 0, 1) : new Date(year, month, 1);
}

/** Whether the whole period lies before `now`. A period that is still running has not passed. */
export function hasPassed(p: Period, now: Date): boolean {
  return endOf(p) <= now;
}

/** Newest first. */
export function compareNewestFirst(a: Period, b: Period): number {
  return b.year - a.year || (b.month ?? 0) - (a.month ?? 0);
}

/** Newest first by start, then by end; a Span still running is newer than a finished one. */
export function compareSpansNewestFirst(a: Span, b: Span): number {
  const byStart = compareNewestFirst(a.start, b.start);
  if (byStart !== 0) return byStart;
  if (a.end && b.end) return compareNewestFirst(a.end, b.end);
  return Number(!b.end) - Number(!a.end);
}

/** `2015` or `Jan 2021`. */
export function formatPeriod({ year, month }: Period): string {
  return month === undefined ? `${year}` : `${MONTHS[month - 1]} ${year}`;
}

/** The machine-readable form, as in content files and `<time datetime>`: `2015` or `2021-01`. */
export function isoPeriod({ year, month }: Period): string {
  return month === undefined ? `${year}` : `${year}-${String(month).padStart(2, '0')}`;
}
