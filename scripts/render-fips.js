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
        <p>Join us in Funchal for three weeks of dialogue and development on the FIPS mesh.</p>
        <time datetime="${escape(fips.startDate)}">${escape(fipsDates)}</time>
        ${apply}
      </div>
    </header>
    <section class="fips-brief">
      <div><p class="section-index">SEC-09</p><h2>Why a whole cohort for FIPS?</h2></div>
      <div class="fips-copy">
        <p>The first <a href="/projects/fips/">FIPS</a> prototype came out of SEC-05 here in Madeira. It’s an encrypted mesh network that lets devices talk to each other over whatever connections they have handy. One hop might be over Bluetooth, the next over Ethernet.</p>
        <p>For SEC-09, we’ll split our time equally between protocol development and application development. You might work on how a node finds a new route when a connection drops, or build a chat app that uses the mesh.</p>
        <p>During SEC-08, someone figured out how to <a href="/projects/SEC-08/#luks-over-fips">unlock an encrypted drive remotely</a> over FIPS. We also got to see <a href="/projects/SEC-08/#fips-pong">Pong running across three computers</a> on the mesh.</p>
      </div>
    </section>
    <section class="fips-brief">
      <div><p class="section-index">No Solutions</p><h2>Meet the cohort&nbsp;leads</h2></div>
      <div class="fips-leads">
        <a href="/podcast/24-building-fips-w-johnathan-corgan/">
          <img src="/images/johnathan-corgan-avatar.jpg" width="400" height="400" alt="" loading="lazy">
          <h3>Johnathan Corgan</h3>
          <span><span aria-hidden="true">▶</span> #24 · Building FIPS</span>
        </a>
        <a href="/podcast/37-advanced-malware-w-arjen/">
          <img src="/images/arjen-avatar.webp" width="300" height="300" alt="" loading="lazy">
          <h3>Arjen</h3>
          <span><span aria-hidden="true">▶</span> #37 · Advanced Malware</span>
        </a>
      </div>
    </section>
    <section class="fips-brief">
      <div><p class="section-index">Madeira, Portugal</p><h2>From dialogue to code</h2></div>
      <div class="fips-copy">
        <p>We start <a href="/loop/">each week</a> with a long walk. You might set out with a pretty good idea of what you want to build and come back wanting to work on something else entirely.</p>
        <p>That’s a big part of why we get together in person. You can pick up the conversation over lunch, pull up the code afterwards, and try out the idea with the person who suggested it.</p>
        <p>We’ll be at Cowork Funchal, ${escape(fipsDates)}. Plan to be here for all three weeks. Bring your laptop and any hardware you want to try on the mesh.</p>
        <p>There’s no program fee. We cover the workspace and excursions. You’ll pay for your own travel, accommodation, and meals. <a href="/faq/#travel-accommodation">Plan your stay</a>.</p>
        <div id="apply">${apply}</div>
      </div>
    </section>
  </article>`;
}
