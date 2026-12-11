import { CONFIG } from './config.js';
import { hasGL, canvas, onFrame } from './stage.js';
import * as audio from './audio.js';
import { setAmbient } from './fx.js';
import { heartScene } from './scenes/heart.js';
import { balloonScene } from './scenes/balloons.js';
import { bouquetScene } from './scenes/bouquet.js';
import { giftScene } from './scenes/gift.js';
import { setupPin } from './ui/pin.js';
import { setupGallery, loadPhotos } from './ui/gallery.js';
import { setupLetter } from './ui/letter.js';

const $ = (id) => document.getElementById(id);
const scenes = { pin: heartScene, balloons: balloonScene, bouquet: bouquetScene, gift: giftScene };
let current = null, active3D = null;
window.__music = CONFIG.music;

/* ---------- text from config ---------- */
document.title = `For ${CONFIG.name} 💖`;
$('pinTitle').textContent = CONFIG.pinTitle;
$('pinHint').textContent = CONFIG.pinHint;
$('bouquetTitle').textContent = CONFIG.bouquetTitle + ' 🌹';
$('bouquetCaption').textContent = CONFIG.bouquetCaption;
$('galleryTitle').textContent = CONFIG.photosTitle;
$('letterTitle').textContent = CONFIG.letterTitle;
$('giftTitle').textContent = CONFIG.giftTitle;
$('giftHint').textContent = CONFIG.giftHint;
$('finalName').textContent = CONFIG.name;
$('finalAge').textContent = `${CONFIG.age} · ${CONFIG.birthdayText}`;
$('finalLine').textContent = CONFIG.finalLine;
document.querySelector('.final-top').textContent = CONFIG.finalTitle;

/* ---------- navigation ---------- */
function go(name) {
  const prev = current;
  if (prev) { $('s-' + prev).classList.remove('active'); }
  active3D && active3D.exit && setTimeout((s) => s.exit(), 500, active3D);
  current = name;
  active3D = hasGL ? scenes[name] || null : null;
  setTimeout(() => {
    $('s-' + name).classList.add('active');
    enter[name] && enter[name]();
  }, prev ? 450 : 0);
}
let micAsked = null;
function askMic() { if (!micAsked) micAsked = audio.startMic(); }
const show = (id, delay = 0) => setTimeout(() => $(id).classList.add('show'), delay);

const enter = {
  pin() { active3D && active3D.enter(); },

  balloons() {
    const msgEl = $('balloonMsg'), cnt = $('balloonCount'), words = CONFIG.balloonMessages;
    msgEl.innerHTML = ''; cnt.textContent = '0 / 4'; $('balloonNext').classList.remove('show');
    const done = (i, total) => {
      audio.pop();
      cnt.textContent = `${total} / 4`;
      const s = document.createElement('span'); s.textContent = words[(total - 1) % words.length]; msgEl.appendChild(s);
      if (total === 4) { audio.chime(); show('balloonNext', 900); }
    };
    if (!hasGL) { words.forEach((w, i) => setTimeout(() => done(i, i + 1), i * 300)); return; }
    balloonScene.enter(done);
  },

  bouquet() {
    $('bouquetNext').classList.remove('show');
    if (!hasGL) { $('bouquetCaption').textContent = '🌹🌹🌹🌹🌹'; show('bouquetNext', 800); return; }
    audio.sparkle();
    bouquetScene.enter(() => { audio.chime(88); show('bouquetNext'); });
    show('bouquetNext', 8000);   // safety net for slow phones
  },

  gallery() {
    $('galleryNext').classList.remove('show');
    audio.sparkle();
    setTimeout(() => $('galleryNext').classList.add('show'), 9000);   // safety: always allow moving on
  },

  letter() { audio.chime(79); },

  gift() {
    $('final').classList.remove('show'); $('replayBtn').classList.remove('show'); $('blowBtn').classList.remove('show');
    $('micMeter').classList.remove('on'); $('giftTap').classList.remove('on');
    $('giftHint').style.display = ''; $('giftTitle').style.display = '';
    $('giftHint').textContent = CONFIG.giftHint; $('giftTitle').textContent = CONFIG.giftTitle;
    if (!hasGL) { $('giftHint').textContent = ''; showFinal(); return; }
    audio.stopMic(); micAsked = null;
    $('giftTap').classList.add('on');
    const fill = $('micFill');
    giftScene.on({
      opening() {
        $('giftTap').classList.remove('on');
        audio.init(CONFIG.music); audio.boom(); audio.sparkle(); audio.vibrate([40, 30, 80]); $('giftHint').textContent = '';
        askMic();   // asks for microphone permission (needs this tap, so it is done here)
      },
      cake() {
        $('giftTitle').textContent = '🎂'; $('giftHint').textContent = CONFIG.wishText; audio.duck(true);
        const dur = audio.birthday(); setTimeout(() => audio.duck(false), (dur + 1) * 1000);
        giftScene.armMic(dur + 0.3);
        (micAsked || Promise.resolve(false)).then((ok) => {
          if (giftScene.state !== 'cake') return;
          if (ok) $('micMeter').classList.add('on');
          else { $('giftHint').textContent = CONFIG.wishTextNoMic; show('blowBtn'); }
        });
        setTimeout(() => { if (giftScene.state === 'cake') show('blowBtn'); }, 14000);   // always a way forward
      },
      level(v) { fill.style.transform = `scaleX(${v.toFixed(2)})`; },
      blowing() { audio.blow(); audio.stopMic(); audio.vibrate([30, 30, 60]); $('giftHint').textContent = ''; $('giftTitle').textContent = ''; $('blowBtn').classList.remove('show'); $('micMeter').classList.remove('on'); },
      blown() { audio.boom(); audio.chime(91); audio.vibrate([60, 40, 120]); showFinal(); },
    });
    giftScene.enter();
  },
};

function showFinal() {
  $('final').classList.add('show');
  show('replayBtn', 3000);
}

/* ---------- stage pointer routing (3D scenes) ---------- */
const route = (type) => (e) => { if (active3D && active3D[type]) active3D[type](e); };
canvas.addEventListener('pointerdown', (e) => { audio.init(CONFIG.music); audio.resume(); route('down')(e); });
canvas.addEventListener('pointermove', route('move'));
canvas.addEventListener('pointerup', route('up'));
canvas.addEventListener('pointercancel', route('up'));

onFrame((dt, t) => { if (active3D) active3D.update(dt, t); });

/* ---------- screens ---------- */
const lockMsg = () => {
  if (!CONFIG.unlockDate) return null;
  const d = new Date(CONFIG.unlockDate + 'T00:00:00');
  return Date.now() < d.getTime() ? CONFIG.lockedMessage.replace(/\n/g, ' ') : null;
};

setupPin({
  code: CONFIG.passcode,
  canOpen: lockMsg,
  onOk() {
    $('s-pin').classList.add('leaving');
    heartScene.unlock && hasGL && heartScene.unlock();
    setTimeout(() => { go('balloons'); setTimeout(() => $('s-pin').classList.remove('leaving'), 1200); }, hasGL ? 1100 : 300);
  },
});

$('balloonNext').addEventListener('click', () => { audio.tap(); go('bouquet'); });
$('bouquetNext').addEventListener('click', () => { audio.tap(); go('gallery'); });
$('galleryNext').addEventListener('click', () => { audio.tap(); go('letter'); });
const letter = setupLetter({ onDone: () => go('gift') });
$('giftTap').addEventListener('click', () => giftScene.open());
$('blowBtn').addEventListener('click', () => { audio.tap(); giftScene.blow(); });
$('replayBtn').addEventListener('click', () => { audio.tap(); location.reload(); });

const sb = $('soundBtn');
sb.addEventListener('click', () => { audio.init(CONFIG.music); const m = !audio.isMuted(); audio.setMuted(m); sb.classList.toggle('muted', m); });

/* ---------- boot ---------- */
(async () => {
  const photos = await loadPhotos(CONFIG);
  setupGallery(photos, { onSeenAll: () => show('galleryNext', 500) });
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}
  document.body.classList.remove('loading');
  current = 'pin';
  active3D = hasGL ? heartScene : null;
  enter.pin();

  // dev shortcut for testing: index.html?dev&stage=bouquet
  const q = new URLSearchParams(location.search);
  if (q.has('dev') && q.get('stage')) {
    $('s-pin').classList.remove('active');
    active3D && active3D.exit();
    current = null; active3D = null;
    go(q.get('stage'));
  }
})();
