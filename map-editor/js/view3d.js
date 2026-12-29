/* HARİTA EDİTÖRÜ · 3B görünüş
   Oyunun kendi sahnesi. Serbest kamera, tıklayıp seçme, yerde taşıma ve oyunun yürüme kurallarıyla haritada gezme. */
'use strict';

(function () {
  const A = MapEd.app, T = MapEd.types, S = MapEd.shape, V3 = MapEd.view3 = { walking: false, fog: false };
  const cv = renderer.domElement, pane = document.getElementById('app'), helpers = new THREE.Group();
  scene.add(helpers); cv.tabIndex = 0; dustPoints.visible = false;
  const cam = { x: 0, y: 30, z: 40, yaw: 0, pitch: -0.7 }, keys3 = {};
  let drag = null, needs = 3, W = 1, H = 1;
  V3.redraw = () => { needs = 2; };

  V3.resize = function () { const r = pane.getBoundingClientRect(); W = Math.max(2, r.width); H = Math.max(2, r.height); renderer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix(); needs = 2; };
  function look() { return new THREE.Vector3(-Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch)); }
  function box(L) { const b = new THREE.Box3(); L.forEach(e => { const q = MapEd.bounds[e.id], r = S.rect(e); if (q) b.union(q); else if (r) { b.expandByPoint(new THREE.Vector3(r[0], 0, r[1])); b.expandByPoint(new THREE.Vector3(r[2], e.t === 'room' ? WALL_H : 1.8, r[3])); } }); return b; }
  V3.focus = function (L) {
    const b = box(L && L.length ? L : A.M.ents.filter(e => e.t === 'room')); if (b.isEmpty()) return;
    const c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), all = !(L && L.length), d = Math.max(all ? 14 : 5, Math.max(s.x, s.z * 0.9, s.y) * (all ? 0.85 : 1.5));
    if (all) { cam.yaw = 0; cam.pitch = -0.9; }
    const f = look(); cam.x = c.x - f.x * d; cam.y = Math.max(0.8, c.y - f.y * d); cam.z = c.z - f.z * d; needs = 2;
  };

  // ---------- seçim çerçeveleri ve oyun işaretleri ----------
  const TEAM = { blue: 0x4a9eff, red: 0xff5a4a };
  function clearHelpers() { while (helpers.children.length) { const o = helpers.children.pop(); o.parent = null; o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); } }
  function lines(p, color) { const o = new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color, fog: false })); helpers.add(o); return o; }
  V3.refresh = function () {
    clearHelpers(); needs = 2;
    if (!A.M || V3.walking || V3.clean) return;
    A.M.ents.forEach(e => {
      const on = A.sel.has(e.id), t = T[e.t];
      if (on && !e.pts) { const b = box([e]); if (!b.isEmpty()) { b.expandByScalar(0.03); const h = new THREE.Box3Helper(b, 0xf0b43c); h.material.depthTest = false; h.material.fog = false; h.renderOrder = 9; helpers.add(h); } }
      if (!t.data || !A.shown(e)) return;
      if (e.t === 'base' || e.t === 'spawn') {
        const s = e.t === 'base' ? 1 : 0.6, m = new THREE.Mesh(new THREE.ConeGeometry(0.35 * s, 1.1 * s, 4), new THREE.MeshBasicMaterial({ color: TEAM[e.team], fog: false }));
        m.rotation.set(-Math.PI / 2, 0, 0); m.position.y = 0.25; const g = new THREE.Group(); g.add(m); g.position.set(e.x, 0, e.z); g.rotation.y = e.yaw; helpers.add(g);
      } else if (e.pts) { if (e.pts.length > 1 && (on || t.cat === 'game')) lines(e.pts.map(p => new THREE.Vector3(p[0], on ? 0.4 : 0.25, p[1])), on ? 0xf0b43c : TEAM[e.team] || 0xc07be0); }
      else if (e.t === 'site') lines([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]].map(q => new THREE.Vector3(e.x + q[0] * e.w, 0.15, e.z + q[1] * e.d)), 0xffc454);
      else if ('lx' in e && on) lines([new THREE.Vector3(e.x, 1.5, e.z), new THREE.Vector3(e.lx, 1.2, e.lz)], 0xf0b43c);
    });
  };

  // ---------- kamera ve fare ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
  function aim(ev) { const r = cv.getBoundingClientRect(); setCam(); ray.setFromCamera({ x: (ev.clientX - r.left) / r.width * 2 - 1, y: 1 - (ev.clientY - r.top) / r.height * 2 }, camera); return ray.ray; }
  function pickAt(ev) {
    const r = aim(ev); let best = null, bd = Infinity;
    A.M.ents.forEach(e => {
      const t = T[e.t]; if (!A.free(e) || e.t === 'room' || e.pts || t.shape === 'none' || e.t === 'ceiling') return;
      const b = MapEd.bounds[e.id] || box([e]); if (b.isEmpty() || b.containsPoint(r.origin)) return;
      const q = b.clone().expandByScalar(0.03), p = r.intersectBox(q, tmp); if (!p) return;
      let d = p.distanceTo(r.origin); if (b.max.y - b.min.y < 0.1) d += 0.5;
      if (d < bd) { bd = d; best = { e, y: p.y }; }
    });
    const w = wallMesh && ray.intersectObject(wallMesh)[0]; if (best && w && w.distance < bd - 0.3) return null;      // duvarın arkası seçilmez
    return best;
  }
  const onGround = (ev, y) => { ground.constant = -y; return aim(ev).intersectPlane(ground, new THREE.Vector3()); };
  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  cv.addEventListener('pointerdown', ev => {
    if (!A.M) return; cv.focus();
    if (V3.walking) { if (document.pointerLockElement !== cv) { try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} drag = { walk: [ev.clientX, ev.clientY] }; } return; }
    try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    if (ev.button === 2 || ev.altKey) { drag = { look: [ev.clientX, ev.clientY] }; return; }
    if (ev.button === 1) { drag = { pan: [ev.clientX, ev.clientY] }; return; }
    const tool = A.tool;
    if (tool && T[tool]) { const p = onGround(ev, 0); if (p) MapEd.placeAt(tool, [p.x, p.z], ev.shiftKey); return; }
    const h = pickAt(ev);
    if (!h) { drag = { look: [ev.clientX, ev.clientY], empty: !ev.shiftKey, x: ev.clientX, y: ev.clientY }; return; }
    A.inGroup = ev.ctrlKey; if (ev.shiftKey) A.pick([h.e.id], true); else if (!A.sel.has(h.e.id)) A.pick([h.e.id]); A.inGroup = false;
    const p = onGround(ev, h.y); drag = p && { move: p, y: h.y, last: [0, 0], x: ev.clientX, y0: ev.clientY, room: A.selected().some(e => T[e.t].int) };
  });
  cv.addEventListener('pointermove', ev => {
    if (V3.walking) {
      if (document.pointerLockElement === cv) turnHead(ev.movementX, ev.movementY); else if (drag && drag.walk) { turnHead(ev.clientX - drag.walk[0], ev.clientY - drag.walk[1]); drag.walk = [ev.clientX, ev.clientY]; }
      return;
    }
    if (!drag) return; needs = 2;
    if (drag.look) { cam.yaw -= (ev.clientX - drag.look[0]) * 0.005; cam.pitch = Math.max(-1.55, Math.min(1.55, cam.pitch - (ev.clientY - drag.look[1]) * 0.005)); drag.look = [ev.clientX, ev.clientY]; return; }
    if (drag.pan) { const k = Math.max(0.01, Math.abs(cam.y) * 0.0018), dx = (ev.clientX - drag.pan[0]) * k, dy = (ev.clientY - drag.pan[1]) * k; cam.x -= Math.cos(cam.yaw) * dx + Math.sin(cam.yaw) * dy; cam.z -= -Math.sin(cam.yaw) * dx + Math.cos(cam.yaw) * dy; drag.pan = [ev.clientX, ev.clientY]; return; }
    if (drag.move) {
      if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y0) < 5) return; drag.moved = true;
      const p = onGround(ev, drag.y); if (!p) return;
      const step = drag.room ? 1 : A.snap, dx = A.round(p.x - drag.move.x, step), dz = A.round(p.z - drag.move.z, step);
      if (Math.abs(dx) > 400 || Math.abs(dz) > 400) return;
      A.selected().forEach(e => { if (A.free(e)) S.move(e, dx - drag.last[0], dz - drag.last[1]); }); drag.last = [dx, dz]; V3.refresh(); A.emit('live');
    }
  });
  cv.addEventListener('pointerup', ev => { const d = drag; drag = null; if (!d) return; if (d.empty && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < 4) A.pick([]); if (d.moved && !A.commit()) A.build(); });
  cv.addEventListener('wheel', ev => { ev.preventDefault(); if (V3.walking) return; const f = look(), k = -ev.deltaY * 0.0012 * Math.max(4, Math.abs(cam.y) + 4); cam.x += f.x * k; cam.y += f.y * k; cam.z += f.z * k; needs = 2; }, { passive: false });
  cv.addEventListener('blur', () => { for (const k in keys3) delete keys3[k]; for (const k in walkKeys) delete walkKeys[k]; });
  const WALK_KEYS = { KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'walk', ControlLeft: 'crouch', KeyC: 'crouch' };
  cv.addEventListener('keydown', ev => {
    if (V3.walking) { if (WALK_KEYS[ev.code]) { walkKeys[WALK_KEYS[ev.code]] = true; ev.preventDefault(); ev.stopPropagation(); } return; }
    if (ev.ctrlKey || ev.metaKey) return;
    if (/^(Key[WASDQE])$/.test(ev.code)) { keys3[ev.code] = true; keys3.fast = ev.shiftKey; ev.preventDefault(); ev.stopPropagation(); }
  });
  window.addEventListener('keyup', ev => { delete keys3[ev.code]; if (ev.code.indexOf('Shift') === 0) keys3.fast = false; if (WALK_KEYS[ev.code]) delete walkKeys[WALK_KEYS[ev.code]]; });

  // ---------- haritada yürü (oyunun game/player/movement.js dosyasıyla) ----------
  function turnHead(dx, dy) { player.yaw -= dx * 0.0022; player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - dy * 0.0022)); }
  V3.walk = function (on) {
    if (on === V3.walking) return;
    if (on) {
      if (!A.M || A.buildError) return;
      const e = A.selected().find(q => q.t === 'base' || q.t === 'spawn') || A.M.ents.find(q => q.t === 'base');
      if (!e) { MapEd.toast('Yürümek için bir takım üssü gerekli.', 'err'); return; }
      Object.assign(player, { x: e.x, y: 0, z: e.z, vx: 0, vy: 0, vz: 0, yaw: e.yaw, pitch: 0, hp: 100, crouch: 0, grounded: true }); ladder = null; paused = false; menuOpen = false;
      V3.walking = true; cv.focus(); try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {}
    } else {
      V3.walking = false; paused = true; if (document.pointerLockElement === cv) document.exitPointerLock();
      cam.x = player.x; cam.y = player.y + EYE; cam.z = player.z; cam.yaw = player.yaw; cam.pitch = player.pitch;      // yürüdüğün yerde, aynı bakışla kal
      for (const k in walkKeys) delete walkKeys[k];
    }
    document.body.classList.toggle('walking', V3.walking); V3.refresh(); A.emit('walk');
  };
  document.addEventListener('pointerlockchange', () => { if (V3.walking && document.pointerLockElement !== cv && V3.hadLock) V3.walk(false); V3.hadLock = document.pointerLockElement === cv; });
  function areaName() { let n = '', a = Infinity; ROOMS.forEach(r => { if (player.x >= r.x && player.x < r.x + r.w && player.z >= r.z && player.z < r.z + r.d && r.w * r.d < a) { a = r.w * r.d; n = r.name; } }); return n; }

  function setCam() {
    if (V3.walking) { camera.position.set(player.x, player.y + EYE - player.crouch * 0.5 - stepEase, player.z); camera.rotation.set(player.pitch, player.yaw, 0); }
    else { camera.position.set(cam.x, cam.y, cam.z); camera.rotation.set(cam.pitch, cam.yaw, 0); }
    camera.updateMatrixWorld();
  }
  function render() {
    const f = THEMES[A.M && A.M.theme] || THEMES.sand, on = V3.walking || V3.fog; scene.fog.near = on ? f.fogNear : 5000; scene.fog.far = on ? f.fogFar : 9000;
    setCam(); sky.position.copy(camera.position); renderer.render(scene, camera);
  }
  let hud = '';
  V3.tick = function (dt) {
    if (V3.walking) {
      dt = Math.min(dt, 0.05); const n = Math.ceil(dt / 0.012); for (let i = 0; i < n; i++) updatePlayer(dt / n);
      needs = 2; const s = areaName() + ' · x ' + player.x.toFixed(1) + '  z ' + player.z.toFixed(1) + '  y ' + player.y.toFixed(2); if (s !== hud) { hud = s; document.getElementById('walkInfo').textContent = s; }
    } else if (keys3.KeyW || keys3.KeyA || keys3.KeyS || keys3.KeyD || keys3.KeyQ || keys3.KeyE) {
      const v = (keys3.fast ? 45 : 16) * dt, k = (keys3.KeyW ? 1 : 0) - (keys3.KeyS ? 1 : 0), s = (keys3.KeyD ? 1 : 0) - (keys3.KeyA ? 1 : 0), f = look();
      cam.x += (f.x * k + Math.cos(cam.yaw) * s) * v; cam.z += (f.z * k - Math.sin(cam.yaw) * s) * v; cam.y += (f.y * k + (keys3.KeyE ? 1 : 0) - (keys3.KeyQ ? 1 : 0)) * v; needs = 2;
    }
    if (needs > 0 && pane.offsetParent) { needs--; render(); }
  };
  // önizleme resmi: işaretler olmadan, oyundaki sisle
  V3.shot = function (w, h, q) {
    const fog = V3.fog, pr = renderer.getPixelRatio(); V3.fog = true; V3.clean = true; V3.refresh();
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render();
    const url = cv.toDataURL('image/jpeg', q || 0.88);
    V3.fog = fog; V3.clean = false; renderer.setPixelRatio(pr); V3.resize(); V3.refresh();
    return url;
  };
  V3.cam = cam;
  A.on(w => { if (w === 'fit') V3.focus(); if (w === 'build' || w === 'sel' || w === 'view' || w === 'live') V3.refresh(); });
})();
