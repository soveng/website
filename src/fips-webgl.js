// Each branch draws 18 tapered segments, 18 highlights and three curved hairs.
const vertex = `#version 300 es
layout(location=0) in vec4 ends;
layout(location=1) in vec4 curve;
layout(location=2) in vec4 hair0;
layout(location=3) in vec4 hair1;
layout(location=4) in vec4 hair2;
layout(location=5) in vec4 starts;
uniform vec2 viewport;
uniform float ratio, progress, copyTop, size;
uniform bool dark;
out vec2 local;
flat out vec2 delta;
flat out float radius;
flat out vec4 ink;
flat out int hair;

vec2 point(float t) {
  return mix(mix(ends.xy, curve.xy, t), mix(curve.xy, ends.zw, t), t);
}

void main() {
  int id = gl_InstanceID % 39;
  float growth = smoothstep(0., starts.w, progress - curve.z);
  hair = id >= 36 ? 1 : 0;
  vec2 a, b;
  float weight, y;
  if (hair == 1) {
    vec4 h = id == 36 ? hair0 : id == 37 ? hair1 : hair2;
    float reach = smoothstep(0., .25, growth - starts[id - 36]);
    if (reach == 0.) { gl_Position = vec4(2., 2., 0., 1.); return; }
    a = h.xy;
    b = a + h.zw * reach;
    y = a.y;
    weight = .55 * size;
    ink = dark ? vec4(190.,179.,146.,.65) : vec4(124.,113.,83.,.42);
  } else {
    if (growth == 0.) { gl_Position = vec4(2., 2., 0., 1.); return; }
    float t = float(id % 18) * growth / 18.;
    a = point(t);
    b = point(t + growth / 18.);
    y = (a.y + b.y) * .5;
    weight = abs(curve.w) * (1. - t * .38);
    if (id >= 18) {
      weight *= .3;
      ink = dark ? vec4(237.,224.,191.,.55) : vec4(193.,177.,140.,.38);
    } else if (curve.w < 0.) {
      ink = dark ? vec4(170.,146.,118.,1.) : vec4(89.,71.,55.,1.);
    } else {
      ink = dark ? vec4(195.,181.,150.,1.) : vec4(139.,128.,99.,1.);
    }
  }
  ink.rgb /= 255.;
  ink.a *= 1. - .65 * smoothstep(-50., 50., y - copyTop);
  radius = weight * ratio * .5;
  delta = (b - a) * ratio;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  local = mix(min(delta, vec2(0.)), max(delta, vec2(0.)), corner)
        + (corner * 2. - 1.) * (radius + 1.);
  vec2 pixel = a * ratio + local;
  gl_Position = vec4(pixel / viewport * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 local;
flat in vec2 delta;
flat in float radius;
flat in vec4 ink;
flat in int hair;
out vec4 color;

float distanceToLine(vec2 p, vec2 line) {
  float t = clamp(dot(p,line) / max(dot(line,line), 1.e-8), 0., 1.);
  return length(p - line * t);
}

void main() {
  float d;
  if (hair == 0) {
    d = distanceToLine(local, delta);
  } else {
    // Approximate the short quadratic hair with four chords, with one shared edge.
    vec2 a = vec2(0.);
    d = 1000.;
    for (int j = 1; j <= 4; j++) {
      float t = float(j) * .25;
      vec2 b = delta * vec2(t*t, t*(2.-t));
      d = min(d, distanceToLine(local - a, b - a));
      a = b;
    }
  }
  float coverage = clamp(max(radius, .5) + .5 - d, 0., 1.) * min(2. * radius, 1.);
  float alpha = ink.a * coverage;
  color = vec4(ink.rgb * alpha, alpha);
}`;

export function createRootLayer(canvas, dark, onLoss) {
  const layer = document.createElement('canvas');
  const gl = layer.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true
  });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uniform = name => gl.getUniformLocation(program, name);
  const progress = uniform('progress');
  gl.uniform1i(uniform('dark'), dark);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (let i = 0; i < 6; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 24 * 4, i * 16);
    gl.vertexAttribDivisor(i, 39);
  }
  if (gl.getError() !== gl.NO_ERROR) return null;

  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, { position: 'absolute', pointerEvents: 'none' });
  layer.addEventListener('webglcontextlost', onLoss, { once: true });
  let count, last;

  function layout(branches, at, width, height, ratio, copyTop) {
    const size = Math.max(.65, width / 1000);
    const data = new Float32Array(branches.length * 24);
    let i = 0;
    for (const branch of branches) {
      const { start, end, control, depth, arrival, hairs } = branch;
      const weight = (12 * Math.pow(.53, depth) + .25) * size;
      data.set([start.x * width, start.y * height, end.x * width, end.y * height,
        control.x * width, control.y * height, arrival, depth < 2 ? -weight : weight], i);
      i += 8;
      for (const h of hairs) {
        const a = at(branch, h.t);
        const b = at(branch, h.t + .01);
        const angle = Math.atan2(b.y - a.y, b.x - a.x) + h.side * .9;
        data.set([a.x * width, a.y * height, Math.cos(angle) * h.length * width,
          Math.sin(angle) * h.length * width], i);
        i += 4;
      }
      for (const h of hairs) data[i++] = h.t;
      data[i++] = branch.duration ?? .2;
    }
    layer.width = canvas.width;
    layer.height = canvas.height;
    gl.viewport(0, 0, layer.width, layer.height);
    gl.uniform2f(uniform('viewport'), layer.width, layer.height);
    gl.uniform1f(uniform('ratio'), ratio);
    gl.uniform1f(uniform('size'), size);
    gl.uniform1f(uniform('copyTop'), Number.isFinite(copyTop) ? copyTop : height + 100);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    if (gl.getError() !== gl.NO_ERROR) throw new Error('FIPS buffer setup failed');
    Object.assign(layer.style, {
      left: canvas.style.left || '0', top: canvas.style.top || '0',
      width: canvas.style.width || '100%', height: canvas.style.height || '100%'
    });
    if (!layer.isConnected) canvas.before(layer);
    count = branches.length;
    last = null;
  }

  function draw(value) {
    if (last === value) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(progress, value);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count * 39);
    last = value;
  }
  return { layer, layout, draw };
}
