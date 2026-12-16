(() => {
  const gate = document.getElementById('ribbon-gate');
  if (!gate) return;
  const scissor = document.getElementById('rg-scissor');
  const wrap = document.getElementById('rg-thread-wrap');
  if (!scissor || !wrap) return;

  let dragging = false;
  let done = false;
  let startX = 0;
  let baseLeft = 0;
  let maxTravel = 1;
  let started = false;

  function layout() {
    const w = wrap.getBoundingClientRect().width;
    baseLeft = Math.max(8, w * 0.06);
    maxTravel = Math.max(120, w * 0.72);
    if (!dragging && !done) scissor.style.left = baseLeft + 'px';
  }

  function popBurst(x, y) {
    const colors = ['#ff5a6a', '#ff9a3c', '#ffd166', '#ff7eb3', '#fff'];
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('span');
      p.className = 'rg-pop';
      const a = (Math.PI * 2 * i) / 18;
      const d = 20 + Math.random() * 36;
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.setProperty('--px', Math.cos(a) * d + 'px');
      p.style.setProperty('--py', Math.sin(a) * d + 'px');
      p.style.background = colors[i % colors.length];
      gate.appendChild(p);
      p.addEventListener('animationend', () => p.remove(), { once: true });
    }
  }

  function completeCut() {
    if (done) return;
    done = true;
    gate.classList.add('rg-cut');
    const r = scissor.getBoundingClientRect();
    const gr = gate.getBoundingClientRect();
    popBurst(r.left - gr.left + 72, r.top - gr.top + 45);
    scissor.style.left = (baseLeft + maxTravel) + 'px';
    window.__rgCutDone = true;
    setTimeout(() => {
      gate.classList.add('rg-hide');
      if (typeof window.__startCinematicIntro === 'function') {
        window.__startCinematicIntro();
      } else {
        window.addEventListener('cinematic:ready', function onReady() {
          window.removeEventListener('cinematic:ready', onReady);
          if (typeof window.__startCinematicIntro === 'function') window.__startCinematicIntro();
        });
      }
      setTimeout(() => gate.remove(), 600);
    }, 450);
  }

  function onMove(clientX) {
    if (!dragging || done) return;
    const dx = Math.min(Math.max(0, clientX - startX), maxTravel);
    scissor.style.left = (baseLeft + dx) + 'px';
    scissor.style.setProperty('--sx', (baseLeft + dx) + 'px');
    if (dx >= maxTravel * 0.82) completeCut();
  }

  function endDrag(e) {
    if (!dragging || done) return;
    dragging = false;
    scissor.classList.remove('dragging');
    scissor.style.left = baseLeft + 'px';
    if (e && scissor.releasePointerCapture) {
      try { scissor.releasePointerCapture(e.pointerId); } catch (_) {}
    }
  }

  function bind() {
    if (started) return;
    started = true;
    scissor.addEventListener('pointerdown', (e) => {
      if (done) return;
      dragging = true;
      startX = e.clientX;
      scissor.classList.add('dragging');
      if (scissor.setPointerCapture) scissor.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    scissor.addEventListener('pointermove', (e) => onMove(e.clientX));
    scissor.addEventListener('pointerup', endDrag);
    scissor.addEventListener('pointercancel', endDrag);
    scissor.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); completeCut(); }
    });
    gate.addEventListener('dblclick', () => completeCut());
    window.addEventListener('resize', layout, { passive: true });
    layout();
  }

  window.__startRibbonGate = function () {
    gate.style.display = '';
    bind();
    layout();
  };

  // If the headphone gate was already dismissed before this script loaded, start now.
  if (!document.getElementById('headphone-gate')) {
    window.__startRibbonGate();
  }
})();