/* =====================================================================
   Premium experience enhancements (visual only).
   Adds ambient magic, per-screen decoration, a finale cake, and
   touch-friendly book navigation without altering the existing story,
   content, order, or app.js logic.
   ===================================================================== */
(function () {
  'use strict';

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const small = window.innerWidth < 720;

  const BUNNY = `
    <svg viewBox="0 0 220 220" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="xpBunFur" cx="42%" cy="28%" r="82%">
          <stop offset="0" stop-color="#fffafc"/>
          <stop offset="58%" stop-color="#ffe7ef"/>
          <stop offset="100%" stop-color="#f3c4d5"/>
        </radialGradient>
        <linearGradient id="xpBunEar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffc9db"/>
          <stop offset="100%" stop-color="#ff9ebe"/>
        </linearGradient>
        <linearGradient id="xpEnvelope" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fffdf8"/>
          <stop offset="100%" stop-color="#f8e7cd"/>
        </linearGradient>
      </defs>
      <ellipse cx="110" cy="208" rx="58" ry="9" fill="rgba(88,42,64,.18)"/>
      <g>
        <ellipse cx="82" cy="46" rx="14" ry="42" fill="url(#xpBunFur)" transform="rotate(-12 82 46)"/>
        <ellipse cx="82" cy="50" rx="7" ry="30" fill="url(#xpBunEar)" transform="rotate(-12 82 50)"/>
        <ellipse cx="138" cy="44" rx="14" ry="44" fill="url(#xpBunFur)" transform="rotate(12 138 44)"/>
        <ellipse cx="138" cy="48" rx="7" ry="31" fill="url(#xpBunEar)" transform="rotate(12 138 48)"/>
      </g>
      <ellipse cx="110" cy="158" rx="48" ry="46" fill="url(#xpBunFur)"/>
      <ellipse cx="110" cy="166" rx="30" ry="32" fill="rgba(255,255,255,.55)"/>
      <ellipse cx="60" cy="150" rx="12" ry="24" fill="url(#xpBunFur)" transform="rotate(18 60 150)"/>
      <circle cx="110" cy="92" r="46" fill="url(#xpBunFur)"/>
      <ellipse cx="84" cy="105" rx="9" ry="6" fill="rgba(255,150,180,.45)"/>
      <ellipse cx="136" cy="105" rx="9" ry="6" fill="rgba(255,150,180,.45)"/>
      <ellipse cx="94" cy="90" rx="5" ry="6.5" fill="#3a1728"/>
      <circle cx="95.5" cy="88" r="1.8" fill="#fff"/>
      <ellipse cx="126" cy="90" rx="5" ry="6.5" fill="#3a1728"/>
      <circle cx="127.5" cy="88" r="1.8" fill="#fff"/>
      <path d="M110 99l-5-4h10z" fill="#ff8fb1"/>
      <path d="M110 101q-6 8-12 3M110 101q6 8 12 3" fill="none" stroke="#c96b8a" stroke-width="2" stroke-linecap="round"/>
      <g transform="translate(110 164) rotate(-5)">
        <rect x="-44" y="-26" width="88" height="56" rx="7" fill="url(#xpEnvelope)" stroke="#d6b36a" stroke-width="1.6"/>
        <path d="M-44-20L0 8L44-20" fill="none" stroke="#d6b36a" stroke-width="1.4" opacity=".8"/>
        <circle cx="0" cy="4" r="7" fill="#f3dfa8" stroke="#c99b48" stroke-width="1"/>
        <path d="M0 0c-2-3-6-2-6 1 0 2 3 3 6 5 3-2 6-3 6-5 0-3-4-4-6-1z" fill="#c96b8a"/>
      </g>
      <circle cx="68" cy="170" r="12" fill="#fff4f8" stroke="rgba(214,179,106,.6)" stroke-width="1"/>
      <circle cx="152" cy="170" r="12" fill="#fff4f8" stroke="rgba(214,179,106,.6)" stroke-width="1"/>
      <g transform="rotate(-22 158 142)">
        <ellipse cx="158" cy="142" rx="12" ry="24" fill="url(#xpBunFur)"/>
        <circle cx="166" cy="122" r="10" fill="#ffeaf1"/>
      </g>
      <g transform="translate(56 52) scale(.8)" fill="#ffd6e3">
        <circle cx="0" cy="-8" r="5.5"/><circle cx="7.6" cy="-2.5" r="5.5"/>
        <circle cx="4.7" cy="6.5" r="5.5"/><circle cx="-4.7" cy="6.5" r="5.5"/>
        <circle cx="-7.6" cy="-2.5" r="5.5"/><circle r="3.4" fill="#f3d98b"/>
      </g>
    </svg>`;

  const TEDDY = `
    <svg viewBox="0 0 180 200" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="xpTedFur" cx="40%" cy="28%" r="82%">
          <stop offset="0" stop-color="#edc39a"/>
          <stop offset="60%" stop-color="#d29a69"/>
          <stop offset="100%" stop-color="#a96f43"/>
        </radialGradient>
        <radialGradient id="xpTedMuzzle" cx="45%" cy="35%" r="75%">
          <stop offset="0" stop-color="#fff4e3"/>
          <stop offset="100%" stop-color="#f1d3ac"/>
        </radialGradient>
        <linearGradient id="xpTedBow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffe9b3"/>
          <stop offset="50%" stop-color="#e2bd63"/>
          <stop offset="100%" stop-color="#b8893b"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="188" rx="48" ry="8" fill="rgba(88,42,64,.18)"/>
      <circle cx="46" cy="52" r="22" fill="url(#xpTedFur)"/>
      <circle cx="46" cy="52" r="12" fill="#e9c49a"/>
      <circle cx="134" cy="52" r="22" fill="url(#xpTedFur)"/>
      <circle cx="134" cy="52" r="12" fill="#e9c49a"/>
      <ellipse cx="90" cy="142" rx="46" ry="44" fill="url(#xpTedFur)"/>
      <ellipse cx="90" cy="150" rx="28" ry="30" fill="rgba(255,238,214,.7)"/>
      <ellipse cx="128" cy="184" rx="18" ry="10" fill="#b97b4b"/>
      <ellipse cx="52" cy="184" rx="18" ry="10" fill="#b97b4b"/>
      <g transform="rotate(-24 126 128)">
        <ellipse cx="126" cy="128" rx="12" ry="24" fill="url(#xpTedFur)"/>
        <circle cx="136" cy="108" r="10" fill="#c98f5d"/>
      </g>
      <ellipse cx="52" cy="136" rx="12" ry="23" fill="url(#xpTedFur)" transform="rotate(20 52 136)"/>
      <circle cx="90" cy="82" r="44" fill="url(#xpTedFur)"/>
      <ellipse cx="90" cy="94" rx="24" ry="19" fill="url(#xpTedMuzzle)"/>
      <ellipse cx="64" cy="96" rx="9" ry="6" fill="rgba(255,150,140,.4)"/>
      <ellipse cx="116" cy="96" rx="9" ry="6" fill="rgba(255,150,140,.4)"/>
      <ellipse cx="74" cy="78" rx="5" ry="6" fill="#3a2020"/>
      <circle cx="75.5" cy="76" r="1.7" fill="#fff"/>
      <ellipse cx="106" cy="78" rx="5" ry="6" fill="#3a2020"/>
      <circle cx="107.5" cy="76" r="1.7" fill="#fff"/>
      <ellipse cx="90" cy="90" rx="6" ry="4.6" fill="#4a2a20"/>
      <path d="M90 95v5M90 100q-6 6-11 1M90 100q6 6 11 1" fill="none" stroke="#6b4436" stroke-width="2" stroke-linecap="round"/>
      <g transform="translate(90 118)">
        <path d="M-1 0L-17-8L-17 8Z" fill="url(#xpTedBow)"/>
        <path d="M1 0L17-8L17 8Z" fill="url(#xpTedBow)"/>
        <circle r="4.6" fill="#f3d98b"/>
      </g>
    </svg>`;

  const CHICK = `
    <svg viewBox="0 0 160 180" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="xpChickBody" cx="40%" cy="28%" r="82%">
          <stop offset="0" stop-color="#fff8d8"/>
          <stop offset="60%" stop-color="#ffe08a"/>
          <stop offset="100%" stop-color="#f2c052"/>
        </radialGradient>
        <linearGradient id="xpChickWing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffedb3"/>
          <stop offset="100%" stop-color="#eebc45"/>
        </linearGradient>
        <linearGradient id="xpHat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f7c6d9"/>
          <stop offset="100%" stop-color="#d95f8c"/>
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="168" rx="42" ry="8" fill="rgba(88,42,64,.18)"/>
      <ellipse cx="80" cy="112" rx="48" ry="50" fill="url(#xpChickBody)"/>
      <ellipse cx="80" cy="126" rx="30" ry="31" fill="rgba(255,255,255,.4)"/>
      <ellipse cx="132" cy="106" rx="13" ry="24" fill="url(#xpChickWing)" transform="rotate(-22 132 106)"/>
      <ellipse cx="30" cy="108" rx="13" ry="24" fill="url(#xpChickWing)" transform="rotate(22 30 108)"/>
      <circle cx="80" cy="72" r="41" fill="url(#xpChickBody)"/>
      <path d="M58 34L80 2L102 34Z" fill="url(#xpHat)"/>
      <path d="M58 34Q80 42 102 34" fill="none" stroke="#f3dfa8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="80" cy="3" r="5" fill="#f3dfa8"/>
      <ellipse cx="63" cy="82" rx="8" ry="5" fill="rgba(255,140,120,.45)"/>
      <ellipse cx="97" cy="82" rx="8" ry="5" fill="rgba(255,140,120,.45)"/>
      <ellipse cx="68" cy="68" rx="4.6" ry="5.8" fill="#3a1728"/>
      <circle cx="69.5" cy="66" r="1.6" fill="#fff"/>
      <ellipse cx="92" cy="68" rx="4.6" ry="5.8" fill="#3a1728"/>
      <circle cx="93.5" cy="66" r="1.6" fill="#fff"/>
      <path d="M80 76l-7 6h14z" fill="#ff9f43"/>
      <path d="M73 88q7 7 14 0" fill="none" stroke="#d97a2a" stroke-width="2" stroke-linecap="round"/>
      <path d="M64 158l-4 9h9l-2-9zM94 158l-4 9h9l-2-9z" fill="#ff9f43"/>
    </svg>`;

  const CAKE = `
    <svg viewBox="0 0 200 190" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="xpCakeT1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffd9e4"/>
          <stop offset="100%" stop-color="#e58fb2"/>
        </linearGradient>
        <linearGradient id="xpCakeT2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff3dc"/>
          <stop offset="100%" stop-color="#ecc889"/>
        </linearGradient>
        <linearGradient id="xpCakeT3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff8ef"/>
          <stop offset="100%" stop-color="#f3dfa8"/>
        </linearGradient>
        <radialGradient id="xpFlameGrad" cx="50%" cy="70%" r="60%">
          <stop offset="0" stop-color="#fff8d0"/>
          <stop offset="45%" stop-color="#ffd86b"/>
          <stop offset="100%" stop-color="#ff9f43"/>
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="174" rx="80" ry="12" fill="rgba(0,0,0,.28)"/>
      <ellipse cx="100" cy="168" rx="76" ry="12" fill="#f0dca8"/>
      <ellipse cx="100" cy="165" rx="70" ry="9" fill="#fff4cf"/>
      <rect x="38" y="120" width="124" height="42" rx="13" fill="url(#xpCakeT1)"/>
      <path d="M41 126q0 10 12 10t12-10 12 10 12-10 12 10 12-10 12 10 12-10v-8H41z" fill="#fff8ef" opacity=".9"/>
      <rect x="55" y="88" width="90" height="36" rx="11" fill="url(#xpCakeT2)"/>
      <path d="M58 94q0 9 11 9t11-9 11 9 11-9 11 9 11-9v-7H58z" fill="#fffdf6" opacity=".9"/>
      <rect x="72" y="58" width="56" height="32" rx="10" fill="url(#xpCakeT3)"/>
      <path d="M75 63q0 8 9 8t9-8 9 8 9-8v-7H75z" fill="#fffdf6" opacity=".95"/>
      <rect x="84" y="34" width="7" height="26" rx="3.5" fill="#f7c6d9"/>
      <rect x="96.5" y="28" width="7" height="32" rx="3.5" fill="#fff3c4"/>
      <rect x="109" y="34" width="7" height="26" rx="3.5" fill="#f7c6d9"/>
      <path class="xp-flame f1" d="M87.5 33c-4-5-2-10 0-13 3 4 5 8 0 13z" fill="url(#xpFlameGrad)"/>
      <path class="xp-flame f2" d="M100 27c-4-5-2-11 0-14 3 4 5 9 0 14z" fill="url(#xpFlameGrad)"/>
      <path class="xp-flame f3" d="M112.5 33c-4-5-2-10 0-13 3 4 5 8 0 13z" fill="url(#xpFlameGrad)"/>
      <g fill="#ffd6e3">
        <circle cx="52" cy="150" r="4"/><circle cx="58" cy="155" r="4"/><circle cx="46" cy="155" r="4"/><circle cx="52" cy="160" r="4"/>
        <circle cx="148" cy="146" r="4"/><circle cx="154" cy="151" r="4"/><circle cx="142" cy="151" r="4"/><circle cx="148" cy="156" r="4"/>
      </g>
      <circle cx="52" cy="155" r="2" fill="#f3d98b"/>
      <circle cx="148" cy="151" r="2" fill="#f3d98b"/>
      <g fill="#f3d98b" opacity=".9">
        <circle cx="76" cy="140" r="1.6"/><circle cx="100" cy="150" r="1.6"/><circle cx="124" cy="138" r="1.6"/>
        <circle cx="86" cy="108" r="1.5"/><circle cx="114" cy="106" r="1.5"/>
      </g>
    </svg>`;

  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function injectAmbient() {
    if (document.getElementById('xp-ambient')) return;
    const layer = document.createElement('div');
    layer.id = 'xp-ambient';
    layer.setAttribute('aria-hidden', 'true');

    const petalCount = reduceMotion ? 0 : (small ? 8 : 14);
    const gradients = [
      'linear-gradient(155deg,#fff3f8,#ffb3c9 62%,#ef7ea4)',
      'linear-gradient(155deg,#fffaf4,#ffd6e3 60%,#f4a6c1)',
      'linear-gradient(155deg,#fff9ea,#ffe1a6 55%,#f3c96e)',
      'linear-gradient(155deg,#fdf2ff,#f0c8ea 60%,#d9a3d0)'
    ];
    for (let i = 0; i < petalCount; i++) {
      const p = document.createElement('span');
      p.className = 'xp-petal';
      const size = 8 + Math.random() * 12;
      p.style.width = size.toFixed(1) + 'px';
      p.style.height = (size * 1.24).toFixed(1) + 'px';
      p.style.left = (Math.random() * 100).toFixed(2) + '%';
      p.style.background = gradients[i % gradients.length];
      p.style.setProperty('--drift', (Math.random() * 180 - 90).toFixed(0) + 'px');
      p.style.setProperty('--rot', (Math.random() * 560 - 280).toFixed(0) + 'deg');
      p.style.setProperty('--dur', (13 + Math.random() * 12).toFixed(2) + 's');
      p.style.setProperty('--delay', (-Math.random() * 20).toFixed(2) + 's');
      layer.appendChild(p);
    }

    const sparkCount = reduceMotion ? 0 : (small ? 7 : 12);
    for (let i = 0; i < sparkCount; i++) {
      const s = document.createElement('span');
      s.className = 'xp-spark';
      const size = 2 + Math.random() * 3;
      s.style.width = size.toFixed(1) + 'px';
      s.style.height = size.toFixed(1) + 'px';
      s.style.left = (3 + Math.random() * 94).toFixed(2) + '%';
      s.style.top = (5 + Math.random() * 88).toFixed(2) + '%';
      s.style.setProperty('--dur', (2.6 + Math.random() * 3.4).toFixed(2) + 's');
      s.style.setProperty('--delay', (Math.random() * 4).toFixed(2) + 's');
      layer.appendChild(s);
    }

    document.body.appendChild(layer);
  }

  function injectFrames() {
    document.querySelectorAll('.stage').forEach(function (stage) {
      if (stage.querySelector(':scope > .xp-frame')) return;
      const frame = document.createElement('div');
      frame.className = 'xp-frame';
      frame.setAttribute('aria-hidden', 'true');
      ['tl', 'tr', 'bl', 'br'].forEach(function (pos) {
        const corner = document.createElement('span');
        corner.className = 'xp-corner ' + pos;
        frame.appendChild(corner);
      });
      stage.insertBefore(frame, stage.firstChild);
    });
  }

  function injectLockHero() {
    const inner = document.querySelector('#stage-0 .stage-inner');
    if (!inner || inner.querySelector('.xp-lock-hero')) return;
    const hero = document.createElement('div');
    hero.className = 'xp-lock-hero';
    hero.setAttribute('aria-hidden', 'true');
    hero.innerHTML = BUNNY +
      '<span class="xp-lock-spark s1"></span>' +
      '<span class="xp-lock-spark s2"></span>' +
      '<span class="xp-lock-spark s3"></span>';
    inner.insertBefore(hero, inner.firstChild);
  }

  function injectGiftPals() {
    const stage = document.getElementById('stage-5');
    if (!stage || stage.querySelector('.xp-gift-pals')) return;
    const pals = document.createElement('div');
    pals.className = 'xp-gift-pals';
    pals.setAttribute('aria-hidden', 'true');
    pals.innerHTML = '<div class="xp-peek xp-peek-left">' + TEDDY + '</div>' +
      '<div class="xp-peek xp-peek-right">' + CHICK + '</div>';
    stage.appendChild(pals);
  }

  function injectFinaleCake() {
    const card = document.getElementById('finale-card');
    if (!card || card.querySelector('.xp-finale-cake')) return;
    const wrap = document.createElement('div');
    wrap.className = 'xp-finale-cake';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = CAKE;
    const photo = document.getElementById('finale-photo');
    const photoWrap = photo && photo.closest('.finale-photo-wrap');
    if (photoWrap && photoWrap.parentNode === card) {
      photoWrap.insertAdjacentElement('afterend', wrap);
    } else {
      card.insertBefore(wrap, card.firstChild);
    }
  }

  function injectTransitionLayer() {
    if (document.getElementById('xp-transition')) return;
    const layer = document.createElement('div');
    layer.id = 'xp-transition';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }

  function spawnTransitionPetals() {
    if (reduceMotion) return;
    const layer = document.getElementById('xp-transition');
    if (!layer) return;
    const count = small ? 10 : 18;
    const gradients = [
      'linear-gradient(155deg,#fff3f8,#ffabc6 62%,#ef7ea4)',
      'linear-gradient(155deg,#fffaf4,#ffd6e3 60%,#f4a6c1)',
      'linear-gradient(155deg,#fff9ea,#ffe1a6 55%,#f3c96e)',
      'linear-gradient(155deg,#fdf2ff,#f0c8ea 60%,#d9a3d0)'
    ];
    for (let i = 0; i < count; i++) {
      const p = document.createElement('i');
      p.className = 'xp-trans-petal';
      const size = 8 + Math.random() * 14;
      p.style.width = size.toFixed(1) + 'px';
      p.style.height = (size * 1.22).toFixed(1) + 'px';
      p.style.left = (Math.random() * 104 - 2).toFixed(2) + '%';
      p.style.background = gradients[i % gradients.length];
      p.style.setProperty('--drift', (Math.random() * 220 - 110).toFixed(0) + 'px');
      p.style.setProperty('--rot', (Math.random() * 680 - 340).toFixed(0) + 'deg');
      p.style.setProperty('--dur', (1.8 + Math.random() * 1.5).toFixed(2) + 's');
      p.style.setProperty('--delay', (Math.random() * 0.28).toFixed(2) + 's');
      p.addEventListener('animationend', function () {
        if (p.parentNode) p.parentNode.removeChild(p);
      }, { once: true });
      layer.appendChild(p);
    }
  }

  function watchStages() {
    const app = document.getElementById('app');
    if (!app) return;
    let last = null;
    let raf = null;

    function activeId() {
      const active = app.querySelector('.stage.active');
      return active ? active.id : null;
    }

    function syncGolden() {
      const stage = document.getElementById('stage-5');
      const wrap = document.getElementById('golden-gift-wrap');
      if (!stage) return;
      stage.classList.toggle('xp-golden-revealed', !!wrap && !wrap.classList.contains('hidden'));
    }

    function check() {
      raf = null;
      syncGolden();
      const id = activeId();
      if (!id || id === last) return;
      last = id;
      document.body.dataset.xpStage = id;
      spawnTransitionPetals();
    }

    new MutationObserver(function () {
      if (raf) return;
      raf = window.requestAnimationFrame(check);
    }).observe(app, { subtree: true, attributes: true, attributeFilter: ['class'] });

    check();
  }

  function injectBookNav() {
    const controls = document.querySelector('.book-controls');
    if (!controls) return;
    let row = controls.querySelector('.xp-book-nav-row');
    if (!row) {
      row = document.createElement('div');
      row.className = 'xp-book-nav-row xp-hide';
      row.innerHTML =
        '<button type="button" class="xp-book-nav" data-dir="prev" aria-label="Previous book page">&#8249;</button>' +
        '<span class="xp-book-nav-label" aria-hidden="true">TURN</span>' +
        '<button type="button" class="xp-book-nav" data-dir="next" aria-label="Next book page">&#8250;</button>';
      controls.insertBefore(row, controls.firstChild);
    }

    const prev = row.querySelector('[data-dir="prev"]');
    const next = row.querySelector('[data-dir="next"]');
    const overlay = document.getElementById('book-overlay');
    const open = document.getElementById('book-open');
    const num = document.getElementById('book-page-num');

    function arrow(key) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
    }

    if (prev) prev.addEventListener('click', function (e) { e.preventDefault(); arrow('ArrowLeft'); });
    if (next) next.addEventListener('click', function (e) { e.preventDefault(); arrow('ArrowRight'); });

    function sync() {
      const hidden = !overlay || overlay.classList.contains('hidden') ||
        !open || open.classList.contains('hidden');
      row.classList.toggle('xp-hide', hidden);
      const idx = parseInt((num && num.textContent) || '0', 10) || 0;
      if (prev) prev.disabled = idx <= 1;
      if (next) next.disabled = idx >= 9;
    }

    if (overlay) new MutationObserver(sync).observe(overlay, { attributes: true, attributeFilter: ['class'] });
    if (open) new MutationObserver(sync).observe(open, { attributes: true, attributeFilter: ['class'] });
    if (num) new MutationObserver(sync).observe(num, { childList: true, subtree: true, characterData: true });
    sync();
  }

  function watchVisibility() {
    function apply() {
      document.body.classList.toggle('xp-paused', document.hidden);
    }
    document.addEventListener('visibilitychange', apply, { passive: true });
    apply();
  }

  function activate() {
    if (document.body.classList.contains('experience-mode')) return;
    document.body.classList.add('experience-mode');
    if (reduceMotion) document.body.classList.add('xp-reduced');
    injectAmbient();
    injectFrames();
    injectLockHero();
    injectGiftPals();
    injectFinaleCake();
    injectTransitionLayer();
    injectBookNav();
    watchStages();
    watchVisibility();
  }

  function boot() {
    const intro = document.getElementById('cinematic-intro');
    if (!intro) {
      activate();
      return;
    }

    let activated = false;
    const observers = [];

    function finish() {
      if (activated) return;
      activated = true;
      observers.forEach(function (o) { try { o.disconnect(); } catch (e) {} });
      window.clearInterval(poll);
      activate();
    }

    function inspect() {
      const el = document.getElementById('cinematic-intro');
      if (!el || el.style.display === 'none' || el.classList.contains('cin-done')) finish();
    }

    const removeObserver = new MutationObserver(inspect);
    removeObserver.observe(document.body, { childList: true, subtree: true });
    observers.push(removeObserver);

    const attrObserver = new MutationObserver(inspect);
    attrObserver.observe(intro, { attributes: true, attributeFilter: ['style', 'class'] });
    observers.push(attrObserver);

    ['cin-enter', 'cin-skip'].forEach(function (id) {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', function () { window.setTimeout(inspect, 260); }, { passive: true });
    });

    const poll = window.setInterval(inspect, 1200);
    inspect();
  }

  function init() {
    boot();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
