import * as audio from '../audio.js';
import { hearts, sparkles } from '../fx.js';

const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG', 'WEBP'];

function probe(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src; });
}
async function findPhoto(n) {
  for (const e of EXTS) { const src = `photos/${n}.${e}`; if (await probe(src)) return src; }
  return null;
}
export async function loadPhotos(cfg) {
  if (cfg.photos && cfg.photos.length) {
    const ok = [];
    for (const p of cfg.photos) { const o = typeof p === 'string' ? { src: p } : p; if (await probe(o.src)) ok.push(o); }
    if (ok.length) return ok.map((o, i) => ({ ...o, caption: o.caption || cfg.captions[i % cfg.captions.length] }));
  } else {
    const found = []; let miss = 0;
    const batch = await Promise.all(Array.from({ length: 20 }, (_, i) => findPhoto(i + 1)));
    batch.forEach((s) => s && found.push(s));
    if (found.length) return found.map((src, i) => ({ src, caption: cfg.captions[i % cfg.captions.length] }));
  }
  // nothing found yet -> pretty placeholders so the site still works
  return Array.from({ length: 5 }, (_, i) => ({ src: placeholder(i), caption: cfg.captions[i % cfg.captions.length], ph: true }));
}
function placeholder(i) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 760;
  const g = c.getContext('2d');
  const grads = [['#ffb3cc', '#d9b8ff'], ['#ffd1a8', '#ff9fc0'], ['#c7e4ff', '#e3c8ff'], ['#ffc8dd', '#ffe3ba'], ['#e9d1ff', '#ffb8d2']];
  const gr = g.createLinearGradient(0, 0, 600, 760); gr.addColorStop(0, grads[i % 5][0]); gr.addColorStop(1, grads[i % 5][1]);
  g.fillStyle = gr; g.fillRect(0, 0, 600, 760);
  g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.95)';
  g.font = '150px serif'; g.fillText('📷', 300, 350);
  g.font = '600 34px sans-serif'; g.fillText('Add her photo here', 300, 470);
  g.font = '28px sans-serif'; g.fillText(`photos/${i + 1}.jpg`, 300, 520);
  return c.toDataURL('image/jpeg', 0.85);
}

export function setupGallery(photos, { onSeenAll }) {
  const deck = document.getElementById('deck');
  const dotsEl = document.getElementById('galleryDots');
  deck.innerHTML = ''; dotsEl.innerHTML = '';
  const n = photos.length;
  const cards = photos.map((p, i) => {
    const el = document.createElement('div'); el.className = 'pcard';
    el.innerHTML = `<img alt="" draggable="false" src="${p.src}"><div class="cap"></div><div class="shine"></div>`;
    el.querySelector('.cap').textContent = p.caption || '';
    deck.appendChild(el);
    const d = document.createElement('i'); dotsEl.appendChild(d);
    return { el, i, d };
  });
  let order = cards.slice(), seen = new Set([0]), fired = false;

  function layout(animate = true) {
    order.forEach((c, k) => {
      const el = c.el;
      el.classList.remove('drag');
      if (k > 3) { el.style.opacity = 0; el.style.transform = `translate3d(0,26px,-180px) scale(.85)`; el.style.zIndex = 0; el.style.pointerEvents = 'none'; return; }
      const rot = k === 0 ? 0 : (k % 2 ? 1 : -1) * (2.2 + k * 1.2);
      el.style.opacity = 1; el.style.zIndex = 10 - k; el.style.pointerEvents = k === 0 ? 'auto' : 'none';
      el.style.transform = `translate3d(${k === 0 ? 0 : (k % 2 ? 1 : -1) * k * 6}px, ${k * 14}px, ${-k * 50}px) rotate(${rot}deg) scale(${1 - k * 0.045})`;
    });
    dotsEl.querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i === order[0].i));
    seen.add(order[0].i);
    if (!fired && seen.size >= Math.min(n, photos.length)) { fired = true; onSeenAll(); }
  }
  layout();

  // drag logic
  let drag = null;
  deck.addEventListener('pointerdown', (e) => {
    const top = order[0]; if (!top.el.contains(e.target) || drag) return;
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, v: 0, id: e.pointerId, c: top };
    top.el.classList.add('drag'); top.el.setPointerCapture(e.pointerId);
    audio.init(window.__music);
  });
  deck.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.t) * 1000 * 0.2 + drag.v * 0.8; drag.lx = e.clientX; drag.t = now;
    const el = drag.c.el;
    el.style.transform = `translate3d(${dx}px, ${dy * 0.35}px, 40px) rotate(${dx * 0.07}deg) rotateY(${dx * -0.05}deg)`;
    el.style.setProperty('--sx', `${120 - dx * 0.6}%`);
  });
  function end(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, c = drag.c; drag = null;
    if (Math.abs(dx) > 90 || Math.abs(drag?.v || 0) > 600) fling(c, Math.sign(dx));
    else if (Math.abs(dx) < 6) { c.el.classList.remove('drag'); layout(); heartPop(e); }
    else { layout(); }
  }
  deck.addEventListener('pointerup', end);
  deck.addEventListener('pointercancel', end);

  function heartPop(e) { audio.sparkle(); }
  function fling(c, dir) {
    audio.whoosh();
    const el = c.el; el.classList.remove('drag');
    el.style.transition = 'transform .45s cubic-bezier(.4,.1,.6,1), opacity .45s';
    el.style.transform = `translate3d(${dir * window.innerWidth * 1.1}px, -40px, 80px) rotate(${dir * 28}deg)`; el.style.opacity = 0;
    order.shift(); order.push(c);
    layout();   // others move forward
    setTimeout(() => { el.style.transition = 'none'; el.style.opacity = 0; layout(); void el.offsetWidth; el.style.transition = ''; layout(); }, 470);
  }
  // fix: fling must use pre-release velocity; wrap end to capture dx/v before nulling
  deck.removeEventListener('pointerup', end); deck.removeEventListener('pointercancel', end);
  function end2(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, v = drag.v, c = drag.c; drag = null;
    if (Math.abs(dx) > 90 || Math.abs(v) > 600) fling(c, dx >= 0 ? 1 : -1);
    else { c.el.classList.remove('drag'); layout(); if (Math.abs(dx) < 6) audio.sparkle(); }
  }
  deck.addEventListener('pointerup', end2);
  deck.addEventListener('pointercancel', end2);

  window.addEventListener('keydown', (e) => {
    if (!document.getElementById('s-gallery').classList.contains('active')) return;
    if (e.key === 'ArrowRight') fling(order[0], 1); if (e.key === 'ArrowLeft') fling(order[0], -1);
  });
  return { relayout: layout };
}
