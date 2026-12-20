# Style and source ownership

Follow the surrounding file. For new files use two spaces, single quotes in JS,
semicolons, kebab-case filenames and camelCase functions. Break long templates
and CSS rules across lines. Keep unrelated formatting out of the diff.

## Edit the source

- Start with `index.html` for homepage markup and `src/main.js` for animation.
  Keep scene behavior in its module and layout in templates and CSS.
  Blog modules use TypeScript in `src/blog/`. Share rules across JS and TS.
- Edit application status in `content/applications.json` and dates and estimates
  in `content/upcoming-cohorts.json`. Edit FAQ price wording in
  `content/faq.md` and keep its price placeholder. Historical milestones belong
  in `content/timeline.json`.
- Edit projects in `content/projects.json` and stories in `content/project-stories.json`.
  Story plant species and seeds also supply the homepage garden.
  `scripts/homepage-garden.js` selects its stories and resolves `index.html` tokens.
  See [README](README.md) for the podcast feed, artwork and other content.
- `vite.config.js` runs generators in `scripts/`. Vite restarts automatically
  after JSON and Markdown changes under `content/`. Restart `npm run dev`
  after feed changes to sync artwork. Regenerate page directories,
  `public/social/` and `dist/` from source.
  Build scripts use ES modules. `api/subscribe.js` uses CommonJS.

## CSS source order

`src/styles.css` imports the files in `src/styles/` in cascade order. Vite
bundles them into one stylesheet. Keep media queries and overrides in order.
Check relative image paths from the file that uses them. Search by selector
when a scene has rules in several files.

## Preserve behavior

Reuse native HTML or existing helpers before adding dependencies. Keep decisions
separate from file, DOM and network operations. Preserve public URLs, fragments,
feed metadata and NIP-05. Keep distinct slug rules where existing links need them.

Validate external data and escape values for their HTML context. Preserve signed
inputs. Keep secrets server-side and subscriber details out of logs. Distinguish
signup requests from confirmed subscriptions and unknown delivery outcomes.

Preserve keyboard access, focus and reduced motion. Keep content and navigation
usable if an effect fails. Measure performance before changing animation.
Keep scene detail, timing and mobile behavior intact during optimization.

Test observable behavior, including failure paths. Confirm targeted tests ran.
See [checks](CONTRIBUTING.md#6-test-and-commit) and
[review evidence](CONTRIBUTING.md#review-evidence).
