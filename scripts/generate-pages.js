import { homepageGarden } from './homepage-garden.js';
import { renderLayout } from './render-layout.js';
import { prepareInfoPage } from './render-info.js';
import { readPodcastEpisodes, generatePodcast } from './render-podcast.js';
import { escapeHtmlOrEmpty as escape } from './escape-html.js';
import { preserveLegacyFragments } from './legacy-fragments.js';
import { generateReading } from './render-reading.js';
import { generateAlumni, generateMedia } from './render-alumni.js';
import { generateBlog } from './render-blog.js';
import { generateSwag } from './render-swag.js';
import { generateContest, generateArchivedContest } from './render-contest.js';
import { generateLibrary } from './render-library.js';
import { renderFips, fips, fipsDates } from "./render-fips.js";
import { mountainData, renderMountain } from "./render-mountain.js";
import { generateProjects, readProjectData } from "./generate-projects.js";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";

import { prepareRelease } from "./prepare-release.js";
import { createSocialPreviews, homeSocialPreview } from "./social-preview.js";

export function generatePages() {
  const staged = new Map();
  const writeAsset = (path, content) => staged.set(path, content);
  const previews = createSocialPreviews(writeAsset);
  const layout = (...args) => renderLayout(previews.render, ...args);
  const infoPages = ["faq", "policy"].map(prepareInfoPage);
  const mountain = mountainData();
  const projectData = readProjectData();
  const renderGarden = homepageGarden(projectData.stories);
  const episodes = readPodcastEpisodes();
  const files = [];
  const write = (path, html) => {
    writeAsset(path, preserveLegacyFragments(html, "/"+path.replace(/index\.html$/, "")));
    files.push(path);
  };
  generatePodcast({ write, layout, episodes });
  for (const page of infoPages) {
    write(`${page.name}/index.html`, layout(page.title, page.description, `/${page.name}/`, page.body, "/images/sovereign-engineering.png"));
  }
  write("fips/index.html", layout(fips.name, `Join ${fips.number} in ${fips.location}, ${fipsDates}. Spend three weeks building and testing the FIPS mesh together.`, "/fips/", renderFips(escape)));
  write("mountain/index.html", layout(mountain.title, mountain.description, "/mountain/", renderMountain(mountain), "/images/sovereign-engineering.png"));
  generateProjects({ write, layout, escape, projectData });
  generateLibrary({ write, layout, escape });
  generateSwag({ write, layout, escape });
  generateContest({ write, layout, escape });
  generateReading({ write, layout });
  const profiles = generateAlumni({ write, layout });
  generateBlog({ write, layout, writeAsset });
  generateMedia({ write, layout, profiles, projectData });
  generateArchivedContest({ write, layout });
  write('404.html', layout('Page not found', 'Find your way back to Sovereign Engineering.', '/404.html', `<section class="library-hero"><p class="section-index">404</p><h1>Off the map.</h1><p class="content-lead">That page isn’t here. Try the links below.</p><div class="article-footer"><a class="text-link" href="/">Back to the program →</a><a class="text-link" href="/projects/">Project archive →</a><a class="text-link" href="/blog/">Blog →</a></div></section>`).replace('</head>', '<meta name="robots" content="noindex"></head>'));
  const homePreview = homeSocialPreview(previews.render);
  prepareRelease(files, writeAsset);
  previews.stageManifest();

  // Wait until rendering succeeds. Only clear directories owned by the generator.
  for (const directory of ["podcast", "faq", "policy", "projects", "mountain", "fips", "books", "timeline", "swag", "alumni", "blog", "media", "concept", "philosophy", "loop", "contest", "sec-09-contest", "public/social"]) rmSync(directory, { recursive: true, force: true });
  for (const [path, content] of staged) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  return { pages: files, homePreview, renderGarden };
}
