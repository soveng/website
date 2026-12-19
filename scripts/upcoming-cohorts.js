import { readFileSync } from 'node:fs';

export const upcomingCohorts = JSON.parse(readFileSync('content/upcoming-cohorts.json', 'utf8'));
const longMonth = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' });

export function cohortDates(cohort, includeYear = false, fullMonth = false) {
  const start = new Date(`${cohort.startDate}T12:00:00Z`);
  const end = new Date(`${cohort.endDate}T12:00:00Z`);
  const month = date => !fullMonth && date.getUTCMonth() === 8 ? 'Sep' : longMonth.format(date);
  const day = date => `${month(date)} ${date.getUTCDate()}`;
  if (start.getUTCFullYear() !== end.getUTCFullYear()) {
    return `${day(start)}, ${start.getUTCFullYear()} – ${day(end)}, ${end.getUTCFullYear()}`;
  }
  const dates = start.getUTCMonth() === end.getUTCMonth()
    ? `${day(start)}–${end.getUTCDate()}`
    : `${day(start)} – ${day(end)}`;
  return dates + (includeYear ? `, ${end.getUTCFullYear()}` : '');
}

export function formatEstimatedCost(value) {
  return Number.isFinite(value) && value > 0
    ? value.toLocaleString('en-US')
    : '';
}

export function cohortYears(cohorts) {
  const years = cohorts.flatMap(cohort => [cohort.startDate, cohort.endDate]).map(date => Number(date.slice(0, 4)));
  if (!years.length) return { label: '', multipleYears: false };
  const first = Math.min(...years);
  const last = Math.max(...years);
  const label = first === last ? String(first) : `${first}–${last}`;
  return { label, multipleYears: first !== last };
}

export function cohortMonth(cohort) {
  return longMonth.format(new Date(`${cohort.startDate}T12:00:00Z`));
}
