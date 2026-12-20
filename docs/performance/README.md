# Rendering and performance checks

## Opening globe

The homepage tries WebGL 2 on a detached canvas. It asks the browser to
reject a context with a major performance caveat. If setup fails, the original
canvas draws the same scene in 2D. If the WebGL context disappears, a new
2D canvas redraws the current state. Reduced motion skips both renderers.

The CPU projects all 10,000 shards, reuses row and column trigonometry,
then sorts by depth in the original grid order. The GPU draws the visible
shards in one instanced call. Both renderers share geometry and opacity.
Texture sampling and edge shading differ slightly on small scattered shards.

With normal motion enabled, check the active renderer after the intro with
`document.querySelector('.shard-canvas').getContext('webgl2')`. A context
means WebGL is active. Test with WebGL disabled too. Scroll both ways
through assembly, spin, flattening and the city fade. Check the scene after
Back, a resize while hidden and WebGL context loss.

[Prototype timings](webgl-trial.png) compare the same drawing path against
Canvas 2D at `363a5dd`. They include CPU changes. In a separate Moto G06
test, Brave scrolled from 8% to 78% and back every six seconds. Across the
first 50 seconds, each five-second window had a median callback gap of
16.7 ms with WebGL and 216.4–216.5 ms with Canvas 2D.

Both runs reached the 45°C skin sensor cutoff. WebGL started at 40°C and
ran for 55 seconds. Canvas started at 41°C and ran for 50 seconds. Android
already reported moderate throttling. USB power and an unchanged charge
counter prevent a battery comparison. A browser can accept WebGL on a slow
GPU, so check actual playback on other devices.

## What to preserve

- [Opening globe](../../src/main.js). Keep the 125 × 80 grid and stable depth
  order. During assembly, skip a draw only when the whole rotated shard
  lies beyond the canvas. Keep the source crop, tile overlap, alpha, filters and
  device pixel ratio cap of 1.5. Each shard starts from the same scale and
  sets its own alpha, so one canvas save and restore per frame suffices.
  At 80% progress the tiles stop moving. CSS handles the remaining fade.
  Reverse scrolling, resizing and context restoration must redraw when needed.
- [Iceberg and blocks](../../src/scene-canvas.js). Prepare two screens ahead.
  A jump or print can expose an unprepared scene. Draw it immediately.
  Ignore resize events when size and pixel ratio stay unchanged.
- [Garden](../../src/main.js). Initialize TollGate before FIPS reads its root
  position. Check reverse growth and toolbar resizing near testimonials.

## FIPS on the homepage

For portrait canvases up to 720 CSS pixels wide, [FIPS](../../src/fips-animation.js)
tries [WebGL 2](../../src/fips-webgl.js) for roots. Canvas 2D draws the orange dots
and trails. If setup fails, the layer exceeds 4,194,304 pixels or the context
is lost, Canvas draws both. The standalone project, wide layouts and reduced
motion at startup retain their Canvas rendering.

On portrait touch devices up to 720 CSS pixels wide with motion enabled, the
2D context and its snapshot request the readback hint at creation. Rotation
keeps that setting. On the Moto G06 this helps fine roots but slows the globe.

Scroll down from `/#tollgate`. At 21% of the FIPS section, look for a glow
at the base. At 22% a dot follows the growing root. At 42% three dots travel
along randomly chosen, fully grown paths. Reverse through these points.
The upward dot can start a new trip early when it leaves the top of the screen.

Pause with the FIPS heading near mid-screen for at least 12 seconds. Repeat
with WebGL disabled. Check for gaps over 210 ms while enough grown branches
remain in view. [Moto measurements](fips-dot-visibility.png) count a dot
when its center is inside the viewport. Routes vary between runs.

## Compare two builds

1. Use production builds on the same device and browser. Match viewport,
   pixel ratio, cache state and motion preference. Alternate build order.
   Keep screenshots and pixel reads out of timed runs.
2. For the moving globe, start at 8% of the opening scroll distance
   (section height minus viewport height). Let the scene settle. Scroll
   in equal steps to 78% and back, one step per animation frame. Record
   elapsed time and gaps between callbacks. Use 16 steps each way on
   the Moto and 32 each way on desktop for the linked chart. Browser callbacks
   can outnumber displayed frames. Test the fade separately.
3. Compare matching frames during scatter, assembly, spin, flattening and
   reverse. Check tile seams, crop and shading. Repeat the unchanged build
   to identify rendering noise. Resize while the city is visible, then
   reverse into the globe. Check reduced motion and normal playback too.
4. On a phone, swipe both ways through FIPS, testimonials and Apply.
   Include native swipes so the browser toolbar moves. Check for canvas
   resets, incomplete roots and jumps in packet position.

[Globe measurements](moto-globe.png) · [FIPS growth](moto-fips-portrait.png) ·
[Testimonials](moto-testimonials.png) · [Reading pages](moto-reading.png)

## Browser smoke test

Run `npm run verify`, then `node scripts/check-browser.mjs` from the project
root with Chrome and Playwright Core available. If Playwright lives outside
the project, set `PLAYWRIGHT_PATH` to its absolute `index.mjs` path. This
optional check reads `dist/` from disk and blocks third-party requests.
It exercises the mesh, keyboard menu, rotated Back, high zoom, project motion
changes, Canvas fallback and Apply. With Playwright's WebKit installed, run
`node scripts/check-browser.mjs --webkit` for the same checks in that engine.
Check Safari separately on an iPhone.

At 320 × 180 CSS pixels, both iceberg chapters should stack with readable
paragraphs. Resize to a normal phone viewport and scroll both ways through
the transition. With a screen reader, check both headings and paragraphs
without scrolling first. On the project pages, disable Canvas in a test tab
and check that each fallback logo fits between the text and the right edge.

Also test Back on a physical phone. Center FIPS on the homepage, open FAQ,
rotate to landscape, then go Back. The phone can restore the cached page
before applying the new viewport. Check that FIPS stays in view after resize.

## FIPS cohort page

The [constellation](../../src/fips-mesh.js) on `/fips/` uses SVG. Each
moving peer draws links to three stars. The fourth distance sets opacity.
Keep input order for equal distances. Check a tap, a drag and the transition
offscreen and back. Switch reduced motion on and off while the page is open.

[Brave on Moto G06](moto-fips-mesh.png) took a median 39.10 ms per 120
scripted mesh updates, down from 65.45 ms. Each build ran twice in reverse
order, six samples per run, advancing the callback clock by 40 ms per step.
Final roaming SVG markup matched. These timings cover callback work through
SVG attribute writes. They exclude painting and frame presentation.
