/* Main app: stages, UI, scratch cards, gifts, memories, music, interactions */
(function () {
  'use strict';

  // ---------- Config helpers ----------
  const C = window.CONFIG || {};

  // Lightweight GSAP fallback so animations never block the experience.
  // The proxy dynamically uses the real GSAP if/when the CDN finishes loading.
  const resolveEl = (t) => typeof t === 'string' ? document.querySelectorAll(t) : (t instanceof Element ? [t] : t);
  const applyStyle = (el, v) => {
    if (!el || !v) return;
    if (v.opacity !== undefined) el.style.opacity = v.opacity;
    const parts = [];
    if (v.y !== undefined) parts.push(`translateY(${v.y}px)`);
    if (v.x !== undefined) parts.push(`translateX(${v.x}px)`);
    if (v.xPercent !== undefined) parts.push(`translateX(${v.xPercent}%)`);
    if (v.scale !== undefined) parts.push(`scale(${v.scale})`);
    if (v.rotate !== undefined) parts.push(`rotate(${v.rotate}deg)`);
    if (parts.length) el.style.transform = parts.join(' ');
  };
  const gsapShim = {
    to: (t, v) => { resolveEl(t).forEach(el => { el.style.transition = `all ${v.duration || 0.4}s ease`; applyStyle(el, v); }); if (v.onComplete) setTimeout(v.onComplete, (v.duration || 0.4) * 1000); },
    fromTo: (t, f, v) => { resolveEl(t).forEach(el => { applyStyle(el, f); requestAnimationFrame(() => { el.style.transition = `all ${v.duration || 0.4}s ease`; applyStyle(el, v); }); }); if (v.onComplete) setTimeout(v.onComplete, ((v.delay || 0) + (v.duration || 0.4)) * 1000); },
    set: (t, v) => { resolveEl(t).forEach(el => applyStyle(el, v)); }
  };
  const gsap = new Proxy(gsapShim, {
    get(target, prop) {
      const real = window.gsap;
      if (real && real !== target && typeof real[prop] === 'function') return real[prop].bind(real);
      return target[prop];
    }
  });
  let currentStage = 'welcome';
  const stageEls = Array.from(document.querySelectorAll('.stage'));
  const stageOrder = ['welcome', '0', '1', '2', '3', '4', '5', '7', '8'];
  const progressHeart = document.getElementById('heart-fill');
  const muteBtn = document.getElementById('mute-btn');
  const muteIcon = document.getElementById('mute-icon');

  // Audio
  const ambientAudio = document.getElementById('ambient-audio');
  const sfxHeartbeat = document.getElementById('sfx-heartbeat');
  const sfxReveal = document.getElementById('sfx-reveal');
  const sfxSparkle = document.getElementById('sfx-sparkle');
  const sfxBirthday = document.getElementById('sfx-birthday');

  // Resolve audio source from config (respect the configured extension/path).
  function resolveAudio(key) {
    const val = (C.audio && C.audio[key]) || '';
    return val || '';
  }
  if (ambientAudio) ambientAudio.src = resolveAudio('ambient') || 'assets/A New Chapter Begins.mp3';
  if (sfxHeartbeat) sfxHeartbeat.src = resolveAudio('heartbeat') || 'media/heartbeat.wav';
  if (sfxReveal) sfxReveal.src = resolveAudio('reveal') || 'media/reveal.wav';
  if (sfxSparkle) sfxSparkle.src = resolveAudio('sparkle') || 'media/sparkle.wav';
  if (sfxBirthday) sfxBirthday.src = resolveAudio('birthday') || 'media/birthday.wav';

  let isMuted = false;
  let hasInteracted = false;

  function setProgress(key) {
    const idx = stageOrder.indexOf(String(key));
    const steps = Math.max(1, stageOrder.length - 2);
    const pct = idx <= 0 ? 0 : Math.max(0, Math.min(100, ((idx - 1) / steps) * 100));
    const y = 29 - (pct / 100) * 29;
    if (progressHeart) progressHeart.setAttribute('y', String(y));
  }

  function vibrate(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }

  function playSfx(el, vol = 0.6) {
    if (!el || isMuted) return;
    try {
      el.currentTime = 0;
      el.volume = vol;
      el.play().catch(() => {});
    } catch (e) {}
  }

  function startAmbient() {
    if (!ambientAudio || isMuted) return;
    if (gateEntered && !gateHeadphonesOk) return;
    ambientAudio.volume = 0.35;
    ambientAudio.play().catch(() => {});
  }

  function toggleMute() {
    isMuted = !isMuted;
    muteBtn.classList.toggle('muted', isMuted);
    muteBtn.setAttribute('aria-pressed', String(isMuted));
    if (muteIcon) {
      muteIcon.innerHTML = isMuted
        ? '<path d="M4 9v6h4l5 4V5L8 9H4zm12.59 3L19 9.59 17.59 8.17 15.17 10.6 12.76 8.17 11.34 9.59 13.76 12l-2.42 2.41 1.42 1.42 2.41-2.42 2.42 2.42L19 14.41 16.59 12z" fill="currentColor"/>'
        : '<path d="M4 9v6h4l5 4V5L8 9H4zm11.5 3a3.5 3.5 0 0 0-2-3.16v6.32A3.5 3.5 0 0 0 15.5 12zm-2-7.07v2.06a7 7 0 0 1 0 10.02v2.06a9 9 0 0 0 0-14.14z" fill="currentColor"/>';
    }
    if (ambientAudio) {
      if (isMuted) ambientAudio.pause();
      else if (hasInteracted) startAmbient();
    }
    if (isMuted) {
      [sfxHeartbeat, sfxReveal, sfxSparkle, sfxBirthday].forEach(a => { if (a) a.pause(); });
    }
  }

  muteBtn.addEventListener('click', toggleMute);

  // ---------- Headphone / enter-moment gate ----------
  const headphoneGate = document.getElementById('headphone-gate');
  const headphoneEnterBtn = document.getElementById('headphone-enter-btn');
  const headphoneGateStatus = document.getElementById('headphone-gate-status');
  let gateAudioCtx = null;
  let gateAnalyser = null;
  let gateSource = null;
  let gateDest = null;
  let gateStream = null;
  let gateMonitorRaf = null;
  let gateHeadphonesOk = false;
  let gateEntered = false;
  let gateCanVerify = false; // true only when device labels are visible to us

  function setGateStatus(msg, ok) {
    if (headphoneGateStatus) {
      headphoneGateStatus.textContent = msg;
      headphoneGateStatus.style.color = ok ? '#2e7d5b' : '#a04a3a';
    }
  }
  function stopGateMonitor() {
    if (gateMonitorRaf) { cancelAnimationFrame(gateMonitorRaf); gateMonitorRaf = null; }
  }
  function isHeadphoneLabel(label) {
    return /headphone|headset|earphone|earbud|airpod|buds|bluetooth|hands[\s-]?free|wireless|wh-|jbl|sony|bose|boat|realme|oneplus|galaxy buds|pixel buds|jabra|marshall|skullcandy|nothing|cmf|neckband|tws|pods|bt /i.test((label || '') + ' ');
  }
  function isBuiltInSpeakerLabel(label) {
    return /speaker|speakers|realtek\(r\) audio|realtek audio|internal|macbook|iphone speaker|phone speaker|default - speakers|conexant|analog output|digital audio \(hdmi\)|hdmi|monitor/i.test(label || '');
  }
  async function ensureGateAudioGraph() {
    if (!ambientAudio) return null;
    if (!gateAudioCtx) gateAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (gateAudioCtx.state === 'suspended') { try { await gateAudioCtx.resume(); } catch (e) {} }
    if (!gateSource) {
      gateSource = gateAudioCtx.createMediaElementSource(ambientAudio);
      gateAnalyser = gateAudioCtx.createAnalyser();
      gateAnalyser.fftSize = 256;
      gateDest = gateAudioCtx.createMediaStreamDestination();
      gateSource.connect(gateAnalyser);
      gateAnalyser.connect(gateDest);
      gateAnalyser.connect(gateAudioCtx.destination);
    }
    return gateAudioCtx;
  }
  async function hasHeadphoneNow() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return { supported: false, found: false };
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const labeled = devs.filter(d => d.label && d.label.trim());
      if (!labeled.length) return { supported: false, found: false }; // labels hidden -> cannot verify
      const outputs = devs.filter(d => d.kind === 'audiooutput');
      const inputs = devs.filter(d => d.kind === 'audioinput');
      const outMatch = outputs.find(d => isHeadphoneLabel(d.label));
      const inMatch = inputs.find(d => isHeadphoneLabel(d.label));
      if (outMatch || inMatch) return { supported: true, found: true, device: outMatch || inMatch };

      // No explicit headphone name: accept any non-built-in output device (e.g. unnamed BT route).
      const externalOut = outputs.find(d => d.label && !isBuiltInSpeakerLabel(d.label) && !/default/i.test(d.label));
      if (externalOut) return { supported: true, found: true, device: externalOut };
      // If there's only a generic/default output and no other outputs, we can't prove it's not BT-routed.
      if (outputs.length <= 1) return { supported: false, found: false };
      // Multiple outputs but all look built-in -> likely no headphones.
      const anyNonBuiltIn = outputs.some(d => d.label && !isBuiltInSpeakerLabel(d.label));
      return { supported: true, found: anyNonBuiltIn };
    } catch (e) {
      return { supported: false, found: false };
    }
  }
  async function detectHeadphones() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      return { ok: true, unverifiable: true, reason: 'Could not verify headphones on this browser. Continuing.' };
    }
    let devices = [];
    try { devices = await navigator.mediaDevices.enumerateDevices(); } catch (e) {
      return { ok: true, unverifiable: true, reason: 'Could not verify headphones. Continuing.' };
    }
    let labeled = devices.filter(d => d.label && d.label.trim());
    // If labels are hidden, request a brief mic permission to reveal labels, then re-check.
    if (!labeled.length) {
      try {
        gateStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        devices = await navigator.mediaDevices.enumerateDevices();
        gateStream.getTracks().forEach(t => t.stop());
        gateStream = null;
        labeled = devices.filter(d => d.label && d.label.trim());
      } catch (e) {
        // Permission denied or unavailable: can't verify, don't block the user.
        return { ok: true, unverifiable: true, reason: 'Could not verify headphones (permission needed). Continuing.' };
      }
    }

    const outputs = devices.filter(d => d.kind === 'audiooutput');
    const inputs = devices.filter(d => d.kind === 'audioinput');
    const outMatch = outputs.find(d => isHeadphoneLabel(d.label));
    const inMatch = inputs.find(d => isHeadphoneLabel(d.label));
    const hp = outMatch || inMatch;

    if (hp) {
      if (ambientAudio && typeof ambientAudio.setSinkId === 'function' && outMatch && outMatch.deviceId) {
        try { await ambientAudio.setSinkId(outMatch.deviceId); } catch (e) { /* ignore */ }
      }
      return { ok: true, device: hp };
    }

    const hasOutputLabels = outputs.some(d => d.label && d.label.trim());
    const hasInputLabels = inputs.some(d => d.label && d.label.trim());
    if (!hasOutputLabels && !hasInputLabels) {
      return { ok: true, unverifiable: true, reason: 'Could not confirm headphones on this device. Continuing.' };
    }

    // Accept any non-built-in audio output (many BT devices don't include "bluetooth/headphone" in name).
    const externalOut = outputs.find(d => d.label && !isBuiltInSpeakerLabel(d.label) && !/^default$/i.test(d.label.trim()));
    if (externalOut) {
      if (ambientAudio && typeof ambientAudio.setSinkId === 'function' && externalOut.deviceId) {
        try { await ambientAudio.setSinkId(externalOut.deviceId); } catch (e) { /* ignore */ }
      }
      return { ok: true, device: externalOut };
    }

    // If only default/generic output is visible, we can't reliably tell (mobile/BT routing) -> don't false-block.
    if (outputs.length <= 1) {
      return { ok: true, unverifiable: true, reason: 'Could not confirm Bluetooth headphones on this device. Continuing.' };
    }

    // Multiple outputs all look built-in -> block.
    const anyNonBuiltIn = outputs.some(d => d.label && !isBuiltInSpeakerLabel(d.label));
    if (anyNonBuiltIn) return { ok: true, device: outputs.find(d => d.label && !isBuiltInSpeakerLabel(d.label)) };

    return { ok: false, reason: 'No headphones/Bluetooth buds detected. Connect them, then press Enter.' };
  }
  function monitorHeadphones() {
    stopGateMonitor();
    let lastCheck = 0;
    const tick = async () => {
      if (!gateEntered) return;
      const now = Date.now();
      if (gateCanVerify && now - lastCheck > 1500) {
        lastCheck = now;
        const status = await hasHeadphoneNow();
        if (status.supported) {
          if (!status.found) {
            gateHeadphonesOk = false;
            try { ambientAudio.pause(); } catch (e) {}
            setGateStatus('Headphones disconnected. Reconnect your Bluetooth/headphones to continue.', false);
            headphoneGate.style.display = 'flex';
            headphoneGate.style.opacity = '1';
            headphoneGate.style.pointerEvents = 'auto';
            headphoneGate.dataset.done = '';
            if (headphoneEnterBtn) { headphoneEnterBtn.disabled = false; headphoneEnterBtn.textContent = 'Recheck & Continue'; }
          } else if (!gateHeadphonesOk) {
            gateHeadphonesOk = true;
            setGateStatus('Headphones connected.', true);
            headphoneGate.style.display = 'none';
            headphoneGate.style.opacity = '0';
            headphoneGate.style.pointerEvents = 'none';
            headphoneGate.dataset.done = '1';
          }
        }
      }
      if (gateHeadphonesOk && ambientAudio && ambientAudio.paused && !isMuted) {
        ambientAudio.play().catch(() => {});
      }
      gateMonitorRaf = requestAnimationFrame(tick);
    };
    gateMonitorRaf = requestAnimationFrame(tick);
  }

  async function enterMoment() {
    if (!headphoneGate || headphoneGate.dataset.done) return;
    if (headphoneEnterBtn) { headphoneEnterBtn.disabled = true; headphoneEnterBtn.textContent = 'Checking...'; }
    setGateStatus('Checking for connected headphones...', false);

    const check = await detectHeadphones();
    if (!check.ok) {
      gateHeadphonesOk = false;
      if (headphoneEnterBtn) { headphoneEnterBtn.disabled = false; headphoneEnterBtn.textContent = 'Enter'; }
      setGateStatus(check.reason, false);
      return;
    }

    gateHeadphonesOk = true;
    gateCanVerify = !check.unverifiable;
    gateEntered = true;
    headphoneGate.dataset.done = '1';
    hasInteracted = true;

    try { await ensureGateAudioGraph(); } catch (e) { /* fallback to normal playback */ }

    if (ambientAudio) {
      const src = resolveAudio('ambient') || 'assets/A New Chapter Begins.mp3';
      const abs = new URL(src, window.location.href).href;
      if (ambientAudio.src !== abs) ambientAudio.src = src;
      ambientAudio.muted = false;
      ambientAudio.volume = 0.35;
      try {
        await ambientAudio.play();
      } catch (e) {
        gateEntered = false; gateHeadphonesOk = false; headphoneGate.dataset.done = '';
        if (headphoneEnterBtn) { headphoneEnterBtn.disabled = false; headphoneEnterBtn.textContent = 'Enter'; }
        setGateStatus('Tap Enter again to start the music (browser blocked autoplay).', false);
        return;
      }
    }

    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', async () => {
        if (!gateEntered || !gateCanVerify) return;
        const status = await hasHeadphoneNow();
        if (!status.supported) return; // can't verify anymore; don't block
        gateHeadphonesOk = !!status.found;
        if (!gateHeadphonesOk) {
          try { ambientAudio.pause(); } catch (e) {}
          setGateStatus('Headphones disconnected. Reconnect your Bluetooth/headphones to continue.', false);
          headphoneGate.style.display = 'flex';
          headphoneGate.style.opacity = '1';
          headphoneGate.style.pointerEvents = 'auto';
          if (headphoneEnterBtn) { headphoneEnterBtn.disabled = false; headphoneEnterBtn.textContent = 'Recheck & Continue'; }
          headphoneGate.dataset.done = '';
        } else {
          setGateStatus('Headphones connected.', true);
          headphoneGate.style.display = 'none';
          headphoneGate.style.opacity = '0';
          headphoneGate.style.pointerEvents = 'none';
          headphoneGate.dataset.done = '1';
          if (!isMuted) ambientAudio.play().catch(() => {});
        }
      });
    }
    monitorHeadphones();

    headphoneGate.style.transition = 'opacity .45s ease';
    headphoneGate.style.opacity = '0';
    headphoneGate.style.pointerEvents = 'none';
    setTimeout(() => {
      headphoneGate.style.display = 'none';
      if (typeof window.__startRibbonGate === 'function') window.__startRibbonGate();
      else window.__rgPendingStart = true;
    }, 500);
  }
  if (headphoneEnterBtn) {
    headphoneEnterBtn.addEventListener('click', (e) => { e.preventDefault(); enterMoment(); });
  }

  // ---------- Stage navigation ----------
  function showStage(key) {
    const idKey = String(key);
    let target = null;
    stageEls.forEach((s) => {
      const active = s.dataset.stage === idKey;
      s.classList.toggle('active', active);
      if (active) {
        target = s;
        s.style.opacity = '';
        s.style.transform = '';
        const inner = s.querySelector('.stage-inner');
        if (inner) { inner.style.opacity = ''; inner.style.transform = ''; }
      }
    });
    if (!target) return;
    currentStage = idKey;
    setProgress(idKey);
    onStageEnter(idKey);
  }

  function nextStage() {
    const idx = stageOrder.indexOf(currentStage);
    if (idx >= 0 && idx < stageOrder.length - 1) showStage(stageOrder[idx + 1]);
  }

  // ---------- Background stars ----------
  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas && bgCanvas.getContext ? bgCanvas.getContext('2d') : null;
  const liteApp = document.documentElement.classList.contains('lite-mode');
  let stars = [];
  let bgFrame = 0;

  function resizeBg() {
    if (!bgCanvas) return;
    const vv = window.visualViewport;
    bgCanvas.width = vv ? Math.floor(vv.width) : window.innerWidth;
    bgCanvas.height = vv ? Math.floor(vv.height) : window.innerHeight;
    initStars();
  }
  function initStars() {
    if (!bgCanvas) return;
    const max = liteApp ? 46 : 120;
    const count = Math.min(max, Math.floor((bgCanvas.width * bgCanvas.height) / 9000));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * bgCanvas.width,
        y: Math.random() * bgCanvas.height,
        r: Math.random() * 1.4 + 0.3,
        a: Math.random() * 0.6 + 0.2,
        tw: Math.random() * Math.PI * 2
      });
    }
  }
  function drawBg() {
    if (!bgCtx || !bgCanvas) return;
    // Skip painting while the full-screen cinematic intro covers everything,
    // while the tab is hidden, and throttle on low-power devices. Keeps the
    // landing page smooth without changing how it looks.
    const intro = document.getElementById('cinematic-intro');
    const introVisible = intro && intro.style.display !== 'none' && !intro.classList.contains('cin-done');
    if (document.hidden || introVisible) {
      requestAnimationFrame(drawBg);
      return;
    }
    bgFrame++;
    if (liteApp && (bgFrame & 1)) {
      requestAnimationFrame(drawBg);
      return;
    }
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    const t = Date.now() * 0.001;
    for (const s of stars) {
      const alpha = s.a * (0.6 + 0.4 * Math.sin(t * 1.8 + s.tw));
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fillStyle = `rgba(255,240,245,${alpha})`;
      bgCtx.fill();
    }
    requestAnimationFrame(drawBg);
  }
  window.addEventListener('resize', resizeBg, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeBg, { passive: true });
  }
  resizeBg();
  drawBg();

  // ---------- Easter egg floating hearts ----------
  const heartsLayer = document.getElementById('hearts-layer');
  const eggMessages = (C.easterEggs && C.easterEggs.length) ? C.easterEggs : ["You're loved"];

  function spawnFloatingHeart() {
    if (!heartsLayer) return;
    const el = document.createElement('button');
    el.className = 'floating-heart';
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7-4.35-9.33-8.36C.5 9.04 2.24 5.5 5.6 5.5c1.93 0 3.13.98 4.4 2.33 1.27-1.35 2.47-2.33 4.4-2.33 3.36 0 5.1 3.54 2.93 7.14C19 16.65 12 21 12 21z"/></svg>';
    el.style.left = (Math.random() * 85 + 5) + 'vw';
    el.style.setProperty('--hx', ((Math.random() - 0.5) * 60) + 'px');
    el.style.setProperty('--hr', ((Math.random() - 0.5) * 50) + 'deg');
    el.style.animationDuration = (6 + Math.random() * 5) + 's';
    el.setAttribute('aria-label', 'A tiny love note');
    el.addEventListener('click', () => {
      const msg = eggMessages[Math.floor(Math.random() * eggMessages.length)];
      showEggToast(msg);
      playSfx(sfxSparkle, 0.35);
      vibrate(10);
      el.remove();
    }, { once: true });
    heartsLayer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 12000);
  }

  function showEggToast(msg) {
    let t = document.querySelector('.egg-toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'egg-toast';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showEggToast._timer);
    showEggToast._timer = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // spawn hearts periodically (subtle)
  setInterval(() => { if (hasInteracted) spawnFloatingHeart(); }, 4500);
  setTimeout(() => { if (hasInteracted) spawnFloatingHeart(); }, 2000);

  // ---------- Welcome ----------
  const welcomeTitle = document.getElementById('welcome-title');
  const welcomeCredit = document.getElementById('welcome-credit');
  const welcomeBtn = document.getElementById('welcome-btn');
  if (welcomeTitle) welcomeTitle.textContent = (C.welcome && C.welcome.title) || 'Welcome to Digital Birthday Celebrations';
  if (welcomeCredit) welcomeCredit.textContent = (C.welcome && C.welcome.credit) || 'Developed by Neeraj Pasupuleti, Founding Team at Aadi Hub';
  if (welcomeBtn) welcomeBtn.textContent = (C.welcome && C.welcome.button) || 'Continue';
  function goFromWelcome() {
    if (currentStage !== 'welcome') return;
    showStage('0');
  }
  window.__goWelcome = goFromWelcome;
  if (welcomeBtn) {
    welcomeBtn.addEventListener('click', (e) => { e.preventDefault(); goFromWelcome(); });
    welcomeBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromWelcome(); });
  }

  // ---------- Stage 0 ----------
  const lockLine = document.getElementById('lock-line');
  const openBtn = document.getElementById('open-btn');
  if (lockLine) lockLine.textContent = (C.lockScreen && C.lockScreen.line) || 'Hey Rithanya... I made something just for you. Are you ready?';
  if (openBtn) openBtn.textContent = (C.lockScreen && C.lockScreen.button) || 'Tap to begin';
  setTimeout(() => { if (!hasInteracted) spawnFloatingHeart(); }, 2500);

  let openingStarted = false;
  function goFromOpen() {
    if (currentStage !== '0' || openingStarted) return;
    openingStarted = true;
    hasInteracted = true;
    startAmbient();
    playSfx(sfxHeartbeat, 0.5);
    vibrate([40, 40, 80]);
    const go = () => { showStage('1'); runCountdown(); };
    try {
      gsap.to('#stage-0 .stage-inner', { opacity: 0, y: -20, duration: 0.45, ease: 'power2.in', onComplete: go });
    } catch (_) { go(); }
    setTimeout(() => { if (currentStage === '0') { showStage('1'); runCountdown(); } }, 700);
  }
  window.__goOpen = goFromOpen;
  if (openBtn) {
    openBtn.addEventListener('click', (e) => { e.preventDefault(); goFromOpen(); });
    openBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromOpen(); });
  }

  // ---------- Stage 1: Countdown ----------
  const countdownNumber = document.getElementById('countdown-number');
  const countdownTeaser = document.getElementById('countdown-teaser');
  const countdownTeasers = C.countdownTeasers || ["Close your eyes...", "No peeking...", "Okay... now open them"];

  let countdownRunning = false;
  function runCountdown() {
    if (countdownRunning) return;
    countdownRunning = true;
    const seq = [
      { num: '3', teaser: countdownTeasers[0] || '' },
      { num: '2', teaser: countdownTeasers[1] || '' },
      { num: '1', teaser: countdownTeasers[2] || '' }
    ];
    let i = 0;
    function finishCountdown() {
      countdownRunning = false;
      if (currentStage !== '1') return;
      showStage('2');
      runCurtainReveal();
    }
    function tick() {
      if (i >= seq.length) {
        setTimeout(finishCountdown, 450);
        return;
      }
      const stage1 = document.getElementById('stage-1');
      if (stage1) { stage1.classList.remove('flash'); void stage1.offsetWidth; stage1.classList.add('flash'); }
      if (countdownNumber) countdownNumber.textContent = seq[i].num;
      if (countdownTeaser) countdownTeaser.textContent = seq[i].teaser;
      playSfx(sfxHeartbeat, 0.35);
      vibrate(60);
      try {
        gsap.fromTo('#countdown-number', { scale: 0.6, opacity: 0.4 }, { scale: 1.1, opacity: 1, duration: 0.45, ease: 'power2.out' });
        gsap.fromTo('#countdown-teaser', { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 });
      } catch (_) {}
      i++;
      setTimeout(tick, 1100);
    }
    tick();
  }

  // ---------- Stage 2: Curtain ----------
  const curtainLine1 = document.getElementById('curtain-line1');
  const curtainLine2 = document.getElementById('curtain-line2');
  const curtainBtn = document.getElementById('curtain-btn');
  const curtainLines = C.curtainLines || ['Today is a very special day...', 'Because someone amazing was born...'];
  if (curtainLine1) curtainLine1.textContent = '';
  if (curtainLine2) curtainLine2.textContent = '';
  if (curtainBtn) curtainBtn.textContent = C.curtainButton || 'Who?';

  function spawnFloatingLights() {
    const wrap = document.getElementById('floating-lights');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (let i = 0; i < 22; i++) {
      const d = document.createElement('div');
      d.className = 'float-light';
      d.style.left = (Math.random() * 100) + '%';
      d.style.top = (50 + Math.random() * 50) + '%';
      d.style.animationDuration = (5 + Math.random() * 6) + 's';
      d.style.animationDelay = (Math.random() * 4) + 's';
      d.style.width = (3 + Math.random() * 4) + 'px';
      d.style.height = d.style.width;
      wrap.appendChild(d);
    }
  }

  function typeText(el, text, speed = 38) {
    return new Promise(resolve => {
      if (!el) { resolve(); return; }
      el.textContent = '';
      let i = 0;
      const timer = setInterval(() => {
        el.textContent += text.charAt(i);
        i++;
        if (i >= text.length) { clearInterval(timer); resolve(); }
      }, speed);
    });
  }

  let curtainRan = false;
  async function runCurtainReveal() {
    if (curtainRan) return;
    curtainRan = true;
    spawnFloatingLights();
    try {
      await new Promise(r => setTimeout(r, 300));
      gsap.to('#curtain-left', { xPercent: -100, duration: 1.8, ease: 'power3.inOut' });
      gsap.to('#curtain-right', { xPercent: 100, duration: 1.8, ease: 'power3.inOut' });
      await new Promise(r => setTimeout(r, 1700));
      await typeText(curtainLine1, curtainLines[0] || '');
      await new Promise(r => setTimeout(r, 300));
      await typeText(curtainLine2, curtainLines[1] || '');
    } catch (_) {
      if (curtainLine1) curtainLine1.textContent = curtainLines[0] || '';
      if (curtainLine2) curtainLine2.textContent = curtainLines[1] || '';
    }
    if (curtainBtn) {
      curtainBtn.classList.remove('hidden');
      try { gsap.fromTo(curtainBtn, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }); } catch (_) { curtainBtn.style.opacity = 1; }
    }
  }

  let curtainTransitioned = false;
  function goFromCurtain() {
    if (currentStage !== '2' || curtainTransitioned) return;
    curtainTransitioned = true;
    playSfx(sfxReveal, 0.55);
    vibrate([30, 30, 60]);
    if (curtainLine2) curtainLine2.textContent = "Happy Birthday, " + (C.recipientName || "Rithanya") + "!";
    if (curtainBtn) curtainBtn.classList.add('hidden');
    const go = () => { if (currentStage === '2') { showStage('3'); runBirthdayReveal(); } };
    setTimeout(() => { try { gsap.to('#stage-2', { opacity: 0, duration: 0.45, onComplete: go }); } catch (_) { go(); } setTimeout(go, 700); }, 900);
  }
  window.__goCurtain = goFromCurtain;
  if (curtainBtn) {
    curtainBtn.addEventListener('click', (e) => { e.preventDefault(); goFromCurtain(); });
    curtainBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromCurtain(); });
  }

  // ---------- Stage 3: Birthday reveal ----------
  const birthdayTitle = document.getElementById('birthday-title');
  const birthdaySub = document.getElementById('birthday-sub');
  const birthdayBtn = document.getElementById('birthday-btn');
  if (birthdayTitle) birthdayTitle.textContent = C.birthdayTitle || `Happy Birthday, ${C.recipientName || 'You'}!`;
  if (birthdaySub) birthdaySub.textContent = C.birthdaySub || 'But wait... the surprises have just begun...';
  if (birthdayBtn) birthdayBtn.textContent = C.birthdayButton || 'Show me';

  function runBirthdayReveal() {
    playSfx(sfxReveal, 0.7);
    vibrate([40, 30, 80, 30, 60]);
    // Confetti + fireworks bursts
    const duration = 2600;
    const end = Date.now() + duration;
    (function frame() {
      if (typeof confetti === 'function') {
        confetti({ particleCount: 7, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: ['#ff7aa8','#ffd6e3','#d4af37','#ffffff','#ffb199'] });
        confetti({ particleCount: 7, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: ['#ff7aa8','#ffd6e3','#d4af37','#ffffff','#ffb199'] });
        if (Math.random() < 0.25) {
          confetti({ particleCount: 24, spread: 360, startVelocity: 30, origin: { x: Math.random(), y: Math.random() * 0.4 }, colors: ['#ff7aa8','#ffd700','#ffffff'] });
        }
      }
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
    // Balloons
    const bf = document.getElementById('balloon-field');
    if (bf) {
      bf.innerHTML = '';
      const colors = ['#ff8fab', '#ffb3c6', '#ffd6e3', '#ffc8a2', '#f3d98b', '#ff6b9a'];
      for (let i = 0; i < 14; i++) {
        const b = document.createElement('div');
        b.className = 'balloon';
        b.style.left = (5 + Math.random() * 90) + '%';
        b.style.background = colors[i % colors.length];
        b.style.setProperty('--drift', ((Math.random() - 0.5) * 80) + 'px');
        b.style.setProperty('--rot', ((Math.random() - 0.5) * 30) + 'deg');
        b.style.animationDuration = (4.5 + Math.random() * 3) + 's';
        b.style.animationDelay = (Math.random() * 0.8) + 's';
        bf.appendChild(b);
      }
    }
    gsap.fromTo('#birthday-title', { scale: 0.5, opacity: 0, y: 20 }, { scale: 1, opacity: 1, y: 0, duration: 1.2, ease: 'elastic.out(1,0.5)', delay: 0.2 });
    setTimeout(() => {
      const post = document.getElementById('post-reveal');
      if (post) {
        post.classList.remove('hidden');
        gsap.fromTo(post, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out' });
      }
    }, 2000);
  }

  let birthdayTransitioned = false;
  function goFromBirthday() {
    if (currentStage !== '3' || birthdayTransitioned) return;
    birthdayTransitioned = true;
    const go = () => { if (currentStage === '3') showStage('4'); };
    try { gsap.to('#stage-3', { opacity: 0, duration: 0.45, onComplete: go }); } catch (_) { go(); }
    setTimeout(go, 700);
  }
  window.__goBirthday = goFromBirthday;
  if (birthdayBtn) {
    birthdayBtn.addEventListener('click', (e) => { e.preventDefault(); goFromBirthday(); });
    birthdayBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromBirthday(); });
  }

  // ---------- Stage 4: A single quote ----------
  function initScratchCards() {
    const quoteEl = document.getElementById('quote-reveal');
    const card = document.getElementById('quote-card');
    const quotes = (C.scratchQuotes && C.scratchQuotes.length) ? C.scratchQuotes : [
      { text: 'Keep being the beautiful soul you are. The world needs more people like you.', lang: 'en' }
    ];
    const quote = quotes[quotes.length - 1];
    if (quoteEl) quoteEl.textContent = quote.text || '';
    if (card) {
      card.classList.remove('pop');
      void card.offsetWidth;
      card.classList.add('pop');
    }
    playSfx(sfxSparkle, 0.25);
    if (typeof confetti === 'function') {
      confetti({ particleCount: 28, spread: 55, origin: { y: 0.62 }, colors: ['#ff7aa8', '#ffd6a5', '#cdb4db', '#ffffff'] });
    }
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  let scratchTransitioned = false;
  function goFromScratch() {
    if (currentStage !== '4' || scratchTransitioned) return;
    scratchTransitioned = true;
    const go = () => { if (currentStage === '4') showStage('5'); };
    try { gsap.to('#stage-4', { opacity: 0, duration: 0.45, onComplete: go }); } catch (_) { go(); }
    setTimeout(go, 700);
  }
  window.__goScratch = goFromScratch;
  const scratchNextBtn = document.getElementById('scratch-next');
  if (scratchNextBtn) {
    scratchNextBtn.addEventListener('click', (e) => { e.preventDefault(); goFromScratch(); });
    scratchNextBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromScratch(); });
  }

  // ---------- Stage 5: Gift boxes + golden box + book ----------
  let giftsOpened = 0;
  let giftsTotal = 0;
  let goldenOpened = false;
  let bookPageIndex = 0; // 0=cover,1-8 letters,9 final
  let bookInitialized = false;
  const fallbackGifts = [
    { type: 'photo', title: 'A memory I treasure', src: 'images/box1.jpg', dialogue: 'Why did you open this box? 👀\n\nDid you really think there was a diamond inside? 😂\n\nAnyway... curiosity level: 100%.', button: 'Next surprise, please' },
    { type: 'photo', title: 'A reason to smile', src: 'images/box2.jpg', dialogue: 'Wow! You actually came this far? 😭\n\nYour patience deserves an award.\n\nUnfortunately, the award is in the next box. 😂', button: 'Okay, one more' },
    { type: 'photo', title: 'A little moment', src: 'images/box3.jpg', dialogue: "Congratulations! 🎉\n\nYou've successfully opened 3 boxes.\n\nYour prize? Absolutely nothing.\n\nJust kidding... maybe. 👀", button: 'Reveal the final surprise' }
  ];
  const giftsData = (C.gifts && C.gifts.length) ? C.gifts : fallbackGifts;

  function initGifts() {
    const row = document.getElementById('gifts-row');
    const goldenWrap = document.getElementById('golden-gift-wrap');
    const goldenBox = document.getElementById('golden-gift-box');
    if (!row) return;
    row.innerHTML = '';
    giftsOpened = 0;
    giftsTotal = giftsData.length;
    goldenOpened = false;
    if (goldenWrap) goldenWrap.classList.add('hidden');
    if (goldenBox) goldenBox.classList.remove('opened', 'opening');
    document.getElementById('book-overlay').classList.add('hidden');

    giftsData.forEach((g, idx) => {
      const box = document.createElement('div');
      box.className = 'gift-box shake';
      box.setAttribute('role', 'button');
      box.setAttribute('tabindex', '0');
      box.setAttribute('aria-label', `Open gift ${idx + 1}`);
      box.innerHTML = `<div class="gift-lid"><span class="gift-bow"></span></div><div class="gift-body"><span class="gift-q">?</span></div>`;
      const open = () => openGift(idx, box);
      box.addEventListener('click', open);
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      row.appendChild(box);
    });
  }

  function openGift(idx, boxEl) {
    if (!boxEl || boxEl.classList.contains('opened') || boxEl.classList.contains('opening')) return;
    boxEl.classList.remove('shake');
    boxEl.classList.add('opening');
    playSfx(sfxSparkle, 0.45);
    vibrate(30);
    setTimeout(() => {
      boxEl.classList.add('opened');
      showGiftModal(giftsData[idx], idx);
      giftsOpened++;
      if (giftsOpened >= giftsTotal) revealGoldenBox();
    }, 650);
  }

  function showGiftModal(gift, idx) {
    const modal = document.getElementById('gift-modal');
    const card = document.getElementById('gift-modal-card');
    if (!modal || !card || !gift) return;
    const isLast = idx === giftsTotal - 1;
    const hasPhoto = !!gift.src && gift.type === 'photo';
    card.classList.toggle('is-photo', hasPhoto);
    card.innerHTML =
      (hasPhoto
        ? `<div class="gift-modal-photo"><img src="${escapeHtml(gift.src)}" alt="Gift ${idx + 1}" loading="eager" decoding="async" onerror="this.closest('.gift-modal-photo').style.display='none'"></div>`
        : '') +
      `<div class="gift-modal-copy">
        <h3>${escapeHtml(gift.title || 'For you')}</h3>
        ${!hasPhoto && gift.src ? `<img src="${escapeHtml(gift.src)}" alt="Gift ${idx + 1}" onerror="this.style.display='none'">` : ''}
        <p class="gift-dialogue">${escapeHtml(gift.dialogue || '')}</p>
        <button class="btn btn-primary close-modal" id="close-gift-modal">${escapeHtml(gift.button || (isLast ? 'Reveal the final surprise' : 'Next'))}</button>
      </div>`;
    modal.classList.remove('hidden');
    const close = () => { modal.classList.add('hidden'); modal.onclick = null; };
    document.getElementById('close-gift-modal').addEventListener('click', close, { once: true });
    modal.onclick = (e) => { if (e.target === modal) close(); };
  }

  function revealGoldenBox() {
    const wrap = document.getElementById('golden-gift-wrap');
    const intro = document.getElementById('golden-intro');
    const sub = document.getElementById('golden-sub');
    const btn = document.getElementById('golden-open-btn');
    if (!wrap) return;
    intro.textContent = (C.goldenBox && C.goldenBox.intro) || intro.textContent;
    sub.textContent = (C.goldenBox && C.goldenBox.sub) || sub.textContent;
    btn.textContent = (C.goldenBox && C.goldenBox.button) || btn.textContent;
    wrap.classList.remove('hidden');
    gsap.fromTo(wrap, { y: 20, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.7, ease: 'back.out(1.4)' });
    playSfx(sfxReveal, 0.35);
  }

  function openGoldenGift() {
    const box = document.getElementById('golden-gift-box');
    if (!box || box.classList.contains('opening') || box.classList.contains('opened')) return;
    box.classList.add('opening');
    playSfx(sfxSparkle, 0.5);
    vibrate([20, 30, 20]);
    setTimeout(() => {
      box.classList.add('opened');
      goldenOpened = true;
      openBookOverlay();
    }, 750);
  }

  document.getElementById('golden-open-btn').addEventListener('click', openGoldenGift);
  document.getElementById('golden-gift-box').addEventListener('click', openGoldenGift);
  document.getElementById('golden-gift-box').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGoldenGift(); } });

  let bookTurning = false;

  function initBook() {
    if (bookInitialized) return;
    bookInitialized = true;
    const B = C.book || {};
    document.getElementById('book-cover-title').textContent = B.coverTitle || 'A LITTLE BOOK ABOUT YOU';
    document.getElementById('book-cover-name').textContent = B.coverName || 'RITHANYA';
    document.getElementById('book-cover-sub').textContent = B.coverSubtitle || '';
    document.getElementById('book-cover-footer').textContent = B.coverFooter || '';

    const openBtn = document.getElementById('book-open-btn');
    if (openBtn) openBtn.addEventListener('click', openBookFromCover);
    const cover = document.getElementById('book-cover');
    if (cover) {
      cover.setAttribute('role', 'button');
      cover.setAttribute('tabindex', '0');
      cover.addEventListener('click', openBookFromCover);
      cover.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBookFromCover(); } });
    }
    const closeBtn = document.getElementById('book-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeBookOverlay);
    const overlayClose = document.getElementById('book-overlay-close');
    if (overlayClose) overlayClose.addEventListener('click', closeBookOverlay);

    const open = document.getElementById('book-open');
    if (open) {
      let startX = 0, startY = 0, moved = false, tracking = false;
      open.addEventListener('pointerdown', (e) => { startX = e.clientX; startY = e.clientY; moved = false; tracking = true; });
      open.addEventListener('pointermove', (e) => {
        if (Math.abs(e.clientX - startX) > 16 || Math.abs(e.clientY - startY) > 16) moved = true;
      });
      open.addEventListener('pointercancel', () => { tracking = false; });
      open.addEventListener('pointerup', (e) => {
        if (!tracking) return;
        tracking = false;
        if (bookPageIndex === 0) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) { if (bookPageIndex === 9) closeBookOverlay(); else turnBookPage('next'); }
          else turnBookPage('prev');
          return;
        }
        if (moved) return;
        const rect = open.getBoundingClientRect();
        const x = e.clientX - rect.left;
        if (x < rect.width * 0.3 && bookPageIndex > 1) turnBookPage('prev');
        else if (bookPageIndex === 9) closeBookOverlay();
        else turnBookPage('next');
      });
    }

    document.addEventListener('keydown', (e) => {
      const overlay = document.getElementById('book-overlay');
      if (!overlay || overlay.classList.contains('hidden')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); turnBookPage('next'); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); turnBookPage('prev'); }
      else if (e.key === 'Escape') closeBookOverlay();
    });
  }

  function openBookFromCover() {
    if (bookPageIndex === 0) bookPageIndex = 1;
    const cover = document.getElementById('book-cover');
    const open = document.getElementById('book-open');
    if (cover) cover.classList.add('hidden');
    if (open) open.classList.remove('hidden');
    renderBookPage();
  }

  function openBookOverlay() {
    initBook();
    const overlay = document.getElementById('book-overlay');
    overlay.classList.remove('hidden');
    if (bookPageIndex > 0) {
      renderBookPage();
    } else {
      document.getElementById('book-open-btn').classList.remove('hidden');
      document.getElementById('book-close-btn').classList.add('hidden');
      document.getElementById('book-wishes').classList.add('hidden');
      const swipeHint = document.getElementById('book-swipe-hint');
      if (swipeHint) swipeHint.classList.add('hidden');
      document.getElementById('book-cover').classList.remove('hidden');
      document.getElementById('book-open').classList.add('hidden');
    }
    gsap.fromTo('#book-shell', { scale: 0.85, opacity: 0, y: 30 }, { scale: 1, opacity: 1, y: 0, duration: 0.7, ease: 'back.out(1.2)' });
    if (typeof confetti === 'function') confetti({ particleCount: 40, spread: 70, origin: { y: 0.6 }, colors: ['#f3d98b','#d4af37','#ffd6e3','#fff'] });
  }

  function closeBookOverlay() {
    document.getElementById('book-overlay').classList.add('hidden');
    bookTurning = false;
    const flip = document.getElementById('book-flip');
    if (flip) { flip.className = 'book-flip'; flip.innerHTML = ''; }
    goFromGifts();
  }

  function bookPageHtml(index) {
    const pages = (C.book && C.book.pages) || [];
    if (index >= 1 && index <= 8) {
      const p = pages[index - 1] || {};
      return `
        <div class="book-page-inner">
          <div class="book-page-decor" aria-hidden="true"></div>
          <p class="book-letter"><span>${escapeHtml(p.letter || '')}</span> — ${escapeHtml(p.word || '')}</p>
          <p class="book-page-text">${escapeHtml(p.text || '')}</p>
          <div class="book-sparkle" aria-hidden="true"></div>
        </div>`;
    }
    if (index === 9) {
      const f = (C.book && C.book.final) || {};
      const paras = (f.paragraphs || []).map(t => `<p>${escapeHtml(t)}</p>`).join('');
      return `
        <div class="book-page-inner book-final-page">
          <p class="book-final-heading">${escapeHtml(f.heading || '')}</p>
          <div class="book-final-body">${paras}</div>
          <p class="book-final-sign">${escapeHtml(f.signature || '').replace(/\n/g, '<br>')}</p>
        </div>`;
    }
    return '';
  }

  function updateBookChrome() {
    const closeBtn = document.getElementById('book-close-btn');
    const wishes = document.getElementById('book-wishes');
    const num = document.getElementById('book-page-num');
    const hint = document.getElementById('book-turn-hint');
    const swipeHint = document.getElementById('book-swipe-hint');
    if (num) num.textContent = `${bookPageIndex} / 9`;
    if (closeBtn) closeBtn.classList.toggle('hidden', bookPageIndex !== 9);
    if (wishes) wishes.classList.toggle('hidden', bookPageIndex !== 9);
    if (hint) {
      if (bookPageIndex === 9) {
        const inner = document.querySelector('.book-final-page');
        const scrollable = inner && inner.scrollHeight > inner.clientHeight + 8;
        hint.textContent = scrollable ? 'scroll to read more • tap to continue' : 'tap to continue';
        hint.classList.remove('hidden');
      } else {
        hint.textContent = 'tap the page to turn';
        hint.classList.remove('hidden');
      }
    }
    if (swipeHint) swipeHint.classList.toggle('hidden', bookPageIndex === 9);
  }

  function renderBookPage() {
    const cover = document.getElementById('book-cover');
    const open = document.getElementById('book-open');
    const page = document.getElementById('book-page');
    const openBtn = document.getElementById('book-open-btn');
    if (cover) cover.classList.add('hidden');
    if (open) open.classList.remove('hidden');
    if (openBtn) openBtn.classList.add('hidden');
    if (page) {
      page.innerHTML = bookPageHtml(bookPageIndex);
      page.classList.remove('page-in');
      void page.offsetWidth;
      page.classList.add('page-in');
    }
    updateBookChrome();
    playSfx(sfxSparkle, 0.2);
    if (bookPageIndex === 9 && typeof confetti === 'function') {
      confetti({ particleCount: 30, spread: 60, origin: { y: 0.7 }, colors: ['#f3d98b','#d4af37','#ffb3c6'] });
    }
  }

  function turnBookPage(direction) {
    if (bookTurning || bookPageIndex === 0) return;
    const target = bookPageIndex + (direction === 'next' ? 1 : -1);
    if (target < 1 || target > 9) return;
    const flip = document.getElementById('book-flip');
    const page = document.getElementById('book-page');
    if (!flip || !page) { bookPageIndex = target; renderBookPage(); return; }
    bookTurning = true;
    const fromIndex = bookPageIndex;
    const flipHtml = bookPageHtml(direction === 'next' ? fromIndex : target);
    bookPageIndex = target;
    page.innerHTML = bookPageHtml(target);
    flip.innerHTML = flipHtml;
    flip.className = 'book-flip';
    void flip.offsetWidth;
    flip.classList.add(direction === 'next' ? 'flip-next' : 'flip-prev', 'animating');
    page.classList.remove('page-in');
    void page.offsetWidth;
    page.classList.add('page-in');
    const hint = document.getElementById('book-turn-hint');
    if (hint) hint.classList.add('hidden');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      bookTurning = false;
      flip.className = 'book-flip';
      flip.innerHTML = '';
      updateBookChrome();
      playSfx(sfxSparkle, 0.2);
      if (bookPageIndex === 9 && typeof confetti === 'function') {
        confetti({ particleCount: 30, spread: 60, origin: { y: 0.7 }, colors: ['#f3d98b','#d4af37','#ffb3c6'] });
      }
    };
    flip.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 900);
  }

  let giftsTransitioned = false;
  function goFromGifts() {
    if (giftsTransitioned || currentStage !== '5') return;
    giftsTransitioned = true;
    playSfx(sfxSparkle, 0.4);
    const go = () => {
      if (currentStage !== '5') return;
      showStage('7');
      initCakeStage();
      try { gsap.fromTo('#stage-7 .stage-inner', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }); } catch (_) {}
    };
    try { gsap.to('#stage-5 .stage-inner', { opacity: 0, y: -16, duration: 0.45, ease: 'power2.in', onComplete: go }); } catch (_) { go(); }
    setTimeout(go, 700);
  }
  window.__goGifts = goFromGifts;

  // ---------- Stage 6: Memories (swipeable polaroids) ----------
  let memIndex = 0;
  const memories = C.memories || [];

  function initMemories() {
    memIndex = 0;
    renderPolaroid();
    updateMemCounter();
    const doneBtn = document.getElementById('memory-done');
    if (doneBtn) {
      doneBtn.classList.remove('hidden');
      gsap.fromTo(doneBtn, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, delay: 1.2 });
    }
    // entrance surprise
    if (typeof confetti === 'function') confetti({ particleCount: 30, spread: 55, origin: { y: 0.7 }, colors: ['#ff7aa8','#ffd6e3','#fff'] });
    playSfx(sfxSparkle, 0.25);
  }

  function renderPolaroid() {
    const stack = document.getElementById('polaroid-stack');
    if (!stack) return;
    stack.innerHTML = '';
    if (memories.length === 0) {
      stack.innerHTML = '<div class="polaroid"><img src="images/photo1.jpg" alt="Memory"><div class="cap">Add your photos in /images</div></div>';
      return;
    }
    const m = memories[memIndex] || memories[0];
    const p = document.createElement('div');
    p.className = 'polaroid';
    p.innerHTML = `
      <img src="${escapeHtml(m.src || 'images/photo1.jpg')}" alt="Memory ${memIndex+1}" onerror="this.src='images/photo1.jpg'">
      <div class="cap">${escapeHtml(m.caption || '')}</div>
    `;
    const rot = (memIndex % 2 === 0 ? -2 : 2) + (Math.random() * 1.5 - 0.75);
    p.style.transform = `rotate(${rot}deg)`;
    stack.appendChild(p);
    gsap.fromTo(p, { opacity: 0, y: 30, rotate: rot + 6 }, { opacity: 1, y: 0, rotate: rot, duration: 0.5, ease: 'power2.out' });

    // Show done button when on last memory
    const doneBtn = document.getElementById('memory-done');
    if (doneBtn && memIndex === memories.length - 1) {
      doneBtn.classList.remove('hidden');
      gsap.fromTo(doneBtn, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4 });
    }

    let startX = 0, startY = 0, dragging = false;
    p.addEventListener('pointerdown', (e) => { startX = e.clientX; startY = e.clientY; dragging = true; p.setPointerCapture(e.pointerId); });
    p.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      p.style.transform = `rotate(${rot + dx * 0.05}deg) translate(${dx * 0.3}px, ${dy * 0.15}px)`;
    });
    p.addEventListener('pointerup', (e) => {
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 60) {
        if (dx < 0) memNext(); else memPrev();
      } else {
        gsap.to(p, { x: 0, y: 0, rotate: rot, duration: 0.35, ease: 'power2.out' });
        p.style.transform = `rotate(${rot}deg)`;
        // Tap surprise
        if (Math.abs(dx) < 8) {
          playSfx(sfxSparkle, 0.3);
          showEggToast(eggMessages[Math.floor(Math.random() * eggMessages.length)]);
          if (typeof confetti === 'function') confetti({ particleCount: 12, spread: 40, origin: { y: 0.6 }, colors: ['#ff7aa8','#ffd6e3'] });
        }
      }
    });
    p.addEventListener('pointerleave', () => { dragging = false; });
  }

  function updateMemCounter() {
    const el = document.getElementById('memory-counter');
    if (el) el.textContent = `${memIndex + 1} / ${memories.length}`;
  }

  function memNext() {
    if (memIndex >= memories.length - 1) {
      const doneBtn = document.getElementById('memory-done');
      if (doneBtn) { doneBtn.classList.remove('hidden'); gsap.fromTo(doneBtn,{y:8,opacity:0},{y:0,opacity:1,duration:0.4}); }
      vibrate(20);
      return;
    }
    memIndex++;
    renderPolaroid();
    updateMemCounter();
    playSfx(sfxSparkle, 0.2);
  }
  function memPrev() {
    if (memIndex <= 0) return;
    memIndex--;
    renderPolaroid();
    updateMemCounter();
  }

  document.getElementById('memory-prev') && document.getElementById('memory-prev').addEventListener('click', memPrev);
  document.getElementById('memory-next-btn') && document.getElementById('memory-next-btn').addEventListener('click', memNext);
  let memoryTransitioned = false;
  function goFromMemories() {
    if (currentStage !== '6' || memoryTransitioned) return;
    memoryTransitioned = true;
    const go = () => { if (currentStage === '6') { showStage('7'); initCakeStage(); } };
    try { gsap.to('#stage-6', { opacity: 0, duration: 0.45, onComplete: go }); } catch (_) { go(); }
    setTimeout(go, 700);
  }
  window.__goMemory = goFromMemories;
  const memoryDoneBtn = document.getElementById('memory-done');
  if (memoryDoneBtn) {
    memoryDoneBtn.addEventListener('click', (e) => { e.preventDefault(); goFromMemories(); });
    memoryDoneBtn.addEventListener('pointerup', (e) => { e.preventDefault(); goFromMemories(); });
  }

  // ---------- Stage 7: Cake ----------
  // Three.js is heavy (~600KB); load it only when the cake is actually needed,
  // so the landing page and early stages stay fast on mobile networks.
  let threeLoader = null;
  function loadThree() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threeLoader) return threeLoader;
    threeLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
      script.async = true;
      script.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error('THREE missing')));
      script.onerror = () => { threeLoader = null; reject(new Error('THREE failed to load')); };
      document.head.appendChild(script);
    });
    return threeLoader;
  }

  function startCake3D(attempt = 0) {
    const container = document.getElementById('cake-canvas-container');
    if (!container || !window.initCake3D) return;
    if (!window.THREE) {
      if (attempt === 0) container.innerHTML = '<p style="padding:40px;color:#ffd6e3">Loading the cake...</p>';
      loadThree().then(() => {
        startCake3D(attempt + 1);
      }).catch(() => {
        if (attempt < 20) setTimeout(() => startCake3D(attempt + 1), 600);
        else container.innerHTML = '<p style="padding:40px;color:#ffd6e3">3D cake could not load. Please refresh.</p>';
      });
      return;
    }
    window.initCake3D(container);
    setTimeout(() => { if (window.setCakeCandlesLit) window.setCakeCandlesLit(true, true); }, 700);
  }

  let cakeStageStarted = false;
  function initCakeStage() {
    if (cakeStageStarted) return;
    cakeStageStarted = true;
    const intro = document.getElementById('cake-intro');
    const wrap = document.getElementById('cake-scene-wrap');
    setTimeout(() => {
      if (intro) { intro.classList.add('hidden'); }
      if (wrap) {
        wrap.classList.remove('hidden');
        try { gsap.fromTo(wrap, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.8 }); } catch (_) {}
      }
      startCake3D();
      setTimeout(showCakeGuide, 1100);
    }, 1800);
  }

  // Gesture guide popup on the cake
  let cakeGuideTimer = null;
  function showCakeGuide() {
    const guide = document.getElementById('cake-guide');
    if (!guide) return;
    guide.classList.remove('hidden');
    clearTimeout(cakeGuideTimer);
    cakeGuideTimer = setTimeout(hideCakeGuide, 7000);

    if (!guide.dataset.guideTapBound) {
      guide.dataset.guideTapBound = '1';
      guide.addEventListener('pointerdown', (e) => {
        if (e.target.closest && e.target.closest('.cake-guide-close')) return;
        hideCakeGuide();
      });
    }
    const closeBtn = document.getElementById('cake-guide-close');
    if (closeBtn && !closeBtn.dataset.bound) {
      closeBtn.dataset.bound = '1';
      closeBtn.addEventListener('click', (e) => { e.stopPropagation(); hideCakeGuide(); });
    }
    const container = document.getElementById('cake-canvas-container');
    if (container && !container.dataset.guideBound) {
      container.dataset.guideBound = '1';
      const dismiss = () => { hideCakeGuide(); container.removeEventListener('pointerdown', dismiss); };
      container.addEventListener('pointerdown', dismiss, { passive: true });
    }
  }
  function hideCakeGuide() {
    clearTimeout(cakeGuideTimer);
    const guide = document.getElementById('cake-guide');
    if (guide) guide.classList.add('hidden');
  }

  // Cake buttons
  function doWish() {
    if (currentStage !== '7') return;
    const wishTextEl = document.getElementById('wish-text');
    const wishBtn = document.getElementById('wish-btn');
    const blowBtn = document.getElementById('blow-btn');
    if (wishTextEl) {
      wishTextEl.textContent = C.wishText || 'Close your eyes, make a wish...';
      wishTextEl.classList.remove('hidden');
      try { gsap.fromTo(wishTextEl, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6 }); } catch (_) {}
    }
    playSfx(sfxSparkle, 0.5);
    vibrate(30);
    if (typeof confetti === 'function') confetti({ particleCount: 40, spread: 70, origin: { y: 0.6 } });
    if (window.setCakeCandlesLit) window.setCakeCandlesLit(true);
    if (wishBtn) wishBtn.classList.add('hidden');
    if (blowBtn) blowBtn.classList.remove('hidden');
  }
  window.__doWish = doWish;
  const wishBtnEl = document.getElementById('wish-btn');
  if (wishBtnEl) { wishBtnEl.addEventListener('click', (e) => { e.preventDefault(); doWish(); }); }

  // Blow: requires real mic wind/blow sound (no tap fallback)
  let blowListening = false;
  let blownDone = false;
  let blowStream = null;
  let blowCtx = null;
  let blowRaf = null;
  function stopBlowListen() {
    if (blowRaf) { cancelAnimationFrame(blowRaf); blowRaf = null; }
    try { if (blowStream) blowStream.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { if (blowCtx) blowCtx.close(); } catch (e) {}
    blowStream = null; blowCtx = null; blowListening = false;
  }
  async function doBlow() {
    const blowBtn = document.getElementById('blow-btn');
    if (blownDone || currentStage !== '7' || blowListening) return;
    try {
      blowListening = true;
      if (blowBtn) { blowBtn.textContent = 'Listening... blow into mic'; blowBtn.disabled = true; }
      blowStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      blowCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (blowCtx.state === 'suspended') await blowCtx.resume();
      const src = blowCtx.createMediaStreamSource(blowStream);
      const analyser = blowCtx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      if (blowBtn) { blowBtn.textContent = 'Blow now...'; blowBtn.disabled = false; }
      let blowFrames = 0;
      const start = Date.now();
      function check() {
        if (blownDone || currentStage !== '7') { stopBlowListen(); return; }
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) { const d = (data[i] - 128) / 128; sum += d * d; }
        const rms = Math.sqrt(sum / data.length); // wind/blow energy
        if (rms > 0.08) blowFrames++; else blowFrames = Math.max(0, blowFrames - 1);
        if (blowFrames >= 8) { stopBlowListen(); doBlowOut(); return; } // sustained blow detected
        // keep listening (no tap fallback) but give a gentle hint after a while
        if (Date.now() - start > 12000 && blowBtn) blowBtn.textContent = 'Blow harder into mic...';
        blowRaf = requestAnimationFrame(check);
      }
      check();
    } catch (e) {
      stopBlowListen();
      if (blowBtn) { blowBtn.textContent = 'Allow mic & blow'; blowBtn.disabled = false; }
      alert('Microphone access is needed. Please allow the mic, then blow into it to blow out the candles.');
    }
  }
  window.__doBlow = doBlow;
  const blowBtnEl = document.getElementById('blow-btn');
  if (blowBtnEl) { blowBtnEl.addEventListener('click', (e) => { e.preventDefault(); doBlow(); }); }

  function doBlowOut() {
    if (blownDone) return;
    blownDone = true;
    const blowBtn = document.getElementById('blow-btn');
    const cutBtn = document.getElementById('cut-btn');
    const knife = document.getElementById('cake-knife');
    const overlay = document.getElementById('cake-light-overlay');
    if (window.setCakeCandlesLit) window.setCakeCandlesLit(false);
    playSfx(sfxSparkle, 0.6);
    vibrate([20, 40, 20]);
    if (overlay) overlay.style.background = 'radial-gradient(ellipse at center, rgba(255,240,220,0.18), rgba(0,0,0,0))';
    if (knife) { knife.classList.remove('hidden'); knife.classList.add('show'); }
    if (blowBtn) blowBtn.classList.add('hidden');
    if (cutBtn) cutBtn.classList.remove('hidden');
  }

  function paperBlast() {
    if (typeof confetti !== 'function') return;
    const colors = ['#ffffff', '#fff4e6', '#ffd6e3', '#ffb3c6', '#f3d98b', '#d4af37'];
    const base = { spread: 130, startVelocity: 34, gravity: 0.7, decay: 0.93, scalar: 1.15, ticks: 150, shapes: ['square'], colors };
    confetti(Object.assign({}, base, { particleCount: 75, origin: { x: 0.5, y: 0.58 } }));
    confetti(Object.assign({}, base, { particleCount: 55, spread: 360, startVelocity: 18, gravity: 1.0, scalar: 0.9, origin: { x: 0.5, y: 0.5 } }));
    setTimeout(() => confetti(Object.assign({}, base, { particleCount: 45, spread: 360, startVelocity: 22, origin: { x: 0.35, y: 0.5 } })), 180);
    setTimeout(() => confetti(Object.assign({}, base, { particleCount: 45, spread: 360, startVelocity: 22, origin: { x: 0.65, y: 0.5 } })), 280);
  }

  function cakeFlash(overlay) {
    if (!overlay) return;
    overlay.style.transition = 'background .08s ease';
    overlay.style.background = 'radial-gradient(ellipse at center, rgba(255,255,255,0.92), rgba(255,245,235,0.35))';
    setTimeout(() => {
      overlay.style.transition = 'background 1.4s ease';
      overlay.style.background = 'radial-gradient(ellipse at center, rgba(255,240,220,0.18), rgba(0,0,0,0))';
    }, 110);
  }

  let cakeCutDone = false;
  function doCakeCut() {
    if (cakeCutDone || currentStage !== '7') return;
    cakeCutDone = true;
    const cutBtn = document.getElementById('cut-btn');
    const knife = document.getElementById('cake-knife');
    const overlay = document.getElementById('cake-light-overlay');
    const container = document.getElementById('cake-canvas-container');
    const actions = document.querySelector('.cake-actions');
    if (cutBtn) cutBtn.disabled = true;
    if (actions) actions.classList.add('is-cutting');
    if (container) container.classList.add('cinematic');

    playSfx(sfxReveal, 0.7);
    vibrate([20, 40, 20]);
    if (knife) {
      knife.classList.remove('hidden', 'show');
      void knife.offsetWidth;
      knife.classList.add('cutting');
    }

    setTimeout(() => cakeFlash(overlay), 480);
    setTimeout(() => {
      paperBlast();
      playSfx(sfxBirthday, 0.55);
      vibrate([40, 60, 40, 60]);
      if (window.cutCake3D) window.cutCake3D();
    }, 600);
    setTimeout(() => {
      if (knife) { knife.classList.remove('cutting'); knife.classList.add('hidden'); }
    }, 2000);

    const go = () => { if (currentStage === '7') { showStage('8'); runFinale(); } };
    setTimeout(() => { try { gsap.to('#stage-7', { opacity: 0, duration: 1.0, onComplete: go }); } catch (_) { go(); } setTimeout(go, 1100); }, 5500);
  }
  window.__doCakeCut = doCakeCut;
  const cutBtnEl = document.getElementById('cut-btn');
  if (cutBtnEl) {
    cutBtnEl.addEventListener('click', (e) => { e.preventDefault(); doCakeCut(); });
    cutBtnEl.addEventListener('pointerup', (e) => { e.preventDefault(); doCakeCut(); });
  }

  // ---------- Stage 8: Conclusion ----------
  function runFinale() {
    document.body.classList.add('finale-mode');
    const card = document.getElementById('finale-card');
    const conclusion = document.getElementById('final-conclusion');
    const replayBtn = document.getElementById('replay-btn');

    if (conclusion) {
      conclusion.textContent = C.finalLine || `Happy Birthday, ${C.recipientName || ''}`;
      conclusion.classList.remove('hidden');
    }
    if (replayBtn) { replayBtn.textContent = 'Replay'; replayBtn.classList.remove('hidden'); }

    const target = card || document.getElementById('stage-8');
    setTimeout(() => {
      if (card) card.classList.remove('hidden');
      if (target) {
        try {
          gsap.fromTo(target, { opacity: 0, y: 24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power2.out' });
        } catch (_) {
          target.style.opacity = '1';
          target.style.transform = 'none';
        }
      }
      if (typeof confetti === 'function') {
        confetti({ particleCount: 40, spread: 60, origin: { y: 0.7 }, colors: ['#ff7aa8', '#ffd6e3', '#f3d98b', '#ffffff'] });
      }
    }, 500);
  }

  const replayBtnEl = document.getElementById('replay-btn');
  if (replayBtnEl) replayBtnEl.addEventListener('click', () => { location.reload(); });

  function onStageEnter(key) {
    if (key === '1') { countdownRunning = false; }
    if (key === '2') { curtainRan = false; curtainTransitioned = false; }
    if (key === '3') { birthdayTransitioned = false; }
    if (key === '4') { scratchTransitioned = false; initScratchCards(); }
    if (key === '5') {
      giftsTransitioned = false;
      initGifts();
      setTimeout(() => { const row = document.getElementById('gifts-row'); if (row && !row.children.length) initGifts(); }, 150);
    }
    if (key === '7') { cakeCutDone = false; cakeStageStarted = false; blownDone = false; blowListening = false; stopBlowListen(); const b=document.getElementById('blow-btn'); if(b){b.textContent='Blow the candles'; b.disabled=false;} }
  }

  setProgress('welcome');
})();