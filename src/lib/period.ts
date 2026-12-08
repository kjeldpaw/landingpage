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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Schema for a year (`2015`) or year-month (`2021-01`) in YAML. */
export const period = z
  .union([
    z.number().int().min(1900).max(2100),
    z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'expected a year (2015) or year-month (2021-01)'),
  ])
  .transform((value): Period => {
    if (typeof value === 'number') return { year: value };
    const [year, month] = value.split('-').map(Number);
    return { year, month };
  });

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

/** `2015` or `Jan 2021`. */
export function formatPeriod({ year, month }: Period): string {
  return month === undefined ? `${year}` : `${MONTHS[month - 1]} ${year}`;
}
