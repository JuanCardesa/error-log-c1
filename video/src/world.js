import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { C, back, inOut, into, mix, out, p, rnd } from './lib';

/*
 * One continuous 3D world. 216 blocks carry the whole story: they are the red strokes on the
 * wall, then the orbit, then the columns, and 64 of them become the cube and the card.
 * Everything is a pure function of the frame, so any frame can be rendered on its own.
 */
const N = 216;
const ADV = 0.577; // advance of one mono character, in world units
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp3 = (a, b, t) => a.clone().lerp(b, t);
const RED = new THREE.Color(C.red);
const MINT = new THREE.Color(C.mint);
const WHITE = new THREE.Color('#ffffff');

// ---------------------------------------------------------------- layout

const wrong = [
  'made research', 'rise awareness', 'depend of', 'despite of', 'informations', 'recieve',
  'discuss about', 'explain me', 'loose weight', 'accomodation', 'arrived a goal',
];
export const BEATS = [120, 150, 180, 210];

const wall = [];
for (let row = -12; row < 12; row++) {
  for (let col = -4; col <= 4; col++) {
    const i = wall.length;
    const main = row === 0 && col === 0;
    const x = col * 10 + (row % 2 ? 5 : 0);
    const y = row * 2.3;
    const ring = Math.max(Math.abs(col), Math.ceil(Math.abs(row) / 2.6));
    const z = main ? 0 : (x * x + y * y * 2) * 0.006 + (rnd(i + 11) - 0.5) * 5;
    const phrase = ring <= 1 || rnd(i) < 0.25 ? 0 : 1 + Math.floor(rnd(i + 50) * 10);
    wall.push({ i, main, phrase, w: wrong[phrase].length * ADV, at: V(x, y, z), born: main ? 0 : BEATS[Math.min(ring, 4) - 1] + rnd(i) * 14 });
  }
}

export const HERO = 2;
const FLOOR = -9;
const STEP = 0.9;
const heights = [9, 4, 16, 7, 12, 6];
export const colX = (k) => (k - 2.5) * 5;
export const colTop = (k) => FLOOR + heights[k] * STEP;
export const COLUMN_FLOOR = FLOOR;

const order = wall.map((w) => w.i).sort((a, b) => rnd(a + 900) - rnd(b + 900));
const blocks = [];
heights.forEach((h, k) => {
  for (let j = 0; j < h * 4; j++) {
    const i = order[blocks.length];
    const level = Math.floor(j / 4);
    blocks.push({
      i, k, j, level, cell: wall[i],
      col: V(colX(k) + ((j % 2) - 0.5) * STEP, FLOOR + (level + 0.5) * STEP, ((j >> 1) % 2 - 0.5) * STEP),
      axis: V(rnd(i + 1) - 0.5, rnd(i + 2) - 0.5, rnd(i + 3) - 0.5).normalize(),
      dir: V(rnd(i + 4) - 0.5, rnd(i + 5) - 0.35, rnd(i + 6) - 0.5).normalize(),
    });
  }
});

export const CUBE = V(0, -1.6, 0);
export const TWISTS = [
  { f: 840, axis: 'y', slice: [2, 3], turn: 1 },
  { f: 855, axis: 'x', slice: [0, 1], turn: -1 },
  { f: 870, axis: 'z', slice: [3], turn: 1 },
  { f: 885, axis: 'y', slice: [0], turn: -1 },
];
const SOLID = 914;

// ---------------------------------------------------------------- review path

const GROUND = -4.4;
const REST = -1.75;
export const STOPS = [
  { f: 978, x: 0, day: 1 },
  { f: 1035, x: 7.5, day: 4 },
  { f: 1095, x: 19, day: 12 },
  { f: 1155, x: 36, day: 30 },
];
export const stopAt = (s) => V(s.x, GROUND, 0);

function hop(f) {
  for (let i = 1; i < STOPS.length; i++) {
    const a = STOPS[i - 1];
    const b = STOPS[i];
    const start = b.f - 42;
    if (f < start) return { x: a.x, lift: 0, turns: i - 1, since: f - a.f };
    if (f < b.f) {
      const t = (f - start) / 42;
      const e = mix(t, inOut(t), 0.5);
      return { x: mix(a.x, b.x, e), lift: Math.sin(e * Math.PI) * (1.3 + i * 0.35), turns: i - 1 + inOut(t), since: -1 };
    }
  }
  const z = STOPS[STOPS.length - 1];
  return { x: z.x, lift: 0, turns: STOPS.length - 1, since: f - z.f };
}

// ---------------------------------------------------------------- camera

const camera = new THREE.PerspectiveCamera(35, 1920 / 1080, 0.1, 220);
const orbit = (target, dist, yaw, pitch) =>
  V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(target);

/** Points the shared camera for frame f and returns it. */
export function aim(f) {
  let pos;
  let look = V();
  let roll = 0;
  if (f < 480) {
    let d = 10;
    [17, 26, 37, 48].forEach((to, i) => { d = mix(d, to, p(f, BEATS[i], BEATS[i] + 27, out)); });
    d = mix(d, 30, p(f, 322, 410, inOut)) - p(f, 410, 480, into) * 7;
    const sway = p(f, 120, 240, inOut);
    pos = orbit(look, d, sway * 0.16 * Math.sin((f - 120) / 55), sway * 0.07 * Math.cos((f - 120) / 40));
    const hit = f >= 90 ? Math.exp(-(f - 90) / 7) : 0;
    pos.x += hit * 0.14 * Math.sin(f * 2.4);
    pos.z -= hit * 0.5;
    roll = sway * 0.035 * Math.sin((f - 120) / 48) + p(f, 440, 480, into) * 0.25;
  } else if (f < SOLID) {
    const settle = p(f, 716, 790, inOut);
    const kick = 1 - p(f, 480, 540, out);
    look = lerp3(V(0, -0.6, 0), CUBE, settle);
    const yaw = mix(mix(-0.6, 0.38, p(f, 480, 730, (t) => t)), 0.62 + (f - 760) * 0.0022, settle);
    pos = orbit(look, mix(39 - kick * 14, 23, settle), yaw, mix(0.17 + kick * 0.2, 0.36, settle));
    roll = kick * 0.25;
  } else if (f < 1200) {
    const t = p(f, SOLID, 978, inOut);
    const cx = (hop(f - 7).x + hop(f + 7).x) / 2;
    look = lerp3(CUBE, V(cx + 0.6, -0.5, 0), t);
    const from = orbit(CUBE, 23, 0.62 + (SOLID - 760) * 0.0022, 0.36);
    pos = lerp3(from, V(cx - 5.5, 2.6, 18.5), t);
    const dive = p(f, 1168, 1199, into);
    const face = V(STOPS[3].x, REST, 0);
    look.lerp(face, p(f, 1160, 1190, inOut));
    pos.lerp(face.clone().add(V(0, 0, 1.2)), dive);
  } else {
    pos = V(0, 0, 10);
    pos.x = Math.sin((f - 1384) / 90) * 0.12 * p(f, 1400, 1460, inOut);
  }
  camera.position.copy(pos);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  return camera;
}

/** Screen position of a world point at frame f. */
export function project(v, f) {
  const q = v.clone().project(aim(f));
  return { x: (q.x * 0.5 + 0.5) * 1920, y: (0.5 - q.y * 0.5) * 1080 };
}

// ---------------------------------------------------------------- blocks

const twistAxis = { x: V(1), y: V(0, 1), z: V(0, 0, 1) };

/** Position, size, rotation and colour of one block. Writes into `o`. */
function block(b, f, o) {
  const w = b.cell;
  o.q.identity();
  o.color.copy(RED);
  o.glow = 0.55;
  if (f < 330) {
    const start = w.main ? 90 : w.born + 7;
    const t = p(f, start, start + 9);
    const len = w.w + 0.7;
    o.pos.copy(w.at).add(V((t - 1) * len / 2, -0.02, 0.06));
    o.size.set(Math.max(len * t, 0.001), 0.13, 0.06);
    o.glow = 0.7 + 1.5 * Math.exp(-Math.max(0, f - start) / 10);
    if (t === 0) o.size.set(0, 0, 0);
    return;
  }

  if (f < 480) {
    const loose = p(f, 326 + rnd(b.i) * 26, 400 + rnd(b.i) * 26, inOut);
    const run = (f - 330) / 150;
    const a = rnd(b.i + 21) * Math.PI * 2 + run * 1.1 + run ** 4 * 3;
    const r = (12.6 + rnd(b.i + 22) * 4.6) * (1 - 0.97 * p(f, 452 + rnd(b.i) * 8, 480, into));
    const ring = V(Math.cos(a) * r, (rnd(b.i + 23) - 0.5) * 2.6, Math.sin(a) * r)
      .applyAxisAngle(V(1), 0.58).applyAxisAngle(V(0, 0, 1), -0.1);
    o.pos.copy(w.at).add(V(0, -0.02, 0.06)).lerp(ring, loose);
    const s = 0.34 + rnd(b.i + 24) * 0.5;
    o.size.set(mix(w.w + 0.7, s, loose), mix(0.13, s, loose), mix(0.06, s, loose));
    o.q.setFromAxisAngle(b.axis, loose * (rnd(b.i) * 6 + (f - 330) * 0.035));
    return;
  }

  // Burst from the centre into columns.
  const t0 = 480 + rnd(b.i) * 6 + b.level * 1.7 + b.k * 2;
  const s = p(f, t0, t0 + 50, inOut);
  const via = b.dir.clone().multiplyScalar(15);
  o.pos.set(0, 0, 0).multiplyScalar((1 - s) ** 2).addScaledVector(via, 2 * s * (1 - s)).addScaledVector(b.col, s * s);
  const size = mix(0.4, 0.8, s);
  o.size.setScalar(size);
  o.q.setFromAxisAngle(b.axis, (1 - s) * 7);

  // A scan line passes through and lights each column.
  const lit = Math.exp(-(((b.col.x - scanX(f)) / 1.1) ** 2));
  if (f > 596 && f < 706) {
    o.color.lerp(WHITE, lit * 0.45);
    o.glow += lit * 1.1;
    o.size.multiplyScalar(1 + lit * 0.12);
  }

  if (b.k !== HERO) {
    const t = 720 + rnd(b.i + 1) * 14;
    const d = p(f, t, t + 62, out);
    const e = Math.max(0, f - t) / 62;
    o.pos.addScaledVector(b.dir, d * 13).add(V((b.k - HERO) * d * 2.6, -e * e * 10, 0));
    o.q.setFromAxisAngle(b.axis, d * 6);
    o.size.multiplyScalar(1 - p(f, t + 14, t + 62, inOut));
    return;
  }

  const tint = p(f, 716 + b.level * 1.5, 736 + b.level * 1.5, inOut);
  o.color.lerp(MINT, tint);
  o.glow += Math.sin(tint * Math.PI) * 1.3 - tint * 0.12;
  o.pos.x -= colX(HERO) * p(f, 726, 782, inOut);

  // Column to 4x4x4, then the slices turn.
  const m = p(f, 744 + (15 - b.level) * 1.5, 780 + (15 - b.level) * 1.5, inOut);
  if (m > 0) {
    const close = p(f, 898, SOLID, inOut);
    const step = mix(1.28, 0.95, close);
    const g = V((b.j % 4) - 1.5, (Math.floor(b.j / 4) % 4) - 1.5, Math.floor(b.j / 16) - 1.5);
    const q = new THREE.Quaternion();
    for (const tw of TWISTS) {
      const e = p(f, tw.f, tw.f + 14, inOut);
      if (!e) break;
      if (tw.slice.includes(Math.round(g[tw.axis] + 1.5))) {
        q.setFromAxisAngle(twistAxis[tw.axis], (e * tw.turn * Math.PI) / 2);
        g.applyQuaternion(q);
        o.q.premultiply(q);
        o.glow += Math.sin(e * Math.PI) * 0.5;
      }
    }
    const swirl = Math.sin(m * Math.PI);
    g.multiplyScalar(step).applyAxisAngle(V(0, 1), (1 - m) * 2.4).multiplyScalar(1 + swirl * 0.35).add(CUBE);
    o.pos.lerp(g, m);
    o.size.setScalar(mix(0.8, mix(1.14, 0.96, close), m));
  }
}

export const scanX = (f) => mix(-17, 17, p(f, 600, 700, (t) => t));

// ---------------------------------------------------------------- events

const EVENTS = [
  { f: 92, at: V(0, 0, 0.2), n: 50, color: RED, spread: V(7.6, 0.1, 0.1), speed: 0.1, ring: 0 },
  { f: 480, at: V(), n: 60, color: WHITE, spread: V(), speed: 0.5, ring: 26 },
  { f: SOLID, at: CUBE, n: 60, color: MINT, spread: V(3, 3, 3), speed: 0.22, ring: 12 },
  ...STOPS.map((s) => ({ f: s.f, at: V(s.x, GROUND + 0.05, 0), n: 34, color: MINT, spread: V(5, 0, 0.6), speed: 0.13, ring: 7, flat: true })),
  { f: 1294, at: V(4.6, -0.72, 0.1), n: 40, color: MINT, spread: V(), speed: 0.1, ring: 0 },
  { f: 1440, at: V(0, -3.4, -4), n: 0, color: MINT, spread: V(), speed: 0, ring: 30, flat: true },
];
const MAX_SPARKS = 220;

// ---------------------------------------------------------------- build

function textTexture(text, { px = 96, color = '#ffffff', parts } = {}) {
  const c = document.createElement('canvas');
  const adv = px * 0.6;
  c.width = Math.ceil(text.length * adv);
  c.height = Math.ceil(px * 1.5);
  const g = c.getContext('2d');
  g.font = `500 ${px}px "Launch Mono"`;
  g.textBaseline = 'middle';
  let n = 0;
  for (const [s, col] of parts ?? [[text, color]]) {
    g.fillStyle = col;
    g.fillText(s, n * adv, c.height / 2);
    n += s.length;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const TEXT_H = (1.5 / 0.6) * ADV;
const basic = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, ...o });

/** A line of mono text that can be revealed one character at a time. */
function typedLine(text, scale, color) {
  const map = textTexture(text, { px: 200, color });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), basic({ map, fog: false }));
  const full = text.length * ADV * scale;
  return {
    mesh, full,
    show(n) {
      const k = Math.max(0, Math.min(1, n / text.length));
      mesh.visible = k > 0;
      map.repeat.x = Math.max(k, 0.001);
      mesh.scale.set(Math.max(full * k, 0.001), TEXT_H * scale, 1);
      mesh.position.x = -full / 2 + (full * k) / 2;
      return -full / 2 + full * k;
    },
  };
}

const CARD = V(7.8, 3.5, 0.24);

function cardFace(parts, blank) {
  const c = document.createElement('canvas');
  c.width = 1560;
  c.height = 700;
  const g = c.getContext('2d');
  g.fillStyle = C.bg;
  g.beginPath();
  g.roundRect(6, 6, 1548, 688, 46);
  g.fill();
  const sheen = g.createLinearGradient(0, 0, 1560, 700);
  sheen.addColorStop(0, 'rgba(94,240,180,.30)');
  sheen.addColorStop(0.45, 'rgba(94,240,180,.05)');
  sheen.addColorStop(1, 'rgba(94,240,180,.16)');
  g.fillStyle = sheen;
  g.fill();
  g.strokeStyle = C.mint;
  g.lineWidth = 9;
  g.stroke();
  const px = 112;
  g.font = `500 ${px}px "Launch Mono"`;
  g.textBaseline = 'middle';
  const len = parts.reduce((s, q) => s + q[0].length, 0);
  let x = 780 - (len * px * 0.6) / 2;
  for (const [s, col] of parts) {
    g.fillStyle = col;
    g.fillText(s, x, 350);
    x += s.length * px * 0.6;
  }
  if (blank) {
    g.fillStyle = C.red;
    g.fillRect(780 - (len * px * 0.6) / 2, 396, blank * px * 0.6 - 24, 12);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Instanced material whose own colour also glows, scaled per instance by the colour itself. */
function glowMaterial(emit, o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.15, envMapIntensity: 0.7, ...o });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor * ${emit.toFixed(2)};`,
    );
  };
  return m;
}

export function createWorld(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setSize(1920, 1080, false);
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 1;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  scene.fog = new THREE.Fog(C.bg, 30, 90);
  const key = new THREE.DirectionalLight('#ffffff', 1.9);
  key.position.set(6, 12, 10);
  const rim = new THREE.DirectionalLight(C.mint, 1.4);
  rim.position.set(-10, 3, -8);
  scene.add(key, rim);

  const add = (m) => {
    m.frustumCulled = false;
    // Instance colours must exist before the first draw, or the glow shader will not compile.
    if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) m.setColorAt(i, WHITE);
    scene.add(m);
    return m;
  };
  const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.09);
  const cubes = add(new THREE.InstancedMesh(rounded, glowMaterial(0.24), N));
  const mirror = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glowMaterial(0.32, { transparent: true, opacity: 0.16, depthWrite: false }), N));
  const sparks = add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), basic({ blending: THREE.AdditiveBlending, fog: false }), MAX_SPARKS));

  // Wall of phrases.
  const textures = wrong.map((t) => textTexture(t, { color: C.white }));
  const mats = textures.map((map) => basic({ map }));
  const plane = new THREE.PlaneGeometry(1, 1);
  const phrases = wall.filter((w) => !w.main).map((w) => {
    const m = add(new THREE.Mesh(plane, mats[w.phrase]));
    m.position.copy(w.at);
    return { w, m };
  });
  const first = typedLine('made research', 1, C.white);
  const last = typedLine('carried out research', 0.82, C.white);
  add(first.mesh);
  add(last.mesh);
  const caret = add(new THREE.Mesh(plane, basic({ color: C.mint, fog: false })));

  // Floor grid and dust.
  const grid = add(new THREE.GridHelper(240, 120, C.mint, C.mint));
  grid.material.transparent = true;
  grid.material.depthWrite = false;
  grid.material.blending = THREE.AdditiveBlending;
  const pts = new Float32Array(500 * 3).map((_, i) => (rnd(i + 5000) - 0.5) * [120, 50, 70][i % 3]);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: '#a8c9bb', size: 0.09, transparent: true, opacity: 0.55, depthWrite: false })));

  // Scan plane.
  const scan = add(new THREE.Mesh(new THREE.PlaneGeometry(6, 16.5), basic({ color: C.mint, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
  scan.rotation.y = Math.PI / 2;

  // Cube that becomes the card, then the logo.
  const solid = add(new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.035), new THREE.MeshStandardMaterial({ color: C.mint, emissive: C.mint, emissiveIntensity: 0.22, roughness: 0.25, metalness: 0.15 })));
  const faces = [
    cardFace([['_______', 'rgba(0,0,0,0)'], [' research', C.white]], 7),
    cardFace([['carried out', C.mint], [' research', C.white]], 0),
  ].map((map, i) => {
    const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map, transparent: true, fog: false }));
    m.scale.set(CARD.x, CARD.y, 1);
    m.position.z = (i ? -1 : 1) * (CARD.z / 2 + 0.01);
    m.rotation.y = i ? Math.PI : 0;
    return m;
  });
  const card = new THREE.Group();
  card.add(...faces);
  scene.add(card);
  const cube = add(new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.035), solid.material.clone()));

  // Trail behind the card, and the station markers.
  const TRAIL = 260;
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => {
    const h = hop(978 + (i / 89) * 177);
    return V(h.x + i * 1e-4, REST + h.lift, -0.9);
  }));
  const trail = add(new THREE.Mesh(new THREE.TubeGeometry(curve, TRAIL, 0.045, 6), basic({ color: C.mint, blending: THREE.AdditiveBlending })));
  // Tube length per frame, so the visible trail ends at the card.
  const lengths = curve.getLengths(400);
  const trailTo = (f) => {
    const x = hop(f).x;
    let lo = 0;
    while (lo < 400 && curve.getPoint(lo / 400).x < x) lo += 2;
    return lengths[Math.min(lo, 400)] / lengths[400];
  };
  const posts = STOPS.map((s) => {
    const m = add(new THREE.Mesh(rounded, solid.material.clone()));
    m.position.set(s.x, GROUND + 0.2, 0);
    return m;
  });

  const rings = EVENTS.filter((e) => e.ring).map((e) => {
    const m = add(new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), basic({ color: e.color, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })));
    m.position.copy(e.at);
    if (e.flat) m.rotation.x = -Math.PI / 2;
    return { e, m };
  });

  // Towers behind the review path; they light up as the card goes by.
  const towers = Array.from({ length: 190 }, (_, i) => ({
    x: -26 + rnd(i + 3000) * 90, z: -8 - rnd(i + 3300) * 26, w: 0.7 + rnd(i + 3600) * 0.9, h: 0.6 + rnd(i + 3900) ** 2.2 * 4.6,
  }));
  const city = add(new THREE.InstancedMesh(rounded, glowMaterial(0.3), towers.length));

  // Landscape under the logo.
  const TX = 56;
  const TZ = 26;
  const land = add(new THREE.InstancedMesh(rounded, glowMaterial(0.25), TX * TZ));

  const o = { pos: V(), size: V(), q: new THREE.Quaternion(), color: new THREE.Color(), glow: 0 };
  const mat = new THREE.Matrix4();
  const none = new THREE.Matrix4().makeScale(0, 0, 0);
  const col = new THREE.Color();

  function drawBlocks(f) {
    cubes.visible = f >= 90 && f < SOLID;
    const reflect = p(f, 520, 560) * (1 - p(f, 720, 770));
    mirror.visible = reflect > 0;
    if (!cubes.visible) return;
    blocks.forEach((b, i) => {
      block(b, f, o);
      cubes.setMatrixAt(i, mat.compose(o.pos, o.q, o.size));
      cubes.setColorAt(i, col.copy(o.color).multiplyScalar(0.4 + 0.55 * o.glow));
      if (mirror.visible) {
        o.pos.y = 2 * FLOOR - o.pos.y;
        mirror.setMatrixAt(i, mat.compose(o.pos, o.q, o.size));
        mirror.setColorAt(i, col);
      }
    });
    mirror.material.opacity = 0.2 * reflect;
    for (const m of [cubes, mirror]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  function drawText(f) {
    const dim = mix(1, 0.2, p(f, 236, 250)) * (1 - p(f, 322, 344));
    phrases.forEach(({ w, m }) => {
      const t = p(f, w.born, w.born + 16, back);
      m.visible = f >= w.born && f < 346;
      m.scale.set(w.w * mix(0.6, 1, t), TEXT_H * mix(0.6, 1, t), 1);
    });
    mats.forEach((m) => { m.opacity = dim; });
    first.mesh.visible = f < 346;
    let x = 0;
    if (f < 346) {
      const n = Math.floor((f - 10) / 4);
      x = first.show(n);
      first.mesh.material.opacity = dim;
      caret.visible = f < 90 && (n < 13 || Math.floor(f / 12) % 2 === 0);
      caret.scale.set(0.07, 0.95, 1);
    }
    last.mesh.visible = false;
    if (f >= 1200) {
      const n = Math.floor((f - 1204) / 3);
      const fade = p(f, 1318, 1336, into);
      x = last.show(n);
      last.mesh.material.opacity = 1 - fade;
      last.mesh.position.y = 0.05 + fade * 0.5;
      caret.visible = f < 1316 && (n < 20 || Math.floor(f / 12) % 2 === 0);
      caret.scale.set(0.06, 0.8, 1);
    } else if (f >= 346) caret.visible = false;
    caret.position.set(x + 0.08, 0, 0.02);
  }

  function drawCard(f) {
    const on = f >= SOLID && f < 1200;
    const h = hop(f);
    const flat = p(f, 934, 970, inOut);
    solid.visible = on;
    card.visible = on && f >= 950;
    if (on) {
      const squash = h.since >= 0 ? Math.exp(-h.since / 6) * Math.cos(h.since * 0.5) * 0.08 : 0;
      const pos = lerp3(CUBE, V(h.x, REST + h.lift, 0), flat);
      const pulse = 1 + 0.18 * Math.exp(-(f - SOLID) / 7);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        Math.sin(h.turns * Math.PI) * 0.18, h.turns * Math.PI + flat * Math.PI * 2, Math.sin(h.turns * Math.PI) * -0.12));
      solid.position.copy(pos);
      solid.quaternion.copy(q);
      solid.scale.copy(lerp3(V(3.8, 3.8, 3.8).multiplyScalar(pulse), CARD.clone().multiply(V(0.985, 0.97, 1)), flat));
      solid.scale.x *= 1 + squash;
      solid.scale.y *= 1 - squash;
      card.position.copy(pos);
      card.quaternion.copy(q);
      card.scale.set(solid.scale.x / (CARD.x * 0.985), solid.scale.y / (CARD.y * 0.97), solid.scale.z / CARD.z);
      faces.forEach((m) => { m.material.opacity = p(f, 952, 972, inOut); });
      const fade = p(f, 1176, 1198, inOut);
      faces.forEach((m) => m.material.color.setScalar(1 - fade));
    }
    trail.visible = f > 990 && f < 1200;
    if (trail.visible) {
      trail.geometry.setDrawRange(0, Math.floor(TRAIL * trailTo(f - 9)) * 6 * 6);
      trail.material.opacity = 0.8 * (1 - p(f, 1165, 1185));
    }
    posts.forEach((m, i) => {
      const s = STOPS[i];
      m.visible = f > 950 && f < 1200;
      const hit = f >= s.f ? Math.exp(-(f - s.f) / 14) : 0;
      m.scale.setScalar((0.34 + hit * 0.45) * p(f, 955 + i * 5, 975 + i * 5, back));
      m.rotation.y = f * 0.02 + hit * 3;
      m.material.emissiveIntensity = f >= s.f ? 0.35 + hit * 1.6 : 0.05;
      m.material.color.set(f >= s.f ? C.mint : C.brand);
    });
  }

  function drawCity(f) {
    city.visible = f > 940 && f < 1200;
    if (!city.visible) return;
    const x = hop(f - 4).x;
    towers.forEach((t, i) => {
      const near = Math.exp(-(((t.x - x + t.z * 0.12) / 6) ** 2));
      const h = t.h * p(f, 944 + rnd(i) * 30, 985 + rnd(i) * 30, back) * (1 + near * 0.45);
      o.pos.set(t.x, GROUND + h / 2, t.z);
      o.size.set(t.w, Math.max(h, 0.001), t.w);
      o.q.identity();
      city.setMatrixAt(i, mat.compose(o.pos, o.q, o.size));
      city.setColorAt(i, col.copy(MINT).multiplyScalar(0.07 + near * 0.5));
    });
    city.instanceMatrix.needsUpdate = true;
    city.instanceColor.needsUpdate = true;
  }

  function drawLogo(f) {
    cube.visible = f >= 1272;
    const draw = p(f, 1272, 1296, inOut);
    const pull = p(f, 1320, 1348, inOut);
    const thick = p(f, 1330, 1354, inOut);
    const turn = p(f, 1336, 1398, inOut);
    const landed = p(f, 1356, 1394, inOut);
    const u = 6.306 / 1080;
    const s = mix(1.15, 100 * u, landed);
    const beat = f >= 1440 ? 1 + 0.12 * Math.exp(-(f - 1440) / 9) : 1;
    cube.scale.set(mix(last.full * draw, s, pull) * beat, mix(0.09, s, thick) * beat, mix(0.09, s, thick) * mix(1, 0.02, p(f, 1386, 1404, inOut)));
    const target = V((LOGO.x - 960) * u, (540 - LOGO.y) * u, 0);
    cube.position.copy(lerp3(V((-last.full / 2) * (1 - draw), -0.72, 0.05).lerp(V(), thick), target, landed));
    cube.rotation.set(turn * Math.PI, turn * Math.PI * 2, turn * Math.PI);
    cube.material.emissiveIntensity = 0.3 + 0.3 * (1 - landed);

    land.visible = f >= 1376;
    if (!land.visible) return;
    for (let i = 0; i < TX * TZ; i++) {
      const gx = (i % TX) - TX / 2 + 0.5;
      const gz = Math.floor(i / TX);
      const dist = Math.hypot(gx, gz - 5);
      const rise = p(f, 1380 + dist * 1.1, 1412 + dist * 1.1, back);
      const wave = Math.sin(gx * 0.42 + f * 0.045) * 0.45 + Math.cos(gz * 0.5 - f * 0.035 + gx * 0.15) * 0.45;
      const front = (f - 1440) * 0.75;
      const g = p(front - dist, 0, 4, inOut);
      const crest = f > 1440 ? Math.exp(-(((front - dist) / 1.6) ** 2)) : 0;
      if (rise <= 0) { land.setMatrixAt(i, none); continue; }
      o.size.setScalar(0.62 * rise);
      o.size.y *= 1 + wave * 0.5 + crest * 1.6;
      o.pos.set(gx, -4.75 + wave * 0.45 + crest * 0.7 - (1 - rise) * 3, 0.5 - gz);
      o.q.identity();
      land.setMatrixAt(i, mat.compose(o.pos, o.q, o.size));
      col.copy(RED).lerp(MINT, g).multiplyScalar(0.3 + (wave + 0.9) * 0.3 + crest * 1.2);
      land.setColorAt(i, col);
    }
    land.instanceMatrix.needsUpdate = true;
    if (land.instanceColor) land.instanceColor.needsUpdate = true;
  }

  function drawEvents(f) {
    let n = 0;
    for (const e of EVENTS) {
      const t = f - e.f;
      if (t < 0 || t > 50) continue;
      for (let i = 0; i < e.n && n < MAX_SPARKS; i++) {
        const id = e.f * 3 + i;
        const dir = V(rnd(id) - 0.5, rnd(id + 0.3) * (e.flat ? 1 : 1.2) - (e.flat ? 0 : 0.5), rnd(id + 0.6) - 0.5).normalize();
        const travel = (1 - Math.exp(-t / 12)) * 12 * e.speed * (0.4 + rnd(id + 0.8) * 1.4) * 4;
        o.pos.copy(e.at).add(V((rnd(id + 0.1) - 0.5) * e.spread.x, (rnd(id + 0.2) - 0.5) * e.spread.y, (rnd(id + 0.4) - 0.5) * e.spread.z))
          .addScaledVector(dir, travel);
        o.pos.y -= t * t * 0.0009;
        const life = Math.max(0, 1 - t / (24 + rnd(id + 0.9) * 26));
        const s = 0.07 * (1 + e.speed * 2);
        o.size.set(s * life * (1 + 5 * Math.exp(-t / 8)), s * life * 0.6, s * life * 0.6);
        o.q.setFromUnitVectors(V(1), dir);
        sparks.setMatrixAt(n, mat.compose(o.pos, o.q, o.size));
        sparks.setColorAt(n, col.copy(e.color).multiplyScalar(1.4));
        n++;
      }
    }
    sparks.count = n;
    sparks.visible = n > 0;
    sparks.instanceMatrix.needsUpdate = true;
    if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
    rings.forEach(({ e, m }) => {
      const t = p(f, e.f, e.f + 44, out);
      m.visible = t > 0 && t < 1;
      m.scale.setScalar(Math.max(0.01, e.ring * t));
      m.material.opacity = 0.75 * (1 - t);
      if (!e.flat) m.quaternion.copy(camera.quaternion);
    });
  }

  return {
    draw(f) {
      aim(f);
      const columns = f >= 480 && f < 850;
      const review = f >= 940 && f < 1200;
      grid.visible = columns || review;
      grid.position.set(0, review ? GROUND : FLOOR, 0);
      grid.material.opacity = review ? 0.5 * p(f, 945, 985) : 0.5 * p(f, 486, 530) * (1 - p(f, 770, 830));
      scene.fog.near = f < 480 ? 34 : f < SOLID ? 34 : f < 1200 ? 16 : 11;
      scene.fog.far = f < 480 ? 85 : f < SOLID ? 85 : f < 1200 ? 60 : 32;
      scene.fog.color.set(f < 1200 ? C.bg : '#0a1f17');
      dust.visible = f > 330 && f < 1200;
      dust.position.x = f >= SOLID ? 18 : 0;
      dust.rotation.y = f * 0.0008;
      scan.visible = f > 598 && f < 702;
      scan.position.set(scanX(f), FLOOR + 8, 0);
      scan.material.opacity = 0.2 * Math.sin(p(f, 598, 702, (t) => t) * Math.PI) ** 0.5;
      drawText(f);
      drawBlocks(f);
      drawCard(f);
      drawCity(f);
      drawLogo(f);
      drawEvents(f);
      gl.render(scene, camera);
    },
  };
}

/** Centre of the logo square on screen; the DOM wordmark sits beside it. */
export const LOGO = { x: 582, y: 300 };
