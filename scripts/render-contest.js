import { json, escape as e, richMarkdown as md } from './legacy-content.js';
import { image, link } from './content-markup.js';
import { readFileSync } from 'node:fs';
import { upcomingCohorts } from './upcoming-cohorts.js';
import { imageSize } from 'image-size';

export function generateContest({ write, layout, contest = json('sec-09-contest'), cohorts = upcomingCohorts }) {
  const closed = contest.closed === true;
  const ended = 'This contest has ended.';
  const cohort = cohorts.find(({ number }) => number === contest.cohort);
  if (!cohort) throw new Error(`Missing cohort details for ${contest.cohort}`);

  const date = value => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
  const start = new Date(`${cohort.startDate}T00:00:00Z`);
  const end = new Date(`${cohort.endDate}T00:00:00Z`);
  const differentYears = start.getUTCFullYear() !== end.getUTCFullYear();
  const sameMonth = !differentYears && start.getUTCMonth() === end.getUTCMonth();
  const cohortStartDate = start.toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: differentYears ? 'numeric' : undefined, timeZone: 'UTC',
  });
  const cohortEndDate = sameMonth
    ? `${end.getUTCDate()}, ${end.getUTCFullYear()}`
    : date(cohort.endDate);
  const amount = value => Number(value.replaceAll(',', ''));
  const total = contest.prizes.reduce((sum, [, value]) => sum + amount(value), 0).toLocaleString('en-US');
  const deadline = `<time datetime="${e(contest.deadline)}">${e(date(contest.deadline))}</time>`;
  const account = `<a href="${e(contest.source.sovereignEngineeringUrl)}">our account</a>`;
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

  write('sec-09-contest/index.html', layout(contest.title, closed ? ended : contest.description, '/sec-09-contest/', `
    <article class="design-contest" aria-labelledby="design-contest-title">
      <header class="swag-hero design-contest-hero">
        <div>
          <p class="section-index">${e(contest.cohort)} / T-shirt Design Contest</p>
          <h1 id="design-contest-title">${e(contest.heading)} <em>${e(contest.headingAccent)}</em></h1>
          <p class="content-lead">${e(closed ? ended : contest.lead)}</p>
          ${closed ? '' : `<a class="apply-button" href="#enter-contest">How to enter</a>
          <p class="design-contest-deadline">Submit by ${deadline}.</p>`}
          <p class="design-contest-cohort"><a href="/fips/">${e(cohort.name)}</a> · ${e(cohort.location)}<br><time datetime="${e(cohort.startDate)}">${e(cohortStartDate)}</time> - <time datetime="${e(cohort.endDate)}">${e(cohortEndDate)}</time></p>
        </div>
        ${hero}
      </header>

      <section class="design-contest-bounty" aria-label="Contest prizes">
        <ol class="contest-prizes design-contest-prizes">${contest.prizes.map(([place, value]) => `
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
        <p class="section-index" id="contest-submit-title">${closed ? ended : 'Enter the contest'}</p>
        ${closed ? '' : `<div class="prose content-lead"><p>Post your t-shirt mockup on Nostr with <a href="${e(contest.source.sovEngUrl)}">#SovEng</a> and tag ${account}. Got more than one idea, submit them all! And keep your print-ready artwork files handy.</p></div>
        <p class="design-contest-deadline">Submit by ${deadline}.</p>`}
      </section>
    </article>`, closed ? contest.heroImage : '/images/contest/sec-09-contest-portrait-final.webp'));
}

export function generateArchivedContest({ write, layout }) {
  const contest = json('contest');
  const hashtag = link(contest.source.sovEngUrl, '#SovEng', '');
  const tag = link(contest.source.sovereignEngineeringUrl, 'tag us', '');
  const details =
    `<aside><h2 id="details-heading">Details</h2><dl class="contest-details">` +
    `<dt>Deadline</dt><dd>June 15</dd>` +
    `<dt>Bounty</dt><dd>1,350,000 sats</dd>` +
    `<dt>Theme</dt><dd>Fully open. Fun, serious, weird, pirates, whatever.</dd>` +
    `<dt>Submit</dt><dd>Use ${hashtag} or ${tag}</dd></dl></aside>`;
  const requirements = `<section class="reading-section"><h2 id="requirements-heading">Requirements</h2><div class="prose"><ul>${contest.requirements
    .map(r => `<li>${e(r)}</li>`)
    .join('')}<li>Use the ${hashtag} hashtag or ${tag}.</li></ul></div></section>`;
  write(
    'contest/index.html',
    layout(
      contest.title,
      'The SEC-08 t-shirt design contest archive.',
      '/contest/',
      `<article class="contest-archive">` +
        `<header class="library-hero">` +
        `<p class="section-index">SEC-08 / Archive</p>` +
        `<h1 id="contest-title">${e(contest.title)}</h1>` +
        `<p class="content-lead">This contest has ended. The original brief is preserved below.</p>` +
        `</header>${image('/images/contest/t-shirt-design-contest.webp', 'SEC-08 T-shirt design contest poster', 'reading-cover')}<div class="reading-layout">${details}<div>` +
        `<section class="reading-section">` +
        `<h2 id="brief-heading">Brief</h2>` +
        `<div class="prose">${md(contest.brief)}</div>` +
        `</section>` +
        `<ol class="contest-prizes">${contest.prizes
          .map(([place, amount]) => `<li><span>${place}</span><strong>${amount}</strong> sats</li>`)
          .join('')}</ol>${requirements}</div></div></article>` +
        `<script type="module" src="/src/blog/entry.js"></script>`
    )
  );
}
