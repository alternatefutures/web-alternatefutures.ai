/*!
 * grass-strip.js — swaying Roemer’s fescue accent for Alternate Futures web pages.
 * Dependency-free WebGL2. Renders into a transparent canvas, so whatever sits
 * behind it (the hero background) shows through above the blade tips and in the
 * far haze.
 *
 *   import { mountGrass } from './grass-strip.js';
 *   const grass = mountGrass(document.querySelector('.hero-grass'), { wind: 0.6 });
 *   // later: grass.set({ wind: 1 }); grass.destroy();
 *
 * The container decides the size (e.g. width:100%; height:220px). The component
 * pauses when off-screen or in a background tab, renders a still frame for
 * prefers-reduced-motion, and does nothing (leaves the container empty) when
 * WebGL2 is unavailable.
 */

const DEFAULTS = {
  wind: 0.6,            // 0 = still air, 1 = blustery
  windSpeed: 0.82,      // temporal scale for gusts and blade flutter
  windDirection: 1,     // 1 = blows left→right, -1 = right→left
  gustSize: 1,          // >1 = broader, slower-looking gust fronts
  height: 1,            // blade height multiplier
  density: 1,           // blade count multiplier
  haze: '#F9F5EE',      // colour distant grass fades toward — match the section background (Cream)
  interactive: true,    // blades part around the cursor
  paused: false,
  maxBlades: 60000,     // hard cap (desktop); mobile is capped lower automatically
  maxDpr: 2,
  seed: 7,
};

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aBladeVert;   // x: t along blade 0..1, y: side -1..1
layout(location=1) in vec4 aBlade;       // world x, world z, height, width
layout(location=2) in vec4 aMisc;        // yaw, seed, lean, stiffness
uniform mat4 uViewProj;
uniform mat4 uView;
uniform float uTime;
uniform vec2 uWindDir;
uniform float uWind;
uniform float uGustScale;
uniform vec3 uPointer;                   // world x, world z, strength 0..1
uniform float uWiden;
out float vT;
out float vSide;
out vec3 vN;
out vec3 vPos;
out float vSeed;
out float vGust;
out float vDepth;
out float vShade;
flat out float vCulm;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}

void main(){
  float t = aBladeVert.x, side = aBladeVert.y;
  vec2 base = aBlade.xy;
  float h = aBlade.z;
  float yaw = aMisc.x, seed = aMisc.y, lean = aMisc.z, stiff = aMisc.w;

  // Gust fronts: low-frequency noise travelling downwind, so waves roll across the field.
  vec2 gp = base*(0.55/uGustScale) - uWindDir*uTime*(0.55 + 0.35*uWind);
  float g = vnoise(gp)*0.7 + vnoise(gp*2.3 + 7.1)*0.3;
  float gust = smoothstep(0.32, 0.86, g);

  // Bend: resting lean + steady push + gust + per-blade flutter.
  float flutter = sin(uTime*(1.7 + seed*2.1) + seed*40.0 + base.x*2.5) * (0.05 + 0.10*gust) * (0.4 + uWind);
  float bend = lean + (uWind*(0.18 + 0.95*gust))/stiff + flutter;

  vec2 leanDir = vec2(cos(seed*31.0), sin(seed*31.0));
  vec2 dir2 = normalize(uWindDir*(0.32 + uWind) + leanDir*1.1);

  // Break up the pointer falloff so nearby tufts yield at slightly different rates.
  vec2 d = base - uPointer.xy;
  float relief = vnoise(base*5.2 + 4.3);
  float dist = length(d*vec2(1.0, 0.8));
  float push = uPointer.z * (1.0 - smoothstep(0.02, mix(0.26, 0.42, relief), dist));
  push *= mix(0.64, 1.0, relief);
  if (push > 0.0) {
    dir2 = normalize(mix(dir2, normalize(d + 1e-4), push*0.58));
    bend += push*0.52;
  }
  bend = clamp(bend, 0.02, 1.45);

  // Constant-curvature arc of length h with total angle bend.
  float a = bend*t;
  float horiz = h*(1.0 - cos(a))/bend;
  float vert  = h*sin(a)/bend;

  vec3 bendDir = vec3(dir2.x, 0.0, dir2.y);
  vec3 widthDir = vec3(cos(yaw), 0.0, sin(yaw));
  // keep the blade face roughly perpendicular to its bend so it folds, not twists
  widthDir = normalize(widthDir - bendDir*dot(widthDir, bendDir)*0.7);

  vCulm = step(aBlade.w, 0.0);
  float panicle = smoothstep(0.68, 0.82, t)*(1.0 - smoothstep(0.93, 1.0, t));
  float spikelets = pow(0.5 + 0.5*sin(t*130.0 + seed*3.0), 3.0);
  float taper = mix(pow(1.0 - t, 0.85), pow(1.0 - t, 0.45)*(1.0 + panicle*3.0*spikelets), vCulm);
  float w = abs(aBlade.w)*(1.0 + base.y*uWiden)*taper;
  vec3 pos = vec3(base.x, 0.0, base.y) + bendDir*horiz + vec3(0.0, vert, 0.0) + widthDir*side*w*0.5;

  vec3 tangent = normalize(bendDir*sin(a) + vec3(0.0, cos(a), 0.0));
  vN = normalize(cross(widthDir, tangent));
  vPos = pos;
  vT = t;
  vSide = side;
  vSeed = seed;
  vGust = gust;
  vDepth = -(uView*vec4(pos, 1.0)).z;
  float patchy = vnoise(base*vec2(0.9, 1.4) + 3.7)*0.65 + vnoise(base*3.1 + 11.0)*0.35;
  vShade = mix(0.42, 1.05, smoothstep(0.15, 0.85, patchy)) * (0.78 + 0.22*fract(seed*19.3));
  gl_Position = uViewProj*vec4(pos, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in float vT; in float vSide; in vec3 vN; in vec3 vPos; in float vSeed; in float vGust; in float vDepth; in float vShade;
flat in float vCulm;
uniform vec3 uCam;
uniform vec3 uSun;
uniform vec3 uHaze;
uniform float uFogStart;
uniform float uFogEnd;
out vec4 outColor;

void main(){
  vec3 N = normalize(vN);
  vec3 V = normalize(uCam - vPos);
  if (dot(N, V) < 0.0) N = -N;

  float s = vSeed;
  vec3 root = vec3(0.014, 0.024, 0.019);
  float hueA = fract(s*7.13), hueB = fract(s*3.71);
  vec3 mid  = mix(vec3(0.040, 0.115, 0.083), vec3(0.082, 0.166, 0.102), hueA);
  vec3 tip  = mix(vec3(0.145, 0.265, 0.178), vec3(0.245, 0.345, 0.214), hueB);
  if (fract(s*11.7) > 0.95) { mid = vec3(0.20, 0.18, 0.08); tip = vec3(0.52, 0.43, 0.22); } // a few dry blades

  vec3 alb = mix(mid, tip, smoothstep(0.3, 1.0, vT));
  alb = mix(alb, vec3(0.33, 0.24, 0.135), vCulm*smoothstep(0.67, 0.84, vT));
  alb = mix(root, alb, smoothstep(0.0, 0.62, vT));         // self-shadow toward the ground
  alb *= vShade;

  float wrap = max((dot(N, uSun) + 0.45)/1.45, 0.0);
  float back = pow(max(dot(-V, uSun), 0.0), 2.5)*(0.3 + vT);  // sunlight through the blade
  vec3 skyCol = vec3(0.55, 0.62, 0.72);
  vec3 sunCol = vec3(1.00, 0.93, 0.80);

  vec3 col = alb*(0.32*skyCol + 1.6*wrap*sunCol*mix(0.55, 1.0, vShade)) + alb*back*vec3(1.0, 0.92, 0.55)*1.6;
  vec3 H = normalize(uSun + V);
  col += pow(max(dot(N, H), 0.0), 48.0)*0.10*vT*sunCol;      // waxy sheen
  col *= 1.0 + vGust*0.22*smoothstep(0.2, 1.0, vT);           // gust ripples catch the light
  col *= 0.86 + 0.14*(1.0 - abs(vSide));                      // midrib

  col = vec3(1.0) - exp(-col*1.35);                           // filmic-ish tone map
  col = pow(col, vec3(1.0/2.2));

  float fog = clamp((vDepth - uFogStart)/(uFogEnd - uFogStart), 0.0, 1.0);
  col = mix(col, uHaze, smoothstep(0.0, 1.0, fog)*0.85);
  float alpha = 1.0 - smoothstep(0.55, 1.0, fog);             // far field dissolves into the page
  outColor = vec4(col*alpha, alpha);
}`;

const GROUND_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
uniform mat4 uViewProj; uniform mat4 uView;
out float vDepth;
void main(){ vec4 p = vec4(aPos.x, 0.0, aPos.y, 1.0); vDepth = -(uView*p).z; gl_Position = uViewProj*p; }`;

const GROUND_FRAG = `#version 300 es
precision highp float;
in float vDepth;
uniform vec3 uHaze; uniform float uFogStart; uniform float uFogEnd;
out vec4 outColor;
void main(){
  vec3 col = vec3(0.045, 0.075, 0.025);
  float fog = clamp((vDepth - uFogStart)/(uFogEnd - uFogStart), 0.0, 1.0);
  col = mix(col, uHaze, smoothstep(0.0, 1.0, fog)*0.85);
  float alpha = 1.0 - smoothstep(0.55, 1.0, fog);
  outColor = vec4(col*alpha, alpha);
}`;

// ---------- small math helpers ----------
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
  }
  return o;
}
// Camera at (0, camY, 0) looking toward +z, pitched down by `pitch` radians.
function viewMatrix(camY, pitch) {
  // basis: right = -x (so +x world appears on the right when looking down +z), up, back
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const fwd = [0, -sp, cp];
  const right = [-1, 0, 0];
  const up = [0, cp, sp];
  const back = [-fwd[0], -fwd[1], -fwd[2]];
  const eye = [0, camY, 0];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return new Float32Array([
    right[0], up[0], back[0], 0,
    right[1], up[1], back[1], 0,
    right[2], up[2], back[2], 0,
    -dot(right, eye), -dot(up, eye), -dot(back, eye), 1,
  ]);
}
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

// ---------- scene constants ----------
const FOV = 30 * Math.PI / 180;
const CAM_Y = 0.27;
const PITCH = 3 * Math.PI / 180;
const Z_NEAR_FIELD = 0.75;
const Z_FAR_FIELD = 9;
const FOG_START = 1.3;
const FOG_END = 7.2;
const SEGMENTS = 7;

function mountGrass(target, options = {}) {
  const opts = { ...DEFAULTS, ...options };
  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) throw new Error('mountGrass: container not found');

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none;';
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) return { set() {}, destroy() {}, supported: false };
  container.appendChild(canvas);

  const blade = compile(gl, VERT, FRAG);
  const ground = compile(gl, GROUND_VERT, GROUND_FRAG);

  // Blade template: triangle strip, tip collapses to a point.
  const tmpl = [];
  for (let i = 0; i < SEGMENTS; i++) { const t = Math.pow(i / SEGMENTS, 0.9); tmpl.push(t, -1, t, 1); }
  tmpl.push(1, 0);
  const vertCount = tmpl.length / 2;

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const tmplBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tmplBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tmpl), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const instBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(2, 1);

  const gvao = gl.createVertexArray();
  gl.bindVertexArray(gvao);
  const gBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  let instanceCount = 0;
  let aspect = 1, cssW = 1, cssH = 1;
  let viewProj, view;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  function halfWidthAt(z) { return z * Math.tan(FOV / 2) * aspect * 1.08 + 0.3; }

  function buildField() {
    const r = rng(opts.seed);
    const cap = coarse || cssW < 700 ? Math.min(opts.maxBlades, 20000) : opts.maxBlades;
    const n = Math.max(2000, Math.min(cap, Math.round(cssW * 34 * opts.density)));
    const data = new Float32Array(n * 8);
    // Jitter the tuft centers so the narrow leaves fan out from shared bases.
    const columns = Math.max(7, Math.round(cssW / 72));
    const bands = 9;
    const tufts = Array.from({ length: columns * bands }, (_, index) => {
      const band = Math.floor(index / columns);
      const col = index % columns;
      const z = Z_NEAR_FIELD + (Z_FAR_FIELD - Z_NEAR_FIELD) * Math.pow((band + 0.15 + r() * 0.7) / bands, 1.55);
      const half = halfWidthAt(z);
      return { x: ((col + r()) / columns * 2 - 1) * half, z, radius: 0.035 + r() * 0.095, height: 0.75 + r() * 0.52 };
    });
    // Younger plants bridge the spaces between mature tufts without making a uniform lawn.
    const tuftedCount = Math.round(n * 0.72);
    const rows = [];
    for (let i = 0; i < n; i++) {
      const inTuft = i < tuftedCount;
      const tuft = tufts[i % tufts.length];
      const azimuth = r() * Math.PI * 2;
      const radius = Math.sqrt(r()) * tuft.radius;
      const z = inTuft ? tuft.z + Math.sin(azimuth) * radius : Z_NEAR_FIELD + (Z_FAR_FIELD - Z_NEAR_FIELD) * Math.pow(r(), 1.55);
      const x = inTuft ? tuft.x + Math.cos(azimuth) * radius : (r() * 2 - 1) * halfWidthAt(z);
      const culm = inTuft && r() < 0.028;
      const stature = inTuft ? tuft.height : 0.65 + r() * 0.2;
      const h = (culm ? 0.32 + r() * 0.12 : 0.10 + Math.pow(r(), 1.5) * 0.20) * stature * opts.height;
      // never let a tip leave the canvas: cap height to the headroom visible at this depth
      const headroom = CAM_Y + z * Math.tan(FOV / 2 - PITCH - 0.035);
      const hClamped = Math.min(h, headroom * (0.8 + 0.2 * r()));
      const w = culm ? -(0.004 + r() * 0.002) : 0.0065 + r() * 0.005;
      const lean = culm ? 0.04 + r() * 0.1 : 0.15 + r() * 0.5;
      rows.push([x, z, hClamped, w, azimuth, r(), lean, culm ? 1.55 : 0.85 + r() * 0.65]);
    }
    rows.sort((a, b) => a[1] - b[1]); // front-to-back for early depth rejection
    rows.forEach((row, i) => data.set(row, i * 8));
    instanceCount = n;
    gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    const hw = halfWidthAt(Z_FAR_FIELD + 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -hw, 0.3, hw, 0.3, -hw, Z_FAR_FIELD + 1, hw, Z_FAR_FIELD + 1,
    ]), gl.STATIC_DRAW);
  }

  let lastBuiltW = 0;
  function resize() {
    const rect = container.getBoundingClientRect();
    cssW = Math.max(1, rect.width); cssH = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr);
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    aspect = cssW / cssH;
    view = viewMatrix(CAM_Y, PITCH);
    viewProj = mul(perspective(FOV, aspect, 0.05, 40), view);
    if (Math.abs(cssW - lastBuiltW) > 40 || !instanceCount) { buildField(); lastBuiltW = cssW; }
    if (!running) draw(lastTime);
  }

  // ---------- pointer ----------
  const pointer = { x: 0, z: -10, targetX: 0, targetZ: -10, target: 0, strength: 0 };
  function onPointer(e) {
    if (!opts.interactive || opts.paused || reduceMotion?.matches || e.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    pointer.target = inside ? 0.43 : 0;
    if (!inside || !rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    // ray through the pixel, intersect the plane y = 0.12
    const tx = Math.tan(FOV / 2) * aspect * nx, ty = Math.tan(FOV / 2) * Math.max(ny, -1);
    const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    const dy = ty * cp - sp, dz = ty * sp + cp;
    let z = dy < -0.02 ? (0.12 - CAM_Y) / dy * dz : 3;
    z = Math.min(Math.max(z, Z_NEAR_FIELD), 3);
    pointer.targetX = -tx * (z / dz); // right = -x in world
    pointer.targetZ = z;
    if (pointer.strength < 0.01) {
      pointer.x = pointer.targetX;
      pointer.z = pointer.targetZ;
    }
  }
  function onLeave() { pointer.target = 0; }
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerleave', onLeave);

  // ---------- render ----------
  const sun = (() => { const v = [0.35, 0.55, 1.0]; const l = Math.hypot(...v); return v.map((c) => c / l); })();
  let haze = hexToRgb(opts.haze);

  let prevNow = 0;
  function draw(now) {
    const t = now / 1000 * opts.windSpeed;
    const dt = Math.min(Math.max((now - prevNow) / 1000, 0), 0.5); prevNow = now;
    const follow = 1 - Math.exp(-dt * 2.4);
    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.z += (pointer.targetZ - pointer.z) * follow;
    const settle = 1 - Math.exp(-dt * (pointer.target > pointer.strength ? 2.1 : 1.55));
    pointer.strength += (pointer.target - pointer.strength) * settle;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.CULL_FACE);

    gl.useProgram(blade.p);
    const u = blade.u;
    gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(u.uView, false, view);
    gl.uniform1f(u.uTime, t);
    gl.uniform2f(u.uWindDir, opts.windDirection >= 0 ? -1 : 1, 0.12); // world -x is screen right
    gl.uniform1f(u.uWind, opts.wind);
    gl.uniform1f(u.uGustScale, opts.gustSize);
    gl.uniform3f(u.uPointer, pointer.x, pointer.z, opts.interactive && !reduceMotion?.matches ? pointer.strength : 0);
    gl.uniform1f(u.uWiden, 0.18);
    gl.uniform3f(u.uCam, 0, CAM_Y, 0);
    gl.uniform3fv(u.uSun, sun);
    gl.uniform3fv(u.uHaze, haze);
    gl.uniform1f(u.uFogStart, FOG_START);
    gl.uniform1f(u.uFogEnd, FOG_END);
    gl.bindVertexArray(vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, vertCount, instanceCount);

    // ground last: depth test hides it wherever blades already cover it
    gl.useProgram(ground.p);
    gl.uniformMatrix4fv(ground.u.uViewProj, false, viewProj);
    gl.uniformMatrix4fv(ground.u.uView, false, view);
    gl.uniform3fv(ground.u.uHaze, haze);
    gl.uniform1f(ground.u.uFogStart, FOG_START);
    gl.uniform1f(ground.u.uFogEnd, FOG_END);
    gl.bindVertexArray(gvao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  let running = false, raf = 0, lastTime = 4000, visible = true, previousFrame = 0;
  function loop(now) {
    if (previousFrame) lastTime += now - previousFrame;
    previousFrame = now;
    draw(lastTime);
    raf = requestAnimationFrame(loop);
  }
  function update() {
    const shouldRun = visible && !document.hidden && !opts.paused && !reduceMotion?.matches;
    if (shouldRun && !running) { running = true; raf = requestAnimationFrame(loop); }
    else if (!shouldRun && running) { running = false; previousFrame = 0; pointer.target = 0; cancelAnimationFrame(raf); }
    if (!running) draw(lastTime);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(container);
  const io = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; update(); });
  io.observe(container);
  document.addEventListener('visibilitychange', update);
  if (reduceMotion) reduceMotion.addEventListener('change', update);

  resize();
  update();

  return {
    supported: true,
    set(next) {
      const rebuild = ['density', 'height', 'seed', 'maxBlades'].some((k) => k in next && next[k] !== opts[k]);
      Object.assign(opts, next);
      if ('haze' in next) haze = hexToRgb(opts.haze);
      if (rebuild) buildField();
      update();
    },
    destroy() {
      running = false; cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', update);
      if (reduceMotion) reduceMotion.removeEventListener('change', update);
      const lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      canvas.remove();
    },
  };
}

export { mountGrass, DEFAULTS };
