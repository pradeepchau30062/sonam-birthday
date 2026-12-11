import { THREE, view, makeGroup, easeBack, clamp, lerp, rand, pickNearest } from '../util.js';
import { glow, confetti, hearts, sparkles, shock, textures } from '../fx.js';

const group = makeGroup();
const COLORS = ['#ff6f9f', '#b69cff', '#6cc0ff', '#ffb36b'];
const SPOTS = [[-0.24, 0.12], [0.24, 0.3], [-0.2, -0.2], [0.27, -0.08]]; // fractions of view w/h
const heartTex = textures.heart;

function makeBalloon(color) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.62, 56, 44);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = y / 0.62;                       // -1..1
    if (k < 0) { const s = 1 - 0.28 * Math.pow(-k, 2.2); x *= s; z *= s; }   // tapered bottom
    p.setXYZ(i, x, y * 1.2, z);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 1.5, transmission: 0 });
  const body = new THREE.Mesh(geo, mat);
  g.add(body);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 14), mat);
  knot.position.y = -0.745; knot.rotation.x = Math.PI; g.add(knot);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(Math.sin(i * 1.3) * 0.07, -0.8 - i * 0.2, Math.cos(i * 1.1) * 0.03)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.006, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })));
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: heartTex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  logo.position.set(0, 0.12, 0.6); g.add(logo);
  const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.34), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  shine.position.set(-0.27, 0.36, 0.5); shine.rotation.set(0, -0.5, 0.45); g.add(shine);
  return g;
}

const balloons = COLORS.map((c, i) => {
  const root = new THREE.Group();
  const b = makeBalloon(c);
  root.add(b);
  root.userData = { i, color: c, alive: true, t: 0, ph: rand(0, 6), spot: SPOTS[i], pop: 0, body: b };
  group.add(root);
  return root;
});

let t0 = 0, onPop = null;
export const balloonScene = {
  group,
  count: 4,
  enter(cb) {
    onPop = cb; t0 = 0; group.visible = true;
    balloons.forEach((b) => { b.visible = true; b.userData.alive = true; b.userData.pop = 0; b.scale.setScalar(1); });
  },
  exit() { group.visible = false; },
  down(e) {
    const alive = balloons.filter((b) => b.userData.alive && t0 > 0.6);
    const hit = pickNearest(alive.map((b) => b.userData.body), e.clientX, e.clientY, 95);
    if (hit) this.pop(balloons.find((b) => b.userData.body === hit));
  },
  pop(b) {
    const u = b.userData; if (!u.alive) return;
    u.alive = false;
    const p = b.getWorldPosition(new THREE.Vector3()); p.y += 0.2;
    const cols = [u.color, '#ffffff', u.color];
    glow.burst(p.x, p.y, p.z, { count: 50, speed: 5, size: 0.42, life: 1.1, colors: cols, grav: -2.5 });
    sparkles.burst(p.x, p.y, p.z, { count: 10, speed: 3, size: 0.55, life: 1.2, colors: ['#ffffff'], grav: -0.5 });
    hearts.burst(p.x, p.y, p.z, { count: 7, speed: 2.5, size: 0.5, life: 2, colors: [u.color, '#ff7aa8'], grav: 0.5, drag: 0.8 });
    confetti.burst(p.x, p.y, p.z, 26, 4.5);
    shock(p.x, p.y, p.z, u.color, 0.5, 8);
    b.visible = false;
    onPop && onPop(u.i, balloons.filter((x) => !x.userData.alive).length);
  },
  popAll() { balloons.forEach((b, i) => setTimeout(() => this.pop(b), i * 140)); },
  update(dt, t) {
    if (!group.visible) return;
    t0 += dt;
    balloons.forEach((b, i) => {
      const u = b.userData; if (!b.visible) return;
      const delay = i * 0.22, k = clamp((t0 - delay) / 1.5);
      const rise = 1 - easeBack(k) ;
      const bx = u.spot[0] * view.width, by = u.spot[1] * view.height;
      const sc = Math.min(1, view.width / 4.4) * 1.0;
      b.position.set(bx + Math.sin(t * 0.8 + u.ph) * 0.14, by + Math.sin(t * 1.1 + u.ph * 2) * 0.15 - rise * view.height * 0.8, 0);
      b.rotation.z = Math.sin(t * 0.9 + u.ph) * 0.07;
      b.rotation.y = Math.sin(t * 0.6 + u.ph) * 0.35;
      b.scale.setScalar(Math.max(0.001, sc * (1 + Math.sin(t * 2 + u.ph) * 0.012)));
    });
  },
};
