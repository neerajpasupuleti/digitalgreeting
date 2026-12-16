/* =====================================================================
   Cinematic birthday invitation intro.
   - Builds the floral garden, petals, balloons, butterflies and confetti.
   - Drives the three-scene timeline.
   - Provides optional music (never autoplays before a tap).
   - Handles skip / enter and hands off to the existing stage-welcome flow.
   ===================================================================== */
(function () {
  'use strict';

  const intro = document.getElementById('cinematic-intro');
  if (!intro) return;

  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';

  const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const mqFine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
  const reduceMotion = !!(mqReduce && mqReduce.matches);
  const finePointer = !!(mqFine && mqFine.matches);
  const small = window.innerWidth < 720;
  const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
  const deviceMemory = navigator.deviceMemory || 8;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  // Lite mode trims continuous canvas work, particle counts and heavy filters
  // on phones / low-power devices while keeping the same story and look.
  const lite = reduceMotion || coarse || small || deviceMemory <= 4 || saveData;

  const timers = [];
  let phase = 0;
  let finished = false;
  let audioFadeRaf = null;
  let parallaxRaf = null;
  let canvasCtl = null;
  let confettiLayer = null;
  let musicOn = false;

  const musicBtn = document.getElementById('cin-music');
  const audio = document.getElementById('cin-audio');
  const enterBtn = document.getElementById('cin-enter');

  function later(fn, ms) {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  }
  function clearTimers() {
    while (timers.length) window.clearTimeout(timers.pop());
  }

  /* ---------------------------- Garden ---------------------------- */
  function addDecor(parent, symbolId, x, y, scale, rotation, color, delay) {
    const holder = document.createElementNS(NS, 'g');
    holder.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');

    const bloom = document.createElementNS(NS, 'g');
    bloom.setAttribute('class', 'cin-bloom');
    bloom.style.animationDelay = Math.max(0, delay).toFixed(2) + 's';

    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', '#' + symbolId);
    use.setAttributeNS(XLINK, 'xlink:href', '#' + symbolId);
    use.setAttribute('transform', 'rotate(' + rotation.toFixed(1) + ') scale(' + scale.toFixed(2) + ')');
    use.style.color = color;

    bloom.appendChild(use);
    holder.appendChild(bloom);
    parent.appendChild(holder);
  }

  function buildGarden() {
    const arch = document.getElementById('cin-arch-path');
    const archDecor = document.getElementById('cin-arch-decor');
    const groundDecor = document.getElementById('cin-ground-decor');
    if (!archDecor || !groundDecor) return;

    const blossoms = ['#ffe1ea', '#ffc7d8', '#ffb3c8', '#ffe9f0', '#f7a9c2', '#f3d98b'];
    const roses = ['#e8799f', '#f28cb0', '#d95f8c', '#efa0bd'];
    const leaves = ['#5d7c55', '#496646', '#6b8a61'];

    let total = 0;
    if (arch) {
      try { total = arch.getTotalLength() || 0; } catch (e) { total = 0; }
    }

    const count = lite ? 18 : 46;
    for (let i = 0; i < count; i++) {
      const t = 0.015 + (i / (count - 1)) * 0.97;
      let p;
      if (arch && total) {
        p = arch.getPointAtLength(t * total);
      } else {
        p = { x: 500, y: 710 - Math.sin(t * Math.PI) * 500 };
      }
      const side = i % 2 === 0 ? -1 : 1;
      const x = p.x + (Math.random() * 18 + 4) * side;
      const y = p.y + (Math.random() - 0.5) * 20;
      const isRose = i % 4 === 0;
      const scale = (isRose ? 0.85 : 0.7) + Math.random() * 0.55;
      addDecor(
        archDecor,
        isRose ? 'cin-rose' : 'cin-blossom',
        x, y, scale, Math.random() * 360,
        isRose ? roses[i % roses.length] : blossoms[i % blossoms.length],
        0.2 + t * 1.6
      );
      if (i % 2 === 0) {
        addDecor(
          archDecor, 'cin-leaf',
          p.x - side * 26, p.y + (Math.random() * 24 - 12),
          0.6 + Math.random() * 0.6,
          (Math.random() * 80 - 40) + (side > 0 ? 120 : 240),
          leaves[i % leaves.length],
          0.15 + t * 1.5
        );
      }
    }

    const groundCount = lite ? 12 : 38;
    for (let i = 0; i < groundCount; i++) {
      const gx = (i / (groundCount - 1)) * 1000 + (Math.random() * 30 - 15);
      const gy = 692 + Math.random() * 66;
      const isRose = i % 5 === 0;
      addDecor(
        groundDecor,
        isRose ? 'cin-rose' : 'cin-blossom',
        gx, gy,
        0.55 + Math.random() * 0.85,
        Math.random() * 360,
        isRose ? roses[i % roses.length] : blossoms[i % blossoms.length],
        2 + Math.random() * 2.2
      );
      if (i % 3 === 0) {
        addDecor(
          groundDecor, 'cin-leaf',
          gx + (Math.random() * 40 - 20), gy + 10,
          0.7 + Math.random() * 0.6,
          Math.random() * 360,
          leaves[i % leaves.length],
          1.9 + Math.random() * 2
        );
      }
    }
  }

  /* ----------------------------- Petals ---------------------------- */
  function buildPetals() {
    // Disabled: petals caused mobile glitches; keep plain pink background.
    return;
  }

  /* --------------------------- Balloons ---------------------------- */
  /* Returns how long (ms) until the last balloon has risen off the screen,
     so the timeline can wait for the balloons before revealing the card. */
  function spawnBalloons() {
    const field = document.getElementById('cin-balloon-field');
    if (!field || reduceMotion) return 0;
    const colors = ['#ffb3c6', '#ffd6e3', '#f7c6d9', '#f3d98b', '#ffe3b3', '#d9b8ff', '#ffc2a8'];
    const count = lite ? 8 : 14;
    let maxEnd = 0;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('div');
      b.className = 'cin-balloon';
      const w = 38 + Math.random() * 26;
      const dur = (lite ? 2.9 : 3.4) + Math.random() * 0.6;
      const delay = (i / count) * 0.5 + Math.random() * 0.25;
      b.style.width = w.toFixed(1) + 'px';
      b.style.height = (w * 1.24).toFixed(1) + 'px';
      b.style.left = (Math.random() * 94 + 2).toFixed(2) + '%';
      b.style.background = 'radial-gradient(circle at 32% 26%, rgba(255,255,255,0.6), ' + colors[i % colors.length] + ' 46%, ' + colors[i % colors.length] + ' 100%)';
      b.style.setProperty('--dur', dur.toFixed(2) + 's');
      b.style.setProperty('--drift', (Math.random() * 130 - 65).toFixed(0) + 'px');
      b.style.setProperty('--rot', (Math.random() * 26 - 13).toFixed(0) + 'deg');
      b.style.animationDelay = delay.toFixed(2) + 's';
      field.appendChild(b);
      maxEnd = Math.max(maxEnd, (delay + dur) * 1000);
    }
    return maxEnd;
  }

  /* -------------------------- Butterflies -------------------------- */
  function spawnButterflies() {
    const field = document.getElementById('cin-butterfly-field');
    if (!field || reduceMotion) return;
    const count = lite ? 3 : 6;
    for (let i = 0; i < count; i++) {
      const b = document.createElement('div');
      b.className = 'cin-butterfly';
      b.style.left = (8 + Math.random() * 78).toFixed(1) + '%';
      b.style.top = (16 + Math.random() * 48).toFixed(1) + '%';
      b.style.setProperty('--dur', (9 + Math.random() * 7).toFixed(2) + 's');
      b.style.animationDelay = (-Math.random() * 8).toFixed(2) + 's';
      b.innerHTML = '<span class="cin-wing left"></span><span class="cin-wing right"></span><span class="cin-bfly-body"></span>';
      field.appendChild(b);
    }
  }

  /* --------------------------- Confetti ---------------------------- */
  function getConfettiLayer() {
    if (!confettiLayer) {
      confettiLayer = document.createElement('div');
      confettiLayer.className = 'cin-confetti-layer';
      confettiLayer.setAttribute('aria-hidden', 'true');
      intro.appendChild(confettiLayer);
    }
    return confettiLayer;
  }

  function spawnConfetti(n) {
    if (reduceMotion) return;
    const layer = getConfettiLayer();
    if (!layer) return;
    const colors = ['#ffb3c6', '#ffd6e3', '#f3d98b', '#ffe9c9', '#ffffff', '#ff9fbe'];
    for (let i = 0; i < n; i++) {
      const piece = document.createElement('span');
      piece.className = 'cin-confetti-piece';
      const size = 5 + Math.random() * 5;
      piece.style.width = size.toFixed(1) + 'px';
      piece.style.height = (size * 1.4).toFixed(1) + 'px';
      piece.style.left = (Math.random() * 100).toFixed(2) + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--drift', (Math.random() * 160 - 80).toFixed(0) + 'px');
      piece.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
      piece.style.setProperty('--dur', (2.6 + Math.random() * 2.4).toFixed(2) + 's');
      piece.style.setProperty('--delay', (Math.random() * 0.8).toFixed(2) + 's');
      piece.addEventListener('animationend', function () {
        if (piece.parentNode) piece.parentNode.removeChild(piece);
      }, { once: true });
      layer.appendChild(piece);
    }
  }

  /* --------------------------- Petal burst ------------------------- */
  function spawnBurst() {
    // Disabled: petal burst removed for smooth mobile performance.
    return;
  }

  /* ----------------------------- Canvas ---------------------------- */
  function initCanvas() {
    const canvas = document.getElementById('cin-canvas');
    if (!canvas || !canvas.getContext) {
      return { start: function () {}, destroy: function () {} };
    }
    return { start: function () {}, destroy: function () {} };
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : (coarse ? 1.5 : 2));
    let w = 1;
    let h = 1;
    let parts = [];
    let raf = null;
    let resizeRaf = null;
    let stopped = false;

    const tones = ['255,240,245', '255,214,227', '243,217,139', '255,255,255', '255,190,215', '255,231,201'];

    function paint(t) {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        const alpha = p.a * (0.55 + 0.45 * Math.sin(t * 0.0016 + p.tw));
        if (alpha <= 0.02) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.tone + ',' + alpha.toFixed(3) + ')';
        ctx.fill();
      }
    }

    function frame(t) {
      if (stopped) return;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y += p.vy;
        p.x += p.vx + Math.sin(t * 0.0004 + p.tw) * 0.08;
        if (p.y < -6) { p.y = h + 6; p.x = Math.random() * w; }
        if (p.x < -6) p.x = w + 6;
        else if (p.x > w + 6) p.x = -6;
      }
      paint(t);
      raf = window.requestAnimationFrame(frame);
    }

    function resize() {
      const vv = window.visualViewport;
      w = Math.max(1, Math.floor(vv ? vv.width : window.innerWidth));
      h = Math.max(1, Math.floor(vv ? vv.height : window.innerHeight));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = reduceMotion ? 24 : Math.min(lite ? 32 : 108, Math.round((w * h) / 15000));
      parts = [];
      for (let i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * (lite ? 1.2 : 1.8) + 0.35,
          a: Math.random() * 0.6 + 0.2,
          tw: Math.random() * Math.PI * 2,
          vx: (Math.random() - 0.5) * 0.12,
          vy: -(Math.random() * 0.18 + 0.03),
          tone: tones[i % tones.length]
        });
      }
      // On lite devices the field is painted once (static twinkles) instead
      // of repainting the whole screen every frame. Big CPU/GPU saving.
      if (reduceMotion || lite) paint(800);
    }

    function onResize() {
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(resize);
    }

    function start() {
      stopped = false;
      resize();
      if (!reduceMotion && !lite) raf = window.requestAnimationFrame(frame);
    }
    function destroy() {
      stopped = true;
      if (raf) window.cancelAnimationFrame(raf);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      raf = null;
      resizeRaf = null;
      window.removeEventListener('resize', onResize);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', onResize);
    }

    window.addEventListener('resize', onResize, { passive: true });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize, { passive: true });

    return { start: start, destroy: destroy };
  }

  /* --------------------------- Parallax ---------------------------- */
  const parallax = { tx: 0, ty: 0, x: 0, y: 0, active: false };
  const parallaxBack = intro.querySelector('.cin-parallax-back');
  const parallaxMid = intro.querySelector('.cin-parallax-mid');

  function tickParallax() {
    parallax.x += (parallax.tx - parallax.x) * 0.12;
    parallax.y += (parallax.ty - parallax.y) * 0.12;
    if (parallaxBack) {
      parallaxBack.style.transform = 'translate3d(' + (-parallax.x * 0.45).toFixed(2) + 'px,' + (-parallax.y * 0.45).toFixed(2) + 'px,0)';
    }
    if (parallaxMid) {
      parallaxMid.style.transform = 'translate3d(' + (-parallax.x * 1.05).toFixed(2) + 'px,' + (-parallax.y * 1.05).toFixed(2) + 'px,0)';
    }
    if (Math.abs(parallax.tx - parallax.x) > 0.1 || Math.abs(parallax.ty - parallax.y) > 0.1) {
      parallaxRaf = window.requestAnimationFrame(tickParallax);
    } else {
      parallax.active = false;
      parallaxRaf = null;
    }
  }

  function onPointerMove(e) {
    if (finished || phase === 0) return;
    parallax.tx = (e.clientX / window.innerWidth - 0.5) * 16;
    parallax.ty = (e.clientY / window.innerHeight - 0.5) * 10;
    if (!parallax.active) {
      parallax.active = true;
      parallaxRaf = window.requestAnimationFrame(tickParallax);
    }
  }

  /* ----------------------------- Music ----------------------------- */
  function fadeAudio(target, ms, done) {
    if (!audio) return;
    if (audioFadeRaf) window.cancelAnimationFrame(audioFadeRaf);
    const from = audio.volume;
    let start = null;
    function step(ts) {
      if (start === null) start = ts;
      const k = Math.min(1, (ts - start) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k < 1) {
        audioFadeRaf = window.requestAnimationFrame(step);
      } else {
        audioFadeRaf = null;
        if (done) done();
      }
    }
    audioFadeRaf = window.requestAnimationFrame(step);
  }

  function setMusic(on) {
    if (!audio) return;
    musicOn = on;
    if (musicBtn) musicBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      try { audio.currentTime = 0; } catch (e) {}
      audio.volume = 0;
      const promise = audio.play();
      if (promise && promise.catch) {
        promise.catch(function () {
          musicOn = false;
          if (musicBtn) musicBtn.setAttribute('aria-pressed', 'false');
        });
      }
      fadeAudio(0.24, 1200);
    } else {
      fadeAudio(0, 600, function () {
        if (!musicOn && audio) {
          try { audio.pause(); } catch (e) {}
        }
      });
    }
  }

  function stopMusic() {
    if (!audio) return;
    musicOn = false;
    if (musicBtn) musicBtn.setAttribute('aria-pressed', 'false');
    fadeAudio(0, 500, function () {
      if (audio) {
        try { audio.pause(); } catch (e) {}
      }
    });
  }

  if (musicBtn) {
    musicBtn.addEventListener('click', function () {
      setMusic(!musicOn);
    });
  }

  /* ---------------------------- Timeline --------------------------- */
  function setPhase(n, quick) {
    if (finished) return;
    if (n < phase) return;
    phase = n;
    intro.classList.remove('cin-phase-1', 'cin-phase-2', 'cin-phase-3');
    intro.classList.add('cin-phase-' + n);
    if (quick) intro.classList.add('cin-quick');

    if (n === 2) {
      const balloonEnd = spawnBalloons();
      spawnButterflies();
      /* Balloons/animals show on plain pink bg, then curtains+card follow. */
      const revealDelay = quick ? 0 : Math.min(2200, Math.max(1600, Math.round((balloonEnd || 2000) * 0.35)));
      later(function () {
        if (!finished && phase < 3) setPhase(3);
      }, revealDelay);
    }

    if (n === 3) {
      later(function () {
        if (!finished && typeof window.confetti === 'function') {
          try {
            window.confetti({
              particleCount: lite ? 20 : 34,
              spread: 78,
              startVelocity: 26,
              gravity: 0.9,
              ticks: 160,
              scalar: 0.9,
              origin: { x: 0.5, y: 0.55 },
              colors: ['#ffb3c6', '#ffd6e3', '#f3d98b', '#ffffff']
            });
          } catch (e) {}
        }
      }, 1000);
    }
  }

  function skip() {
    if (finished || phase >= 3) return;
    clearTimers();
    intro.classList.add('cin-skipped');
    setPhase(3, true);
  }

  /* ------------------------------ Enter ---------------------------- */
  function fallbackEnter() {
    const w = document.getElementById('stage-welcome');
    if (w) w.classList.remove('active');
    const s = document.getElementById('stage-0');
    if (s) s.classList.add('active');
  }

  function enterExperience() {
    if (finished) return;
    finished = true;
    clearTimers();
    intro.classList.add('cin-exit');
    spawnBurst(reduceMotion ? 0 : (lite ? 14 : 64));
    stopMusic();

    if (!reduceMotion && typeof window.confetti === 'function') {
      try {
        window.confetti({
          particleCount: lite ? 18 : 60,
          spread: 100,
          startVelocity: 42,
          gravity: 0.9,
          ticks: 200,
          origin: { x: 0.5, y: 0.55 },
          colors: ['#ff9fbe', '#ffd6e3', '#f3d98b', '#ffffff', '#d4af37']
        });
      } catch (e) {}
    }

    later(function () {
      cleanup();
      intro.classList.add('cin-done');
      intro.setAttribute('aria-hidden', 'true');
      intro.style.display = 'none';

      if (typeof window.__goWelcome === 'function') {
        try { window.__goWelcome(); } catch (e) { fallbackEnter(); }
      } else {
        fallbackEnter();
      }

      window.setTimeout(function () {
        if (intro.parentNode) intro.parentNode.removeChild(intro);
      }, 160);
    }, reduceMotion ? 220 : 1680);
  }

  function cleanup() {
    clearTimers();
    if (audioFadeRaf) {
      window.cancelAnimationFrame(audioFadeRaf);
      audioFadeRaf = null;
    }
    if (parallaxRaf) {
      window.cancelAnimationFrame(parallaxRaf);
      parallaxRaf = null;
    }
    if (canvasCtl) canvasCtl.destroy();
    if (audio) {
      try { audio.pause(); } catch (e) {}
    }
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('pointermove', onPointerMove);
  }

  /* ----------------------------- Keyboard -------------------------- */
  function onKey(e) {
    if (finished) return;
    if (e.key === 'Escape') {
      skip();
      return;
    }
    if (e.key === 'Enter' && phase === 3) {
      const active = document.activeElement;
      const onButton = active && (active.tagName === 'BUTTON' || active.tagName === 'A');
      if (!onButton) {
        e.preventDefault();
        enterExperience();
      }
    }
  }

  /* ------------------------------- Init ---------------------------- */
  window.__cinEnter = enterExperience;
  window.__cinSkip = skip;

  function startCinematic() {
    if (intro.dataset.started) return;
    intro.dataset.started = '1';
    // Garden/canvas disabled for plain pink mobile-friendly background.
    buildPetals();
    canvasCtl = initCanvas();

    document.addEventListener('keydown', onKey);
    if (finePointer && !reduceMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    if (reduceMotion) {
      setPhase(2, true);
      setPhase(3, true);
    } else {
      // After ribbon cut: show balloons + animals on pink bg, then curtains, then card.
      window.requestAnimationFrame(function () { setPhase(2); });
    }
  }

  window.__startCinematicIntro = startCinematic;
  window.dispatchEvent(new Event('cinematic:ready'));

  // Wait for ribbon gate if present; otherwise start immediately.
  var gate = document.getElementById('ribbon-gate');
  if (!gate || window.__rgCutDone) startCinematic();

  if (enterBtn) {
    /* The inline handler calls window.__cinEnter; this simply keeps focus
       behavior predictable if the button is activated by keyboard. */
    enterBtn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        enterExperience();
      }
    });
  }
})();
