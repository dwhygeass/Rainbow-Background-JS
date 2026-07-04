const canvas = document.getElementById('rainbow-bg');
const gl = canvas.getContext('webgl', {
  antialias: true,
  alpha: false,
  premultipliedAlpha: false,
  powerPreference: 'low-power',
});

if (!gl) {
  document.body.style.background =
    'radial-gradient(circle at 50% 35%, #243bff, #0b0f25 42%, #000 100%)';
  throw new Error('WebGL is not supported');
}

const vertexSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentSource = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float xScale;
uniform float yScale;
uniform float distortion;

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);

  float d = length(p) * distortion;

  float rx = p.x * (1.0 + d);
  float gx = p.x;
  float bx = p.x * (1.0 - d);

  float r = 0.05 / abs(p.y + sin((rx + time) * xScale) * yScale);
  float g = 0.05 / abs(p.y + sin((gx + time) * xScale) * yScale);
  float b = 0.05 / abs(p.y + sin((bx + time) * xScale) * yScale);

  gl_FragColor = vec4(r, g, b, 1.0);
}
`;

function createShader(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message || 'Shader compile error');
  }

  return shader;
}

const vertexShader = createShader(gl.VERTEX_SHADER, vertexSource);
const fragmentShader = createShader(gl.FRAGMENT_SHADER, fragmentSource);
const program = gl.createProgram();

gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);
gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
  throw new Error(gl.getProgramInfoLog(program) || 'Program link error');
}

gl.useProgram(program);

const buffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(
  gl.ARRAY_BUFFER,
  new Float32Array([-1, -1, 1, -1, -1, 1, 1, -1, -1, 1, 1, 1]),
  gl.STATIC_DRAW,
);

const positionLocation = gl.getAttribLocation(program, 'position');
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

const resolutionLocation = gl.getUniformLocation(program, 'resolution');
const timeLocation = gl.getUniformLocation(program, 'time');
const xScaleLocation = gl.getUniformLocation(program, 'xScale');
const yScaleLocation = gl.getUniformLocation(program, 'yScale');
const distortionLocation = gl.getUniformLocation(program, 'distortion');

gl.uniform1f(xScaleLocation, 1.0);
gl.uniform1f(yScaleLocation, 0.5);
gl.uniform1f(distortionLocation, 0.35);

const maxDpr = 1.5;
const speed = 0.6;
const fps = 120;
const minFrameTime = 1000 / fps;
const start = performance.now();
let lastFrame = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const height = Math.max(1, Math.round(canvas.clientHeight * dpr));

  if (canvas.width === width && canvas.height === height) return;

  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
  gl.uniform2f(resolutionLocation, width, height);
}

function draw(now) {
  requestAnimationFrame(draw);
  if (document.hidden) return;
  if (now - lastFrame < minFrameTime) return;

  lastFrame = now;
  resize();
  gl.uniform1f(timeLocation, ((now - start) / 1000) * speed);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

resize();

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gl.uniform1f(timeLocation, 1.6);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
} else {
  requestAnimationFrame(draw);
}

window.addEventListener('resize', resize);
