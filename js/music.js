/* ============================================================
   Petite musique joyeuse, générée en direct (aucun fichier audio).
   Tempo enjoué, glockenspiel, basse qui rebondit, petite batterie
   et grelots pour la touche de Noël.
   Elle démarre au premier toucher sur la page
   (les navigateurs interdisent le son avant une interaction).
   ============================================================ */
(() => {
  const BPM = 116;
  const STEP = 60 / BPM / 2;              // une croche
  const BAR_STEPS = 8;                    // mesure à 4 temps
  const SWING = 0.12;                     // léger balancement
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  // Accords : Do – La m – Fa – Sol (x2), basse = fondamentale
  const CHORDS = [
    [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62],
    [60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 65]
  ];
  // Mélodie : [croche, note, durée en croches]
  const MELODY = [
    [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 76, 1], [5, 79, 1], [6, 84, 2]],
    [[0, 81, 2], [2, 79, 1], [3, 76, 1], [4, 72, 2], [6, 76, 2]],
    [[0, 77, 1], [1, 81, 1], [2, 84, 2], [4, 81, 1], [5, 77, 1], [6, 81, 2]],
    [[0, 79, 3], [3, 77, 1], [4, 74, 2], [6, 71, 2]],
    [[0, 72, 1], [1, 76, 1], [2, 79, 2], [4, 76, 1], [5, 79, 1], [6, 84, 2]],
    [[0, 84, 2], [2, 83, 1], [3, 81, 1], [4, 79, 2], [6, 76, 2]],
    [[0, 77, 1], [1, 77, 1], [2, 81, 1], [3, 84, 1], [4, 86, 2], [6, 84, 2]],
    [[0, 83, 2], [2, 79, 2], [4, 74, 1], [5, 77, 1], [6, 83, 2]]
  ];

  let ctx = null, master = null, wet = null, noiseBuf = null;
  let playing = false, wanted = true, timer = null, nextBar = 0, bar = 0, loop = 0;

  function impulse(seconds) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    }
    return buf;
  }

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(1.6);
    wet = ctx.createGain();
    wet.gain.value = 0.22;
    wet.connect(verb).connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function route(node, dry = 1, send = true) {
    const g = ctx.createGain(); g.gain.value = dry;
    node.connect(g).connect(master);
    if (send) node.connect(wet);
  }

  // temps réel d'une croche, avec swing sur les contretemps
  const at = (t0, step) => t0 + step * STEP + (step % 2 ? SWING * STEP : 0);

  // Glockenspiel : son pur brillant + harmoniques métalliques
  function glock(note, t, steps, vol = 0.2) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + steps * STEP + 0.6);
    [[1, 1], [2.76, 0.18], [5.4, 0.07]].forEach(([m, a]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz(note) * m;
      const g = ctx.createGain(); g.gain.value = a; o.connect(g).connect(env);
      o.start(t); o.stop(t + steps * STEP + 0.7);
    });
    route(env);
  }

  // Accord « piqué » façon ukulélé / piano sur les contretemps
  function stab(notes, t, vol = 0.045) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    lp.connect(env);
    notes.forEach((n, i) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(n);
      o.connect(lp); o.start(t + i * 0.008); o.stop(t + 0.3);
    });
    route(env, 1);
  }

  // Basse ronde
  function bass(note, t, steps, vol = 0.22) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + steps * STEP * 0.95);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = hz(note);
    o.connect(lp).connect(env); o.start(t); o.stop(t + steps * STEP);
    route(env, 1, false);
  }

  function kick(t, vol = 0.5) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(vol, t);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(env); o.start(t); o.stop(t + 0.25);
    route(env, 1, false);
  }

  function noise(t, dur, type, freq, vol, q = 1) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(env);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
    return env;
  }
  const clap = (t) => route(noise(t, 0.16, 'bandpass', 1700, 0.18, 0.8), 1, true);
  // Grelots : bruit très aigu, court, en rafale
  function jingle(t, vol) {
    route(noise(t, 0.09, 'highpass', 7500, vol), 1, true);
    route(noise(t + 0.018, 0.07, 'highpass', 9000, vol * 0.6), 1, true);
  }

  function scheduleBar(i, t0) {
    const chord = CHORDS[i];
    const root = chord[0] - 24;
    const intro = loop === 0 && i < 2;            // entrée en douceur

    // basse : fondamentale / quinte avec petite relance
    bass(root, at(t0, 0), 2);
    bass(root + 7, at(t0, 3), 1, 0.16);
    bass(root + 12, at(t0, 4), 2);
    bass(root + 7, at(t0, 6), 1, 0.16);
    bass(root + 4, at(t0, 7), 1, 0.14);

    // accords sur les contretemps
    [1, 3, 5, 7].forEach(s => stab(chord, at(t0, s)));

    if (!intro) {
      kick(at(t0, 0)); kick(at(t0, 4), 0.42);
      if (i % 2 === 1) kick(at(t0, 5), 0.25);
      clap(at(t0, 2)); clap(at(t0, 6));
    }
    // grelots sur toutes les croches, accentués sur les contretemps
    for (let s = 0; s < BAR_STEPS; s++) jingle(at(t0, s), s % 2 ? 0.05 : 0.022);

    // mélodie (au 2e passage, une octave plus haut une mesure sur deux)
    const up = (loop % 2 === 1 && i % 2 === 0) ? 12 : 0;
    MELODY[i].forEach(([s, n, d]) => glock(n + up, at(t0, s), d, up ? 0.14 : 0.19));
  }

  function tick() {
    while (nextBar < ctx.currentTime + 0.4) {
      scheduleBar(bar, nextBar);
      nextBar += STEP * BAR_STEPS;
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
    master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 1.5);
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
