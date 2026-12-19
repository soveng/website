import { readFileSync } from 'node:fs';
import { upcomingCohorts } from './upcoming-cohorts.js';

export function validateApplications(settings, cohorts = upcomingCohorts) {
  const fail = (field, message) => { throw new Error(`content/applications.json ${field}: ${message}`); };
  const requireLocation = cohort => {
    if (typeof cohort.location !== 'string' || !cohort.location.trim()) {
      throw new Error(`content/upcoming-cohorts.json ${cohort.id} location: expected a nonblank string`);
    }
  };
  const fips = cohorts.find(cohort => cohort.id === 'fips-2027');
  if (!fips) throw new Error('content/upcoming-cohorts.json id: required fips-2027 record missing');
  requireLocation(fips);
  if (!settings || !['open', 'closed'].includes(settings.status)) fail('status', 'expected open or closed');
  if (settings.status === 'open') {
    const url = settings.applicationUrl;
    if (typeof url !== 'string' || !/^https:\/\/[^/]/.test(url) || /[\s\\]/.test(url) || !URL.canParse(url)) {
      fail('applicationUrl', 'expected an HTTPS URL for open applications');
    }
    const matches = cohorts.filter(cohort => cohort.applicationUrl === url);
    if (matches.length !== 1) fail('applicationUrl', 'expected exactly one matching cohort');
    requireLocation(matches[0]);
  }
  return settings;
}

export const applicationSettings = validateApplications(JSON.parse(readFileSync('content/applications.json', 'utf8')));
export const fipsCohort = upcomingCohorts.find(cohort => cohort.id === 'fips-2027');
