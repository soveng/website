import { createGlobeBatch } from './globe-webgl.js';
import { settleDeepLink } from "./legacy-links.js";
import "./footer-animation.js";
import "./testimonials.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animatePodcast } from "./podcast-animation";
import { createPlantAnimation } from "./plant-animation";
import { animateIceberg } from "./iceberg-animation";
import { animateShip } from "./ship-animation";
import { animateBlocks } from "./blocks-animation";
import { animateDemo } from "./demo-animation";

let historyReturn = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
const savedScroll = historyReturn && !location.hash ? history.state?.homeScroll : null;
let restorePending = Number.isFinite(savedScroll) && savedScroll >= 0;
if (restorePending) {
  const cancelRestore = () => { restorePending = false; };
  for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    window.addEventListener(event, cancelRestore, { once: true, passive: true });
  }
}
// A pixel offset no longer identifies the same chapter after rotation.
function homeSections() {
  return document.querySelectorAll("main > section, .ice-journey, .chapter[id], .project-plant");
}

window.addEventListener("pagehide", () => {
  const center = innerHeight / 2;
  let homeSection;
  homeSections().forEach((element, index) => {
    const { top, bottom, height } = element.getBoundingClientRect();
    if (top <= center && center < bottom) {
      homeSection = { index, fraction: (center - top) / height, width: innerWidth };
    }
  });
  history.replaceState({ ...history.state, homeScroll: scrollY, homeSection }, "");
  restorePending = false;
});
function rotatedPosition() {
  const saved = history.state?.homeSection;
  if (!saved || saved.width === innerWidth) return;
  const section = homeSections()[saved.index];
  if (!section) return;
  const { top, height } = section.getBoundingClientRect();
  return scrollY + top + height * saved.fraction - innerHeight / 2;
}

function restoreHistoryScroll() {
  if (!restorePending || location.hash) return;
  restorePending = false;
  window.scrollTo({ top: rotatedPosition() ?? savedScroll, behavior: "instant" });
  ScrollTrigger.update();
}

if ("scrollRestoration" in history) history.scrollRestoration = "manual";

function forceScrollTop() {
  if (location.hash || historyReturn) return;
  const previousBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  document.documentElement.style.scrollBehavior = previousBehavior;
}

forceScrollTop();
window.addEventListener("load", forceScrollTop, { once: true });
window.addEventListener("pageshow", event => {
  if (!event.persisted) return forceScrollTop();
  historyReturn = true;
  gsap.getById("homepage-opening")?.progress(1);
  // Android can restore the old viewport at pageshow, then resize before paint.
  requestAnimationFrame(() => {
    if (location.hash) return;
    const top = rotatedPosition();
    if (Number.isFinite(top)) {
      window.scrollTo({ top, behavior: "instant" });
      ScrollTrigger.update();
    }
  });
});

gsap.registerPlugin(ScrollTrigger);
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const reduced = motion.matches;
animateIceberg(reduced);
animateShip(reduced);
animateDemo(reduced);
animateBlocks(reduced);
animatePodcast(reduced);

// Hold the scene for one breath, using the same scrolling model as the opening.
if (!reduced) {
  const breathSection = document.querySelector(".chapter-break");
  const breathStage = breathSection.querySelector(".breath-stage");
  const cloud = breathSection.querySelector(".breath-cloud");
  breathSection.classList.add("breathing-scroll");
  gsap.set(cloud, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: .68, opacity: .45 });
  gsap.timeline({
    scrollTrigger: {
      trigger: breathSection,
      start: "top top",
      end: () => "+=" + (breathSection.offsetHeight - breathStage.offsetHeight),
      scrub: .8,
      invalidateOnRefresh: true,
    },
  })
    .to(cloud, { scale: 1, opacity: .9, duration: 4, ease: "sine.inOut" })
    .to(cloud, { scale: .68, opacity: .45, duration: 6, ease: "sine.inOut" })
    .fromTo(breathSection.querySelector(".chapter-body"), { "--breath-drift": "0px" }, {
      "--breath-drift": () => `${Math.min(64, breathStage.clientHeight * .07)}px`,
      duration: 10,
      ease: "none",
    }, 0);
}

const homeNav = document.querySelector(".nav-home");
const updateNav = trigger => {
  const visible = trigger.progress > 0;
  homeNav.classList.toggle("is-visible", visible);
  homeNav.inert = !visible;
};
ScrollTrigger.create({
  trigger: ".ice-journey",
  start: () => {
    if (reduced) return "top top";
    const section = document.querySelector(".ice-journey");
    const distance = section.offsetHeight - section.querySelector(".ice-stage").offsetHeight;
    // Break the ice occupies the first 43% of the shared iceberg sequence.
    return `top+=${distance * .43 * .5} top`;
  },
  end: "max",
  onUpdate: updateNav,
  onRefresh: updateNav,
});

// Numeric path of gsap.utils.interpolate, without a new closure for each value.
const mix = (a, b, t) => (1 - t) * a + t * b;
const SHARD_COLUMNS = 125;
const SHARD_ROWS = 80;
const SHARD_COUNT = SHARD_COLUMNS * SHARD_ROWS;

function createShardGlobe(canvas, image) {
  let batch = null;
  // Try a detached canvas so a failed GL setup cannot lock out Canvas 2D.
  const candidate = canvas.cloneNode(false);
  try {
    batch = createGlobeBatch(candidate, image, SHARD_COUNT);
  } catch (error) {
    console.warn('WebGL globe unavailable', error);
  }
  if (batch) {
    canvas.replaceWith(candidate);
    canvas = candidate;
  }
  let context = batch ? null : canvas.getContext('2d');
  if (!context && !batch) return null;
  const state = { progress: 0, rotation: 0 };
  const madeiraLongitude = -16.9595 * Math.PI / 180;
  const madeiraLatitude = 32.7607 * Math.PI / 180;
  const madeiraCos = Math.cos(madeiraLatitude);
  const madeiraSin = Math.sin(madeiraLatitude);
  const longitudes = Array.from({ length: SHARD_COLUMNS }, (_, column) => ({
    world: ((column + .5) / SHARD_COLUMNS) * Math.PI * 2 - Math.PI,
    sin: 0,
    cos: 0
  }));
  const latitudes = Array.from({ length: SHARD_ROWS }, (_, row) => {
    const latitude = Math.PI / 2 - ((row + .5) / SHARD_ROWS) * Math.PI;
    return { radius: Math.cos(latitude), y: Math.sin(latitude) };
  });
  const shards = Array.from({ length: SHARD_COUNT }, (_, index) => ({
    column: index % SHARD_COLUMNS,
    row: Math.floor(index / SHARD_COLUMNS),
    scatterX: Math.sin(index * 91.137) * .22,
    scatterY: Math.cos(index * 47.713) * .22,
    angle: Math.sin(index * 17.17) * Math.PI,
    sphereX: 0, sphereY: 0, depth: 0, depthScale: 0
  }));

  const projected = new Array(SHARD_COUNT);
  let flatFrame = null;

  function render() {
    if (!batch && !context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const rawFlattenProgress = gsap.utils.clamp(0, 1, (state.progress - .48) / .32);
    // Once the tiles settle, only CSS opacity changes during the city fade.
    if (rawFlattenProgress === 1 && flatFrame &&
        flatFrame.width === width && flatFrame.height === height &&
        flatFrame.ratio === ratio && flatFrame.rotation === state.rotation) return;
    flatFrame = null;

    const backingWidth = Math.round(width * ratio);
    const backingHeight = Math.round(height * ratio);
    if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
      canvas.width = backingWidth;
      canvas.height = backingHeight;
    }
    if (context) {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
    }

    const imageRatio = image.naturalWidth / image.naturalHeight;
    const viewRatio = width / height;
    let sourceWidth = image.naturalWidth;
    let sourceHeight = image.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    if (imageRatio > viewRatio) {
      sourceWidth = image.naturalHeight * viewRatio;
      sourceX = (image.naturalWidth - sourceWidth) / 2;
    } else {
      sourceHeight = image.naturalWidth / viewRatio;
      sourceY = (image.naturalHeight - sourceHeight) / 2;
    }

    const targetWidth = width / SHARD_COLUMNS;
    const targetHeight = height / SHARD_ROWS;
    // Before assembly each rotated square fits within one tile span, plus antialiasing.
    const margin = Math.max(targetWidth, targetHeight, 2.4) + 3;
    const sourceTileWidth = sourceWidth / SHARD_COLUMNS;
    const sourceTileHeight = sourceHeight / SHARD_ROWS;
    const radius = Math.min(width, height) * .31;
    const centerX = width / 2;
    const centerY = height / 2;
    const assembleProgress = gsap.utils.clamp(0, 1, state.progress / .32);
    const flattenProgress = rawFlattenProgress * rawFlattenProgress * (3 - 2 * rawFlattenProgress);
    const flightScatter = Math.sin(flattenProgress * Math.PI) * Math.max(width, height) * .045;

    for (const column of longitudes) {
      const longitude = column.world - madeiraLongitude + state.rotation;
      column.sin = Math.sin(longitude);
      column.cos = Math.cos(longitude);
    }
    for (let index = 0; index < shards.length; index++) {
      const shard = shards[index];
      const longitude = longitudes[shard.column];
      const latitude = latitudes[shard.row];
      const worldZ = latitude.radius * longitude.cos;
      const centeredY = latitude.y * madeiraCos - worldZ * madeiraSin;
      const depth = latitude.y * madeiraSin + worldZ * madeiraCos;
      shard.sphereX = centerX + latitude.radius * longitude.sin * radius;
      shard.sphereY = centerY - centeredY * radius;
      shard.depth = depth;
      shard.depthScale = .28 + ((depth + 1) / 2) * .72;
      // Restore input order so equal depths keep the original stable sort order.
      projected[index] = shard;
    }
    projected.sort((a, b) => a.depth - b.depth);

    // Each shard sets its own transform and alpha. Restore the canvas once per frame.
    context?.save();
    projected.forEach(shard => {
      const targetX = shard.column * targetWidth + targetWidth / 2;
      const targetY = shard.row * targetHeight + targetHeight / 2;
      const cloudX = shard.sphereX + shard.scatterX * Math.max(width, height) * 1.9;
      const cloudY = shard.sphereY + shard.scatterY * Math.max(width, height) * 1.9;
      const globeX = mix(cloudX, shard.sphereX, assembleProgress);
      const globeY = mix(cloudY, shard.sphereY, assembleProgress);
      const x = mix(globeX, targetX, flattenProgress) + shard.scatterX * flightScatter;
      const y = mix(globeY, targetY, flattenProgress) + shard.scatterY * flightScatter;
      if (assembleProgress < 1 && (x < -margin || x > width + margin || y < -margin || y > height + margin)) return;
      const globeSize = Math.max(2.4, Math.min(targetWidth, targetHeight) * .5) * shard.depthScale;
      const cloudSize = Math.max(1.2, globeSize * .34);
      const formedSize = mix(cloudSize, globeSize, assembleProgress);
      const tileWidth = mix(formedSize, targetWidth + .35, flattenProgress);
      const tileHeight = mix(formedSize, targetHeight + .35, flattenProgress);
      const rotation = shard.angle * (1 - assembleProgress * .82) * (1 - flattenProgress);
      const shardAlpha = mix(.55, shard.depthScale, assembleProgress) * (1 - flattenProgress) + flattenProgress;
      const sx = sourceX + shard.column * sourceTileWidth;
      const sy = sourceY + shard.row * sourceTileHeight;
      if (batch) {
        batch.add(x * ratio, y * ratio, tileWidth * ratio, tileHeight * ratio,
          sx, sy, sourceTileWidth + .2, sourceTileHeight + .2, rotation, shardAlpha);
        return;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.translate(x, y);
      context.rotate(rotation);
      context.globalAlpha = shardAlpha;
      context.drawImage(
        image, sx, sy, sourceTileWidth + .2, sourceTileHeight + .2,
        -tileWidth / 2,
        -tileHeight / 2,
        tileWidth,
        tileHeight
      );
    });
    if (batch) batch.draw();
    else context.restore();

    if (rawFlattenProgress === 1) flatFrame = { width, height, ratio, rotation: state.rotation };
  }

  function refreshCanvas() {
    flatFrame = null;
    render();
  }

  if (batch) {
    canvas.addEventListener('webglcontextlost', () => {
      const replacement = canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas = replacement;
      batch = null;
      context = canvas.getContext('2d');
      if (!context) gsap.set(image, { opacity: 1 });
      canvas.addEventListener('contextrestored', refreshCanvas);
      refreshCanvas();
    }, { once: true });
  } else {
    canvas.addEventListener('contextrestored', refreshCanvas);
  }
  render();
  window.addEventListener("resize", render);
  return {
    state, render,
    get canvas() { return canvas; },
    get available() { return !!(batch || context); }
  };
}


function initOpening(cityImage) {
  const shardCanvas = document.querySelector(".shard-canvas");
  const globe = createShardGlobe(shardCanvas, cityImage);
  if (!globe) {
    gsap.set(".prologue, .shard-canvas", { display: "none" });
    return;
  }

  document.body.classList.add("sharding");
  document.body.style.overflow = "hidden";
  gsap.set(".title-line", { opacity: 0 });
  gsap.set(".opening-kicker", { opacity: 0 });
  const opening = gsap.timeline({ id: "homepage-opening", defaults: { ease: "power3.out" } });
  opening
    .from(".prologue-mark", { opacity: 0, scale: .7, duration: .6 })
    .from(".prologue-code", { opacity: 0, y: 8, duration: .35 }, "<.15")
    .from(".prologue-line span", { scaleX: 0, duration: 1.1, ease: "power2.inOut" }, "<.1")
    .from(".prologue-status", { opacity: 0, duration: .35 })
    .to(".prologue", { clipPath: "inset(0 0 100% 0)", duration: .85, ease: "power4.inOut", delay: .3, onComplete: () => {
      gsap.set(".prologue", { display: "none" });
      document.body.style.overflow = "";
      ScrollTrigger.refresh();
      requestAnimationFrame(settleDeepLink);
    }})
    .from(".opening-meta", { opacity: 0, duration: .6 }, "<.3");

  if (historyReturn || motion.matches) opening.progress(1);

  const bloom = gsap.to(".city-bloom", { scale: 1.25, opacity: .55, duration: 3.5, ease: "sine.inOut", yoyo: true, repeat: -1 });
  const bloomStart = bloom.startTime();
  function resumeBloom() {
    if (!motion.matches) bloom.resume().totalTime(gsap.globalTimeline.time() - bloomStart, true);
  }
  function updateMotion() {
    if (motion.matches) {
      opening.progress(1);
      bloom.pause();
      gsap.killTweensOf(".cursor-light, .city img", "x,y");
    } else if (document.querySelector(".opening").getBoundingClientRect().bottom >= -200) {
      resumeBloom();
    }
  }
  motion.addEventListener("change", updateMotion);
  if (motion.matches) updateMotion();
  // Catch up to the original pulse before the opening scrolls back into view.
  ScrollTrigger.create({
    trigger: ".opening",
    start: "top bottom",
    end: "bottom -200px",
    onLeave: () => bloom.pause(),
    onEnterBack: resumeBloom,
  });

  const firstLine = "Build the tools.";
  const secondLine = "Ship the future.";
  const totalCharacters = firstLine.length + secondLine.length;
  const firstTarget = document.querySelector(".typed-one");
  const secondTarget = document.querySelector(".typed-two");
  let shardFrame = 0;
  const scheduleShardRender = () => {
    if (shardFrame) return;
    shardFrame = requestAnimationFrame(() => {
      shardFrame = 0;
      globe.render();
    });
  };

  ScrollTrigger.create({
    trigger: ".opening",
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: self => {
      const progress = self.progress;
      globe.state.progress = progress;
      const assembleProgress = gsap.utils.clamp(0, 1, progress / .32);
      const flattenProgress = gsap.utils.clamp(0, 1, (progress - .48) / .32);
      const spinProgress = gsap.utils.clamp(0, 1, (progress - .32) / .16);
      globe.state.rotation = gsap.utils.interpolate(-.7, 0, assembleProgress) + spinProgress * Math.PI * 4 + flattenProgress * .15;
      scheduleShardRender();

      const rawBlendProgress = gsap.utils.clamp(0, 1, (progress - .76) / .1);
      const blendProgress = rawBlendProgress * rawBlendProgress * (3 - 2 * rawBlendProgress);
      document.body.classList.remove("sharding");
      gsap.set(cityImage, { opacity: globe.available ? blendProgress : 1 });
      gsap.set(globe.canvas, { display: blendProgress >= 1 ? "none" : "block", opacity: 1 - blendProgress });
      const dimProgress = gsap.utils.clamp(0, 1, (progress - .7) / .1);
      const brightness = gsap.utils.interpolate(1.35, .42, dimProgress);
      const saturation = gsap.utils.interpolate(1.2, .7, dimProgress);
      globe.canvas.style.filter = `brightness(${brightness}) saturate(${saturation}) contrast(1.25)`;

      const typeProgress = gsap.utils.clamp(0, 1, (progress - .82) / .16);
      const visibleCharacters = Math.floor(typeProgress * totalCharacters);
      firstTarget.textContent = firstLine.slice(0, Math.min(firstLine.length, visibleCharacters));
      secondTarget.textContent = secondLine.slice(0, Math.max(0, visibleCharacters - firstLine.length));
      gsap.set(".title-line", { opacity: visibleCharacters > 0 ? 1 : 0 });
      gsap.set(".opening-kicker", { opacity: gsap.utils.clamp(0, 1, (progress - .76) / .08) });
      gsap.set(".ghost-word", { yPercent: progress * -70, opacity: progress * .7 });
      gsap.set(".opening-meta", { opacity: 1 - gsap.utils.clamp(0, 1, (progress - .72) / .12) });
    }
  });

}

function runChapters() {
  gsap.utils.toArray(".manifesto-copy p").forEach((line, index) => {
    gsap.from(line, { x: index % 2 ? 80 : -80, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: line, start: "top 85%" } });
  });

  gsap.utils.toArray(".chapter").forEach(chapter => {
    if (chapter.closest(".ice-journey")) return;
    gsap.from(chapter.querySelector("h2"), { yPercent: 70, opacity: 0, duration: 1, ease: "power4.out", scrollTrigger: { trigger: chapter, start: "top 60%" } });
    gsap.from(chapter.querySelector(".chapter-body"), { y: 40, opacity: 0, duration: .8, delay: .2, scrollTrigger: { trigger: chapter, start: "top 55%" } });
    const numeral = chapter.querySelector(".chapter-number");
    if (numeral) gsap.to(numeral, { yPercent: -18, scrollTrigger: { trigger: chapter, start: "top bottom", end: "bottom top", scrub: 1 } });
  });

  const projects = gsap.utils.toArray(".project-plant");
  let renderers;
  function initGarden() {
    if (renderers) return;
    // Allocate together: FIPS reads the TollGate renderer's root position.
    renderers = [];
    window.removeEventListener("beforeprint", initGarden);
    projects.forEach(project => {
      const plant = project.querySelector(".botanical");
      const renderer = createPlantAnimation(plant, plant.dataset.species, Number(plant.dataset.seed), reduced);
      if (renderer && plant.dataset.species === "mycelium") {
        const syncPackets = () => {
          renderer.state.reducedMotion = motion.matches;
          renderer.draw();
        };
        motion.addEventListener("change", syncPackets);
        if (motion.matches) syncPackets();
      }
      renderers.push(renderer);
    });
  }
  window.addEventListener("beforeprint", initGarden, { once: true });
  ScrollTrigger.create({ trigger: ".project-garden", start: "top 300%", once: true, onEnter: initGarden });

  projects.forEach((project, index) => {
    const plant = project.querySelector(".botanical");
    const copy = project.querySelector(".plant-copy");
    ScrollTrigger.create({
      trigger: project,
      start: "top 88%",
      end: "bottom 52%",
      scrub: true,
      onUpdate: self => {
        initGarden();
        const renderer = renderers[index];
        if (renderer) {
          renderer.state.progress = self.progress;
          renderer.draw();
        }
        const copyProgress = gsap.utils.clamp(0, 1, (self.progress - .72) / .2);
        gsap.set(plant, { rotate: ["mycelium", "mangrove"].includes(plant.dataset.species) ? 0 : (index % 2 ? 1 : -1) * 10 * self.progress, transformOrigin: "50% 100%" });
        gsap.set(copy, { opacity: copyProgress, y: (1 - copyProgress) * 32 });
      }
    });
  });
  gsap.from(".finale-main h2", { y: 100, opacity: 0, duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: ".finale", start: "top 55%" } });
}

async function runExperience() {
  gsap.set(".prologue", { display: "grid" });
  const cityImage = document.querySelector(".city img");
  try { await cityImage.decode(); } catch {
    if (!cityImage.complete || !cityImage.naturalWidth || !cityImage.naturalHeight) {
      gsap.set(".prologue, .shard-canvas", { display: "none" });
      gsap.set(cityImage, { display: "none" });
      runChapters();
      return;
    }
  }
  initOpening(cityImage);
  runChapters();
}

if (!reduced) {
  // Earlier scenes expand the document as their scroll classes are added.
  // Measure every trigger again once all scenes and fonts have settled.
  Promise.all([runExperience(), document.fonts.ready]).then(() => {
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      requestAnimationFrame(() => { settleDeepLink(); restoreHistoryScroll(); });
    });
  });
} else {
  document.querySelectorAll(".botanical").forEach(plant => {
    createPlantAnimation(plant, plant.dataset.species, Number(plant.dataset.seed), reduced);
  });
  if (restorePending) document.fonts.ready.then(() => requestAnimationFrame(restoreHistoryScroll));
}

const light = document.querySelector(".cursor-light");
window.addEventListener("pointermove", event => {
  if (reduced || motion.matches) return;
  gsap.to(light, { x: event.clientX, y: event.clientY, duration: 1.2, ease: "power3.out", overwrite: "auto" });
  if (window.scrollY < window.innerHeight * 2.4) {
    const x = event.clientX / window.innerWidth - .5;
    const y = event.clientY / window.innerHeight - .5;
    gsap.to(".city img", { x: x * -24, y: y * -16, duration: 1.5, ease: "power3.out", overwrite: "auto" });
  }
});

document.querySelectorAll('a[href="#"]').forEach(link => link.addEventListener("click", event => event.preventDefault()));
