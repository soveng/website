import { readFileSync } from 'node:fs';

const contentFile = 'content/upcoming-cohorts.json';

export const isHttps = value => typeof value === 'string' && /^https:\/\/[^/]/.test(value)
  && !/[\s\\]/.test(value) && URL.canParse(value);
const isSitePath = value => typeof value === 'string' && /^\/(?!\/)[^\s\\]*$/.test(value);

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateUpcomingCohorts(cohorts) {
  if (!Array.isArray(cohorts)) throw new Error(`${contentFile}: expected an array`);
  const ids = new Set();
  const numbers = new Set();
  cohorts.forEach((cohort, index) => {
    const record = `${contentFile} record ${index + 1}`;
    const fail = (field, message) => { throw new Error(`${record} ${field}: ${message}`); };
    if (!cohort || typeof cohort !== 'object' || Array.isArray(cohort)) {
      throw new Error(`${record}: expected an object`);
    }
    for (const field of ['id', 'name', 'number']) {
      if (typeof cohort[field] !== 'string' || !cohort[field].trim()) {
        fail(field, 'expected a nonblank string');
      }
    }
    for (const [field, seen] of [['id', ids], ['number', numbers]]) {
      if (seen.has(cohort[field])) fail(field, `duplicate ${cohort[field]}`);
      seen.add(cohort[field]);
    }
    if (!Number.isInteger(cohort.durationWeeks) || cohort.durationWeeks <= 0) {
      fail('durationWeeks', 'expected a positive integer');
    }
    for (const field of ['startDate', 'endDate']) {
      if (!isDate(cohort[field])) fail(field, 'expected a real YYYY-MM-DD date');
    }
    if (cohort.endDate < cohort.startDate) fail('endDate', 'must be on or after startDate');
    if (cohort.estimatedCostEur != null &&
        (!Number.isFinite(cohort.estimatedCostEur) || cohort.estimatedCostEur <= 0)) {
      fail('estimatedCostEur', 'expected a finite positive number');
    }
    if (cohort.href !== undefined && !isSitePath(cohort.href) && !isHttps(cohort.href)) {
      fail('href', 'expected a site-root path or HTTPS URL');
    }
    if (cohort.applicationUrl !== undefined && !isHttps(cohort.applicationUrl)) {
      fail('applicationUrl', 'expected an HTTPS URL');
    }
  });
  return cohorts;
}

export const upcomingCohorts = validateUpcomingCohorts(JSON.parse(readFileSync(contentFile, 'utf8')));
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
