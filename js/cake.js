/* Lightweight Three.js birthday cake: candles, blow out, swipe/tap to cut, touch/gyro rotation */
(function () {
  'use strict';

  let scene, camera, renderer, cakeGroup, namePlane, plateMesh;
  let cakePieces = [];
  let flames = [], candleLights = [];
  let candlesLit = false;
  let cutDone = false;
  let container = null;
  let animId = null;
  let drag = { active: false, x: 0, y: 0, rotY: 0, rotX: 0, targetRotY: 0, targetRotX: 0 };
  let zoom = 1, targetZoom = 1;
  let gyroEnabled = false;
  let baseBeta = null, baseGamma = null;

  function initCake3D(el) {
    container = el;
    if (!container || !window.THREE) {
      if (container) container.innerHTML = '<p style="padding:40px;color:#ffd6e3">3D cake could not load. Please refresh.</p>';
      return;
    }
    // clean previous
    if (renderer) { cancelAnimationFrame(animId); renderer.dispose(); container.innerHTML = ''; }
    flames = [];
    candleLights = [];
    cakePieces = [];
    cutDone = false;
    drag.active = false;
    drag.rotX = 0; drag.rotY = 0; drag.targetRotX = 0; drag.targetRotY = 0;
    zoom = 1; targetZoom = 1;

    const w = container.clientWidth || 320;
    const h = container.clientHeight || 360;
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x1a0a12, 8, 18);

    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 50);
    camera.position.set(0, 3.0, 7.5);
    camera.lookAt(0, 1.45, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = false;
    container.appendChild(renderer.domElement);

    // Lights
    const amb = new THREE.AmbientLight(0xfff0f5, 0.75);
    scene.add(amb);
    const dir = new THREE.DirectionalLight(0xffe6cc, 0.9);
    dir.position.set(3, 6, 4);
    scene.add(dir);
    const pink = new THREE.PointLight(0xff7aa8, 0.6, 20);
    pink.position.set(-3, 2, 3);
    scene.add(pink);

    cakeGroup = new THREE.Group();
    cakeGroup.position.y = 0.28;
    scene.add(cakeGroup);

    buildCake();
    addCandles();
    setupInteractions();
    animate();

    window.addEventListener('resize', onResize, { passive: true });
  }

  function buildCake() {
    cakePieces = [];
    const PIECE_COUNT = 3;
    const seg = (Math.PI * 2) / PIECE_COUNT;

    const layers = [
      { r: 1.8, h: 0.7, y: 0.35, color: 0xffc2d1, icing: 0xfff0f5 },
      { r: 1.4, h: 0.6, y: 1.0, color: 0xffa6c1, icing: 0xfff7fa },
      { r: 1.0, h: 0.5, y: 1.55, color: 0xff8fb1, icing: 0xffffff }
    ];

    for (let p = 0; p < PIECE_COUNT; p++) {
      const thetaStart = p * seg;
      const mid = thetaStart + seg / 2;
      const piece = new THREE.Group();
      piece.userData.dir = { x: Math.sin(mid), z: Math.cos(mid) };
      cakeGroup.add(piece);
      cakePieces.push(piece);

      layers.forEach((L) => {
        const geo = new THREE.CylinderGeometry(L.r, L.r, L.h, 40, 1, false, thetaStart, seg);
        const mat = new THREE.MeshStandardMaterial({ color: L.color, roughness: 0.55, metalness: 0.05 });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = L.y;
        piece.add(mesh);

        // close the two cut faces so the wedges don't look hollow when separated
        [thetaStart, thetaStart + seg].forEach((a) => {
          const wall = new THREE.Mesh(
            new THREE.BoxGeometry(L.r, L.h, 0.02),
            new THREE.MeshStandardMaterial({ color: 0xf7dcc9, roughness: 0.85 })
          );
          wall.position.set(Math.sin(a) * L.r / 2, L.y, Math.cos(a) * L.r / 2);
          wall.rotation.y = a - Math.PI / 2;
          piece.add(wall);
        });

        const icingGeo = new THREE.CylinderGeometry(L.r * 1.02, L.r * 1.02, 0.08, 40, 1, false, thetaStart, seg);
        const icingMat = new THREE.MeshStandardMaterial({ color: L.icing, roughness: 0.35, metalness: 0.05 });
        const icing = new THREE.Mesh(icingGeo, icingMat);
        icing.position.y = L.y + L.h / 2 + 0.02;
        piece.add(icing);

        for (let i = 0; i < 5; i++) {
          const a = thetaStart + ((i + 0.5) / 5) * seg;
          const dripR = L.r * 1.01;
          const drip = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 8, 8),
            new THREE.MeshStandardMaterial({ color: L.icing, roughness: 0.3 })
          );
          drip.position.set(Math.sin(a) * dripR, L.y + L.h / 2 - 0.02, Math.cos(a) * dripR);
          drip.scale.y = 1.4;
          piece.add(drip);
        }
      });
    }

    const plateGeo = new THREE.CylinderGeometry(2.3, 2.4, 0.12, 64);
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xfff5e6, roughness: 0.2, metalness: 0.15 });
    plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.y = -0.06;
    cakeGroup.add(plateMesh);

    const name = (window.CONFIG && window.CONFIG.cakeName) || 'Rithanya';
    const nameTex = makeNameTexture(name);
    const nameMat = new THREE.MeshBasicMaterial({ map: nameTex, transparent: true });
    namePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.35), nameMat);
    namePlane.rotation.x = -Math.PI / 2;
    namePlane.position.set(0, 1.86, 0.15);
    cakeGroup.add(namePlane);
  }

  function makeNameTexture(text) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = 'bold 64px "Great Vibes", cursive';
    ctx.fillStyle = '#d44b7a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255,255,255,0.8)';
    ctx.shadowBlur = 6;
    ctx.fillText(text, 256, 70);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function addCandles() {
    const candlePos = [ [-0.4,0.25], [0.4,0.25], [-0.25,-0.35], [0.25,-0.35], [0,0] ];
    const seg = (Math.PI * 2) / 3;
    candlePos.forEach((p, i) => {
      const x = p[0], z = p[1];
      const angle = Math.atan2(x, z);
      const norm = (angle + Math.PI * 2) % (Math.PI * 2);
      const piece = cakePieces[Math.floor(norm / seg) % cakePieces.length] || cakePieces[0];
      if (!piece) return;

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.42, 16),
        new THREE.MeshStandardMaterial({ color: [0xfff5cc,0xffcce0,0xcce7ff,0xffd9b3,0xe6ccff][i%5], roughness: 0.4 })
      );
      candle.position.set(x, 2.02, z);
      piece.add(candle);

      const wick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.06, 8),
        new THREE.MeshStandardMaterial({ color: 0x333333 })
      );
      wick.position.set(x, 2.26, z);
      piece.add(wick);

      const flameTex = makeFlameTexture();
      const flameMat = new THREE.SpriteMaterial({ map: flameTex, transparent: true, opacity: 0, depthWrite: false });
      const flame = new THREE.Sprite(flameMat);
      flame.position.set(x, 2.38, z);
      flame.scale.set(0.18, 0.28, 1);
      flame.userData.baseY = 2.38;
      flame.userData.phase = Math.random() * Math.PI * 2;
      piece.add(flame);
      flames.push(flame);

      const light = new THREE.PointLight(0xffb347, 0, 2.5);
      light.position.set(x, 2.4, z);
      piece.add(light);
      candleLights.push(light);
    });
  }

  function makeFlameTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 96;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 60, 4, 32, 45, 30);
    g.addColorStop(0, 'rgba(255,255,220,1)');
    g.addColorStop(0.3, 'rgba(255,200,80,0.95)');
    g.addColorStop(0.7, 'rgba(255,120,30,0.5)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(32, 55, 18, 35, 0, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function setCakeCandlesLit(lit, stagger = false) {
    candlesLit = !!lit;
    if (lit && stagger) {
      flames.forEach((f, i) => {
        setTimeout(() => {
          f.material.opacity = 0.95;
          if (candleLights[i]) candleLights[i].intensity = 0.9;
        }, i * 350);
      });
    } else {
      flames.forEach((f) => { f.material.opacity = lit ? 0.95 : 0; });
      candleLights.forEach(l => { l.intensity = lit ? 0.9 : 0; });
    }
  }

  function setupInteractions() {
    if (!renderer || !renderer.domElement) return;
    const el = renderer.domElement;
    const pointers = new Map();
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    const pointerDistance = () => {
      const pts = Array.from(pointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    el.addEventListener('pointerdown', (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      if (pointers.size === 1) {
        drag.active = true;
        drag.x = e.clientX;
        drag.y = e.clientY;
      } else if (pointers.size === 2) {
        drag.active = false;
        pinchStartDist = pointerDistance();
        pinchStartZoom = targetZoom;
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointers.size >= 2) {
        const dist = pointerDistance();
        if (pinchStartDist > 0 && dist > 0) {
          targetZoom = Math.max(1, Math.min(1.9, pinchStartZoom * (dist / pinchStartDist)));
        }
        return;
      }
      if (!drag.active) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.targetRotY += dx * 0.008;
      drag.targetRotX += dy * 0.005;
      drag.targetRotX = Math.max(-0.5, Math.min(0.6, drag.targetRotX));
    });
    const endPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStartDist = 0;
      if (pointers.size === 0) {
        drag.active = false;
      } else if (pointers.size === 1) {
        const p = Array.from(pointers.values())[0];
        drag.active = true;
        drag.x = p.x; drag.y = p.y;
      }
    };
    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);
    el.addEventListener('pointerleave', endPointer);

    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      targetZoom = Math.max(1, Math.min(1.9, targetZoom - e.deltaY * 0.0012));
    }, { passive: false });

    // Swipe to cut gesture on container (horizontal swipe)
    let swipeStart = null;
    container.addEventListener('pointerdown', (e) => { swipeStart = { x: e.clientX, y: e.clientY }; }, { passive: true });
    container.addEventListener('pointerup', (e) => {
      if (!swipeStart) return;
      const dx = e.clientX - swipeStart.x;
      const dy = Math.abs(e.clientY - swipeStart.y);
      if (Math.abs(dx) > 80 && dy < 60 && !cutDone && document.getElementById('cut-btn') && !document.getElementById('cut-btn').classList.contains('hidden')) {
        // trigger cut via button click for consistent flow
        document.getElementById('cut-btn').click();
      }
      swipeStart = null;
    }, { passive: true });

    // Gyroscope (after tap - init called after tap flow so we can request on first interaction)
    enableGyroOnGesture();
  }

  function enableGyroOnGesture() {
    const handler = async () => {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const perm = await DeviceOrientationEvent.requestPermission();
          if (perm === 'granted') { window.addEventListener('deviceorientation', onDeviceOrientation, true); gyroEnabled = true; }
        } else if (window.DeviceOrientationEvent) {
          window.addEventListener('deviceorientation', onDeviceOrientation, true);
          gyroEnabled = true;
        }
      } catch (e) { /* fallback: touch only */ }
      container.removeEventListener('click', handler);
    };
    container.addEventListener('click', handler);
  }

  function onDeviceOrientation(e) {
    if (drag.active || cutDone) return;
    const beta = e.beta;   // x tilt -180..180
    const gamma = e.gamma; // y tilt -90..90
    if (beta == null || gamma == null) return;
    if (baseBeta === null) { baseBeta = beta; baseGamma = gamma; }
    const dBeta = (beta - baseBeta) * 0.01;
    const dGamma = (gamma - baseGamma) * 0.015;
    drag.targetRotX = Math.max(-0.5, Math.min(0.6, dBeta));
    drag.targetRotY = dGamma;
  }

  function cutCake3D() {
    if (cutDone || !cakePieces.length) return;
    cutDone = true;

    // snap the cake straight for a cinematic camera-facing cut
    drag.active = false;
    drag.rotX = 0; drag.rotY = 0;
    drag.targetRotX = 0; drag.targetRotY = 0;
    zoom = 1; targetZoom = 1;
    if (cakeGroup) { cakeGroup.rotation.x = 0; cakeGroup.rotation.y = 0; cakeGroup.scale.setScalar(1); }
    if (namePlane) namePlane.visible = false;

    cakePieces.forEach((p) => {
      p.userData.startPos = p.position.clone();
    });

    // Phase 1: separate the three pieces with a little outward drift
    const sepStart = performance.now();
    const sepDur = 780;
    function separate(now) {
      const t = Math.min(1, (now - sepStart) / sepDur);
      const e = 1 - Math.pow(1 - t, 3);
      cakePieces.forEach((p) => {
        const d = p.userData.dir || { x: 0, z: 0 };
        p.position.x = d.x * 0.62 * e;
        p.position.z = d.z * 0.62 * e;
        p.position.y = 0.12 * e;
        p.rotation.y = e * 0.16;
      });
      if (t < 1) requestAnimationFrame(separate);
      else startPieceZoom();
    }

    // Phase 2: one by one, zoom each piece right up to the camera/mouth
    function startPieceZoom() {
      const order = [];
      cakePieces.forEach((_, i) => order.push(i));
      order.sort((a, b) => (a === 1 ? -1 : b === 1 ? 1 : a - b));

      let idx = 0;
      function next() {
        if (idx >= order.length) {
          if (plateMesh) plateMesh.visible = false;
          return;
        }
        const piece = cakePieces[order[idx++]];
        const from = { x: piece.position.x, y: piece.position.y, z: piece.position.z, s: piece.scale.x };
        const mats = [];
        piece.traverse((o) => {
          if (o.isMesh && o.material) {
            if (o.material.userData.__origOpacity === undefined) {
              o.material.userData.__origOpacity = o.material.opacity;
            }
            o.material.transparent = true;
            mats.push(o.material);
          }
        });

        const start = performance.now();
        const dur = 780;
        function zoom(now) {
          const t = Math.min(1, (now - start) / dur);
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          piece.position.x = from.x * (1 - e);
          piece.position.y = from.y + (1.35 - from.y) * e;
          piece.position.z = from.z + (4.6 - from.z) * e;
          const fade = t > 0.78 ? 1 - (t - 0.78) / 0.22 : 1;
          piece.scale.setScalar(from.s + 1.05 * e);
          piece.rotation.y += 0.02 * (1 - e);
          mats.forEach((m) => {
            m.opacity = (m.userData.__origOpacity === undefined ? 1 : m.userData.__origOpacity) * fade;
          });
          if (t < 1) requestAnimationFrame(zoom);
          else {
            piece.visible = false;
            setTimeout(next, 240);
          }
        }
        requestAnimationFrame(zoom);
      }
      setTimeout(next, 220);
    }

    requestAnimationFrame(separate);
  }

  function onResize() {
    if (!container || !camera || !renderer) return;
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function animate() {
    animId = requestAnimationFrame(animate);
    const t = performance.now() * 0.001;

    // smooth rotation
    drag.rotY += (drag.targetRotY - drag.rotY) * 0.08;
    drag.rotX += (drag.targetRotX - drag.rotX) * 0.08;
    // smooth zoom
    zoom += (targetZoom - zoom) * 0.12;
    if (cakeGroup) {
      cakeGroup.rotation.y = drag.rotY;
      cakeGroup.rotation.x = drag.rotX;
      cakeGroup.scale.setScalar(zoom);
      // gentle idle bob
      cakeGroup.position.y = Math.sin(t * 0.8) * 0.03;
    }

    // flame flicker
    if (candlesLit) {
      flames.forEach((f, i) => {
        const p = f.userData.phase || 0;
        f.material.opacity = 0.75 + Math.sin(t * 10 + p) * 0.2;
        f.scale.x = 0.16 + Math.sin(t * 12 + p) * 0.03;
        f.scale.y = 0.26 + Math.cos(t * 14 + p) * 0.04;
        f.position.y = f.userData.baseY + Math.sin(t * 8 + p) * 0.01;
      });
      candleLights.forEach((l, i) => {
        l.intensity = 0.7 + Math.sin(t * 12 + i) * 0.25;
      });
    }

    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  // Expose API
  window.initCake3D = initCake3D;
  window.setCakeCandlesLit = setCakeCandlesLit;
  window.cutCake3D = cutCake3D;
})();
