import { THREE, scene, camera, view, project } from './stage.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const easeElastic = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
export const rand = (a, b) => a + Math.random() * (b - a);

// finger-friendly picking: nearest object centre in screen space
export function pickNearest(items, clientX, clientY, maxPx = 70) {
  let best = null, bd = maxPx;
  for (const it of items) {
    const p = project(it.getWorldPosition(new THREE.Vector3()));
    const d = Math.hypot(p.x - clientX, p.y - clientY);
    if (d < bd) { bd = d; best = it; }
  }
  return best;
}

export function makeGroup() {
  const g = new THREE.Group();
  g.visible = false;
  scene.add(g);
  return g;
}
export { THREE, scene, camera, view };
