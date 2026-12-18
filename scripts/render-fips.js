import { readFileSync } from 'node:fs';
import { upcomingCohorts, cohortDates } from './upcoming-cohorts.js';
import { fipsSky } from './fips-sky.js';

export const fips = upcomingCohorts.find(c => c.id === 'fips-2027');
export const fipsDates = cohortDates(fips, true);
const settings = JSON.parse(readFileSync('content/applications.json', 'utf8'));
export const fipsOpen = settings.status === 'open' && settings.applicationUrl === fips.applicationUrl;

export function renderFips(escape) {
  const apply = fipsOpen
    ? `<a class="apply-button" href="${escape(fips.applicationUrl)}" target="_blank" rel="noopener noreferrer">Apply for ${escape(fips.number)} <span aria-hidden="true">↗</span></a>`
    : '<p class="section-index">Applications closed</p>';
  return `<article class="fips-cohort">
    <header class="fips-hero">
      <div class="fips-title">
        <p class="section-index">${escape(fips.number)} / ${escape(fips.location)}, Portugal</p>
        <h1>21 Days of <span>FIPS</span></h1>
      </div>
      <svg class="fips-sky" viewBox="0 0 850 760" role="img" aria-label="The FIPS mesh as a constellation over the lights of Funchal">${fipsSky()}</svg>
      <script type="module" src="/src/fips-mesh.js"></script>
      <div class="fips-invitation">
        <p>Join us in Madeira for three weeks of dialogue and development on the FIPS mesh.</p>
        <time datetime="${escape(fips.startDate)}">${escape(fipsDates)}</time>
        ${apply}
      </div>
    </header>
    <section class="fips-brief">
      <div><p class="section-index">SEC-09</p><h2>Why a dedicated cohort for FIPS?</h2></div>
      <div class="fips-copy">
        <p><a href="/projects/fips/">FIPS</a> is an encrypted mesh network. One hop might go over Bluetooth, the next over Ethernet, and the third across the room as <a href="/projects/SEC-08/#fipwave">sound waves</a>. At SEC-08, we used it to <a href="/projects/SEC-08/#luks-over-fips">unlock an encrypted drive remotely</a> and <a href="/projects/SEC-08/#fips-pong">play Pong across three computers</a>. You can also <a href="https://njump.to/nevent1qqsyvgycv2kd2kztv8m6eg0dzmp9c7gadxj3ts9je4leg5c6ufz3y7cppemhxue69uhkummn9ekx7mp0qgsy2ga7trfetvd3j65m3jptqw9k39wtq2mg85xz2w542p5dhg06e5qrqsqqqqqpzwppy9">play Quake in your browser</a>.</p>
        <p>We’ll split our time equally between protocol development and application development. You might help nodes find a better route or build a chat app for the mesh.</p>
      </div>
    </section>
    <section class="fips-brief fips-captains">
      <h2>Meet the captains</h2>
      <div class="fips-leads">
        <a href="/podcast/24-building-fips-w-johnathan-corgan/">
          <img src="/images/johnathan-corgan-avatar.jpg" width="400" height="400" alt="" loading="lazy">
          <span class="section-index">Protocol development</span>
          <h3>Johnathan Corgan</h3>
          <span class="fips-episode"><span aria-hidden="true">▶</span> No Solutions #24<span> · Building FIPS</span></span>
        </a>
        <a href="/podcast/37-advanced-malware-w-arjen/">
          <img src="/images/arjen-avatar.webp" width="300" height="300" alt="" loading="lazy">
          <span class="section-index">Application development</span>
          <h3>Arjen</h3>
          <span class="fips-episode"><span aria-hidden="true">▶</span> No Solutions #37<span> · Advanced Malware</span></span>
        </a>
      </div>
      <div class="fips-copy">
        <p>Johnathan Corgan designed the FIPS protocol and is its lead maintainer.</p>
        <p>The idea grew out of Arjen’s work on <a href="/projects/tollgate/">TollGate</a>. He wanted routers to find each other by public key. He built a prototype at SEC-05 and talked it over with Johnathan in Costa Rica.</p>
        <a class="fips-story" href="https://opensats.org/blog/developer-spotlight-arjen-tollgate">The Long Road to FIPS <span aria-hidden="true">↗</span></a>
      </div>
    </section>
    <section class="fips-brief">
      <div><p class="section-index">Madeira, Portugal</p><h2>From dialogue to working code</h2></div>
      <div class="fips-copy">
        <p>At Cowork Funchal, the people building FIPS and the people writing apps for it will work side by side.</p>
        <p>Say a message in your chat app doesn’t get through. Should the app try again, or should FIPS handle it? Pull up a chair next to the person working on routing, <a href="/concept/#dia-logos">talk it through</a>, and test both ideas together.</p>
        <p>Plan to be in Madeira for the full three weeks, ${escape(fipsDates)}. Bring your laptop and any hardware you want to try on the mesh.</p>
        <p>There’s no program fee. We cover the workspace and excursions. You’ll pay for your own travel, accommodation, and meals. <a href="/faq/#travel-accommodation">Plan your stay</a>.</p>
        <div id="apply">
          ${fipsOpen ? '<p>We’re looking for senior protocol engineers and experienced application developers.</p>' : ''}
          ${apply}
        </div>
      </div>
    </section>
  </article>`;
}
