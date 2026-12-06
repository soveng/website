import { renderCohortList } from './render-cohort-list.js';
import { renderSignup } from './render-signup.js';
import { upcomingCohorts, cohortDates } from './upcoming-cohorts.js';
import { readFileSync } from 'node:fs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const recruitmentClipping = '<img src="/assets/images/men-wanted.png" width="600" height="387" loading="lazy" decoding="async" alt="Men wanted for hazardous journey. Small wages, bitter cold, long months of complete darkness, constant danger, safe return doubtful. Honour and recognition in case of success. Ernest Shackleton.">';

export function renderApply(settings = JSON.parse(readFileSync('content/applications.json', 'utf8'))) {
  if (!['open', 'closed'].includes(settings.status)) throw new Error('Application status must be open or closed');
  const open = settings.status === 'open';
  if (open && !/^https:\/\//.test(settings.applicationUrl || '')) throw new Error('Open applications need an HTTPS application URL');
  const cohorts = renderCohortList();
  const heading = open
    ? '<h2>Apply to join<br><span class="invitation-accent">the next adventure</span></h2>'
    : '<h2>Join<br><span class="invitation-accent">the next</span><br>adventure</h2>';
  return `<div class="finale-main" data-applications="${settings.status}">
    ${open ? `<div class="application-opener">
      ${heading}
      <figure class="application-poster">${recruitmentClipping}</figure>
      <a href="${escape(settings.applicationUrl)}" class="apply-button" target="_blank" rel="noopener noreferrer"><span>Apply for SEC-09</span><span aria-hidden="true">↗</span></a>
    </div>` : `${heading}${renderSignup('upcoming')}`}
    ${cohorts}
    ${open ? renderSignup('upcoming', 'Get notified when applications open for other cohorts.') : ''}
    <a href="/faq/" class="application-faq">Read the FAQ <span aria-hidden="true">↗</span></a>
  </div>`;
}

export function renderApplicationBanner(settings = JSON.parse(readFileSync('content/applications.json', 'utf8'))) {
  if (settings.status !== 'open') return '';
  const cohort = upcomingCohorts.find(cohort => cohort.href === settings.applicationUrl);
  if (!cohort || !/^https:\/\//.test(settings.applicationUrl)) throw new Error('Open applications need a matching cohort and HTTPS application URL');
  return `<section class="application-banner" aria-labelledby="application-banner-title">
    <div class="application-banner-inner">
      <div class="application-banner-copy"><p class="section-index">Applications open / ${escape(cohort.number)}</p>
        <h2 id="application-banner-title">${escape(cohort.name)}</h2>
        <p class="application-banner-details">${escape(cohortDates(cohort, true))} · ${escape(cohort.location)}</p>
        <a class="apply-button" href="${escape(settings.applicationUrl)}" target="_blank" rel="noopener noreferrer"><span>Apply for ${escape(cohort.number)}</span><span aria-hidden="true">↗</span></a>
      </div>
      <figure class="application-banner-poster">${recruitmentClipping}</figure>
    </div>
  </section>`;
}
