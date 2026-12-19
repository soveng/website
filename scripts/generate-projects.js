import { losslessPicture } from './lossless-picture.js';
import { escapeHtml as escape } from './escape-html.js';
import { readFileSync } from "node:fs";
import { renderProjectBrick } from "./render-project-brick.js";

export const projectSlug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function validateProjectData({ projects, intros = {}, stories }) {
  const fail = (file, field, record, reason) => {
    throw new Error(`${file}: ${field} at record ${record}: ${reason}`);
  };
  const segment = value => typeof value === 'string' && /^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(value);
  if (!Array.isArray(projects) || !projects.length) throw new Error("content/projects.json: expected a nonempty array");
  if (!Array.isArray(stories)) throw new Error("content/project-stories.json: expected an array");
  // Card names become bare IDs on cohort pages and cohort-prefixed IDs on the overview.
  const sharedIds = new Set([
    "site-menu", "site-menu-title", "content", "main-content", "directory-title",
    "application-banner-title", "footer", "apply", "contact", "footer-waves", "legacy-fragment-map",
  ]);
  const overviewIds = new Set([...sharedIds, "project-highlights", "project-archives", "cohorts-title"]);
  const paths = new Set();
  const names = new Set();
  projects.forEach((project, index) => {
    const record = `${index + 1} (${project?.name})`;
    if (!segment(project?.cohort)) fail('content/projects.json', 'cohort', record, 'invalid route segment');
    if (!paths.has(project.cohort)) {
      if (overviewIds.has(project.cohort)) fail('content/projects.json', 'cohort', record, 'duplicate overview ID');
      overviewIds.add(project.cohort);
      paths.add(project.cohort);
    }
    const anchor = typeof project.name === 'string' ? projectSlug(project.name) : '';
    if (!anchor) fail('content/projects.json', 'name', record, 'empty card anchor');
    if (sharedIds.has(anchor)) fail('content/projects.json', 'name', record, `reserved card anchor ${anchor}`);
    const key = `${project.cohort}-${anchor}`;
    if (overviewIds.has(key)) fail('content/projects.json', 'name', record, `duplicate card anchor ${key}`);
    overviewIds.add(key);
    names.add(project.name);
  });
  stories.forEach((story, index) => {
    const record = `${index + 1} (${story?.name})`;
    if (!segment(story?.slug)) fail('content/project-stories.json', 'slug', record, 'invalid route segment');
    if (paths.has(story.slug)) fail('content/project-stories.json', 'slug', record, `duplicate project path ${story.slug}`);
    paths.add(story.slug);
    for (const field of ['matches', 'related']) {
      if (!Array.isArray(story[field])) fail('content/project-stories.json', field, record, 'expected an array');
      for (const name of story[field]) {
        if (!names.has(name)) fail('content/project-stories.json', field, record, `unknown project ${JSON.stringify(name)}`);
      }
    }
  });
  return { projects, intros, stories };
}

export function readProjectData() {
  return validateProjectData({
    projects: JSON.parse(readFileSync("content/projects.json", "utf8")),
    intros: JSON.parse(readFileSync("content/cohorts.json", "utf8")),
    stories: JSON.parse(readFileSync("content/project-stories.json", "utf8")),
  });
}

export function generateProjects({ write, layout, escape: e, projectData }) {
  const { projects, intros, stories } = projectData;
  const cohorts = [...new Set(projects.map(p => p.cohort))].sort().reverse();
  const href = url => {
    if (!/^https?:\/\//.test(url) && !/^\/(?!\/)/.test(url)) throw new Error(`Invalid project URL: ${url}`);
    return e(url);
  };
  const link = (url, label, cls = "") => {
    const external = url.startsWith('https://sovereignengineering.typeform.com/')
      ? ' target="_blank" rel="noopener noreferrer"'
      : '';
    return `<a class="${cls}" href="${href(url)}"${external}>${e(label)} <span aria-hidden="true">↗</span></a>`;
  };
  const storyFor = p => stories.find(s => s.matches.includes(p.name));
  const entries = cohort => projects.filter(p => p.cohort === cohort).sort((a, b) => a.name.localeCompare(b.name));
  const intro = cohort => {
    const data = intros[cohort];
    if (!data) return "";
    if (data.body) return data.body.map(part => part.type === "link" ? link(part.href, part.text) : e(part.text)).join("");
    return `${data.leadLink ? link(data.leadLink.href, data.leadLink.label) + " " : ""}${e(data.paragraph)}`;
  };
  const mark = (p, large = false) => {
    const icon = p.logo
      ? losslessPicture(p.logo, `<img src="${href(p.logo)}" alt="" width="80" height="80" loading="lazy" decoding="async">`)
      : `<span>${e(p.name.slice(0, 1))}</span>`;
    return `<div class="project-mark${large ? " project-mark-large" : ""}" aria-hidden="true">${icon}</div>`;
  };
  const card = (p, overview = false) => {
    const story = storyFor(p);
    const id = projectSlug(p.name);
    const links = [...(p.link ? [{ link: p.link, linkText: p.linkText || "Project" }] : []), ...(p.extraLinks || [])];
    return `<article class="project-record" id="${overview ? p.cohort + "-" : ""}${id}" data-cohort="${e(p.cohort)}" data-search="${e([p.name, p.description, p.cohort].join(" ").toLowerCase())}">
      <div class="project-record-top">${mark(p)}${overview ? `<a class="project-cohort-tag" href="/projects/${p.cohort}/#${id}">${p.cohort}</a>` : ""}</div>
      <h3>${story ? `<a href="/projects/${story.slug}/">${e(p.name)} <span aria-hidden="true">↗</span></a>` : e(p.name)}</h3>
      <p>${e(p.description)}</p>
      <div class="project-record-links">${story ? link(`/projects/${story.slug}/`, "Read the story", "project-story-link") : ""}${links.map(l => link(l.link, l.linkText)).join("")}</div>
    </article>`;
  };
  const directory = (list, overview, paginate = true) => `<section class="archive-explorer" aria-labelledby="directory-title">${overview ? '<span id="project-archives" class="legacy-anchor" aria-hidden="true"></span>' : ""}
    <div class="archive-section-heading"><h2 id="directory-title">${overview ? "Explore the work." : "Built in this cohort."}</h2></div>
    <form class="project-filters" role="search"${overview ? ' data-search-first="true"' : ""} hidden>
      <label>Find a project<input type="search" name="q" placeholder="Search names, ideas, protocols…" autocomplete="off"></label>
      ${overview ? `<label>Cohort<select name="cohort"><option value="">All cohorts</option>${cohorts.map(c => `<option>${c}</option>`).join("")}</select></label>` : ""}
      <button type="reset">Clear</button>
    </form>
    <p class="project-results" role="status" aria-live="polite" hidden></p>
    <div class="project-record-grid"${overview ? " hidden" : ""}>${list.map(p => card(p, overview)).join("")}</div>
    <p class="project-empty" hidden>No projects found. Try another name or clear the filters.</p>
    ${paginate ? '<button class="project-more" type="button" hidden>Show more projects ↓</button>' : ""}
    </section>`;
  const scripts = '<script type="module" src="/src/project-archive.js"></script>';
  const summary = (c, compact = false) => `<a id="${c}" class="cohort-tile${compact ? " compact" : ""}" href="/projects/${c}/"><span class="cohort-code">${c}</span><h3>${e(intros[c]?.theme || c)}</h3><p>${entries(c).length} projects <span aria-hidden="true">↗</span></p></a>`;
  const heroArt = ({ name, logo, plant }) => plant
    ? `<div class="project-plant-art" data-plant-species="${e(plant.species)}" data-plant-seed="${plant.seed}"><canvas role="img" aria-label="${e(name)}: the animated plant from our project garden"></canvas>${logo ? losslessPicture(logo, `<img class="project-plant-fallback" src="${href(logo)}" alt="${e(name)}" width="110" height="110">`) : ""}</div>`
    : `<div class="project-identity" aria-hidden="true"><svg viewBox="0 0 400 400"><g fill="none" stroke="currentColor" stroke-width="1"><circle cx="200" cy="200" r="145"/><circle cx="200" cy="200" r="110" stroke-dasharray="2 9"/><path d="M200 345 V290 M55 200 H110 M290 200 H345 M98 98 L137 137 M263 263 L302 302 M98 302 L137 263 M263 137 L302 98"/></g><g fill="#ed3238"><circle cx="200" cy="345" r="5"/><circle cx="55" cy="200" r="5"/><circle cx="302" cy="98" r="5"/></g></svg>${logo ? losslessPicture(logo, `<img src="${href(logo)}" alt="" width="110" height="110">`) : `<span>${e(name[0])}</span>`}</div>`;
  write("projects/index.html", layout("Project archive", "Explore projects built across Sovereign Engineering cohorts.", "/projects/", `<div class="project-archive">
    <span id="project-highlights" class="legacy-anchor" aria-hidden="true"></span><header class="projects-hero"><div><p class="section-index">Sovereign Engineering / Project archive</p><h1>Built here.<br><em>Out there.</em></h1><p class="content-lead">Tools, protocols, and experiments from builders who came together to ship something real.</p></div><a class="text-link" href="#directory-title">Explore the archive ↓</a></header>
    <section class="project-lineage project-building-blocks"><div class="archive-section-heading"><h2>Building blocks.</h2><p>Explore the foundations we build with.</p></div>${stories.filter(s => s.buildingBlock).map(s => `<a href="/projects/${s.slug}/">${renderProjectBrick(s.slug)}<strong>${e(s.name)}</strong><span aria-hidden="true">→</span></a>`).join("")}</section>
    ${directory(cohorts.flatMap(entries), true)}
    <section class="cohort-overview" aria-labelledby="cohorts-title"><div class="archive-section-heading"><h2 id="cohorts-title">Every cohort leaves a mark.</h2><p>${cohorts.at(-1)} — ${cohorts[0]}</p></div><div class="cohort-grid">${[...cohorts].reverse().map(c => summary(c)).join("")}</div></section>${scripts}</div>`, "/images/sovereign-engineering.png"));
  for (const [index, cohort] of cohorts.entries()) {
    const pager = position => `<nav class="cohort-pager" aria-label="Adjacent cohorts (${position})">${cohorts[index + 1] ? `<a href="/projects/${cohorts[index + 1]}/">← ${cohorts[index + 1]}</a>` : '<span></span>'}<a href="/projects/">All cohorts</a>${cohorts[index - 1] ? `<a href="/projects/${cohorts[index - 1]}/">${cohorts[index - 1]} →</a>` : '<span></span>'}</nav>`;
    write(`projects/${cohort}/index.html`, layout(`${cohort} — ${intros[cohort]?.theme || "Projects"}`, `Projects built during ${cohort} at Sovereign Engineering.`, `/projects/${cohort}/`, `<div class="project-archive"><a class="text-link" href="/projects/">← Project archive</a><header class="cohort-hero"><p class="section-index">${cohort}</p><h1>${e(intros[cohort]?.theme || cohort)}<span class="cohort-ghost" aria-hidden="true">${cohort.slice(-2)}</span></h1><p class="content-lead">${intro(cohort)}</p></header>${pager("top")}${directory(entries(cohort), false, cohort !== "SEC-08")}${pager("bottom")}${scripts}</div>`, "/images/sovereign-engineering.png"));
  }
  for (const [index, story] of stories.entries()) {
    const related = projects.filter(p => {
      const mentions = [p.name, p.description, p.link, p.linkText, ...(p.extraLinks || []).flatMap(l => [l.link, l.linkText])].join(" ").toLowerCase();
      return [...story.matches, ...story.related].includes(p.name) || (story.relatedTerms || []).some(term => mentions.includes(term.toLowerCase()));
    });
    const first = related.map(p => p.cohort).sort()[0];
    const next = stories[(index + 1) % stories.length];
    write(`projects/${story.slug}/index.html`, layout(story.name, story.intro, `/projects/${story.slug}/`, `<div class="project-story"><a class="text-link" href="/projects/">← Project archive</a>
      <header class="project-story-hero${story.plant ? " has-plant" : ""}"><div class="project-story-copy"><div class="project-story-heading"><p class="section-index">Sovereign Engineering / ${e(story.category || first || "Project")}</p><h1>${e(story.name)}</h1><p class="project-tagline">${e(story.tagline)}</p></div><p class="content-lead">${e(story.intro)}</p></div>${heroArt(story)}</header>
      <div class="story-layout"><aside class="story-links"><p class="section-index">${story.buildingBlock ? "Connected projects" : "Explore the project"}</p>${story.links.map(([label, url]) => link(url, label)).join("")}</aside><div class="story-prose">${story.sections.map(s => `<section><h2>${e(s.title)}</h2><p>${e(s.text)}</p></section>`).join("")}</div></div>
      ${related.length ? `<section class="project-lineage"><div class="archive-section-heading"><h2>Roots & further growth.</h2><p>From the cohort archive</p></div>${related.map(p => `<a href="/projects/${p.cohort}/#${projectSlug(p.name)}"><span>${p.cohort}</span><strong>${e(p.name)}</strong><span aria-hidden="true">↗</span></a>`).join("")}</section>` : ""}
      <a class="next-project" href="/projects/${next.slug}/"><span class="section-index">Keep exploring</span><strong>${e(next.name)} ↗</strong></a>${scripts}${story.plant ? '<script type="module" src="/src/project-plant.js"></script>' : ""}</div>`, story.logo || "/images/sovereign-engineering.png"));
  }
}

export function renderTestimonials() {
  const quotes = JSON.parse(readFileSync("content/testimonials.json", "utf8"));
  const render = (q, index) => {
    const source = q.noteid || q.npub;
    if (!source || !q.npub) throw new Error(`Missing testimonial source for ${q.name}`);
    const author = `<a href="https://njump.to/${escape(source)}">${escape(q.name)}</a>`;
    return `<figure class="alumni-quote" aria-roledescription="slide" aria-label="${index + 1} of ${quotes.length}"><blockquote><p>${escape(q.content)}</p></blockquote><figcaption><a href="https://njump.to/${escape(source)}" aria-label="${escape(q.name)} — ${q.noteid ? "Read testimonial" : "View profile"}"><img src="${escape(q.avatar)}" alt="" width="64" height="64" loading="lazy" decoding="async"></a><div>${author}<span>${escape(q.designation)}</span></div></figcaption></figure>`;
  };
  return `<section class="testimonials" id="voices" aria-labelledby="voices-title" aria-roledescription="carousel"><span id="crew" class="legacy-anchor" aria-hidden="true"></span><span id="participants" class="legacy-anchor" aria-hidden="true"></span><span id="testimonials" class="legacy-anchor" aria-hidden="true"></span><div class="testimonials-heading"><p class="section-index">From the people who were there</p><h2 id="voices-title">In good company.</h2></div><div class="testimonial-carousel"><div class="testimonial-track" id="testimonial-track" tabindex="0" role="group" aria-label="Community testimonials">${quotes.map(render).join("")}</div><button type="button" class="testimonial-progress" aria-label="Pause testimonials" aria-controls="testimonial-track" hidden><svg aria-hidden="true" viewBox="0 0 40 40"><circle class="timer-track" cx="20" cy="20" r="16"/><circle class="timer-fill" cx="20" cy="20" r="16" pathLength="100"/></svg><span class="timer-symbol" aria-hidden="true">Ⅱ</span></button></div></section>`;
}
