import { upcomingCohorts, cohortDates, cohortYears, formatEstimatedCost } from './upcoming-cohorts.js';

export function renderCohortList(cohorts = upcomingCohorts, { disableLinks = false } = {}) {
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const { label, multipleYears } = cohortYears(cohorts);
  return `<section class="upcoming-cohorts" aria-labelledby="upcoming-title"><h3 id="upcoming-title">Upcoming cohorts${label ? ` / ${label}` : ''}</h3><ul>${cohorts.map(cohort => {
    const price = formatEstimatedCost(cohort.estimatedCostEur);
    const costLink = price ? ` · <a class="cohort-cost-link" href="/faq/#is-this-a-free-program" aria-label="Estimated cost: approximately ${escape(price)} euros per person. Read the FAQ.">~€${escape(price)} pp</a>` : '';
    const linkedRow = !disableLinks && cohort.href && !price;
    const name = !disableLinks && cohort.href && price ? `<a href="${escape(cohort.href)}">${escape(cohort.name)} <span aria-hidden="true">↗</span></a>` : `${escape(cohort.name)}${linkedRow ? ' <span aria-hidden="true">↗</span>' : ''}`;
    const content = `<div class="upcoming-cohort-name"><h4>${name}</h4><p>${escape(cohort.number)} · ${cohort.durationWeeks} ${cohort.durationWeeks === 1 ? 'week' : 'weeks'}${cohort.location ? ` · ${escape(cohort.location)}` : ''}${costLink}</p></div><p class="upcoming-cohort-dates"><time datetime="${cohort.startDate}">${escape(cohortDates(cohort, multipleYears))}</time></p>`;
    return `<li data-cohort="${escape(cohort.number)}">${linkedRow ? `<a class="upcoming-cohort" href="${escape(cohort.href)}"${cohort.href.startsWith('https://') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${content}</a>` : `<div class="upcoming-cohort">${content}</div>`}</li>`;
  }).join('')}</ul></section>`;
}
