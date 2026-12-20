import { createRootLayer } from './fips-webgl.js';

// FIPS grows underground from the exact base of the TollGate mangrove.
export function createFipsAnimation(canvas, reducedMotion, { standalone = false, theme = "light" } = {}) {
  const followScroll = !standalone && !reducedMotion;
  const color = (light, dark) => theme === "dark" ? dark : light;
  // On portrait phones the readback hint avoids stalls on thousands of fine strokes.
  // A canvas keeps its original context through later rotations.
  const options = !reducedMotion && matchMedia("(pointer: coarse) and (orientation: portrait) and (max-width: 720px)").matches
    ? { willReadFrequently: true } : undefined;
  const context = canvas.getContext("2d", options);
  if (!context) return null;
  const state = { progress: reducedMotion ? 1 : 0, reducedMotion };
  const clamp = value => Math.max(0, Math.min(1, value));
  const smooth = value => { const t = clamp(value); return t * t * (3 - 2 * t); };
  let seed = 812;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const branches = [];
  const tips = [];
  const source = standalone ? null : document.querySelector('#tollgate .botanical');
  const rootX = Number(source?.dataset.rootX ?? .5);

  function grow(start, angle, length, depth, parent = null) {
    const end = {
      x: start.x + Math.cos(angle) * length * .65,
      y: Math.max(.08, Math.min(.92, start.y + Math.sin(angle) * length)),
    };
    const bend = (random() - .5) * length * .8;
    const branch = {
      start, end, depth, parent,
      control: { x: (start.x + end.x) / 2 - Math.sin(angle) * bend,
        y: (start.y + end.y) / 2 + Math.cos(angle) * bend },
      arrival: depth * .095 + random() * .025,
      hairs: Array.from({ length: 3 }, () => ({ t: .25 + random() * .6, side: random() > .5 ? 1 : -1, length: .006 + random() * .012 })),
    };
    branches.push(branch);
    if (depth === 5) { tips.push(branch); return; }
    for (const side of [-1, 1]) {
      const direction = angle + side * (.25 + random() * .4);
      grow(end, Math.max(.2, Math.min(Math.PI - .2, direction)), length * (.65 + random() * .13), depth + 1, branch);
    }
  }

  const trunk = {
    start: { x: rootX, y: 0 }, end: { x: rootX + .012, y: .14 },
    control: { x: rootX - .018, y: .08 },
    depth: 0, arrival: 0, hairs: [], parent: null,
  };
  branches.push(trunk);
  for (const angle of [.35, .9, 1.5, 2.15, 2.75]) {
    grow(trunk.end, angle, .23 + random() * .03, 1, trunk);
  }
  function ancestry(branch, route = []) {
    route.length = 0;
    for (; branch; branch = branch.parent) route.push(branch);
    return route.reverse();
  }
  const deepest = tips.reduce((a, b) => a.end.y > b.end.y ? a : b);
  let sortedTips = [...tips].sort((a, b) => a.end.x - b.end.x);
  let routes = [ancestry(sortedTips[Math.floor(sortedTips.length * .15)]), ancestry(deepest), ancestry(sortedTips[Math.floor(sortedTips.length * .85)])];
  let rootDepth = Math.max(...tips.map(tip => tip.end.y));
  const desktop = { branches: [...branches], tips: sortedTips, routes, rootDepth };
  let portrait = false;

  let stem;
  const trips = [-1, -1, -1];
  let returnOffset = 1 / 3;
  const grown = (branch, progress) => branch && branch.arrival + branch.duration <= progress;

  function changeRoute(route, progress, minY = .55) {
    // Pick only completed paths. Leave the other two destinations alone.
    const available = branch => grown(branch, progress) && !routes.some(r => r.at(-1) === branch);
    const tips = sortedTips.filter(available);
    const lower = tips.filter(tip => tip.end.y > minY);
    if (minY > .55 && !lower.length) return false;
    // On short screens the stem can be ready before the first side shoots.
    const choices = lower.length ? lower : tips.length ? tips : branches.filter(available);
    const tip = choices[Math.floor(Math.random() * choices.length)];
    ancestry(tip || stem[0], route);
    return true;
  }

  const growthTime = progress => portrait && followScroll ? progress : progress / .65;
  const packetStart = () => portrait && followScroll ? .42 : .5;

  function layoutRoots(width, height) {
    portrait = width <= 720 && height > width;
    branches.length = 0;
    stem = null;
    if (!portrait) {
      branches.push(...desktop.branches);
      sortedTips = desktop.tips; routes = desktop.routes; rootDepth = desktop.rootDepth;
      return;
    }
    // Build in screen pixels: a deeper screen gets more branching, not longer cells.
    seed = 812;
    rootDepth = .96;
    const ends = [];
    // Portrait curves stay between their endpoints vertically. Include the
    // longest hair, round caps and antialiasing in each branch's bounds.
    const margin = Math.max(16, .021 * width + 8); // Include the leading dot's glow.
    const point = (x, y) => ({ x: x / width, y: y / height });
    function segment(start, end, parent, depth, bend, mainRoot = false) {
      const branch = { start, end, parent, depth,
        top: Math.min(start.y, end.y) * height - margin,
        bottom: Math.max(start.y, end.y) * height + margin,
        control: point((start.x + end.x) * width / 2 + bend, (start.y + end.y) * height / 2),
        arrival: Math.min(.49, start.y * .5),
        hairs: Array.from({ length: 3 }, () => ({ t: .2 + random() * .65, side: random() > .5 ? 1 : -1, length: .009 + random() * .012 })),
      };
      if (followScroll) {
        // Start each segment at its parent's tip. The main root travels .96 of
        // the canvas height, then the last four side shoots finish before .94.
        branch.arrival = parent ? parent.arrival + parent.duration : .22;
        branch.duration = mainRoot ? (end.y - start.y) * .62 : .03;
      }
      branches.push(branch);
      return branch;
    }
    function lateral(start, angle, length, parent, depth) {
      const x = start.x * width + Math.cos(angle) * length;
      const y = start.y * height + Math.sin(angle) * length;
      if (x < 18 || x > width - 18 || y > height * .98) return;
      const branch = segment(start, point(x, y), parent, depth, (random() - .5) * length * .6);
      if (depth >= 5) { ends.push(branch); return; }
      lateral(branch.end, angle - .4, length * .62, branch, depth + 1);
      lateral(branch.end, angle + .55, length * .68, branch, depth + 1);
    }
    const count = Math.ceil(height / 52);
    let parent = null;
    let start = point(rootX * width, 0);
    for (let index = 1; index <= count; index++) {
      const t = index === count ? 1 : (index + (random() - .5) * .45) / count;
      const x = width * (rootX + Math.sin(t * Math.PI * 3) * .075 + smooth((t - .55) / .45) * .25);
      const branch = segment(start, point(x, height * .96 * t), parent, .4 + t * 2.5, (random() - .5) * 30, true);
      const side = index % 2 ? -1 : 1;
      lateral(branch.end, (side < 0 ? 2.65 : .55) + (random() - .5) * .35, Math.min(80, width * .2) * (.7 + random() * .4), branch, 2);
      parent = branch; start = branch.end;
    }
    ends.push(parent);
    sortedTips = ends.sort((a, b) => a.end.x - b.end.x);
    if (followScroll) {
      stem = ancestry(parent);
      routes = [[], [], []];
      trips.fill(-1);
    } else {
      const lower = ends.filter(branch => branch.end.y > .55);
      routes = [ancestry(lower[0] || parent), ancestry(parent), ancestry(lower[lower.length - 1] || parent)];
    }
  }
  let visible = false;
  let frame = 0;
  let elapsed = 0;
  let previousTime = 0;
  let rootsCache = null;
  let lastGrowth = null;
  let lastProgress;
  let gpu;
  let overlayHasInk = false;

  function fallback() {
    gpu?.layer.remove();
    gpu = null;
    lastGrowth = rootsCache = null;
    draw();
  }

  function redrawTop(from, to, height, ratio) {
    // Repaint from the highest branch that grows or retracts on this step.
    const earlier = growthTime(Math.min(from, to));
    const later = growthTime(Math.max(from, to));
    if (stem && earlier <= .22) return 0;
    let top = height;
    for (const branch of branches) {
      if (earlier - branch.arrival < (branch.duration ?? .2) && later > branch.arrival) top = Math.min(top, branch.top);
    }
    // Keep the clip edge on a physical pixel even at fractional DPR.
    return Math.max(0, Math.floor(top * ratio) / ratio);
  }

  function tick(time) {
    frame = 0;
    if (!visible || state.reducedMotion || document.hidden || state.progress < packetStart()) { rootsCache = null; previousTime = 0; return; }
    if (previousTime) elapsed += Math.min(time - previousTime, 50) / 1000;
    previousTime = time;
    draw();
  }

  function at(branch, t) {
    const u = 1 - t;
    return { x: u * u * branch.start.x + 2 * u * t * branch.control.x + t * t * branch.end.x,
      y: u * u * branch.start.y + 2 * u * t * branch.control.y + t * t * branch.end.y };
  }

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) { rootsCache = lastGrowth = null; return; }
    const progress = clamp(state.progress);
    const spread = width;
    const project = p => ({ x: p.x * spread, y: p.y / rootDepth * height * .96 });
    const copy = canvas.closest(".project-plant")?.querySelector(".plant-copy");
    const copyTop = copy ? copy.offsetTop - parseFloat(canvas.style.top) : Infinity;
    const inkOpacity = y => 1 - smooth((y - copyTop + 50) / 100) * .65;
    const canvasRect = !portrait && canvas.getBoundingClientRect();
    const titleRect = !portrait && copy?.querySelector("h3").getBoundingClientRect();
    const textRect = !portrait && copy?.querySelector("p").getBoundingClientRect();
    // Wait until all side shoots have grown before caching the finished layer.
    // Only landscape rootlets follow the moving title and description.
    const finish = followScroll ? .94 : .45;
    const finished = portrait ? progress >= finish : progress === 1;
    const active = visible && !state.reducedMotion && !document.hidden;
    const useLayer = gpu && portrait && !state.reducedMotion;
    if (gpu) {
      const display = useLayer ? 'block' : 'none';
      if (gpu.layer.style.display !== display) gpu.layer.style.display = display;
    }
    // A moving packet can leave ink above the growing tips on the Canvas fallback.
    const packets = progress >= packetStart();
    const leading = !!stem && progress >= .21 && !packets;
    const growing = !useLayer && active && portrait && !finished && !packets && previousSize?.width === width
      && previousSize.height === height && previousSize.copyTop === copyTop;
    if (growing && lastGrowth === progress) return;
    const top = growing && lastGrowth !== null ? redrawTop(lastGrowth, progress, height, previousSize.ratio) : 0;
    lastGrowth = growing ? progress : null;
    if (!useLayer || overlayHasInk) context.clearRect(0, top, width, height - top);
    overlayHasInk = !useLayer || packets || leading;

    // While scrolling, avoid allocating a snapshot for every growth step.
    const paused = portrait && packets && progress === lastProgress;
    // Retire a short route only once the entire path has scrolled out of view.
    const hiddenHeight = stem && packets ? -canvas.getBoundingClientRect().top : 0;
    const advancing = progress > lastProgress;
    lastProgress = progress;
    const cacheable = !useLayer && (finished || paused) && active
      && canvas.width * canvas.height <= 4 * 1024 * 1024;
    const geometry = cacheable ? (portrait ? [width, height, copyTop, finished ? 1 : progress] : [
      width, height, copyTop,
      copy && titleRect.right - canvasRect.left, titleRect?.width,
      copy && textRect.bottom - canvasRect.top,
    ]) : null;
    if (rootsCache && (!geometry || geometry.some((value, i) => value !== rootsCache.geometry[i]))) {
      rootsCache = null;
    }
    const size = Math.max(.65, spread / 1000);
    context.lineCap = "round";

    function filament(branch, start, end, color, weight) {
      const steps = 18;
      context.strokeStyle = color;
      let a = project(at(branch, start));
      for (let step = 0; step < steps; step++) {
        const t = start + (end - start) * step / steps;
        const b = project(at(branch, start + (end - start) * (step + 1) / steps));
        context.beginPath();
        context.moveTo(a.x, a.y); context.lineTo(b.x, b.y);
        context.globalAlpha = inkOpacity((a.y + b.y) / 2);
        context.lineWidth = weight * (1 - t * .38);
        context.stroke();
        a = b;
      }
    }

    if (useLayer) {
      // Canvas draws packets over the current root layer.
      gpu.draw(growthTime(Math.min(progress, finish)));
    } else if (rootsCache?.image) {
      context.save();
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.drawImage(rootsCache.image, 0, 0);
      context.restore();
    } else {
      for (const branch of branches) {
        if (top && branch.bottom < top) continue;
        const growth = smooth((growthTime(progress) - branch.arrival) / (branch.duration ?? .2));
        if (!growth) continue;
        // Only crossing strokes need a clip. Clipping the rest can change edge shading.
        const crosses = top && branch.top < top;
        if (crosses) {
          context.save();
          context.beginPath();
          context.rect(0, top, width, height - top);
          context.clip();
        }
        const weight = (12 * Math.pow(.53, branch.depth) + .25) * size;
        filament(branch, 0, growth, branch.depth < 2 ? color("#594737", "#aa9276") : color("#8b8063", "#c3b596"), weight);
        // Pale edges and tiny lateral hairs give each root a tapered, fibrous texture.
        filament(branch, 0, growth, color("rgba(193,177,140,.38)", "rgba(237,224,191,.55)"), weight * .3);
        for (const hair of branch.hairs) {
          const reach = smooth((growth - hair.t) / .25);
          if (!reach) continue;
          const p = at(branch, hair.t);
          const next = at(branch, hair.t + .01);
          const angle = Math.atan2(next.y - p.y, next.x - p.x) + hair.side * .9;
          const a = project(p);
          const b = project({ x: p.x + Math.cos(angle) * hair.length * reach, y: p.y + Math.sin(angle) * hair.length * reach * (portrait ? width / height : 1) });
          context.beginPath(); context.moveTo(a.x, a.y);
          context.quadraticCurveTo(a.x, b.y, b.x, b.y);
          context.strokeStyle = color("rgba(124,113,83,.42)", "rgba(190,179,146,.65)");
          context.globalAlpha = inkOpacity(a.y);
          context.lineWidth = .55 * size; context.stroke();
        }
        if (crosses) context.restore();
      }

      // A few trailing rootlets reach across the headline and description themselves.
      for (let index = 0; copy && !portrait && index < 3; index++) {
        const start = sortedTips[Math.floor(sortedTips.length * (.72 + index * .08))].end;
        const end = {
          x: (titleRect.right - canvasRect.left - titleRect.width * (.05 + index * .12)) / width,
          y: (textRect.bottom - canvasRect.top + 12 + index * 12) / (height * .96) * rootDepth,
        };
        const rootlet = { start, end, control: { x: end.x - .04, y: start.y + (end.y - start.y) * .3 } };
        filament(rootlet, 0, smooth((progress / .65 - .55) / .2), color("rgba(139,128,99,.8)", "rgba(206,193,161,.85)"), .9 * size);
      }

      if (geometry && !rootsCache) {
        // Copy at native resolution before adding packets. A failed context
        // leaves ordinary drawing active without retrying every frame.
        const snapshot = document.createElement("canvas");
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        const snapshotContext = snapshot.getContext("2d", options);
        snapshotContext?.drawImage(canvas, 0, 0);
        rootsCache = { geometry, image: snapshotContext ? snapshot : null };
      }
    }

    function drawDot(p, glowOnly = false) {
      const radius = Math.max(15, 20 * size);
      const glow = context.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
      glow.addColorStop(0, "rgba(237,110,65,.65)");
      glow.addColorStop(1, "rgba(237,110,65,0)");
      context.globalAlpha = inkOpacity(p.y);
      context.fillStyle = glow;
      context.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
      if (glowOnly) return;
      context.beginPath(); context.arc(p.x, p.y, Math.max(2.5, 3 * size), 0, Math.PI * 2);
      context.fillStyle = "#ed5834"; context.fill();
    }

    // Follow the exact growing tip on scroll, without starting the packet clock.
    if (leading) {
      const branch = stem.find(segment => !grown(segment, progress));
      const reach = smooth((progress - branch.arrival) / branch.duration);
      drawDot(project(at(branch, reach)), progress < .22);
    }

    // Slow, repeated packets make the network readable even while scrolling pauses.
    if (packets) routes.forEach((route, routeIndex) => {
      const reverse = routeIndex === 1;
      const cycle = elapsed / 12 + (stem && reverse ? returnOffset : routeIndex / 3);
      const trip = Math.floor(cycle);
      if (stem && (trips[routeIndex] !== trip || !grown(route.at(-1), progress)
          || (advancing && hiddenHeight > 0 && route.every(branch => branch.bottom < hiddenHeight)))) {
        trips[routeIndex] = trip;
        changeRoute(route, progress);
      }
      const phase = state.reducedMotion ? .65 : cycle % 1;
      let travel = phase * route.length;
      // Once the upward dot exits, start its next trip at a visible tip.
      if (stem && reverse && hiddenHeight > 0 && hiddenHeight < height * .9) {
        const head = route[route.length - 1 - Math.floor(travel)];
        const minY = Math.max(.55, (hiddenHeight + 48) / height);
        if (at(head, 1 - travel % 1).y * height < hiddenHeight && changeRoute(route, progress, minY)) {
          returnOffset = trip - elapsed / 12;
          travel = 0;
        }
      }
      // The original trail spans less than one segment. Visit only the segments it touches.
      const current = Math.floor(travel);
      const tailStart = travel - .85;
      for (let index = Math.max(0, Math.floor(tailStart)); index <= current; index++) {
        const branch = route[reverse ? route.length - 1 - index : index];
        const head = clamp(travel - index);
        const tail = clamp(tailStart - index);
        const from = reverse ? 1 - tail : tail;
        const to = reverse ? 1 - head : head;
        if (from !== to) filament(branch, from, to, "rgba(218,75,43,.9)", 2.4 * size);
      }
      const branch = route[reverse ? route.length - 1 - current : current];
      const t = travel % 1;
      const p = project(at(branch, reverse ? 1 - t : t));
      drawDot(p);
    });
    context.globalAlpha = 1;
    if (active && packets && !frame) frame = requestAnimationFrame(tick);
  }

  let previousSize;
  function resize() {
    if (!standalone) {
      const card = canvas.closest(".project-plant");
      const sourceRect = source.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      let top = sourceRect.top + source.clientHeight * .96 - cardRect.top;
      const previousTop = parseFloat(canvas.style.top);
      if (portrait && Math.abs(top - previousTop) < .001) top = previousTop;
      canvas.style.top = `${top}px`;
      canvas.style.left = `${sourceRect.left - cardRect.left}px`;
      canvas.style.width = `${source.clientWidth}px`;
      canvas.style.height = `${Math.max(120, card.clientHeight + 80 - top)}px`;
    }
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const copy = canvas.closest(".project-plant")?.querySelector(".plant-copy");
    const copyTop = copy ? copy.offsetTop - parseFloat(canvas.style.top) : Infinity;
    // Landscape rootlets also depend on text bounds, so keep measuring them.
    if (portrait && previousSize && previousSize.width === width && previousSize.height === height &&
        previousSize.ratio === ratio && previousSize.copyTop === copyTop) return;
    previousSize = { width, height, ratio, copyTop };
    rootsCache = lastGrowth = null;
    layoutRoots(width, height);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Limit the extra layer to the same pixel budget as the Canvas snapshot.
    if (followScroll && portrait && gpu !== null && width && height) {
      if (canvas.width * canvas.height > 4 * 1024 * 1024) return fallback();
      try {
        gpu ??= createRootLayer(canvas, theme === 'dark', fallback);
        gpu?.layout(branches, at, width, height, ratio, copyTop);
      } catch (error) {
        console.warn('FIPS WebGL unavailable', error);
        fallback();
        return;
      }
    }
    draw();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) draw();
    else { rootsCache = lastGrowth = null; cancelAnimationFrame(frame); frame = 0; previousTime = 0; }
  });
  observer.observe(canvas);
  document.addEventListener("visibilitychange", () => { rootsCache = lastGrowth = null; previousTime = 0; if (!document.hidden && visible) draw(); });
  resize();
  canvas.addEventListener("contextrestored", () => {
    previousSize = undefined;
    resize();
  });
  window.addEventListener("resize", resize);
  document.fonts.ready.then(resize);
  function drawProgress() {
    // While packets move, the existing tick also paints changes to portrait roots.
    if (portrait && frame && state.progress >= packetStart() && !state.reducedMotion && !document.hidden) return;
    draw();
  }
  return { state, draw: drawProgress };
}
