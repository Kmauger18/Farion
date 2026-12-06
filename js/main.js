/* ---------- Texte lettre par lettre ---------- */
document.querySelectorAll('.split').forEach(el => {
  const base = +el.dataset.delay || 0;
  const words = el.textContent.trim().split(/\s+/);
  el.textContent = '';
  let i = 0;
  words.forEach((w, wi) => {
    const word = document.createElement('span');
    word.className = 'word';
    [...w].forEach(ch => {
      const s = document.createElement('span');
      s.textContent = ch;
      s.style.animationDelay = (base + i++ * 55) + 'ms';
      word.appendChild(s);
    });
    el.appendChild(word);
    if (wi < words.length - 1) { el.appendChild(document.createTextNode(' ')); i++; }
  });
});

/* ---------- Neige, petits cœurs et gâteaux ---------- */
const flakes = document.getElementById('flakes');
for (let i = 0; i < 34; i++) {
  const f = document.createElement('span');
  const r = Math.random();
  let size;
  if (r < .12)      { f.textContent = '♥'; f.className = 'heart'; size = 10 + Math.random() * 6; }
  else if (r < .2)  { f.textContent = '🎂'; f.className = 'cake'; size = 14 + Math.random() * 5; }
  else              { f.textContent = Math.random() < .5 ? '❄' : '•'; size = 6 + Math.random() * 12; f.style.opacity = .5 + Math.random() * .5; }
  f.style.fontSize = size + 'px';
  f.style.left = Math.random() * 100 + '%';
  f.style.setProperty('--sway', (Math.random() * 60 - 30) + 'px');
  f.style.animationDuration = (11 + Math.random() * 12) + 's';
  f.style.animationDelay = (-Math.random() * 22) + 's';
  flakes.appendChild(f);
}

/* ---------- Guirlande ---------- */
const bulbs = document.getElementById('bulbs');
const bulbColors = ['#ff7a59', '#e8b65e', '#f4a7a0', '#fffaf3'];
const pts = [[20,22],[55,32],[90,20],[125,10],[160,10],[200,15],[235,10],[270,10],[300,15],[335,10],[370,10],[395,9]];
pts.forEach(([x, y], i) => {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', x); c.setAttribute('cy', y + 5); c.setAttribute('r', 3.2);
  c.setAttribute('fill', bulbColors[i % bulbColors.length]);
  c.setAttribute('class', 'bulb');
  c.style.animationDelay = (i * .3) + 's';
  c.style.filter = 'drop-shadow(0 0 4px ' + bulbColors[i % bulbColors.length] + ')';
  bulbs.appendChild(c);
});

/* ---------- Ticket à gratter ---------- */
const sc = document.getElementById('scratchCanvas');
const sctx = sc.getContext('2d');
let revealed = false;

function paintCover() {
  const r = sc.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  sc.width = r.width * dpr; sc.height = r.height * dpr;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = sctx.createLinearGradient(0, 0, r.width, r.height);
  g.addColorStop(0, '#e8b65e'); g.addColorStop(.5, '#f4a7a0'); g.addColorStop(1, '#ff7a59');
  sctx.globalCompositeOperation = 'source-over';
  sctx.fillStyle = g; sctx.fillRect(0, 0, r.width, r.height);
  // petites paillettes
  for (let i = 0; i < 140; i++) {
    sctx.fillStyle = `rgba(255,255,255,${Math.random() * .5})`;
    sctx.beginPath(); sctx.arc(Math.random() * r.width, Math.random() * r.height, Math.random() * 1.6, 0, 7); sctx.fill();
  }
  sctx.fillStyle = 'rgba(255,255,255,.95)';
  sctx.font = '600 22px Fraunces, Georgia, serif';
  sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
  sctx.fillText('✦  Gratte-moi  ✦', r.width / 2, r.height / 2);
}
paintCover();
document.fonts && document.fonts.ready.then(() => { if (!revealed) paintCover(); });

let drawing = false, last = null, moves = 0;
function pos(e) { const r = sc.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function scratchTo(p) {
  sctx.globalCompositeOperation = 'destination-out';
  sctx.lineWidth = 38; sctx.lineCap = 'round'; sctx.lineJoin = 'round';
  sctx.beginPath();
  sctx.moveTo((last || p).x, (last || p).y); sctx.lineTo(p.x, p.y); sctx.stroke();
  last = p;
  if (++moves % 8 === 0) checkCleared();
}
sc.addEventListener('pointerdown', e => { drawing = true; last = null; sc.setPointerCapture(e.pointerId); scratchTo(pos(e)); });
sc.addEventListener('pointermove', e => { if (drawing) scratchTo(pos(e)); });
['pointerup', 'pointercancel'].forEach(t => sc.addEventListener(t, () => { drawing = false; last = null; checkCleared(); }));

function checkCleared() {
  if (revealed) return;
  const { width, height } = sc;
  const data = sctx.getImageData(0, 0, width, height).data;
  let clear = 0, total = 0;
  for (let i = 3; i < data.length; i += 4 * 24) { total++; if (data[i] === 0) clear++; }
  if (clear / total > .45) reveal();
}

function reveal() {
  if (revealed) return;
  revealed = true;
  sc.classList.add('gone');
  if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
  burst();
  const prog = document.getElementById('programme');
  prog.classList.remove('locked');
  setTimeout(() => prog.scrollIntoView({ behavior: 'smooth' }), 1400);
  observeAll();
}
document.getElementById('skip').addEventListener('click', reveal);

/* ---------- Apparitions au défilement ---------- */
function observeAll() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: .35 });
  document.querySelectorAll('.stop, .note, .final').forEach(el => io.observe(el));

  const tl = document.getElementById('timeline');
  const onScroll = () => {
    const r = tl.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height));
    tl.style.setProperty('--progress', p.toFixed(3));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}

/* ---------- Confettis ---------- */
const cv = document.getElementById('confetti');
const cx = cv.getContext('2d');
function sizeConfetti() { const d = devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', sizeConfetti); sizeConfetti();

function burst() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#ff7a59', '#e8b65e', '#f4a7a0', '#fffaf3', '#ffd99a'];
  const origin = document.getElementById('scratch').getBoundingClientRect();
  const ox = origin.left + origin.width / 2, oy = origin.top + origin.height / 2;
  const parts = Array.from({ length: 160 }, () => {
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 9;
    return {
      x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5,
      w: 5 + Math.random() * 6, h: 3 + Math.random() * 5,
      r: Math.random() * 6, vr: (Math.random() - .5) * .35,
      c: colors[(Math.random() * colors.length) | 0],
      round: Math.random() < .3
    };
  });
  let f = 0;
  (function tick() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts.forEach(p => {
      p.vy += .22; p.vx *= .985; p.vy *= .985;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      if (p.round) { cx.beginPath(); cx.arc(0, 0, p.h / 1.4, 0, 7); cx.fill(); }
      else cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
      cx.restore();
    });
    if (++f < 200) requestAnimationFrame(tick); else cx.clearRect(0, 0, innerWidth, innerHeight);
  })();
}
