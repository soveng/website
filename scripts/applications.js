import { readFileSync } from 'node:fs';
import { isHttps, upcomingCohorts } from './upcoming-cohorts.js';

export function resolveApplications(settings, cohorts = upcomingCohorts) {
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
  if (settings.status === 'closed') return { fips, active: null };

  const url = settings.applicationUrl;
  if (!isHttps(url)) fail('applicationUrl', 'expected an HTTPS URL for open applications');
  const matches = cohorts.filter(cohort => cohort.applicationUrl === url);
  if (matches.length !== 1) fail('applicationUrl', 'expected exactly one matching cohort');
  const [active] = matches;
  requireLocation(active);
  return { fips, active };
}

export const applications = resolveApplications(JSON.parse(readFileSync('content/applications.json', 'utf8')));
