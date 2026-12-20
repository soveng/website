# Sovereign Engineering

[Run locally](#run-locally) · [Contribute](CONTRIBUTING.md) · [Style and source ownership](STYLE.md)

## Homepage

See [rendering and performance checks](docs/performance/README.md) for the
globe, deferred canvases, FIPS growth and phone measurements.

`src/entry.js` waits for the page stylesheet before starting animations. This
keeps canvas sizes and pinned scroll distances correct when CSS loads slowly.

The homepage's iceberg sequence is drawn in canvas by
`src/iceberg-animation.js`. Scrolling pins the scene, opens the fault, and
descends from week 01 into weeks 02–03. Reduced-motion visitors see both
chapters in a static, sequential layout.

`src/ship-animation.js` assembles and launches the SVG sailboat;
`src/blocks-animation.js` assembles a small house from eighteen regular 2×4
bricks, with an open doorway, blue foundation, and stepped red roof.
Both scenes follow scrolling and use an unpinned static layout for reduced motion.

`src/demo-animation.js` lights a projector, reveals an app, and clicks its button
to complete a task in the red Demo Day section. The short pinned sequence follows
scrolling; reduced motion and no JavaScript show the completed SVG scene.

`src/plant-animation.js` is the shared renderer for the seven showcase plants.
The homepage drives growth with scrolling; `src/project-plant.js` plays it once
over time on the individual project pages, pausing while offscreen. FIPS packets
continue through the roots after growth finishes. Reduced motion shows the
finished illustration, and visitors without JavaScript see the project logo.
Project pages opt into a brighter dark-background palette; the homepage keeps
its original colors. Both pages take species and seeds from
`content/project-stories.json`. `scripts/homepage-garden.js` selects the homepage
stories and fills the garden tokens in `index.html`, including names and story
links. The homepage prepares the garden as you approach it.

`src/fips-animation.js` grows a branching root network directly from the base
of TollGate’s mangrove, showing FIPS emerging from TollGate. The two canvases
share a root anchor, and TollGate stays upright to preserve that connection.
A low patch of grass marks the ground between TollGate’s trunk and the roots.
The deeper root section grows with scrolling; three slow packet pulses repeat
while the network is visible, traveling outward and back toward TollGate.
Reduced-motion visitors see a static view, and offscreen animation is paused.
Portrait screens generate additional short, staggered root branches in pixel
coordinates rather than stretching the desktop network vertically.

## Podcast and FAQ content

The podcast archive, individual episodes, FAQ, and policies are static pages
generated when the dev server starts or you run `npm run build`.
`npm run preview` serves the last build in `dist/` without regenerating pages.
During dev, JSON and Markdown edits, additions and removals anywhere in `content/`
automatically restart Vite and regenerate pages and routes. Vite groups rapid saves.
After a content error, fix and save to retry. Rebuild before previewing.
For `public/dialogues.xml` changes, stop and rerun `npm run dev` so predev syncs artwork.

- `public/dialogues.xml`: the No Solutions RSS feed and source for all episodes.
  Preserve existing GUIDs, enclosures, and titles (titles determine the existing
  episode URLs). Add new episodes here, then rebuild.
- `content/faq.md`: FAQ answers, in YAML frontmatter with Markdown answers.
- `content/policy.md`: selection and participation policies.
- `content/mountain.md`: the seven-day mountain cohort narrative for 2027,
  available at `/mountain/`.
- [Page generation](scripts/generate-pages.js) stages pages and release files
  before replacing generated output. [Layout](scripts/render-layout.js)
  supplies the shared HTML shell.
- [Reading pages](scripts/render-reading.js), [blog and RSS](scripts/render-blog.js),
  and [alumni and media](scripts/render-alumni.js) own restored content rendering.
  [Contests](scripts/render-contest.js) include the SEC-08 archive.
- [FAQ and policy](scripts/render-info.js) render Markdown answers and sections.
  [Podcast](scripts/render-podcast.js) reads the RSS feed and renders archive and
  episode pages. Both use the [same link and slug rules](scripts/page-markdown.js).
- [Bell artwork](scripts/bell-meme.js) supplies the inline SVG for the homepage and podcast archive.
  [Podcast animation](src/podcast-animation.js) follows scrolling on the homepage
  and plays once on the podcast archive.
  The characters use the [Bell Curve template](https://imgflip.com/memegenerator/533936279/Bell-Curve)
  stored unchanged at `public/images/bell-curve-meme.png`. SVG crops and filters
  isolate the characters and match the site's colours.
  Reduced-motion visitors get the complete static illustration.

The root `podcast/`, `faq/`, `policy/`, `projects/`, and `mountain/` directories are generated and ignored
by Git. They are replaced during generation; do not edit or store source in them.
Artwork sync downloads missing episode covers. To update a cover at the same
URL, replace its original in `public/images/dialogue-covers/` and rerun the build.
Sync verifies responsive copies against the local original and encoder settings.
Deleting `.vite/podcast-artwork.json` forces a rebuild of all sizes.
Keep the feed URLs intact. Players load audio only when requested.

Content and podcast artwork were migrated from
[`soveng/website-v2`](https://github.com/soveng/website-v2/tree/a7bdb068bed022c9dcb7b466a16b6227629c8994).
The feed retains Podcasting 2.0 metadata. Nostr verification metadata lives
at `/.well-known/nostr.json`.

The final homepage invitation is rendered by `scripts/render-apply.js`. Set
`content/applications.json` to `"status": "open"` and supply the HTTPS
`applicationUrl` to show the primary application button. The closed state shows a
notification signup and a subtle FAQ link. The open state keeps notifications
for other cohorts below the cohort list. Keep the FAQ’s cohort details
in sync when opening applications.

The same red application banner appears above upcoming cohorts on the homepage
and before subpage footers, with cohort details, an Apply button, and the original
`men-wanted.png` clipping. The mountain and FIPS pages have their own invitations.
In `content/upcoming-cohorts.json`, `href` leads to the cohort page and
`applicationUrl` identifies the form. The menu and footer follow the file order,
use `durationWeeks` and link to `/#apply` when a cohort has no page. Set
`navigationLabel` only when the short label differs from `name`.
The banner and the Apply buttons on
`/fips/` use the matching open form in `content/applications.json`.
The FAQ uses the same availability rule for both FIPS invitations.
The FIPS page and social card share the artwork in `scripts/fips-sky.js`.

### Release checks

- [x] Old-domain cutover verified on 2026-11-10: `sovereignengineering.io` and
  `www.sovereignengineering.io` redirect to `soveng.com`. Both are attached to
  the `sov-eng/v3` Vercel project. Keep dashboard-level domain redirects disabled;
  `vercel.json` handles redirects and the direct NIP-05 exception.
- [x] Live legacy-link audit passed on 2026-11-10: 1,592 paths and fragments
  across 664 HTTP requests, including trailing-slash variants. HTTPS, query
  parameters, podcast/blog feeds, sitemap, social images, and direct NIP-05
  responses were also checked.
- [ ] Final general mobile and desktop browser review.
- For subsequent releases, run `npm run verify` and
  `npm run check:live-links -- https://sovereignengineering.io`.
- SEC-09 applications are open. Other cohorts retain notification signup.
- [x] Live Buttondown newsletter signup test passed — confirmed by Gigi on
  2026-10-10.

The 2026-10-07 URL audit captured the live site's 77 sitemap pages, content
fragments, internal links, podcast references, and URLs found in historical
pages and cohort documentation. `content/legacy-links.json` records 988 known
paths and fragments. Internal navigation-control and analytics IDs, along with
old generated JS/CSS bundles, are excluded; public images and content anchors
are preserved. This inventory cannot discover links in private messages or
external pages that are not in those sources.

`content/legacy-fragments.json` maps renamed sections and old page-level Apply
links. The original Bitcoin, Nostr, and Madeira pages retain their `.html` URLs
and section IDs as archives. SEC-08 includes all 76 projects from the old site.
Image dimensions and post-layout anchor positioning prevent fonts, lazy images,
and the homepage intro from displacing deep links. User interaction stops
subsequent automatic positioning.

The podcast audit preserves all 38 GUIDs, audio enclosure URLs, and episode
links against `content/legacy-podcast-items.json`. The RSS snapshot includes the
latest episode 37 show notes and transcript reference from the live source.

## Projects and testimonials

The project archive preserves 230 entries across SEC-00 through SEC-08,
including the original cohort URLs, project anchors, descriptions, and resource
links. Search and cohort filters enhance the static directory; without JavaScript
all entries remain visible. The seven homepage highlights link to dedicated
project stories. Testimonials appear immediately before Apply on the homepage in a swipeable
carousel with all original quotes and author portraits: three visible on desktop
and one on smaller screens. Swipe, horizontal scrolling, and keyboard
controls move through the slides. Automatic advance allows at least five seconds
per quote, with extra reading time for longer quotes. A circular timer at the top-right of the carousel counts down to the next
slide, pauses with playback, and resets after a swipe. It pauses offscreen, in hidden
tabs, during hover, focus, or touch, and for reduced-motion visitors. Native horizontal
scrolling remains available without JavaScript.

- `content/projects.json`: original archive entries.
- `content/cohorts.json`: cohort introductions.
- `content/project-stories.json`: featured project explanations and related work.
- `content/testimonials.json`: original community quotes and attribution links.
- `scripts/generate-projects.js`: archive, story, and testimonial rendering.
- `src/project-archive.js`: search, filtering, and progressive results.
- `src/testimonials.js`: carousel keyboard navigation and automatic advance.

Archive content and local project logos were migrated from `soveng/website-v2` at
`8bfb0bc`.

The shared footer’s sea divider and ship follow scrolling via
`src/footer-animation.js`. The ship sails into the center as the waves appear;
reduced-motion and no-JavaScript visitors see the completed scene.

The mountain page uses one continuous SVG landscape in `scripts/render-mountain.js`.
`src/mountain.js` follows scrolling through the valley, ascent, device-free camp, summit,
descent and 24-hour build, demos, and departure. Each day has its own chapter,
with the sun setting and rising between days as you scroll. The scene stays pinned while the
chapters pass; mobile places the illustration below the copy. Reduced motion and
no JavaScript show the landscape and chapters in a normal document flow.
The opening chapter reads its dates from `content/upcoming-cohorts.json`.

## Content updates

Maintainers update these files manually. Builds read local snapshots. Live
article replies and profile lookups never write back to them.

| Content | What to edit | What to check |
| --- | --- | --- |
| Editorial and archived pages | Markdown in `content/`, `content/historical-pages/` and `content/historical-blog/` | Text, images and existing links |
| Signed articles | Add the author's complete signed event to `content/blog-events.json`. Corrections need a newer event with the same identifier. | `/blog/`, article and `/blog/rss.xml` |
| Article covers | Map the original image URL to a local path prefix in `content/blog-covers.json`. Supply the matching `-960.webp` file under `public/images/blog/covers/`. Keep signed tags intact. | Archive and article images |
| Profiles, quotes and media | `content/alumni.json`, `content/testimonials.json` and `content/media.json` | Attribution, portraits and links on the affected pages |
| Podcast | Edit `public/dialogues.xml` and numbered redirects in `vercel.json`. Keep existing GUIDs, titles and enclosures. | Episode links and artwork |

[Blog generation](scripts/legacy-content.js) checks the signature, author,
kind and identifier. [Podcast sync](scripts/sync-podcast-artwork.mjs) runs
before dev and build. It downloads missing originals to
`public/images/dialogue-covers/` using a key derived from the feed image URL.
For a correction at the same URL, replace the local original and check the
WebP copies in `public/images/dialogue-responsive/` after rebuilding. Leave
those generated copies out of Git.

Run `npm run verify` and [inspect the affected pages](CONTRIBUTING.md#6-test-and-commit).
Check snapshot freshness against the source separately.

### Closing the SEC-09 contest

After January 7, 2027, set `closed` to `true` in `content/sec-09-contest.json`.
Run `npm run verify` and check the contest page and social card before release.
The switch keeps the brief and prizes and replaces the invitation with
"This contest has ended."

## Run locally

Use Node.js 20.19 or later in the 20.x series, or 22.12 or later, with npm.

```sh
git clone https://github.com/soveng/website.git
cd website
npm ci
npm run dev
```

## Contribute

Run `npm run verify` to build once and run the local checks.
See the [contribution steps](CONTRIBUTING.md) and [source guide](STYLE.md).

## Social previews

Every page gets its own 1200×630 PNG card and Open Graph / Twitter card
metadata at build time. `scripts/social-preview.js` renders the designs using
local fonts and artwork. Card rendering runs offline. The mountain card reuses the mountain illustration
and opener from `content/mountain.md`. The homepage uses the supplied figure
and city image in `src/assets/social-landing.png`. Project and dialogue cards use their
page titles. Generated images live in `public/social/` (ignored by Git) and
use content hashes so a changed design gets a new image URL.
The generator reuses a PNG when the card SVG, fonts, renderer settings and
version match and the PNG passes its checksum. Delete `.vite/social-previews.json`
to render every card again.

Canonical URLs use `SITE_URL`, defaulting to `https://soveng.com`.
Production social images use the same host. Preview builds use `VERCEL_URL` so
unreleased images remain accessible. `SOCIAL_IMAGE_ORIGIN` can override the
image host with a public HTTPS origin that serves the generated files.

Redirects from `sovereignengineering.io`, `www.sovereignengineering.io`, and
`www.soveng.com` are configured in `vercel.json`, preserving paths and query
strings. These take effect once each domain is connected to this Vercel project.
The NIP-05 endpoint is exempt and serves its JSON directly.

Run `npm run check:social` to build and validate every page’s metadata, image
URL, PNG dimensions, and content hash. EB Garamond and DM Mono are bundled in
`scripts/social-fonts/` with their SIL Open Font License files, from the
[Google Fonts repository](https://github.com/google/fonts).

## Deploy to Vercel

1. Import [`soveng/website`](https://github.com/soveng/website) at
   [vercel.com/new](https://vercel.com/new).
2. Click **Deploy**.

`vercel.json` configures Vite, `npm run build`, and the `dist` output.

Or deploy from a local clone:

```sh
npx vercel
npx vercel --prod
```

The two Wikifreedia fruits use the unmodified
[Wikipedia puzzle-globe SVG](https://commons.wikimedia.org/wiki/File:Wikipedia-logo-v2.svg),
by Wikimedia (version 1 by Nohat, concept by Paullusmagnus), under
[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
The original SVG is stored in `public/images/wikipedia-globe.svg` and rendered
at different sizes in the plant canvas.

### Cohort email notifications

The **Notify me** forms at `/#apply` and `/mountain/#apply` ask only for an
email address. Each form supplies its own hidden `cohort` value and an empty
`website` field for bot detection. The Vercel Function in `api/subscribe.js`
sends signups to https://buttondown.com/soveng.

The endpoint accepts only `email`, `cohort` and optional `website` strings.
It checks the 2 KiB limit against the reported content length and raw text
when available. For parsed requests without a length, it can only count the
UTF-8 bytes in the decoded values.

Set `BUTTONDOWN_API_KEY` in the Vercel project's **Settings → Environment Variables**
for Production, then redeploy. Enable it for Preview only if preview signups should
also enter the real list. Never use a `VITE_` prefix: the key stays server-side.
Use a Buttondown key with subscriber access. New addresses require email confirmation.
The initial signup's `cohort_interest` metadata records `upcoming` for the shared
homepage form, or `mountain` on the mountain page. The previous `summer` value
remains supported. Dates in `content/upcoming-cohorts.json` supply the homepage
cohort lineup and the mountain page's exact dates.

On repeat signup, [Buttondown](https://docs.buttondown.com/api-subscribers-create)
merges subscriber data under the `add` policy. Its documentation leaves the
outcome for duplicate metadata keys unspecified. We send `type: unactivated`
so previously unsubscribed visitors must confirm again.

For local API testing, put the key in ignored `.env.local` and run `vercel dev`.
Vite's dev/preview server serves the pages but does not run Vercel Functions.
`node --test tests/subscribe.test.cjs` checks the endpoint using a mocked Buttondown
API, without adding subscribers or sending email. No key is needed for that test.

### Books and timeline

`content/books.json` retains the old site's twelve books and reading links;
cover images keep their original `/images/books/` paths. `content/timeline.json`
contains dated milestones, with cohort links pointing to their project pages.
SEC-08 is marked concluded and the spring 2027 mountain cohort is upcoming.
Edit these files to maintain the content. `scripts/render-library.js` generates
`/books/` and `/timeline/`; both are linked from the footer and have social images.

### Swag

`content/swag.json` contains the seven cohort designs, original image paths,
designer credits, and webshop URL. Its introduction and product copy, including
inline links, match the live site as of October 6, 2026. `scripts/render-swag.js` builds `/swag/`.
The galleries use `src/swag.js` for image selection with a short transition;
without JavaScript, each thumbnail links directly to its image.

Add each numbered podcast shortcut once in [vercel.json](vercel.json).
Follow the `/40/` example, including the trailing slash and permanent redirect.
Both spellings work for visitors. Local development, preview and link checks read
the same paths. Host-specific rules stay on Vercel. Run `npm run check:migration`
to verify each shortcut against the episode title in the feed.
