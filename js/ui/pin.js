import * as audio from '../audio.js';

export function setupPin({ code, onOk, canOpen }) {
  const panel = document.querySelector('.pin-panel');
  const dots = [...document.querySelectorAll('#pinDots i')];
  const hint = document.getElementById('pinHint');
  const pad = document.getElementById('keypad');
  const defaultHint = hint.textContent;
  let val = '', busy = false;

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  keys.forEach((k) => {
    const b = document.createElement('button');
    b.className = 'key' + (k === '' ? ' empty' : '') + (k === '⌫' ? ' ghost' : '');
    b.textContent = k; b.dataset.k = k; b.type = 'button';
    if (k === '⌫') b.setAttribute('aria-label', 'Delete');
    pad.appendChild(b);
  });

  function render() {
    dots.forEach((d, i) => { d.classList.toggle('filled', i < val.length); d.dataset.d = val[i] || ''; });
  }
  function press(k) {
    if (busy) return;
    audio.init(window.__music); audio.resume();
    if (k === '⌫') { val = val.slice(0, -1); audio.tap(); render(); return; }
    if (!/^\d$/.test(k) || val.length >= code.length) return;
    val += k; audio.tap(); render();
    if (navigator.vibrate) navigator.vibrate(8);
    if (val.length === code.length) check();
  }
  function check() {
    busy = true;
    setTimeout(() => {
      if (val === code) {
        const msg = canOpen();
        if (msg) { fail(msg); return; }
        panel.classList.add('ok'); hint.textContent = 'Unlocked ✨';
        audio.unlock();
        setTimeout(() => onOk(), 450);
      } else fail();
    }, 220);
  }
  function fail(msg) {
    audio.wrong();
    hint.textContent = msg || 'Oops, that’s not it. Try again 💭';
    panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake');
    setTimeout(() => { val = ''; render(); panel.classList.remove('shake'); busy = false; hint.textContent = defaultHint; }, msg ? 2200 : 900);
  }

  pad.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.key'); if (!b || b.classList.contains('empty')) return;
    e.preventDefault(); b.classList.add('press'); press(b.dataset.k);
    setTimeout(() => b.classList.remove('press'), 120);
  });
  window.addEventListener('keydown', (e) => {
    if (!document.getElementById('s-pin').classList.contains('active')) return;
    if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫');
  });
  return { reset() { val = ''; busy = false; render(); panel.classList.remove('ok'); hint.textContent = defaultHint; } };
}
