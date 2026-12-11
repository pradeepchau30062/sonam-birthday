import { THREE, view, makeGroup, easeElastic, easeOut, easeBack, easeInOut, clamp, lerp, rand } from '../util.js';
import { onResize } from '../stage.js';
import * as audio from '../audio.js';
import { glow, sparkles, hearts, confetti, shock, firework, textures } from '../fx.js';

const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const group = makeGroup();
const world = new THREE.Group();   // scaled to fit
group.add(world);

const pinkM = new THREE.MeshPhysicalMaterial({ color: 0xff6b9d, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1.2 });
const goldM = new THREE.MeshStandardMaterial({ color: 0xf6c985, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
const creamM = new THREE.MeshPhysicalMaterial({ color: 0xfff1e6, roughness: 0.5, clearcoat: 0.3, sheen: 0.5, sheenColor: new THREE.Color('#ffd6e4') });
const pinkCake = new THREE.MeshPhysicalMaterial({ color: 0xffa9c6, roughness: 0.45, clearcoat: 0.35, sheen: 0.6, sheenColor: new THREE.Color('#fff') });

/* ---- gift box ---- */
const box = new THREE.Group();
box.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), pinkM), 0, 0.6, 0));
box.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.205, 1.62), goldM), 0, 0.6, 0));
box.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.205, 0.3), goldM), 0, 0.6, 0));
const lid = new THREE.Group();
lid.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.38, 1.8), pinkM), 0, 0.19, 0));
lid.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.385, 1.82), goldM), 0, 0.19, 0));
lid.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.385, 0.32), goldM), 0, 0.19, 0));
[-1, 1].forEach((s) => {
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.085, 14, 36), goldM);
  loop.scale.set(1, 1.25, 0.8); loop.position.set(s * 0.33, 0.62, 0); loop.rotation.set(0, 0, s * 0.9 + Math.PI / 2 * 0); lid.add(loop);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.04), goldM);
  tail.position.set(s * 0.22, 0.42, 0.28); tail.rotation.set(0.5, 0, s * 0.5); lid.add(tail);
});
lid.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), goldM), 0, 0.46, 0));
lid.position.y = 1.2;
box.add(lid);
world.add(box);

// inner glow beam
const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.2, 5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
beam.position.y = 3.7; world.add(beam);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: textures.glow, color: 0xffd6a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
halo.scale.set(7, 7, 1); halo.position.y = 1.4; world.add(halo);

/* ---- cake ---- */
const cake = new THREE.Group();
const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.55, 0.08, 56), goldM); plate.position.y = 0.04; cake.add(plate);
const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.62, 56), creamM); t1.position.y = 0.39; cake.add(t1);
const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.5, 56), pinkCake); t2.position.y = 0.95; cake.add(t2);
[[1.2, 0.7], [0.82, 1.2]].forEach(([r, y]) => {
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.075, 14, 70), creamM); rim.rotation.x = Math.PI / 2; rim.position.y = y; cake.add(rim);
  const n = r > 1 ? 16 : 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283, dr = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, rand(0.08, 0.22), 6, 10), creamM);
    dr.position.set(Math.cos(a) * r, y - 0.1, Math.sin(a) * r); cake.add(dr);
  }
});
const berryM = new THREE.MeshPhysicalMaterial({ color: 0xe0183f, roughness: 0.25, clearcoat: 1 });
for (let i = 0; i < 9; i++) {
  const a = (i / 9) * 6.283, b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), berryM);
  b.position.set(Math.cos(a) * 1.0, 0.8, Math.sin(a) * 1.0); b.scale.y = 1.15; cake.add(b);
}
// candles
const candles = [];
const flameTex = textures.glow;
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * 6.283 + 0.3, r = i === 4 ? 0 : 0.42;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 14), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xffc2d6, roughness: 0.5 }));
  const x = i === 4 ? 0 : Math.cos(a) * r, z = i === 4 ? 0 : Math.sin(a) * r;
  c.position.set(x, 1.45, z); cake.add(c);
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff4c2, toneMapped: false }));
  f.scale.set(1, 1.7, 1); f.position.set(x, 1.78, z); cake.add(f);
  const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, color: 0xffb347, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  h.scale.set(0.55, 0.55, 1); h.position.set(x, 1.8, z); cake.add(h);
  candles.push({ f, h, lit: true, ph: rand(0, 6), x, z, out: 0 });
}
const candleLight = new THREE.PointLight(0xffb36b, 0, 8, 1.6); candleLight.position.set(0, 2.2, 0.6); cake.add(candleLight);
cake.visible = false;
world.add(cake);

/* ---- state ---- */
let state = 'idle', st = 0, evt = {}, fw = 0, fit = 1, boxFit = 1, enterT = 0, blowAmt = 0, micArmAt = Infinity, level = 0, mix = 0;
function layout() {
  fit = Math.min((view.width * 0.78) / 3.1, (view.height * 0.5) / 4.0);        // cake size
  boxFit = Math.min((view.width * 0.72) / 2.0, (view.height * 0.42) / 2.5);    // much bigger gift box
  world.scale.setScalar(boxFit);
  group.position.set(0, -view.height * 0.1, 0);
}
onResize(layout);

export const giftScene = {
  group,
  on(e) { evt = e; },
  enter() {
    group.visible = true; state = 'idle'; st = 0; enterT = 0; layout();
    box.visible = true; box.position.set(0, 0, 0); box.scale.setScalar(0.001);
    lid.position.set(0, 1.2, 0); lid.rotation.set(0, 0, 0);
    cake.visible = false; beam.material.opacity = 0; halo.material.opacity = 0;
    candles.forEach((c) => { c.lit = true; c.out = 0; c.f.visible = true; c.h.visible = true; });
    candleLight.intensity = 0; blowAmt = 0; micArmAt = Infinity; level = 0; mix = 0;
  },
  armMic(sec) { micArmAt = performance.now() + sec * 1000; },
  exit() { group.visible = false; state = 'idle'; },
  get state() { return state; },
  down(e) {
    if (state === 'idle' && enterT > 0.3) this.open();
  },
  open() {
    if (state !== 'idle') return;
    state = 'opening'; st = 0;
    evt.opening && evt.opening();
    const p = new THREE.Vector3(0, 1.3, 0).applyMatrix4(world.matrixWorld);
    confetti.burst(p.x, p.y + 0.4, p.z, 110, 9);
    glow.burst(p.x, p.y + 0.4, p.z, { count: 80, speed: 5, size: 0.5, life: 1.6, colors: ['#ffd27a', '#ff9fc0', '#ffffff'], grav: -1 });
    sparkles.burst(p.x, p.y + 0.4, p.z, { count: 24, speed: 4, size: 0.3, life: 1.6, colors: ['#ffffff'], grav: -0.3 });
    shock(p.x, p.y + 0.4, p.z, '#ffe6a8', 0.8, 12);
  },
  blow() {
    if (state !== 'cake') return;
    state = 'blowing'; st = 0; audio.stopMic();
    evt.blowing && evt.blowing();
  },
  update(dt, t) {
    if (!group.visible) return;
    st += dt; enterT += dt;
    // gift box is big; cake is a bit smaller -> blend the world scale as the cake takes over
    mix = state === 'idle' ? 0 : state === 'opening' ? clamp((st - 1.6) / 1.6) : 1;
    world.scale.setScalar(lerp(boxFit, fit, easeInOut(mix)));
    // microphone blow detection
    level = 0;
    if (state === 'cake' && performance.now() > micArmAt && audio.micActive()) {
      level = audio.blowLevel();
      blowAmt = clamp(blowAmt + (level > 0 ? dt * (0.6 + level) : -dt * 1.2), 0, 1);
      if (blowAmt >= 0.5) { evt.micBlow && evt.micBlow(); this.blow(); }
    }
    evt.level && evt.level(state === 'cake' ? Math.max(level, blowAmt) : 0);
    if (state === 'idle') {
      box.scale.setScalar(Math.max(0.001, easeElastic(clamp(enterT / 1.3))));
      box.position.y = Math.sin(t * 1.6) * 0.07;
      box.rotation.y = Math.sin(t * 0.8) * 0.35;
      lid.position.y = 1.2 + Math.max(0, Math.sin(t * 2.4)) * 0.045;
      lid.rotation.z = Math.sin(t * 6) * 0.012 * (Math.sin(t * 2.4) > 0.8 ? 1 : 0);
      if (Math.random() < dt * 5) { const a = rand(0, 6.28); sparkles.emit(Math.cos(a) * 1.2 * fit, group.position.y + (0.6 + rand(0, 1.4)) * fit, 0.9, 0, 0.3, 0, '#ffffff', 0.15, 1.5, { alpha: 0.9 }); }
    }
    if (state === 'opening') {
      const k = clamp(st / 1.2);
      lid.position.y = 1.2 + easeOut(k) * 3.2; lid.position.x = easeOut(k) * 0.9; lid.rotation.z = -easeOut(k) * 1.2; lid.rotation.x = easeOut(k) * 0.6;
      beam.material.opacity = Math.sin(clamp(st / 2.4) * Math.PI) * 0.18;
      halo.material.opacity = Math.sin(clamp(st / 2.4) * Math.PI) * 0.8;
      if (st > 0.55) {
        if (!cake.visible) { cake.visible = true; }
        const c = clamp((st - 0.55) / 1.7);
        cake.position.y = lerp(0.7, 2.3, easeOut(c)); cake.scale.setScalar(Math.max(0.001, lerp(0.1, 0.95, easeBack(c))));
        cake.rotation.y = c * 6.28 * 0.5;
      }
      if (st > 2.2) {
        const d = clamp((st - 2.2) / 1.0);
        box.position.y = -easeInOut(d) * 2.4; box.scale.setScalar(Math.max(0.001, 1 - easeInOut(d)));
        lid.visible = d < 1;
        cake.position.y = lerp(2.3, 0.1, easeInOut(d));
        cake.scale.setScalar(lerp(0.95, 1, d));
        if (d >= 1) { state = 'cake'; st = 0; box.visible = false; evt.cake && evt.cake(); candleLight.intensity = 0; }
      }
    }
    if (state === 'cake' || state === 'blowing' || state === 'blown') {
      cake.rotation.y += (Math.sin(t * 0.6) * 0.5 - cake.rotation.y) * 0.03;
      cake.position.y = 0.1 + Math.sin(t * 1.3) * 0.04;
      const lightK = clamp(st / 0.6);
      if (state === 'cake') candleLight.intensity = lightK * 5 * (0.9 + Math.sin(t * 23) * 0.06);
      if (state === 'cake' && Math.random() < dt * 4) sparkles.emit(rand(-1.2, 1.2) * fit, group.position.y + rand(0.3, 2.6) * fit, 0.9, 0, 0.3, 0, '#fff', 0.25, 1.4, { alpha: 0.8 });
    }
    // flames
    candles.forEach((c, i) => {
      const fl = 1 + Math.sin(t * 17 + c.ph) * 0.12 + Math.sin(t * 31 + c.ph * 2) * 0.07;
      if (c.lit) {
        const vis = state === 'opening' ? 0 : state === 'cake' ? clamp(st / 0.6) : 1;
        const bl = state === 'cake' ? clamp(level * 1.6 + blowAmt * 1.2) : 0;     // flames bend & shrink while she blows
        c.f.scale.set(vis, 1.7 * fl * vis * (1 - bl * 0.5), vis); c.h.scale.setScalar((0.55 * fl * (1 - bl * 0.45)) * vis + 0.001);
        c.f.position.x = c.x + Math.sin(t * 9 + c.ph) * 0.006 + bl * 0.07; c.h.position.x = c.x + bl * 0.07;
      }
      if (state === 'blowing' && c.lit && st > 0.15 * i + 0.05) {
        c.lit = false; c.f.visible = false; c.h.visible = false;
        const p = new THREE.Vector3(c.x, 1.8, c.z).applyMatrix4(cake.matrixWorld);
        for (let k = 0; k < 6; k++) glow.emit(p.x + rand(-.03, .03), p.y, p.z, rand(-.1, .1), rand(0.4, 0.9), rand(-.1, .1), '#cfc3d4', rand(0.16, 0.3), rand(1.4, 2.2), { drag: 0.6, grow: 2.4, alpha: 0.5 });
      }
    });
    if (state === 'blowing') {
      candleLight.intensity = Math.max(0, candleLight.intensity - dt * 9);
      if (candles.every((c) => !c.lit) && st > 1.0) { state = 'blown'; st = 0; fw = 0; evt.blown && evt.blown(); }
    }
    if (state === 'blown') {
      fw -= dt;
      if (fw <= 0) { fw = rand(0.35, 0.8); firework(rand(-0.42, 0.42) * view.width, rand(0.02, 0.38) * view.height, rand(-3, -0.5)); }
      if (Math.random() < dt * 14) confetti.emit(rand(-0.5, 0.5) * view.width, view.height * 0.55, rand(-2, 1), rand(-0.6, 0.6), rand(-1, -3), rand(-.3, .3), 5);
    }
  },
};
