import { readFileSync } from 'node:fs';
import { imageSize } from 'image-size';

export function generateContest({ write, layout, escape: e }) {
  const contest = JSON.parse(readFileSync('content/sec-09-contest.json', 'utf8'));
  const previous = JSON.parse(readFileSync('content/contest.json', 'utf8'));
  const cohorts = JSON.parse(readFileSync('content/upcoming-cohorts.json', 'utf8'));
  const cohort = cohorts.find(({ number }) => number === contest.cohort);
  if (!cohort) throw new Error(`Missing cohort details for ${contest.cohort}`);

  const date = value => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  const cohortStartDate = new Date(`${cohort.startDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', timeZone: 'UTC',
  });
  const cohortEndDay = new Date(`${cohort.endDate}T00:00:00Z`).getUTCDate();
  const cohortYear = new Date(`${cohort.endDate}T00:00:00Z`).getUTCFullYear();
  const amount = value => Number(value.replaceAll(',', ''));
  const total = previous.prizes.reduce((sum, [, value]) => sum + amount(value), 0).toLocaleString('en-US');
  const deadline = `<time datetime="${e(contest.deadline)}">${e(date(contest.deadline))}</time>`;
  const account = `<a href="${e(previous.source.sovereignEngineeringUrl)}">our account</a>`;
  const heroSize = contest.heroImage ? imageSize(readFileSync(`public${contest.heroImage}`)) : null;
  const hero = contest.heroImage
    ? `<img class="design-contest-image" src="${e(contest.heroImage)}" alt="${e(contest.heroAlt)}" width="${heroSize.width}" height="${heroSize.height}" fetchpriority="high">`
    : `<div class="design-contest-placeholder" role="img" aria-label="Placeholder for the SEC-09 contest hero image">
        <span class="section-index">${e(contest.cohort)}</span>
        <svg viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2">
          <path d="M66 25 33 38 8 78 43 98 54 79 54 178 146 178 146 79 157 98 192 78 167 38 134 25C128 50 72 50 66 25Z"/>
          <path d="M76 29C79 45 121 45 124 29M61 171H139"/>
          <path d="M84 87C84 65 121 67 119 88 119 100 100 101 100 116M100 128V131" stroke-width="2"/>
        </svg>
        <p class="section-index">Hero image coming soon</p>
      </div>`;

  write('sec-09-contest/index.html', layout(contest.title, contest.description, '/sec-09-contest/', `
    <article class="design-contest" aria-labelledby="design-contest-title">
      <header class="swag-hero design-contest-hero">
        <div>
          <p class="section-index">${e(contest.cohort)} / T-shirt Design Contest</p>
          <h1 id="design-contest-title">${e(contest.heading)} <em>${e(contest.headingAccent)}</em></h1>
          <p class="content-lead">${e(contest.lead)}</p>
          <a class="apply-button" href="#enter-contest">How to enter</a>
          <p class="design-contest-deadline">Submit by ${deadline}.</p>
          <p class="design-contest-cohort">${e(cohort.name)} · ${e(cohort.location)}<br><time datetime="${e(cohort.startDate)}">${e(cohortStartDate)}</time> - <time datetime="${e(cohort.endDate)}">${e(cohortEndDay)}, ${e(cohortYear)}</time></p>
          <a class="text-link" href="${e(cohort.href)}" target="_blank" rel="noopener noreferrer">Apply for ${e(cohort.number)} ↗</a>
        </div>
        ${hero}
      </header>

      <section class="design-contest-bounty" aria-label="Contest prizes">
        <ol class="contest-prizes design-contest-prizes">${previous.prizes.map(([place, value]) => `
          <li><span class="section-index">${e(place)} place</span><strong>${e(value)}</strong><span class="section-index">sats</span></li>`).join('')}
        </ol>
        <div class="design-contest-prize-note"><p>${e(total)} sats in total</p><p>Winners get zapped on Nostr.</p></div>
      </section>

      <section class="design-contest-brief" aria-labelledby="contest-brief-title">
        <div class="design-contest-brief-aside">
          <h2 id="contest-brief-title">The brief</h2>
          <figure class="design-contest-shirt">
            <img src="/images/contest/question-mark-white.png" alt="A t-shirt with a question mark where the design will go." width="546" height="595" loading="lazy" decoding="async">
          </figure>
        </div>
        <div class="prose">${contest.brief.map(paragraph => `<p>${e(paragraph)}</p>`).join('')}<p>Read about <a href="/projects/fips/">FIPS</a> or <a href="/swag/">see past cohort t-shirts</a>.</p></div>
      </section>

      <section class="design-contest-requirements" aria-labelledby="contest-requirements-title">
        <p class="section-index">Design requirements</p>
        <h2 id="contest-requirements-title">Make it screen-printable</h2>
        <ul>${contest.requirements.map(rule => `<li>${e(rule)}</li>`).join('')}</ul>
      </section>

      <section class="design-contest-submit" id="enter-contest" aria-labelledby="contest-submit-title">
        <p class="section-index" id="contest-submit-title">Enter the contest</p>
        <div class="prose content-lead"><p>Post your t-shirt mockup on Nostr with <a href="${e(previous.source.sovEngUrl)}">#SovEng</a> and tag ${account}. Got more than one idea, submit them all! And keep your print-ready artwork files handy.</p></div>
        <p class="design-contest-deadline">Submit by ${deadline}.</p>
      </section>
    </article>`, '/images/contest/sec-09-contest-portrait-final.webp'));
}
