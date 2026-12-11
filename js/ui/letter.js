import * as audio from '../audio.js';
import { CONFIG } from '../config.js';

export function setupLetter({ onDone }) {
  const env = document.getElementById('envelope');
  const wrap = document.querySelector('.env-wrap');
  const paperWrap = document.getElementById('paperWrap');
  const paper = document.getElementById('paper');
  const textEl = document.getElementById('paperText');
  const btn = document.getElementById('letterNext');
  let opened = false, skip = false, typing = false;

  function build() {
    textEl.innerHTML = '';
    const parts = [
      ['greet', CONFIG.letterGreeting], ...CONFIG.letter.map((t) => ['', t]), ['', CONFIG.letterClosing], ['sign', CONFIG.from],
    ];
    return parts.map(([cls, txt]) => {
      const p = document.createElement('p'); if (cls) p.className = cls; textEl.appendChild(p); return { p, txt };
    });
  }
  async function type(lines) {
    typing = true;
    for (const { p, txt } of lines) {
      p.classList.add('caret');
      for (let i = 0; i < txt.length; i++) {
        if (skip) { p.textContent = txt; break; }
        p.textContent = txt.slice(0, i + 1);
        paper.scrollTop = paper.scrollHeight;
        await new Promise((r) => setTimeout(r, /[.,!?]/.test(txt[i]) ? 120 : 24));
      }
      p.classList.remove('caret');
      if (!skip) await new Promise((r) => setTimeout(r, 260));
    }
    typing = false; skip = false;
    btn.classList.add('show');
    paper.scrollTop = 0;
  }
  function open() {
    if (opened) return; opened = true;
    audio.init(window.__music); audio.open();
    env.classList.add('open'); document.getElementById('envHint').style.opacity = 0;
    setTimeout(() => { wrap.classList.add('gone'); }, 1500);
    setTimeout(() => { paperWrap.classList.add('show'); paperWrap.style.pointerEvents = 'auto'; type(build()); }, 1800);
  }
  env.addEventListener('click', open);
  env.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') open(); });
  paper.addEventListener('pointerdown', () => { if (typing) skip = true; });
  btn.addEventListener('click', () => { audio.tap(); onDone(); });
  return {
    reset() { opened = false; env.classList.remove('open'); wrap.classList.remove('gone'); paperWrap.classList.remove('show'); paperWrap.style.pointerEvents = 'none'; btn.classList.remove('show'); document.getElementById('envHint').style.opacity = 1; textEl.innerHTML = ''; },
  };
}
