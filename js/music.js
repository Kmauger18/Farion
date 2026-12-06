/* ============================================================
   Petite musique de boîte à musique, générée en direct
   (aucun fichier audio). Valse douce avec clochettes.
   Elle démarre au premier toucher sur la page
   (les navigateurs interdisent le son avant une interaction).
   ============================================================ */
(() => {
  const BPM = 78;
  const BEAT = 60 / BPM;
  const BAR = BEAT * 3;                     // valse à 3 temps
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  // Accords (une mesure chacun) : Do – La m – Fa – Sol, deux fois
  const CHORDS = [
    [48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59],
    [48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 55]
  ];
  // Mélodie : [temps dans la mesure, note, durée en temps]
  const MELODY = [
    [[0, 76, 1], [1, 79, 1], [2, 84, 1]],
    [[0, 81, 2], [2, 76, 1]],
    [[0, 77, 1], [1, 81, 1], [2, 84, 1]],
    [[0, 83, 2.5]],
    [[0, 76, 1], [1, 79, 1], [2, 84, 1]],
    [[0, 86, 1.5], [1.5, 84, 0.5], [2, 81, 1]],
    [[0, 79, 1], [1, 77, 1], [2, 76, 1]],
    [[0, 74, 1], [1, 79, 2]]
  ];

  let ctx = null, master = null, wet = null;
  let playing = false, wanted = true, timer = null, nextBar = 0, bar = 0, loop = 0;

  function impulse(seconds) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(2.8);
    wet = ctx.createGain();
    wet.gain.value = 0.35;
    wet.connect(verb).connect(master);
  }

  function route(node, dry = 1) {
    const g = ctx.createGain(); g.gain.value = dry;
    node.connect(g).connect(master);
    node.connect(wet);
  }

  // Note de boîte à musique : son pur + petite harmonique « métallique »
  function box(note, t, dur, vol = 0.22) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur * BEAT + 1.4);
    [[1, 1], [3.01, 0.12], [5.98, 0.05]].forEach(([mult, amp]) => {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.value = hz(note) * mult;
      const a = ctx.createGain(); a.gain.value = amp;
      o.connect(a).connect(env);
      o.start(t); o.stop(t + dur * BEAT + 1.6);
    });
    route(env);
  }

  // Nappe douce pour les accords
  function pad(notes, t, len) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.05, t + 0.35);
    env.gain.linearRampToValueAtTime(0.0001, t + len + 0.6);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    lp.connect(env);
    notes.forEach(n => {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.value = hz(n); o.detune.value = (Math.random() - 0.5) * 8;
      o.connect(lp); o.start(t); o.stop(t + len + 0.7);
    });
    route(env, 0.8);
  }

  // Clochette légère (petite touche de Noël)
  function bell(note, t, vol = 0.05) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    [[1, 1], [2.76, 0.35], [5.4, 0.15]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(note) * m;
      const g = ctx.createGain(); g.gain.value = a; o.connect(g).connect(env);
      o.start(t); o.stop(t + 2.3);
    });
    route(env, 0.5);
  }

  function scheduleBar(i, t) {
    const chord = CHORDS[i];
    pad(chord, t, BAR);
    // petit arpège d'accompagnement : basse au 1er temps, puis l'accord
    box(chord[0], t, 1, 0.10);
    box(chord[1] + 12, t + BEAT, 0.8, 0.06);
    box(chord[2] + 12, t + BEAT * 2, 0.8, 0.06);
    // mélodie (une octave plus haut au deuxième passage pour varier)
    const up = loop % 2 === 1 ? 12 : 0;
    MELODY[i].forEach(([at, n, d]) => box(n + up, t + at * BEAT, d, up ? 0.15 : 0.2));
    // clochettes de temps en temps
    if (i % 2 === 0) bell(chord[2] + 36, t + BEAT * 1.5);
    if (i === 7) { bell(91, t + BEAT * 2.5, 0.04); bell(96, t + BEAT * 2.75, 0.035); }
  }

  function tick() {
    while (nextBar < ctx.currentTime + 0.4) {
      scheduleBar(bar, nextBar);
      nextBar += BAR;
      bar = (bar + 1) % CHORDS.length;
      if (bar === 0) loop++;
    }
  }

  function start() {
    if (playing) return;
    if (!ctx) setup();
    ctx.resume();
    playing = true;
    nextBar = ctx.currentTime + 0.1;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 2.5);
    tick();
    timer = setInterval(tick, 60);
    render();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    setTimeout(() => { if (!playing) ctx.suspend(); }, 2500);
    render();
  }

  // ---------- Bouton son ----------
  const btn = document.getElementById('musicBtn');
  function render() {
    if (!btn) return;
    btn.classList.toggle('on', playing);
    btn.setAttribute('aria-label', playing ? 'Couper la musique' : 'Mettre la musique');
  }
  if (btn) {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      wanted = !playing;
      wanted ? start() : stop();
    });
  }

  // Démarre au premier toucher n'importe où (si on ne l'a pas coupée)
  const first = e => {
    if (btn && btn.contains(e.target)) return;   // le bouton gère lui-même
    if (wanted && !playing) start();
    ['pointerdown', 'touchend', 'keydown'].forEach(t => document.removeEventListener(t, first, true));
  };
  ['pointerdown', 'touchend', 'keydown'].forEach(t => document.addEventListener(t, first, true));

  // Pause quand on quitte l'onglet, reprise au retour
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (playing) ctx.resume();
  });
})();
