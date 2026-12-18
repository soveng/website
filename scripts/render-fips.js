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
      <div class="fips-invitation">
        <p>Three weeks in Funchal to build and test an encrypted mesh network together.</p>
        <time datetime="${escape(fips.startDate)}">${escape(fipsDates)}</time>
        ${apply}
      </div>
    </header>
    <section class="fips-brief">
      <div><p class="section-index">The mesh</p><h2>What happens when you pull the plug?</h2></div>
      <div class="fips-copy">
        <p>Say your laptop can reach mine over Ethernet. Unplug the cable. Can we still talk if the only way through is a phone on the other side of the room?</p>
        <p>With <a href="/projects/fips/">FIPS</a>, the Free Internetworking Peering System, devices pass encrypted traffic from peer to peer. A single route can cross a Bluetooth link, a wired network and the internet.</p>
        <p>Past cohorts got FIPS running on <a href="/projects/SEC-07/#fips-android">Android</a> and built a <a href="/projects/SEC-08/#fips-mac">Mac menu bar app</a> to run a node. Bring a device you’d like to connect, an idea for an app, or a routing problem you’ve been stuck on.</p>
      </div>
    </section>
    <section class="fips-brief">
      <div><p class="section-index">On the island</p><h2>Three Fridays.<br>Three demos.</h2></div>
      <div class="fips-copy">
        <p>We’ll work together at Cowork Funchal, ${escape(fipsDates)}. On Monday we go for a walk and talk through what to build. On Friday you show the group what you got working. <a href="/loop/">See how the week works</a>.</p>
        <p>There’s no program fee. We cover the workspace and excursions. You’ll pay for your own travel, accommodation and meals. <a href="/faq/#travel-accommodation">Plan your stay</a>.</p>
        <div id="apply">${apply}</div>
      </div>
    </section>
  </article>`;
}
