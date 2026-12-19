import { escapeHtmlOrEmpty as escape } from './escape-html.js';
import { upcomingCohorts, cohortDates, formatEstimatedCost } from './upcoming-cohorts.js';
import { fips, fipsOpen } from './render-fips.js';
import { readFrontmatter } from './frontmatter.js';
import { slug, markdown } from './page-markdown.js';

export function renderFaqAnswer(answer, data, open = fipsOpen, cohorts = upcomingCohorts) {
  const spring = cohorts.find(cohort => cohort.number === 'SEC-10');
  const text = answer.replace(/\{\{(sec10Estimate|fipsLink|fipsStatus)\}\}/g, (_, name) => {
    if (name === 'sec10Estimate') {
      const price = formatEstimatedCost(spring?.estimatedCostEur);
      return price ? ` ${data.price_copy.sec10Estimate.replace('{{estimatedCostEur}}', price)}` : '';
    }
    return data.application_copy[name][open ? "open" : "closed"].replace("{{applicationUrl}}", () => fips.applicationUrl);
  });
  return markdown(text.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (name === 'springDates') {
      if (spring?.href !== '/mountain/') {
        throw new Error('content/faq.md springDates: content/upcoming-cohorts.json requires SEC-10 with href /mountain/');
      }
      return cohortDates(spring, true);
    }
    if (name === 'fipsDates') {
      const cohort = cohorts.find(cohort => cohort.id === fips.id);
      if (!cohort) throw new Error(`content/faq.md fipsDates: content/upcoming-cohorts.json requires id ${fips.id}`);
      return cohortDates(cohort, true);
    }
    throw new Error(`Unknown FAQ placeholder: ${name}`);
  }));
}

export function prepareInfoPage(name) {
  const { data } = readFrontmatter(`content/${name}.md`);
  const isFaq = name === "faq";
  const title = isFaq ? "Frequently asked questions" : data.title;
  const sections = data.sections.map(section => {
    const content = markdown(section.content);
    const questions = section.questions?.map(q => {
      const answer = isFaq ? renderFaqAnswer(q.answer, data) : markdown(q.answer);
      return `<details id="${slug(q.question)}"><summary>${escape(q.question)}</summary><div class="prose">${answer}</div></details>`;
    }).join("");
    const body = section.questions ? content + questions : `<div class="prose">${content}</div>`;
    return `<section class="faq-section" id="${escape(section.id)}"><h2>${escape(section.title)}</h2>${body}</section>`;
  }).join("");
  const body = `
      <header class="text-hero"><p class="section-index">Sovereign Engineering / ${isFaq ? "The practical details" : "How we work"}</p><h1>${isFaq ? "Before you<br>join us." : escape(data.title)}</h1><div class="content-lead">${isFaq ? "Cohort dates, costs, and what to expect." : markdown(data.intro.content)}</div></header>
      <div class="faq-layout"><aside class="section-menu" aria-label="On this page">${data.sections.map(section => `<a href="#${escape(section.id)}">${escape(section.title)}</a>`).join("")}</aside><div>${sections}</div></div><script type="module" src="/src/content.js"></script>`;
  return { name, title, description: data.description, body };
}
