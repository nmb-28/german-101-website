/* =========================================================
   steps.js – die 6 interaktiven Back-Schritte
   ========================================================= */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (sel, el = document) => el.querySelector(sel);
  const rand = (a, b) => a + Math.random() * (b - a);
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /** Web-Animation mit Promise; bleibt im Endzustand stehen. */
  function anim(el, keyframes, { duration = 400, easing = 'cubic-bezier(.2,.8,.2,1)', delay = 0 } = {}) {
    if (!el) return Promise.resolve();
    const a = el.animate(keyframes, {
      duration: reduce ? 1 : duration,
      delay: reduce ? 0 : delay,
      easing,
      fill: 'forwards',
    });
    return a.finished.catch(() => {});
  }

  /** Fallende Teilchen (Mehl, Zucker). */
  function particles(layer, { from, to, count = 14, spread = 16, fill = '#FFFFFF', stroke = '#E9DDC4', square = false, dur = 620 }) {
    if (reduce || !layer) return Promise.resolve();
    const jobs = [];
    for (let i = 0; i < count; i++) {
      const el = document.createElementNS(NS, square ? 'rect' : 'circle');
      const s = rand(2, 4.2);
      if (square) {
        el.setAttribute('x', from[0] - s / 2); el.setAttribute('y', from[1] - s / 2);
        el.setAttribute('width', s); el.setAttribute('height', s);
      } else {
        el.setAttribute('cx', from[0]); el.setAttribute('cy', from[1]); el.setAttribute('r', s / 1.6);
      }
      el.setAttribute('fill', fill);
      el.setAttribute('stroke', stroke);
      el.setAttribute('stroke-width', '0.8');
      layer.appendChild(el);
      const dx = to[0] - from[0] + rand(-spread, spread);
      const dy = to[1] - from[1] + rand(-4, 6);
      const a = el.animate(
        [
          { transform: 'translate(0,0)', opacity: 1 },
          { transform: `translate(${dx * 0.6}px, ${dy * 0.5}px)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 },
        ],
        { duration: dur + rand(-80, 120), delay: i * 28, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'forwards' },
      );
      jobs.push(a.finished.then(() => el.remove()).catch(() => el.remove()));
    }
    return Promise.all(jobs);
  }

  /**
   * Allgemeiner Schritt: eine Liste von Aktionen. Jede Aktion kann per Knopf
   * (nächste mögliche Aktion) oder per Klick auf das passende Bild (data-tap) laufen.
   */
  function makeStep(n, actions, { doneText = 'Geschafft!', gate = null } = {}) {
    const sec = document.getElementById(`schritt-${n}`);
    const btn = $('.action-btn', sec);
    const dots = [...sec.querySelectorAll('.step-dots li')];
    const status = $('.step-status', sec);
    const taps = [...sec.querySelectorAll('[data-tap]')];
    const st = { busy: false, done: false, count: 0, gate };

    const needsMet = (a) => !a.needs || a.needs.every((k) => actions.filter((x) => x.key === k).every((x) => x.done));
    const nextFor = (key) => actions.find((a) => !a.done && needsMet(a) && (!key || a.key === key));
    const say = (t) => { status.textContent = t || ''; };

    function refresh() {
      if (st.done) return;
      if (st.gate) {
        btn.textContent = 'Dann';
        btn.setAttribute('aria-disabled', 'true');
        taps.forEach((t) => t.classList.remove('is-live'));
        return;
      }
      const a = nextFor();
      btn.textContent = a ? 'Dann' : '';
      btn.removeAttribute('aria-disabled');
      taps.forEach((t) => t.classList.toggle('is-live', !!nextFor(t.dataset.tap)));
    }

    async function run(key) {
      if (st.busy || st.done || st.gate) return;
      const a = nextFor(key);
      if (!a) return;
      st.busy = true;
      a.done = true;
      taps.forEach((t) => t.classList.remove('is-live'));
      btn.setAttribute('aria-disabled', 'true');
      await a.run();
      if (dots[st.count]) dots[st.count].classList.add('is-filled');
      st.count++;
      st.busy = false;
      if (actions.every((x) => x.done)) {
        st.done = true;
        btn.textContent = 'Geschafft!';
        btn.setAttribute('aria-disabled', 'true');
        say(doneText);
        window.Site.completeStep(n);
      } else {
        say(typeof a.after === 'function' ? a.after() : a.after);
        refresh();
      }
    }

    btn.addEventListener('click', () => { if (btn.getAttribute('aria-disabled') !== 'true') run(); });
    taps.forEach((t) => t.addEventListener('click', () => run(t.dataset.tap)));
    refresh();
    return {
      sec, btn, say, refresh, state: st,
      openGate() { st.gate = null; refresh(); },
    };
  }

  /* =========================================================
     SCHRITT 1 – Eier aufschlagen
     ========================================================= */
  async function crackEgg(id, dx, dy) {
    const g = $(`#egg-${id}`);
    const move = $('.egg-move', g);
    const top = $('.egg-top', g);
    const bot = $('.egg-bot', g);
    const yolk = $(`#yolk-${id}`);
    const tilt = dx > 0 ? 25 : -25;
    await anim(move, [
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: `translate(${dx}px, ${dy}px) rotate(${tilt}deg)` },
    ], { duration: 460, easing: 'cubic-bezier(.5,0,.75,0)' });
    anim(top, [
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(-16px,-20px) rotate(-50deg)', opacity: 0 },
    ], { duration: 520 });
    anim(bot, [
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: 'translate(16px,14px) rotate(40deg)', opacity: 0 },
    ], { duration: 520 });
    yolk.setAttribute('opacity', '1');
    await anim(yolk, [
      { opacity: 0, transform: 'translateY(-34px) scale(.6)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' },
    ], { duration: 520, delay: 120, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }
  makeStep(1, [
    { key: 'ei-a', label: 'Ei aufschlagen', after: 'Super! Jetzt das zweite Ei.', run: () => crackEgg('a', 34, 76) },
    { key: 'ei-b', label: 'Ei aufschlagen', after: 'Super! Jetzt das zweite Ei.', run: () => crackEgg('b', -30, 80) },
  ], { doneText: 'Geschafft! Beide Eier sind in der Schüssel.' });

  /* =========================================================
     SCHRITT 2 – Mehl und Zucker einrühren
     ========================================================= */
  const s2 = document.getElementById('schritt-2');
  const fx2 = $('.fx', s2);
  let mixLevel = 0;
  const s2actions = [];

  async function pour(tiltEl, tiltTo, particleOpts, pile) {
    await anim(tiltEl, [{ transform: 'none' }, { transform: tiltTo }], { duration: 420 });
    particles(fx2, particleOpts);
    await wait(250);
    pile.setAttribute('opacity', '1');
    anim(pile, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    await wait(350);
    await anim(tiltEl, [{ transform: tiltTo }, { transform: 'none' }], { duration: 340 });
  }
  async function stir(level) {
    const whisk = $('.whisk-anim', s2);
    const mix = $('#mix', s2);
    const swirl = $('#mix-swirl', s2);
    const from = mixLevel;
    mixLevel = level;
    anim(mix, [{ opacity: from }, { opacity: level }], { duration: 700 });
    anim(swirl, [{ opacity: from * 0.9 }, { opacity: level * 0.9 }], { duration: 700 });
    await anim(whisk, [
      { transform: 'rotate(0deg) translateX(0)' },
      { transform: 'rotate(12deg) translateX(-10px)' },
      { transform: 'rotate(-12deg) translateX(10px)' },
      { transform: 'rotate(10deg) translateX(-8px)' },
      { transform: 'rotate(-8deg) translateX(6px)' },
      { transform: 'rotate(0deg) translateX(0)' },
    ], { duration: 820, easing: 'ease-in-out' });
  }
  const s2left = () => s2actions.filter((a) => (a.key === 'mehl' || a.key === 'zucker') && !a.done).map((a) => a.key);
  s2actions.push(
    {
      key: 'mehl', label: 'Mehl dazugeben',
      after: () => (s2left().length ? 'Gut! Jetzt der Zucker.' : 'Prima! Und jetzt: rühren!'),
      run: () => pour($('#flour-bag .tilt'), 'translate(36px,22px) rotate(58deg)',
        { from: [160, 92], to: [164, 176], count: 18 }, $('#flour-mound')),
    },
    {
      key: 'zucker', label: 'Zucker dazugeben',
      after: () => (s2left().length ? 'Gut! Jetzt das Mehl.' : 'Prima! Und jetzt: rühren!'),
      run: () => pour($('#sugar-jar .tilt'), 'translate(-36px,22px) rotate(-65deg)',
        { from: [240, 92], to: [234, 180], count: 16, square: true, stroke: '#E6D7B8' }, $('#sugar-pile')),
    },
    { key: 'ruehren', needs: ['mehl', 'zucker'], label: 'Rühren', after: 'Weiter rühren …', run: () => stir(0.45) },
    { key: 'ruehren', needs: ['mehl', 'zucker'], label: 'Weiter rühren', after: 'Fast glatt – noch einmal!', run: () => stir(0.8) },
    { key: 'ruehren', needs: ['mehl', 'zucker'], label: 'Noch einmal rühren', run: () => stir(1) },
  );
  makeStep(2, s2actions, { doneText: 'Perfekt – ein glatter Teig!' });

  /* =========================================================
     SCHRITT 3 – Schokostückchen
     ========================================================= */
  const chipsLayer = document.getElementById('chips3');
  function dropChips(count) {
    const from = [214, 132];
    const jobs = [];
    for (let i = 0; i < count; i++) {
      let x; let y;
      do { x = rand(110, 290); y = rand(172, 202); }
      while (((x - 200) / 112) ** 2 + ((y - 187) / 19) ** 2 > 0.75);
      const outer = document.createElementNS(NS, 'g');
      outer.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
      const chip = document.createElementNS(NS, 'path');
      chip.setAttribute('d', 'M0,-5 q4,6 4,8 a4,3.2 0 0 1 -8,0 q0,-2 4,-8z');
      chip.setAttribute('fill', i % 3 ? '#4A2A12' : '#5E3618');
      outer.appendChild(chip);
      chipsLayer.appendChild(outer);
      jobs.push(anim(chip, [
        { transform: `translate(${from[0] - x}px, ${from[1] - y}px) rotate(${rand(-90, 90)}deg)`, opacity: 1 },
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      ], { duration: 520 + rand(-60, 80), delay: i * 45, easing: 'cubic-bezier(.5,0,.9,.6)' }));
    }
    return Promise.all(jobs);
  }
  async function shake() {
    const bag = $('#chip-bag .bag-anim');
    const tilted = 'translate(-40px,30px) rotate(-115deg)';
    await anim(bag, [{ transform: 'none' }, { transform: tilted }], { duration: 380 });
    const fall = dropChips(6);
    await anim(bag, [
      { transform: tilted },
      { transform: 'translate(-44px,34px) rotate(-108deg)' },
      { transform: 'translate(-36px,26px) rotate(-122deg)' },
      { transform: 'translate(-44px,34px) rotate(-108deg)' },
      { transform: tilted },
    ], { duration: 420, easing: 'ease-in-out' });
    await fall;
    await anim(bag, [{ transform: tilted }, { transform: 'none' }], { duration: 360 });
  }
  makeStep(3, [
    { key: 'schoko', label: 'Tüte schütteln', after: 'Lecker! Noch mehr?', run: shake },
    { key: 'schoko', label: 'Noch mehr Schoko!', after: 'Fast genug …', run: shake },
    { key: 'schoko', label: 'Ein letztes Mal schütteln', run: shake },
  ], { doneText: 'Mmm, Schokolade!' });

  /* =========================================================
     SCHRITT 4 – Teig in die Pfanne gießen (gedrückt halten)
     ========================================================= */
  (() => {
    const sec = document.getElementById('schritt-4');
    const btn = $('.action-btn', sec);
    const status = $('.step-status', sec);
    const dots = [...sec.querySelectorAll('.step-dots li')];
    const cake = $('#pour-cake');
    const stream = $('#pour-stream');
    const bowl = $('#pour-bowl');
    const SPEED = 0.42; // Anteil pro Sekunde
    let p = 0; let holding = false; let raf = 0; let last = 0; let heldFor = 0; let target = null; let finished = false;
    let shownQuarter = 0;

    bowl.classList.add('is-live');

    function render() {
      cake.style.transform = `scale(${Math.max(p, 0.001)})`;
      const q = Math.floor(p * 4 + 1e-6);
      dots.forEach((d, i) => d.classList.toggle('is-filled', i < q));
      if (q > shownQuarter && q < 4) {
        shownQuarter = q;
        status.textContent = ['', 'Langsam gießen …', 'Schon halb voll!', 'Fast rund!'][q];
      }
    }
    function startPour() {
      if (finished || holding) return;
      holding = true; heldFor = 0;
      stream.classList.add('is-on');
      bowl.classList.add('is-pouring');
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
    function stopPour() {
      if (!holding) return;
      holding = false; target = null;
      cancelAnimationFrame(raf);
      stream.classList.remove('is-on');
      bowl.classList.remove('is-pouring');
    }
    function tick(t) {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t; heldFor += dt;
      p = Math.min(1, p + dt * SPEED);
      render();
      if (p >= 1) return finish();
      if (target !== null && p >= target) { stopPour(); return; }
      if (holding) raf = requestAnimationFrame(tick);
    }
    function pulse() { // ein Viertel gießen (Klick / Tastatur)
      if (finished) return;
      const to = Math.min(1, (Math.floor(p * 4 + 1e-6) + 1) / 4);
      if (reduce) { p = to; render(); if (p >= 1) finish(); return; }
      startPour();
      target = to;
    }
    function finish() {
      stopPour();
      finished = true;
      p = 1; render();
      bowl.classList.remove('is-live');
      btn.textContent = 'Geschafft!';
      btn.setAttribute('aria-disabled', 'true');
      status.textContent = 'Schön rund!';
      window.Site.completeStep(4);
    }

    let pointerHold = false;
    const down = (e) => {
      if (finished || (e.button !== undefined && e.button !== 0)) return;
      pointerHold = true;
      startPour();
    };
    const up = () => { if (pointerHold) { pointerHold = false; stopPour(); } };
    [btn, bowl].forEach((el) => {
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    // Kurzer Klick oder Tastatur (Enter/Leertaste): ein Viertel gießen
    const click = (e) => {
      if (finished) return;
      if (e.detail === 0 || heldFor < 0.18) { heldFor = 1; pulse(); }
    };
    btn.addEventListener('click', click);
    bowl.addEventListener('click', click);
  })();

  /* =========================================================
     SCHRITT 5 – Wenden (erst warten, bis Bläschen kommen)
     ========================================================= */
  const s5 = makeStep(5, [
    {
      key: 'wenden', label: 'Jetzt wenden!',
      run: async () => {
        const cake = $('#flip-cake');
        const raw = $('#flip-cake .side-raw');
        const gold = $('#flip-cake .side-gold');
        const pan = $('#pan5');
        anim(pan, [{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], { duration: 260 });
        await anim(cake, [
          { transform: 'translateY(0) scaleY(1) rotate(0deg)' },
          { transform: 'translateY(-130px) scaleY(.06) rotate(-6deg)' },
        ], { duration: 380, easing: 'cubic-bezier(.2,.7,.4,1)' });
        raw.setAttribute('opacity', '0');
        gold.setAttribute('opacity', '1');
        await anim(cake, [
          { transform: 'translateY(-130px) scaleY(.06) rotate(-6deg)' },
          { transform: 'translateY(-6px) scaleY(1) rotate(0deg)', offset: 0.75 },
          { transform: 'translateY(0) scaleY(.92) rotate(0deg)', offset: 0.88 },
          { transform: 'translateY(0) scaleY(1) rotate(0deg)' },
        ], { duration: 520, easing: 'cubic-bezier(.5,0,.8,.6)' });
        anim(pan, [{ transform: 'translateY(0)' }, { transform: 'translateY(5px)' }, { transform: 'translateY(0)' }], { duration: 240 });
      },
    },
  ], { doneText: 'Goldbraun – wunderbar!', gate: 'Warte auf die Bläschen …' });

  (() => {
    const bubbles = [...document.querySelectorAll('#flip-cake .bubbles circle')];
    bubbles.forEach((b) => { b.style.transform = 'scale(0)'; });
    let started = false;
    async function startBubbles() {
      if (started) return;
      started = true;
      s5.say('Warte, warte …');
      const gap = 2600 / bubbles.length;
      bubbles.forEach((b, i) => anim(b, [{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 380, delay: i * gap, easing: 'ease-out' }));
      await wait(2700);
      s5.say('Bläschen! Jetzt schnell wenden!');
      s5.openGate();
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { io.disconnect(); startBubbles(); }
      }, { threshold: 0.55 });
      io.observe($('#schritt-5 .stage'));
    } else {
      startBubbles();
    }
  })();

  /* =========================================================
     SCHRITT 6 – Servieren: auf den Teller, dann Butter und Sirup
     ========================================================= */
  const s7left = [];
  makeStep(6, [
    {
      key: 'teller', label: 'Auf den Teller legen',
      after: 'Mmm! Jetzt Butter und Sirup.',
      run: async () => {
        const pan = $('#pan6');
        const cake = $('#move-cake');
        anim(pan, [
          { transform: 'rotate(0deg) translate(0,0)' },
          { transform: 'rotate(-9deg) translate(8px,-10px)', offset: 0.4 },
          { transform: 'rotate(0deg) translate(0,0)' },
        ], { duration: 820, easing: 'ease-in-out' });
        await anim(cake, [
          { transform: 'translate(0,0) rotate(0deg)' },
          { transform: 'translate(82px,-110px) rotate(-14deg)', offset: 0.5 },
          { transform: 'translate(164px,6px) rotate(0deg)', offset: 0.88 },
          { transform: 'translate(164px,2px) rotate(0deg)' },
        ], { duration: 860, easing: 'cubic-bezier(.35,.6,.4,1)' });
        await wait(250);
        // Szene wechseln: Pfanne weg, Teller mit Butter und Sirup
        const stage = $('#schritt-6 .stage-swap');
        const sa = $('#scene6a');
        const sb = $('#scene6b');
        anim(sa, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
        await anim(sb, [{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 450 });
        stage.classList.add('is-swapped');
        sa.setAttribute('aria-hidden', 'true');
        sb.removeAttribute('aria-hidden');
      },
    },
    {
      key: 'butter', needs: ['teller'], label: 'Butter drauflegen',
      after: () => (s7left.includes('sirup') ? 'Fast fertig!' : 'Mmm! Jetzt noch Sirup.'),
      run: async () => {
        s7left.push('butter');
        const b = $('#butter7 .butter-anim');
        const pool = $('#butter-pool');
        await anim(b, [
          { transform: 'translate(0,0) rotate(0deg)' },
          { transform: 'translate(70px,-70px) rotate(20deg)', offset: 0.5 },
          { transform: 'translate(136px,92px) rotate(0deg)' },
        ], { duration: 760, easing: 'cubic-bezier(.4,.2,.4,1)' });
        pool.setAttribute('opacity', '1');
        anim(pool, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.9, transform: 'scale(1)' }], { duration: 900 });
        await anim(b, [
          { transform: 'translate(136px,92px) scale(1,1)' },
          { transform: 'translate(136px,96px) scale(1.18,.62)' },
        ], { duration: 900, easing: 'ease-out' });
      },
    },
    {
      key: 'sirup', needs: ['teller'], label: 'Sirup drübergießen',
      after: () => (s7left.includes('butter') ? 'Fast fertig!' : 'Mmm! Jetzt noch die Butter.'),
      run: async () => {
        s7left.push('sirup');
        const bottle = $('#bottle7 .bottle-anim');
        const stream = $('#syrup-stream');
        const pool = $('#syrup7');
        const tilted = 'translate(-40px,20px) rotate(-100deg)';
        await anim(bottle, [{ transform: 'none' }, { transform: tilted }], { duration: 520 });
        stream.setAttribute('opacity', '1');
        await anim(stream, [{ strokeDashoffset: 140 }, { strokeDashoffset: 0 }], { duration: 380, easing: 'ease-in' });
        pool.setAttribute('opacity', '.95');
        await anim(pool, [{ opacity: 0, transform: 'scale(.2,.1)' }, { opacity: 0.95, transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
        await anim(stream, [{ opacity: 1, strokeDashoffset: 0 }, { opacity: 0, strokeDashoffset: -140 }], { duration: 320 });
        await anim(bottle, [{ transform: tilted }, { transform: 'none' }], { duration: 460 });
      },
    },
  ], { doneText: 'Fertig! Guten Appetit!' });
})();
