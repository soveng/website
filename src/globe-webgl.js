// One quad per shard. Input order is the Canvas renderer's back-to-front order.
const vertex = `#version 300 es
layout(location=0) in vec4 rect;
layout(location=1) in vec4 crop;
layout(location=2) in vec2 angleAlpha;
uniform vec2 scale;
out vec2 local;
flat out vec2 size;
flat out vec4 source;
flat out float alpha;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) - .5;
  size = rect.zw;
  // Expand by one physical pixel on each side for partial coverage.
  local = corner * (size + 2.0);
  float c = cos(angleAlpha.x), s = sin(angleAlpha.x);
  vec2 pixel = rect.xy + mat2(c, s, -s, c) * local;
  gl_Position = vec4(pixel * scale + vec2(-1, 1), 0, 1);
  source = crop;
  alpha = angleAlpha.y;
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D city;
in vec2 local;
flat in vec2 size;
flat in vec4 source;
flat in float alpha;
out vec4 color;

void main() {
  vec2 coverage = clamp(size * .5 - abs(local) + .5, 0., 1.);
  vec2 pixel = source.xy + (local / size + .5) * source.zw;
  vec2 uv = pixel / vec2(textureSize(city, 0));
  color = texture(city, uv) * (alpha * min(coverage.x, coverage.y));
}`;

export function createGlobeBatch(canvas, image, capacity) {
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const scale = gl.getUniformLocation(program, 'scale');

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const stride = 10;
  const data = new Float32Array(capacity * stride);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.STREAM_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 2 ? 2 : 4, gl.FLOAT, false, stride * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  if (gl.getError() !== gl.NO_ERROR) return null;

  let offset = 0;
  function add(x, y, width, height, sx, sy, sw, sh, rotation, alpha) {
    data[offset++] = x;
    data[offset++] = y;
    data[offset++] = width;
    data[offset++] = height;
    data[offset++] = sx;
    data[offset++] = sy;
    data[offset++] = sw;
    data[offset++] = sh;
    data[offset++] = rotation;
    data[offset++] = alpha;
  }

  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(scale, 2 / canvas.width, -2 / canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (offset) {
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, offset);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, offset / stride);
      offset = 0;
    }
  }
  return { add, draw };
}
