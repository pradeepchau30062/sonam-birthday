import { THREE, scene, view, pxUniform, onFrame } from './stage.js';

function tex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function heartPath(g, s, k = 1) {
  g.beginPath();
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const px = s / 2 + x * (s / 40) * k, py = s / 2 + 1 + y * (s / 40) * k;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}
export const textures = {
  glow: tex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  }),
  heart: tex(64, (g, s) => { g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 3; heartPath(g, s, 0.92); g.fill(); }),
  star: tex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
    g.fillStyle = '#fff'; g.beginPath();
    const c = s / 2;
    g.moveTo(c, 1); g.quadraticCurveTo(c + 3, c - 3, s - 1, c); g.quadraticCurveTo(c + 3, c + 3, c, s - 1);
    g.quadraticCurveTo(c - 3, c + 3, 1, c); g.quadraticCurveTo(c - 3, c - 3, c, 1); g.fill();
  }),
  ring: tex(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.8, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  }),
  petal: tex(64, (g, s) => {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.22, s * 0.4, 0.5, 0, Math.PI * 2); g.fill();
  }),
};

const VS = `
uniform float uScale; attribute float size; attribute float alpha; attribute vec3 aColor;
varying vec3 vC; varying float vA;
void main(){ vC=aColor; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0);
  gl_PointSize=size*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }`;
const FS = `
uniform sampler2D map; varying vec3 vC; varying float vA;
void main(){ vec4 t=texture2D(map,gl_PointCoord); float a=t.a*vA; if(a<0.01) discard;
  gl_FragColor=vec4(vC,a);
  #include <colorspace_fragment>
}`;

const tmpC = new THREE.Color();
export class Particles {
  constructor(max, map, { additive = false } = {}) {
    this.max = max; this.n = 0;
    const f = (k) => new Float32Array(max * k);
    this.pos = f(3); this.vel = f(3); this.col = f(3);
    this.size = f(1); this.alpha = f(1);
    this.age = new Float32Array(max).fill(9); this.life = new Float32Array(max).fill(1);
    this.s0 = f(1); this.grav = f(1); this.drag = f(1); this.sway = f(1); this.ph = f(1); this.am = f(1); this.grow = f(1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, uScale: pxUniform }, vertexShader: VS, fragmentShader: FS,
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.geo = geo;
  }
  emit(x, y, z, vx, vy, vz, color, size, life, o = {}) {
    const i = this.n; this.n = (this.n + 1) % this.max;
    const p = i * 3;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z;
    this.vel[p] = vx; this.vel[p + 1] = vy; this.vel[p + 2] = vz;
    tmpC.set(color);
    this.col[p] = tmpC.r; this.col[p + 1] = tmpC.g; this.col[p + 2] = tmpC.b;
    this.s0[i] = size; this.life[i] = life; this.age[i] = 0;
    this.grav[i] = o.grav || 0; this.drag[i] = o.drag || 0; this.sway[i] = o.sway || 0;
    this.ph[i] = Math.random() * 6.28; this.am[i] = o.alpha ?? 1; this.grow[i] = o.grow || 0;
  }
  burst(x, y, z, { count = 30, speed = 3, size = 0.3, life = 1.2, colors = ['#ff7aa8'], grav = -3, drag = 1.2, spread = 1, alpha = 1, grow = -0.5 } = {}) {
    for (let k = 0; k < count; k++) {
      const th = Math.random() * 6.283, ph = Math.acos(2 * Math.random() - 1), sp = speed * (0.35 + Math.random() * 0.65);
      this.emit(x, y, z, Math.sin(ph) * Math.cos(th) * sp * spread, Math.sin(ph) * Math.sin(th) * sp * spread, Math.cos(ph) * sp * spread,
        colors[(Math.random() * colors.length) | 0], size * (0.6 + Math.random() * 0.8), life * (0.7 + Math.random() * 0.6), { grav, drag, alpha, grow });
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      const a = this.age[i];
      if (a >= this.life[i]) { this.size[i] = 0; this.alpha[i] = 0; continue; }
      this.age[i] = a + dt;
      const t = (a + dt) / this.life[i], p = i * 3, d = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[p] *= d; this.vel[p + 1] = this.vel[p + 1] * d + this.grav[i] * dt; this.vel[p + 2] *= d;
      this.pos[p] += this.vel[p] * dt + (this.sway[i] ? Math.sin(a * 2 + this.ph[i]) * this.sway[i] * dt : 0);
      this.pos[p + 1] += this.vel[p + 1] * dt; this.pos[p + 2] += this.vel[p + 2] * dt;
      this.alpha[i] = Math.min(1, t * 8) * Math.min(1, (1 - t) * 3) * this.am[i];
      this.size[i] = Math.max(0, this.s0[i] * (1 + this.grow[i] * t));
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.aColor.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true; this.geo.attributes.alpha.needsUpdate = true;
  }
}

const CONF = ['#ff6b9d', '#ffb3cc', '#ffd27a', '#c9b3ff', '#8fd3ff', '#ffffff', '#ff9a5c'];
class Confetti {
  constructor(max) {
    this.max = max; this.n = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.22), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), max);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.d = Array.from({ length: max }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), rv: new THREE.Vector3(), age: 9, life: 1 }));
    this.o = new THREE.Object3D(); this.o.scale.setScalar(0);
    for (let i = 0; i < max; i++) { this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix); this.mesh.setColorAt(i, tmpC.set('#fff')); }
    scene.add(this.mesh);
  }
  emit(x, y, z, vx, vy, vz, life = 3.5) {
    const d = this.d[this.n]; const i = this.n; this.n = (this.n + 1) % this.max;
    d.p.set(x, y, z); d.v.set(vx, vy, vz); d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    d.rv.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
    d.age = 0; d.life = life * (0.8 + Math.random() * 0.4);
    this.mesh.setColorAt(i, tmpC.set(CONF[(Math.random() * CONF.length) | 0])); this.mesh.instanceColor.needsUpdate = true;
  }
  burst(x, y, z, count = 80, speed = 6) {
    for (let k = 0; k < count; k++) {
      const th = Math.random() * 6.283, up = 0.4 + Math.random() * 0.9, sp = speed * (0.4 + Math.random() * 0.6);
      this.emit(x, y, z, Math.cos(th) * sp * 0.6, up * sp, Math.sin(th) * sp * 0.6);
    }
  }
  update(dt) {
    const o = this.o;
    for (let i = 0; i < this.max; i++) {
      const d = this.d[i];
      if (d.age >= d.life) { if (d.age < 9) { o.scale.setScalar(0); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); d.age = 9; } continue; }
      d.age += dt;
      d.v.y -= 7 * dt; d.v.multiplyScalar(Math.max(0, 1 - 1.4 * dt));
      d.p.addScaledVector(d.v, dt);
      d.r.x += d.rv.x * dt; d.r.y += d.rv.y * dt; d.r.z += d.rv.z * dt;
      o.position.copy(d.p); o.rotation.copy(d.r);
      o.scale.setScalar(Math.min(1, (d.life - d.age) * 2));
      o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export const hearts = new Particles(110, textures.heart);
export const glow = new Particles(500, textures.glow);
export const sparkles = new Particles(160, textures.star, { additive: true });
export const petals = new Particles(80, textures.petal);
export const rings = new Particles(12, textures.ring, { additive: true });
export const confetti = new Confetti(260);

const PINKS = ['#ff7aa8', '#ff9fc0', '#ffb3cc', '#ff5c93', '#d9b8ff', '#ffc2a8'];
export function shock(x, y, z, color = '#ffffff', size = 0.6, grow = 9) {
  rings.emit(x, y, z, 0, 0, 0, color, size, 0.8, { grow, alpha: 0.9 });
}
export function firework(x, y, z) {
  const c = [['#ff3d7f', '#ff8fb3'], ['#ffb020', '#ffd86b'], ['#8a5cff', '#c3a8ff'], ['#2ba8ff', '#8fd3ff']][(Math.random() * 4) | 0];
  glow.burst(x, y, z, { count: 70, speed: 4.2, size: 0.34, life: 1.7, colors: c, grav: -1.6, drag: 1.1, grow: -0.7 });
  sparkles.burst(x, y, z, { count: 14, speed: 3, size: 0.28, life: 1.4, colors: ['#ffffff'], grav: -1, drag: 1 });
  shock(x, y, z, c[0], 0.4, 10);
}

let ambient = { on: true, hT: 0, sT: 0 };
export function setAmbient(on) { ambient.on = on; }
onFrame((dt) => {
  if (ambient.on) {
    ambient.hT -= dt; ambient.sT -= dt;
    if (ambient.hT <= 0) {
      ambient.hT = 0.45;
      hearts.emit((Math.random() - 0.5) * view.width * 0.9, -view.height / 2 - 0.5, -2 + Math.random() * 3, 0, 0.35 + Math.random() * 0.5, 0,
        PINKS[(Math.random() * PINKS.length) | 0], 0.3 + Math.random() * 0.5, 20, { sway: 0.5, alpha: 0.55 });
    }
    if (ambient.sT <= 0) {
      ambient.sT = 0.12;
      sparkles.emit((Math.random() - 0.5) * view.width, (Math.random() - 0.5) * view.height, -1 + Math.random() * 3, 0, 0.05, 0,
        '#ffffff', 0.07 + Math.random() * 0.14, 2.2 + Math.random() * 2, { alpha: 0.85 });
    }
  }
  hearts.update(dt); glow.update(dt); sparkles.update(dt); petals.update(dt); rings.update(dt); confetti.update(dt);
});
// pre-warm so the first frames are already pretty
for (let i = 0; i < 28; i++) hearts.emit((Math.random() - 0.5) * view.width * 0.9, (Math.random() - 0.5) * view.height, -2 + Math.random() * 3, 0, 0.35 + Math.random() * 0.5, 0, PINKS[(Math.random() * PINKS.length) | 0], 0.3 + Math.random() * 0.5, 20, { sway: 0.5, alpha: 0.55 });
