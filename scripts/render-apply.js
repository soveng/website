import { escapeHtml as escape } from './escape-html.js';
import { renderCohortList } from './render-cohort-list.js';
import { renderSignup } from './render-signup.js';
import { cohortDates } from './upcoming-cohorts.js';
import { applications, resolveApplications } from './applications.js';

const recruitmentClipping = `<picture>
  <source type="image/webp" srcset="/assets/images/men-wanted-lossless.webp">
  <img src="/assets/images/men-wanted.png" width="600" height="387" loading="lazy" decoding="async" alt="Men wanted for hazardous journey. Small wages, bitter cold, long months of complete darkness, constant danger, safe return doubtful. Honour and recognition in case of success. Ernest Shackleton.">
</picture>`;

export function renderApply(settings) {
  const banner = renderApplicationBanner(settings);
  const cohorts = renderCohortList();
  return `<div class="finale-main" data-applications="${banner ? 'open' : 'closed'}">
    ${banner || `<h2>Join<br><span class="invitation-accent">the next</span><br>adventure</h2>${renderSignup('upcoming')}`}
    ${cohorts}
    ${banner ? renderSignup('upcoming', 'Get notified when applications open for other cohorts.') : ''}
    <a href="/faq/" class="application-faq">Read the FAQ <span aria-hidden="true">↗</span></a>
  </div>`;
}

export function renderApplicationBanner(settings) {
  const { active: cohort } = settings === undefined ? applications : resolveApplications(settings);
  if (!cohort) return '';
  return `<section class="application-banner" aria-labelledby="application-banner-title">
    <div class="application-banner-inner">
      <div class="application-banner-copy"><p class="section-index">Applications open / ${escape(cohort.number)}</p>
        <h2 id="application-banner-title">${cohort.href ? `<a href="${escape(cohort.href)}">${escape(cohort.name)}</a>` : escape(cohort.name)}</h2>
        <p class="application-banner-details">${escape(cohortDates(cohort, true))} · ${escape(cohort.location)}</p>
        <a class="apply-button" href="${escape(cohort.applicationUrl)}" aria-label="Apply for ${escape(cohort.number)}" target="_blank" rel="noopener noreferrer"><span>Apply</span><span aria-hidden="true">↗</span></a>
      </div>
      <figure class="application-banner-poster">${recruitmentClipping}</figure>
    </div>
  </section>`;
}
