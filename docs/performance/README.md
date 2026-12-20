# Rendering and performance checks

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
  position. [FIPS](../../src/fips-animation.js) repaints changing portrait
  branches during growth. Once growth finishes, reuse the roots and draw
  moving packets separately. Check reverse growth and toolbar resizing near
  testimonials. The canvas readback hint helps these fine strokes on the Moto G06
  but slows the globe. Both FIPS canvases use the same setting, chosen
  at creation when motion is enabled, the pointer is coarse and the
  viewport is portrait and at most 720 CSS px wide.
  Rotation keeps that setting.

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
