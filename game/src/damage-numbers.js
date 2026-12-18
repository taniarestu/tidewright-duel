// damage-numbers.js — floating combat text and the win confetti.
// Pure DOM/canvas flourishes; the engine never depends on them.

/** Spawn a big floating number over an element (or the screen centre). */
export function floatNumber(text, { anchor = null, kind = 'damage', layer } = {}) {
  const el = document.createElement('div');
  el.className = 'float-number float-' + kind;
  el.textContent = text;
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    el.style.left = rect.left + rect.width / 2 + 'px';
    el.style.top = rect.top + rect.height / 2 + 'px';
  } else {
    el.style.left = '50%';
    el.style.top = '42%';
  }
  (layer || document.body).appendChild(el);
  requestAnimationFrame(() => el.classList.add('float-rise'));
  setTimeout(() => el.remove(), 1700);
  return el;
}

/** Small screen shake on the table element. */
export function shakeTable(el, strong = false) {
  if (!el) return;
  el.classList.remove('shake', 'shake-strong');
  void el.offsetWidth; // restart the animation
  el.classList.add(strong ? 'shake-strong' : 'shake');
  setTimeout(() => el.classList.remove('shake', 'shake-strong'), 550);
}

/** Lantern-coloured confetti burst on a full-screen canvas. */
export function confettiBurst(canvas, seedColors) {
  const colors = seedColors || ['#12c2b8', '#ff7a1a', '#a06bff', '#ffc61a', '#fff3d6'];
  const ctx = canvas.getContext('2d');
  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  const pieces = Array.from({ length: 170 }, (_, i) => ({
    x: Math.random() * canvas.width,
    y: -30 - Math.random() * canvas.height * 0.45,
    w: 6 + Math.random() * 8,
    h: 9 + Math.random() * 12,
    vy: 2.1 + Math.random() * 3.4,
    vx: -1.4 + Math.random() * 2.8,
    rot: Math.random() * Math.PI,
    vr: -0.14 + Math.random() * 0.28,
    color: colors[i % colors.length],
    sway: Math.random() * Math.PI * 2,
  }));
  const start = performance.now();
  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(elapsed / 380 + p.sway) * 1.1;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 5200);
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (elapsed < 5400) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  requestAnimationFrame(frame);
}
