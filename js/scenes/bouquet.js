import { THREE, view, makeGroup, easeElastic, easeOut, easeBack, clamp, lerp, rand, pickNearest } from '../util.js';
import { petals, hearts, sparkles, glow, shock } from '../fx.js';
import { onResize } from '../stage.js';

const group = makeGroup();
const holder = new THREE.Group();   // spins with drag
group.add(holder);

/* ---------------- procedural rose ---------------- */
const LAYERS = [
  { n: 3, r0: 0.04, h: 0.42, w: 0.2, open: 0.0, cup: 1.1, flare: 0.05 },
  { n: 5, r0: 0.1, h: 0.52, w: 0.27, open: 0.12, cup: 1.0, flare: 0.08 },
  { n: 6, r0: 0.18, h: 0.62, w: 0.33, open: 0.26, cup: 0.9, flare: 0.12 },
  { n: 7, r0: 0.27, h: 0.72, w: 0.4, open: 0.42, cup: 0.8, flare: 0.16 },
  { n: 8, r0: 0.36, h: 0.8, w: 0.46, open: 0.62, cup: 0.7, flare: 0.2 },
];
const petalGeos = LAYERS.map((L) => {
  const geo = new THREE.PlaneGeometry(1, 1, 8, 8), p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5;
    const hw = L.w * Math.pow(Math.max(0, Math.sin(Math.PI * (0.08 + 0.92 * v))), 0.45);
    const x = u * hw, y = v * L.h;
    const z = -L.cup * (x * x) / L.w + L.flare * Math.pow(v, 2.2) * L.h * 1.4;
    p.setXYZ(i, x, y, z);
    const g = (0.5 + 0.5 * v) * (0.92 + 0.08 * (1 - Math.abs(u)));
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = g;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.computeVertexNormals();
  return geo;
});
const ROSE_COLORS = ['#e0245e', '#ff4d85', '#f06292', '#ff7aa8', '#d81b60', '#ff8fb3', '#c2185b', '#ff5c93'];
const green = new THREE.MeshStandardMaterial({ color: 0x3d8f58, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });

function buildRose(color) {
  const g = new THREE.Group(), list = [];
  const mat = new THREE.MeshPhysicalMaterial({ color, vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, sheen: 1, sheenColor: new THREE.Color('#ffc2d6'), sheenRoughness: 0.35, clearcoat: 0.12, envMapIntensity: 0.9 });
  LAYERS.forEach((L, li) => {
    for (let k = 0; k < L.n; k++) {
      const pivot = new THREE.Object3D();
      pivot.rotation.y = (k / L.n) * Math.PI * 2 + li * 0.9 + rand(-0.15, 0.15);
      const m = new THREE.Mesh(petalGeos[li], mat);
      const s = rand(0.94, 1.06); m.scale.set(s, s, s);
      m.position.set(0, -li * 0.045, L.r0);
      pivot.add(m); g.add(pivot);
      list.push({ m, li, closed: -Math.asin(Math.min(0.9, L.r0 / L.h)) * 0.95, open: L.open + rand(-0.06, 0.06) });
    }
  });
  const calyx = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), green);
  calyx.scale.set(1, 0.7, 1); calyx.position.y = -0.1; g.add(calyx);
  g.userData = { list, setOpen(o) {
    for (const p of list) {
      const d = (4 - p.li) * 0.09;
      const q = easeOut(clamp((o * 1.35 - d) / 1));
      p.m.rotation.x = lerp(p.closed, p.open, q);
    }
  } };
  g.userData.setOpen(0);
  return g;
}

/* ---------------- bouquet layout ---------------- */
const B = new THREE.Vector3(0, -1.5, 0);
const HEADS = [
  [0, 1.2, 0.0, 1.0], [-0.8, 0.95, 0.15, 0.95], [0.8, 0.95, 0.15, 0.95], [-0.4, 0.5, 0.7, 0.9],
  [0.45, 0.45, 0.7, 0.9], [-1.05, 0.4, -0.1, 0.85], [1.05, 0.4, -0.1, 0.85], [0, 0.75, -0.7, 0.9],
];
const roses = [];
const stems = [];
const leaves = [];

HEADS.forEach(([x, y, z, sz], i) => {
  const H = new THREE.Vector3(x, y - 0.1, z);
  const curve = new THREE.CatmullRomCurve3([B.clone(), new THREE.Vector3(x * 0.1, -0.9, z * 0.1), new THREE.Vector3(x * 0.55, (y - 1.8) * 0.5 - 0.2, z * 0.55), H]);
  const sg = new THREE.TubeGeometry(curve, 28, 0.04, 6, false);
  const stem = new THREE.Mesh(sg, green);
  stem.userData = { total: sg.index.count, delay: 0.5 + i * 0.1 };
  holder.add(stem); stems.push(stem);

  const rose = buildRose(ROSE_COLORS[i % ROSE_COLORS.length]);
  const tan = curve.getTangent(1).normalize();
  rose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan.clone().lerp(new THREE.Vector3(x * 0.25, 0.75, 0.75), 0.55).normalize());
  rose.position.copy(H);
  const wrap = new THREE.Group(); wrap.add(rose); wrap.position.copy(H); rose.position.set(0, 0, 0);
  const baseScale = 0.74 * sz;
  wrap.userData = { rose, baseScale, delay: 1.0 + i * 0.3, pulse: 0, t: 0, head: new THREE.Object3D() };
  wrap.scale.setScalar(0.001);
  holder.add(wrap); roses.push(wrap);

  // leaves
  const nl = i % 3 === 2 ? 0 : 2;
  for (let k = 0; k < nl; k++) {
    const t = 0.38 + k * 0.2 + rand(0, 0.05), pt = curve.getPoint(t);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(pt);
    leaf.rotation.set(0.95 + rand(-0.15, 0.2), Math.atan2(pt.x + rand(-.1,.1), pt.z + (k ? -0.15 : 0.15)) + (k ? 0.6 : -0.6), 0, 'YXZ');
    leaf.scale.setScalar(0.001);
    leaf.userData = { delay: 1.3 + i * 0.12 + k * 0.1, s: rand(0.8, 1.1) };
    holder.add(leaf); leaves.push(leaf);
  }
});

function leafGeometry() {
  const geo = new THREE.PlaneGeometry(0.4, 0.8, 4, 10), p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 0.2, v = p.getY(i) / 0.8 + 0.5;
    const hw = 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.97 + 0.03)), 0.8);
    p.setXYZ(i, u * hw, v * 0.8, 0.16 * v * v - 0.05 * Math.abs(u) * hw * 4);
    const g = 0.65 + 0.35 * v; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = g;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.computeVertexNormals();
  return geo;
}
var leafGeo = leafGeometry();
var leafMat = new THREE.MeshStandardMaterial({ color: 0x3c9a5e, vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
// (leaf meshes above were created before these vars were assigned; rebuild now)
leaves.forEach((l) => { l.geometry = leafGeo; l.material = leafMat; });

// baby's breath filler
const fillerGeo = new THREE.IcosahedronGeometry(0.03, 1);
const fillerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0xffe8f2, emissiveIntensity: 0.35 });
const filler = new THREE.InstancedMesh(fillerGeo, fillerMat, 90);
const stemPts = [];
{
  const o = new THREE.Object3D();
  for (let i = 0; i < 90; i++) {
    const th = rand(0, 6.28), ph = rand(0.2, 1.2), r = rand(1.35, 1.95);
    const cl = new THREE.Vector3(Math.sin(ph) * Math.cos(th) * r * 0.85, 0.3 + Math.cos(ph) * r * 0.75, Math.sin(ph) * Math.sin(th) * r * 0.85);
    if (i % 6 === 0) { stemPts.push(B.x, B.y, B.z, cl.x, cl.y, cl.z); }
    o.position.copy(cl).add(new THREE.Vector3(rand(-.1, .1), rand(-.1, .1), rand(-.1, .1)));
    o.scale.setScalar(rand(0.7, 1.5)); o.updateMatrix(); filler.setMatrixAt(i, o.matrix);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(stemPts, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x6fb07f, transparent: true, opacity: 0.7 }));
  holder.add(lines);
}
holder.add(filler);

/* wrapping paper + ribbon + bow */
const wrapG = new THREE.Group();
const paper = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.1, 2.4, 56, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffb8d0, roughness: 0.55, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#fff') }));
paper.position.y = -1.35; wrapG.add(paper);
const front = new THREE.Mesh(new THREE.CylinderGeometry(1.43, 0.12, 2.15, 40, 1, true, -1.0, 2.0), new THREE.MeshPhysicalMaterial({ color: 0xfff6ef, roughness: 0.5, side: THREE.DoubleSide }));
front.position.y = -1.27; wrapG.add(front);
const goldM = new THREE.MeshStandardMaterial({ color: 0xf2c27a, metalness: 1, roughness: 0.25, envMapIntensity: 1.5 });
const band = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.055, 10, 64), goldM);
band.rotation.x = Math.PI / 2; band.position.y = -0.95; wrapG.add(band);
const bow = new THREE.Group();
[-1, 1].forEach((s) => {
  const l = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 28), goldM);
  l.scale.set(1.1, 1.4, 0.7); l.position.x = s * 0.24; l.rotation.z = s * 0.5; bow.add(l);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.025), goldM);
  tail.position.set(s * 0.14, -0.33, 0); tail.rotation.z = s * 0.22; bow.add(tail);
});
bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), goldM));
bow.position.set(0, -0.95, 0.96); wrapG.add(bow);
wrapG.scale.setScalar(0.001);
holder.add(wrapG);
holder.position.y = 0.2;

/* ---------------- control ---------------- */
let t0 = 0, spin = 0, spinV = 0, dragging = false, lastX = 0, onReady = null, readyFired = false, fit = 1;
function layout() {
  fit = Math.min((view.width * 0.94) / 3.3, (view.height * 0.56) / 4.9);
  group.scale.setScalar(fit);
  group.position.set(0, -view.height * 0.04, 0);
}
onResize(layout);

export const bouquetScene = {
  group,
  enter(cb) {
    onReady = cb; t0 = 0; readyFired = false; group.visible = true; layout();
    spin = 0; spinV = 0;
    roses.forEach((r) => { r.scale.setScalar(0.001); r.userData.rose.userData.setOpen(0); r.userData.pulse = 0; r.userData.born = false; });
    stems.forEach((s) => s.geometry.setDrawRange(0, 0));
    leaves.forEach((l) => l.scale.setScalar(0.001));
    wrapG.scale.setScalar(0.001);
  },
  exit() { group.visible = false; },
  down(e) { dragging = true; lastX = e.clientX; spinV = 0; this._moved = 0; this._sx = e.clientX; this._sy = e.clientY; },
  move(e) { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; spin += dx * 0.012; spinV = dx * 0.012 / 0.016; this._moved += Math.abs(dx); },
  up(e) {
    dragging = false;
    if (this._moved < 8 && t0 > 2) {
      const heads = roses.map((r) => r.userData.rose);
      const hit = pickNearest(heads, e.clientX, e.clientY, 80);
      if (hit) { const w = roses.find((r) => r.userData.rose === hit); w.userData.pulse = 1; this.burst(w); }
    }
  },
  burst(w) {
    const p = w.getWorldPosition(new THREE.Vector3());
    for (let i = 0; i < 7; i++) petals.emit(p.x + rand(-.2, .2), p.y + rand(-.1, .3), p.z + 0.3, rand(-1, 1), rand(0.8, 2.2), rand(-.3, .8), ['#ff7aa8', '#ff5c93', '#ffb3cc'][i % 3], rand(0.2, 0.34), rand(2.2, 3.4), { grav: -0.9, drag: 0.6, sway: 1.4, alpha: 0.95 });
    hearts.burst(p.x, p.y, p.z + 0.4, { count: 4, speed: 1.6, size: 0.35, life: 1.8, colors: ['#ff7aa8', '#ffffff'], grav: 0.6, drag: 1 });
    sparkles.burst(p.x, p.y, p.z + 0.4, { count: 8, speed: 2.2, size: 0.25, life: 1.2, colors: ['#ffffff'], grav: 0 });
    shock(p.x, p.y, p.z + 0.4, '#ff9fc0', 0.4, 5);
  },
  update(dt, t) {
    if (!group.visible) return;
    t0 += dt;
    if (!dragging) { spinV *= Math.pow(0.04, dt); spin += spinV * dt; spin += (Math.sin(t * 0.5) * 0.35 - spin) * 0.0 + 0; }
    holder.rotation.y = spin + Math.sin(t * 0.5) * 0.28;
    holder.position.y = 0.2 + Math.sin(t * 1.0) * 0.05;
    wrapG.scale.setScalar(Math.max(0.001, easeBack(clamp(t0 / 0.9))));
    stems.forEach((s) => {
      const k = easeOut(clamp((t0 - s.userData.delay) / 0.9));
      s.geometry.setDrawRange(0, Math.floor((s.userData.total * k) / 3) * 3);
    });
    leaves.forEach((l, i) => { l.scale.setScalar(Math.max(0.001, l.userData.s * easeBack(clamp((t0 - l.userData.delay) / 0.8)))); });
    roses.forEach((w, i) => {
      const u = w.userData, k = clamp((t0 - u.delay) / 1.0);
      u.pulse = Math.max(0, u.pulse - dt * 2.2);
      const sc = u.baseScale * easeElastic(k) * (1 + Math.sin(u.pulse * Math.PI) * 0.28);
      w.scale.setScalar(Math.max(0.001, sc));
      u.rose.userData.setOpen(clamp((t0 - u.delay - 0.2) / 2.4));
      if (k > 0 && !u.born) { u.born = true; const p = w.getWorldPosition(new THREE.Vector3()); sparkles.burst(p.x, p.y, p.z + 0.5, { count: 6, speed: 1.6, size: 0.2, life: 1.0, colors: ['#fff'], grav: 0 }); }
    });
    if (t0 > 5.5 && !readyFired) { readyFired = true; onReady && onReady(); }
    if (t0 > 3 && Math.random() < dt * 1.6) {
      const w = roses[(Math.random() * roses.length) | 0], p = w.getWorldPosition(new THREE.Vector3());
      petals.emit(p.x, p.y, p.z + 0.2, rand(-.3, .3), 0, 0.1, '#ff9fc0', rand(0.18, 0.28), 4, { grav: -0.5, drag: 0.5, sway: 1.2, alpha: 0.9 });
    }
  },
};
