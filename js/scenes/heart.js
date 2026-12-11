import { THREE, view, makeGroup, easeElastic, easeOut, clamp, lerp } from '../util.js';
import { onResize } from '../stage.js';
import { glow, sparkles, hearts, confetti, shock } from '../fx.js';

const group = makeGroup();

// parametric heart outline -> extruded, bevelled, glossy
const shape = new THREE.Shape();
for (let i = 0; i <= 120; i++) {
  const t = (i / 120) * Math.PI * 2;
  const x = (16 * Math.sin(t) ** 3) / 17;
  const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
  i ? shape.lineTo(x, y) : shape.moveTo(x, y);
}
const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.13, bevelSegments: 14, curveSegments: 64 });
geo.center();
const mat = new THREE.MeshPhysicalMaterial({
  color: 0xff4f86, metalness: 0.1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05,
  sheen: 0.6, sheenColor: new THREE.Color('#ffc2d6'), emissive: 0x5a0020, emissiveIntensity: 0.35, envMapIntensity: 1.3,
});
const heart = new THREE.Mesh(geo, mat);
const holder = new THREE.Group();
holder.add(heart);
group.add(holder);

// golden orbit rings + gems
const gold = new THREE.MeshStandardMaterial({ color: 0xf2c27a, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
const rings = [];
[[1.3, 0.02, 1.2, 0.2], [1.5, 0.014, -0.7, 1.1]].forEach(([r, tube, rx, rz], i) => {
  const o = new THREE.Group();
  o.add(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 12, 140), gold));
  const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xffa6c9, emissiveIntensity: 1.5, roughness: 0.1 }));
  gem.position.set(r, 0, 0); o.add(gem);
  o.rotation.set(rx, 0, rz);
  rings.push({ o, gem, s: i ? -0.7 : 0.9 });
  holder.add(o);
});

let t0 = 0, state = 'idle', ut = 0, base = 1;
function layout() {
  group.position.set(0, view.height * 0.215, 0);
  base = Math.min(view.width * 0.2, view.height * 0.075);
}
onResize(layout);

export const heartScene = {
  group,
  enter() { group.visible = true; state = 'in'; t0 = 0; mat.transparent = false; mat.opacity = 1; holder.scale.setScalar(0.001); },
  exit() { group.visible = false; },
  unlock() { state = 'unlock'; ut = 0; },
  update(dt, t) {
    if (!group.visible) return;
    t0 += dt;
    let s = base;
    if (state === 'in') s *= easeElastic(clamp(t0 / 1.4)) ;
    // heartbeat
    const beat = Math.pow(Math.max(0, Math.sin(t * 3.4)), 8) * 0.07 + Math.pow(Math.max(0, Math.sin(t * 3.4 - 0.6)), 8) * 0.04;
    s *= 1 + beat;
    heart.rotation.y = Math.sin(t * 0.7) * 0.45;
    heart.rotation.x = Math.sin(t * 0.5) * 0.12;
    holder.position.y = Math.sin(t * 1.2) * 0.12;
    rings.forEach((r, i) => { r.o.rotation.z += r.s * dt * 0.4; r.o.rotation.y += dt * (0.5 + i * 0.3); });
    if (state === 'unlock') {
      ut += dt;
      const k = clamp(ut / 0.9);
      s *= 1 + easeOut(k) * 2.4;
      mat.transparent = true; mat.opacity = 1 - clamp((ut - 0.25) / 0.65);
      mat.emissiveIntensity = 0.35 + (1 - k) * 2.2;
      rings.forEach((r) => { r.o.scale.setScalar(1 + k * 1.6); });
      if (ut > 0.05 && !this._b) {
        this._b = true;
        const p = group.position;
        glow.burst(p.x, p.y, 1, { count: 140, speed: 6, size: 0.45, life: 1.6, colors: ['#ff7aa8', '#ffd27a', '#ffffff', '#d9b8ff'], grav: -1 });
        sparkles.burst(p.x, p.y, 1, { count: 30, speed: 5, size: 0.6, life: 1.6, colors: ['#ffffff'], grav: -0.5 });
        hearts.burst(p.x, p.y, 1, { count: 22, speed: 3.5, size: 0.5, life: 2, colors: ['#ff7aa8', '#ff5c93', '#ffb3cc'], grav: 0.4, drag: 0.8 });
        confetti.burst(p.x, p.y, 1, 70, 6);
        shock(p.x, p.y, 1, '#ffffff', 0.8, 12);
      }
    } else this._b = false;
    holder.scale.setScalar(Math.max(0.001, s));
    if (state === 'idle' || state === 'in') {
      if (Math.random() < dt * 5) {
        const a = Math.random() * 6.28, r = 1.2 + Math.random() * 1.2;
        sparkles.emit(group.position.x + Math.cos(a) * r * base, group.position.y + Math.sin(a) * r * base, 0.6, 0, 0.2, 0, '#ffffff', 0.14, 1.6, { alpha: 0.9 });
      }
    }
  },
};
