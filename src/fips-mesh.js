import { stars, routes } from './fips-mesh-data.js';

const sky = document.querySelector('.fips-sky');
const mesh = sky.querySelector('.fips-mesh');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const peers = stars.map(() => new Set());
for (const route of routes) {
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    peers[a].add(b);
    peers[b].add(a);
  }
}

function svg(parent, name, attributes) {
  const element = document.createElementNS(sky.namespaceURI, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  parent.append(element);
  return element;
}

// Only the compass catches input. The surrounding sky and the sea stay passive.
const surface = svg(sky, 'circle', { cx:425, cy:300, r:267, class:'fips-surface', fill:'transparent' });

function closest(x, y) {
  const nearest = [];
  for (let i = 0; i < stars.length; i++) {
    const [sx, sy] = stars[i];
    const distance = Math.hypot(sx - x, sy - y);
    let position = nearest.length;
    // Keep input order for ties, matching the stable distance sort.
    while (position > 0 && distance < nearest[position - 1].distance) position--;
    if (position === 4) continue;
    nearest.splice(position, 0, { i, distance });
    if (nearest.length > 4) nearest.pop();
  }
  return nearest;
}

// Keep the constellation recognizable as mobile peers enter and leave its edges.
const roaming = svg(mesh, 'g', { class:'fips-roaming', stroke:'#98eceb', 'stroke-width':2 });
const mobiles = Array.from({ length:6 }, () => {
  const group = svg(roaming, 'g', {});
  const lines = Array.from({ length:3 }, () => svg(group, 'line', {}));
  svg(group, 'circle', { r:33, fill:'url(#star-halo)', stroke:'none' });
  svg(group, 'circle', { r:6, fill:'#f3ffff' });
  return { group, lines };
});

let motionFrame, lastTime, elapsed = 0, visible = false;
function drift(now) {
  motionFrame = requestAnimationFrame(drift);
  if (now - lastTime < 32) return;
  elapsed += Math.min(now - lastTime, 100) / 1000;
  lastTime = now;
  mobiles.forEach(({ group, lines }, i) => {
    const phase = i * Math.PI / 3;
    const angle = phase + elapsed * .16 + .22 * Math.sin(elapsed * .37 + phase);
    const radius = 332 + 83 * Math.sin(elapsed * .58 + i * 2.4);
    const x = 513 + radius * Math.cos(angle);
    const y = 428 + radius * Math.sin(angle);
    group.setAttribute('transform', `translate(${x} ${y})`);
    const nearby = closest(x, y);
    // Fade a link out as another neighbour comes within range.
    lines.forEach((line, k) => {
      const { i: index, distance } = nearby[k];
      line.setAttribute('x2', stars[index][0] - x);
      line.setAttribute('y2', stars[index][1] - y);
      line.setAttribute('opacity', Math.min(.85, (nearby[3].distance - distance) / 42));
    });
  });
}

function syncMotion() {
  cancelAnimationFrame(motionFrame);
  const active = visible && !document.hidden && !reduced.matches;
  sky.classList.toggle('is-paused', !active);
  if (active) {
    lastTime = performance.now() - 40;
    motionFrame = requestAnimationFrame(drift);
  }
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(sky);
document.addEventListener('visibilitychange', syncMotion);
reduced.addEventListener('change', syncMotion);

const signals = svg(mesh, 'g', { fill:'none', stroke:'#fff2bd', 'stroke-linecap':'round' });
const visitor = svg(mesh, 'g', { class:'fips-visitor', opacity:0 });
const links = svg(visitor, 'path', { stroke:'#ffe5ac', 'stroke-width':3, fill:'none' });
const lights = Array.from({length:3}, () => svg(visitor, 'g', {}));
for (const light of lights) {
  svg(light, 'circle', { r:38, fill:'url(#star-halo)' });
  svg(light, 'circle', { r:9, fill:'#fff3c6' });
}
const point = svg(visitor, 'g', {});
svg(point, 'circle', { r:58, fill:'url(#star-halo)', opacity:.8 });
svg(point, 'circle', { r:17, stroke:'#ffedbb', 'stroke-width':2, fill:'none' });
svg(point, 'circle', { r:7, fill:'#fff4ce' });

function transmit(from, to, delay) {
  const path = svg(signals, 'path', {
    d:`M${stars[from]}L${stars[to]}`, pathLength:1, 'stroke-dasharray':'.45 1', 'stroke-width':5,
  });
  const pulse = path.animate([
    { strokeDashoffset:'0.45px', opacity:1 },
    { strokeDashoffset:'-1px', opacity:.15 }
  ], { duration:460, delay, fill:'both' });
  pulse.onfinish = () => path.remove();
}

function send(origin, burst) {
  // A moving peer lights its immediate neighbours. A tap travels one hop further.
  const visited = new Set([origin, ...peers[origin]]);
  for (const next of peers[origin]) {
    transmit(origin, next, 0);
    if (!burst) continue;
    for (const end of peers[next]) {
      if (visited.has(end)) continue;
      visited.add(end);
      transmit(next, end, 300);
    }
  }
}

let previous, frame, lastPulse = -Infinity, clearTouch;
function move(event, burst = false) {
  if (!event.isPrimary) return;
  clearTimeout(clearTouch);
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(now => {
    const matrix = mesh.getScreenCTM();
    if (!matrix) return;
    const {x,y} = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const nearest = closest(x, y).slice(0, 3);
    const origin = nearest[0].i;
    visitor.setAttribute('opacity', 1);
    point.setAttribute('transform', `translate(${x} ${y})`);
    links.setAttribute('d', nearest.map(({i}) => `M${x} ${y}L${stars[i]}`).join(''));
    nearest.forEach(({i},k) => lights[k].setAttribute('transform', `translate(${stars[i]})`));
    if (!reduced.matches && (burst || (previous !== origin && now-lastPulse > 70))) {
      send(origin, burst);
      lastPulse = now;
    }
    previous = origin;
  });
}

function leave() {
  cancelAnimationFrame(frame);
  visitor.setAttribute('opacity', 0);
  previous = undefined;
}

surface.addEventListener('pointermove', event => move(event));
surface.addEventListener('pointerdown', event => {
  if (event.button === 0) move(event, true);
});
surface.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'touch') leave();
});
surface.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') clearTouch = setTimeout(leave, 350);
});
surface.addEventListener('pointercancel', leave);
