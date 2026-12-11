import * as THREE from '../vendor/three.module.min.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

export { THREE };
export const canvas = document.getElementById('gl');
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
export const view = { width: 4.6, height: 10, dist: 12 };
export const pxUniform = { value: 1000 };
export const pointer = { x: 0, y: 0 };
export let renderer = null;
export let hasGL = true;

const frameCbs = [], resizeCbs = [];
export const onFrame = (f) => frameCbs.push(f);
export const onResize = (f) => { resizeCbs.push(f); f(); };

try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
} catch (e) {
  hasGL = false;
  console.warn('WebGL unavailable', e);
}

// lights
scene.add(new THREE.HemisphereLight(0xfff0f6, 0xd8c2ff, 0.9));
const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
key.position.set(3, 6, 8);
scene.add(key);
const rim = new THREE.PointLight(0xc9a8ff, 30, 30);
rim.position.set(-5, 2, -3);
scene.add(rim);

let maxDpr = Math.min(window.devicePixelRatio || 1, 2);

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  const aspect = w / h;
  if (renderer) {
    renderer.setPixelRatio(maxDpr);
    renderer.setSize(w, h, false);
    pxUniform.value = renderer.domElement.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  camera.aspect = aspect;
  const t = Math.tan((camera.fov * Math.PI) / 360);
  const dist = Math.max((4.6 / 2) / (t * aspect), (8.6 / 2) / t);
  camera.position.set(0, 0, dist);
  camera.updateProjectionMatrix();
  view.dist = dist;
  view.height = 2 * dist * t;
  view.width = view.height * aspect;
  resizeCbs.forEach((f) => f());
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));

window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
}, { passive: true });

export function project(v3) {
  const v = v3.clone().project(camera);
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}

const clock = new THREE.Clock();
let time = 0, frames = 0, acc = 0;
const cam = { x: 0, y: 0 };
function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) { clock.getDelta(); return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;
  // adaptive resolution
  if (frames < 150) {
    frames++; acc += dt;
    if (frames === 150 && acc / frames > 1 / 38 && maxDpr > 1.1) { maxDpr = Math.max(1, maxDpr * 0.7); resize(); }
  }
  cam.x += (pointer.x * 0.35 - cam.x) * 0.04;
  cam.y += (pointer.y * 0.25 - cam.y) * 0.04;
  camera.position.x = cam.x;
  camera.position.y = cam.y;
  camera.lookAt(0, 0, 0);
  for (const f of frameCbs) f(dt, time);
  if (renderer) renderer.render(scene, camera);
}
resize();
loop();
