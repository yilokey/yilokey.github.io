/* HARİTA EDİTÖRÜ · Yukarıdan görünüş
   Çizim, seçme, taşıma, boyutlandırma ve yeni nesne koyma. Yukarısı kuzey (-Z), oyundaki radarla aynı. */
'use strict';

(function () {
  const A = MapEd.app, T = MapEd.types, S = MapEd.shape;
  const cv = document.getElementById('view2d'), g = cv.getContext('2d'), V = MapEd.view = { x: 0, z: 0, s: 14 };
  const TEAM = { blue: '#4a9eff', red: '#ff5a4a' };
  let W = 1, H = 1, drag = null, mouse = [0, 0], over = null, draft = null, measure = null, dirty = true, space = false;
  const sx = x => (x - V.x) * V.s + W / 2, sz = z => (z - V.z) * V.s + H / 2;
  const wx = p => (p - W / 2) / V.s + V.x, wz = p => (p - H / 2) / V.s + V.z;
  V.redraw = () => { dirty = true; };
  V.mouse = () => mouse;

  V.resize = function () { const r = cv.parentNode.getBoundingClientRect(), k = devicePixelRatio || 1; W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * k); cv.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0); dirty = true; };
  V.fit = function (L) {
    const R = (L && L.length ? L : A.M.ents.filter(e => e.t === 'room')).map(S.rect).filter(Boolean); if (!R.length) { V.x = V.z = 0; V.s = 14; dirty = true; return; }
    const x0 = Math.min(...R.map(r => r[0])), x1 = Math.max(...R.map(r => r[2])), z0 = Math.min(...R.map(r => r[1])), z1 = Math.max(...R.map(r => r[3]));
    V.x = (x0 + x1) / 2; V.z = (z0 + z1) / 2; V.s = Math.max(1.5, Math.min(70, Math.min(W / (x1 - x0 + 6), H / (z1 - z0 + 6)))); dirty = true;
  };

  // ---------- çizim ----------
  const css = c => '#' + (c >>> 0).toString(16).padStart(6, '0');
  function tag(s, x, z, color, bg) {
    g.font = '11px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(s).width;
    g.fillStyle = bg || 'rgba(16,19,23,0.78)'; g.fillRect(x - w / 2 - 4, z - 8, w + 8, 16); g.fillStyle = color || '#e6ebf0'; g.fillText(s, x, z);
  }
  function arrow(x, z, yaw, r, color) {
    g.save(); g.translate(x, z); g.rotate(-yaw); g.fillStyle = color; g.beginPath(); g.moveTo(0, -r * 1.5); g.lineTo(r, r); g.lineTo(0, r * 0.45); g.lineTo(-r, r); g.closePath(); g.fill(); g.restore();
  }
  function draw() {
    dirty = false;
    if (!A.M) return;
    const th = THEMES[A.M.theme] || THEMES.sand;
    g.fillStyle = '#14171b'; g.fillRect(0, 0, W, H);
    const L = A.M.ents.filter(A.shown), rooms = L.filter(e => e.t === 'room');
    g.fillStyle = th.miniFloor; g.globalAlpha = 0.5;
    rooms.forEach(e => g.fillRect(sx(e.x), sz(e.z), e.w * V.s, e.d * V.s));
    g.globalAlpha = 1;
    gridLines();
    if (V.s > 5) { g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = 1; rooms.forEach(e => g.strokeRect(sx(e.x), sz(e.z), e.w * V.s, e.d * V.s)); }
    walls();
    L.filter(e => T[e.t].cat === 'ground' || e.t === 'l_plate').forEach(thing);
    L.filter(e => e.t !== 'room' && !T[e.t].data && T[e.t].cat !== 'ground' && e.t !== 'l_plate').forEach(thing);
    if (V.s > 6) rooms.forEach(e => { const c = S.center(e); g.font = '11px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (g.measureText(e.name).width < e.w * V.s) { g.fillStyle = 'rgba(255,255,255,0.62)'; g.fillText(e.name, sx(c[0]), sz(c[1])); } });
    L.filter(e => T[e.t].data).forEach(info);
    marks();
    if (over && !drag && !A.sel.has(over.id) && !A.tool) { const r = S.rect(over); if (r && !over.pts) { g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.strokeRect(sx(r[0]), sz(r[1]), (r[2] - r[0]) * V.s, (r[3] - r[1]) * V.s); } }
    if (drag && drag.box) { const b = drag.box; g.fillStyle = 'rgba(240,180,60,0.12)'; g.strokeStyle = '#f0b43c'; g.lineWidth = 1; g.fillRect(sx(b[0]), sz(b[1]), (b[2] - b[0]) * V.s, (b[3] - b[1]) * V.s); g.strokeRect(sx(b[0]), sz(b[1]), (b[2] - b[0]) * V.s, (b[3] - b[1]) * V.s); if (drag.size) tag(Math.abs(b[2] - b[0]).toFixed(1) + ' × ' + Math.abs(b[3] - b[1]).toFixed(1) + ' m', sx((b[0] + b[2]) / 2), sz(Math.max(b[1], b[3])) + 14, '#f0b43c'); }
    if (draft) { const p = draft.pts.concat([snapPt(mouse)]); line(p, '#f0b43c', 2); p.forEach(q => dot(q[0], q[1], 4, '#f0b43c')); }
    if (measure) { line([measure.a, measure.b], '#f0b43c', 2); tag(Math.hypot(measure.a[0] - measure.b[0], measure.a[1] - measure.b[1]).toFixed(2) + ' m', sx((measure.a[0] + measure.b[0]) / 2), sz((measure.a[1] + measure.b[1]) / 2) - 14, '#f0b43c'); }
    compass();
  }
  function gridLines() {
    const step = V.s >= 14 ? 1 : V.s >= 5 ? 5 : 10, big = step === 1 ? 5 : step * 5;
    const x0 = Math.floor(wx(0) / step) * step, z0 = Math.floor(wz(0) / step) * step;
    [[step, 'rgba(255,255,255,0.045)'], [big, 'rgba(255,255,255,0.10)']].forEach(([q, c]) => {
      g.strokeStyle = c; g.lineWidth = 1; g.beginPath();
      for (let x = Math.floor(x0 / q) * q; x <= wx(W); x += q) { const p = Math.round(sx(x)) + 0.5; g.moveTo(p, 0); g.lineTo(p, H); }
      for (let z = Math.floor(z0 / q) * q; z <= wz(H); z += q) { const p = Math.round(sz(z)) + 0.5; g.moveTo(0, p); g.lineTo(W, p); }
      g.stroke();
    });
    g.strokeStyle = 'rgba(240,180,60,0.28)'; g.beginPath(); g.moveTo(Math.round(sx(0)) + 0.5, 0); g.lineTo(Math.round(sx(0)) + 0.5, H); g.moveTo(0, Math.round(sz(0)) + 0.5); g.lineTo(W, Math.round(sz(0)) + 0.5); g.stroke();
  }
  function walls() {                                // oyundaki duvarlar: yürünen yerin sınırı
    if (!grid || !A.layers.room.show) return;
    g.strokeStyle = '#e8edf2'; g.lineWidth = Math.max(1.5, WALL_T * V.s); g.beginPath();
    for (let i = 0; i <= GW; i++) for (let j = 0; j <= GD; j++) {
      const x = GX + i, z = GZ + j, c = walkable(x, z);
      if (c !== walkable(x - 1, z)) { g.moveTo(sx(x), sz(z)); g.lineTo(sx(x), sz(z + 1)); }
      if (c !== walkable(x, z - 1)) { g.moveTo(sx(x), sz(z)); g.lineTo(sx(x + 1), sz(z)); }
    }
    g.globalAlpha = 0.85; g.stroke(); g.globalAlpha = 1;
  }
  function colorOf(e) {
    if (typeof e.color === 'number') return css(e.color);
    if (e.t === 'l_gold') return '#d9a72a';
    if (e.mat && typeof e.mat === 'object' && !Array.isArray(e.mat) && e.mat.color !== 0xffffff) return css(e.mat.color);
    return MapEd.cats[T[e.t].cat][1];
  }
  function thing(e) {
    const r = S.rect(e); if (!r) return;
    const x = sx(r[0]), z = sz(r[1]), w = Math.max(2, (r[2] - r[0]) * V.s), d = Math.max(2, (r[3] - r[1]) * V.s), c = colorOf(e), t = T[e.t];
    if (x > W || z > H || x + w < 0 || z + d < 0) return;
    const flat = t.cat === 'ground' || e.t === 'l_plate', soft = e.roof === true || ['d_roof', 'deck', 'l_dark', 'v_house', 'd_house', 'ceiling'].indexOf(e.t) >= 0;
    if (e.t === 'ceiling') { g.setLineDash([6, 5]); g.strokeStyle = c; g.strokeRect(x, z, w, d); g.setLineDash([]); return; }
    g.fillStyle = c; g.globalAlpha = flat ? 0.3 : t.cat === 'raw' ? 0.25 : soft ? 0.35 : 0.85;
    const round = ['barrel', 'column', 'v_tree', 'v_hay', 'v_fountain', 'v_well', 'd_palm', 'd_minaret', 'v_mill', 'light', 'v_lamp'].indexOf(e.t) >= 0;
    g.beginPath(); if (round) g.ellipse(x + w / 2, z + d / 2, w / 2, d / 2, 0, 0, 7); else g.rect(x, z, w, d); g.fill();
    g.globalAlpha = 1; g.strokeStyle = MapEd.errors[e.id] ? '#ff4a36' : 'rgba(0,0,0,0.55)'; g.lineWidth = MapEd.errors[e.id] ? 2 : 1; g.stroke();
    if (e.t === 'gate' || e.t === 'd_gate' || e.t === 'opening') {   // geçiş yeri
      const along = e.t === 'd_gate' ? e.axis === 'x' : e.w >= e.d, a = e.t === 'd_gate' ? e.o1 : (along ? e.x : e.z) + e.at, b = e.t === 'd_gate' ? e.o2 : a + e.open;
      g.fillStyle = '#5b6570'; if (along) g.fillRect(sx(a), z, (b - a) * V.s, d); else g.fillRect(x, sz(a), w, (b - a) * V.s);
    }
    if (e.t === 'ramp' || e.t === 'stairs' || e.t === 'r_ramp') {
      const dir = e.t === 'r_ramp' ? ((e.yB - e.yA) * (e.zB - e.zA) > 0 ? 's' : 'n') : e.t === 'ramp' ? (e.dir > 0 ? 's' : 'n') : e.dir;
      arrow(x + w / 2, z + d / 2, { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }[dir], Math.min(w, d, 40) * 0.2, 'rgba(20,23,27,0.8)');
    }
    if (typeof e.rot === 'number' && V.s > 9) arrow(sx(e.x), sz(e.z), e.rot, 4, 'rgba(20,23,27,0.75)');
    if (V.s > 24 && !flat && w > 34 && t.cat !== 'raw') { const y = e.y0 || 0, top = e.h ? MapEd.r4(y + e.h) : e.y; if (top) { g.fillStyle = 'rgba(15,18,22,0.85)'; g.font = '10px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(top + ' m', x + w / 2, z + d / 2); } }
  }
  function line(p, color, w, dash) { g.strokeStyle = color; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); p.forEach((q, i) => i ? g.lineTo(sx(q[0]), sz(q[1])) : g.moveTo(sx(q[0]), sz(q[1]))); g.stroke(); g.setLineDash([]); }
  function dot(x, z, r, c) { g.fillStyle = c; g.beginPath(); g.arc(sx(x), sz(z), r, 0, 7); g.fill(); }
  function info(e) {
    const on = A.sel.has(e.id), some = A.sel.size > 0, a = on ? 1 : some ? 0.45 : 0.8;
    g.globalAlpha = a;
    const c = TEAM[e.team] || MapEd.cats.tactic[1];
    if (e.pts) {
      line(e.pts, c, on ? 3 : 1.5, e.t === 'lane' ? [7, 4] : null);
      if (on || V.s > 9) e.pts.forEach((p, i) => dot(p[0], p[1], on ? 4 : 2.5, e.t === 'lane' && i === e.stage ? '#f0b43c' : c));
      if (e.pts.length > 1 && on) { const p = e.pts[e.pts.length - 2], q = e.pts[e.pts.length - 1]; arrow(sx(q[0]), sz(q[1]), Math.atan2(-(q[0] - p[0]), -(q[1] - p[1])), 6, c); }
      if (e.t === 'lane' && e.pts.length) { const p = e.pts[Math.min(e.stage, e.pts.length - 1)]; tag(e.key + ' → ' + e.site, sx(p[0]), sz(p[1]) - 14, c); }
    } else if (e.t === 'base' || e.t === 'spawn') {
      const r = e.t === 'base' ? 9 : 5.5;
      arrow(sx(e.x), sz(e.z), e.yaw, r, c);
      if (e.t === 'base') { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(sx(e.x), sz(e.z), 15, 0, 7); g.stroke(); }
    } else if (e.t === 'site') {
      g.fillStyle = 'rgba(255,196,84,0.16)'; g.strokeStyle = '#ffc454'; g.lineWidth = 2; g.fillRect(sx(e.x), sz(e.z), e.w * V.s, e.d * V.s); g.strokeRect(sx(e.x), sz(e.z), e.w * V.s, e.d * V.s);
      g.fillStyle = '#ffc454'; g.font = 'bold ' + Math.max(12, Math.min(40, V.s * 2)) + 'px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.site, sx(e.x + e.w / 2), sz(e.z + e.d / 2));
    } else if (e.t === 'label') tag(e.text, sx(e.x), sz(e.z), '#e8eef5');
    else {
      const col = { guard: '#ff8f7f', peek: '#ffb35c', post: '#7fc4ff', plant: '#ffc454', nade: '#b7e07a', retake: '#ff7fb0' }[e.t], x = sx(e.x), z = sz(e.z);
      if ('lx' in e) { const k = Math.atan2(-(e.lx - e.x), -(e.lz - e.z)); if (on) line([[e.x, e.z], [e.lx, e.lz]], col, 1, [3, 4]); arrow(x, z, k, 6, col); } else dot(e.x, e.z, 5, col);
      if (V.s > 13 || on) tag({ guard: 'savun', peek: 'bak', post: 'tut', plant: 'kur', nade: { smoke: 'sis', flash: 'flaş', he: 'HE' }[e.kind], retake: 'toplan' }[e.t] + ' ' + (e.site === 'mid' ? 'orta' : e.site), x, z - 14, col);
    }
    g.globalAlpha = 1;
  }
  function marks() {
    const L = A.selected(); if (!L.length) return;
    g.strokeStyle = '#f0b43c'; g.lineWidth = 2;
    L.forEach(e => { const r = S.rect(e); if (r && !e.pts) g.strokeRect(sx(r[0]) - 1, sz(r[1]) - 1, (r[2] - r[0]) * V.s + 2, (r[3] - r[1]) * V.s + 2); });
    if (L.length === 1 && A.free(L[0])) S.handles(L[0]).forEach(h => {
      const [x, z] = hpos(L[0], h);
      if (h.round) { const c = L[0]; g.strokeStyle = 'rgba(240,180,60,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(sx(c.x), sz(c.z)); g.lineTo(x, z); g.stroke(); }
      g.fillStyle = h.pt === A.pt && h.pt !== undefined ? '#f0b43c' : '#14171b'; g.strokeStyle = '#f0b43c'; g.lineWidth = 1.5; g.beginPath();
      if (h.round || h.pt !== undefined) g.arc(x, z, 5, 0, 7); else g.rect(x - 4, z - 4, 8, 8);
      g.fill(); g.stroke();
    });
    if (L.length === 1 && S.sizable(L[0]) && drag) { const r = S.rect(L[0]); tag((r[2] - r[0]).toFixed(1) + ' × ' + (r[3] - r[1]).toFixed(1) + ' m', sx((r[0] + r[2]) / 2), sz(r[3]) + 14, '#f0b43c'); }
  }
  function compass() {
    g.fillStyle = 'rgba(230,235,240,0.75)'; g.font = 'bold 11px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', W - 20, 14); g.beginPath(); g.moveTo(W - 20, 21); g.lineTo(W - 15, 33); g.lineTo(W - 25, 33); g.closePath(); g.fill();
    const m = [1, 2, 5, 10, 20, 50].find(q => q * V.s > 50) || 50; g.fillRect(12, H - 14, m * V.s, 2); g.textAlign = 'left'; g.font = '11px "Segoe UI", sans-serif'; g.fillText(m + ' m', 12, H - 23);
  }

  // ---------- fare ----------
  function toSeg(p, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], q = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * q, p[1] - a[1] - dz * q); }
  function hits(p) {
    const pad = 5 / V.s, L = [];
    A.M.ents.forEach(e => {
      if (!A.free(e) || T[e.t].shape === 'none') return;
      if (e.pts) { for (let i = 1; i < e.pts.length; i++) if (toSeg(p, e.pts[i - 1], e.pts[i]) < pad * 1.3) { L.push([0.5, e]); return; } return; }
      const r = S.rect(e), q = T[e.t].data && e.t !== 'site' ? Math.max(pad * 2 - 0.4, 0) : pad * 0.4;
      if (p[0] > r[0] - q && p[0] < r[2] + q && p[1] > r[1] - q && p[1] < r[3] + q) L.push([(e.t === 'room' ? 1e6 : e.t === 'ceiling' || e.t === 'l_plate' || e.t === 'tint' ? 1e5 : T[e.t].data && e.t !== 'site' ? 0 : 1) + (r[2] - r[0]) * (r[3] - r[1]), e]);
    });
    return L.sort((a, b) => a[0] - b[0]).map(q => q[1]);
  }
  const stepOf = t => t && T[t] && T[t].int ? 1 : A.snap;
  function snapPt(p, t, off) { return off ? p.map(MapEd.r4) : [A.round(p[0], stepOf(t)), A.round(p[1], stepOf(t))]; }
  // ekranda küçük kalan nesnede tutamaklar dışarı açılır; yoksa ortasından tutup taşımak olmaz
  function hpos(e, h) {
    let x = sx(h.x), z = sz(h.z); if (h.round || h.pt !== undefined || !S.sizable(e)) return [x, z];
    const r = S.rect(e), px = Math.max(0, (40 - (r[2] - r[0]) * V.s) / 2), pz = Math.max(0, (40 - (r[3] - r[1]) * V.s) / 2), c = S.center(e);
    return [x + Math.sign(MapEd.r4(h.x - c[0])) * px, z + Math.sign(MapEd.r4(h.z - c[1])) * pz];
  }
  function handleAt(px, pz) { const L = A.selected(); if (L.length !== 1 || !A.free(L[0])) return null; return S.handles(L[0]).filter(h => { const q = hpos(L[0], h); return Math.hypot(q[0] - px, q[1] - pz) < 9; }).sort((a, b) => (b.round ? 1 : 0) - (a.round ? 1 : 0))[0] || null; }
  const at = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };

  cv.addEventListener('contextmenu', ev => ev.preventDefault());
  cv.addEventListener('wheel', ev => { ev.preventDefault(); const p = at(ev), a = [wx(p[0]), wz(p[1])]; V.s = Math.max(1.2, Math.min(140, V.s * Math.exp(-ev.deltaY * 0.0013))); V.x += a[0] - wx(p[0]); V.z += a[1] - wz(p[1]); dirty = true; }, { passive: false });
  cv.addEventListener('pointerdown', ev => {
    if (!A.M) return;
    cv.focus(); try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    const p = at(ev), w = mouse = [wx(p[0]), wz(p[1])];
    if (ev.button === 1 || ev.button === 2 || space) { drag = { pan: p, x: V.x, z: V.z }; if (ev.button === 2) drag.right = true; return; }
    if (ev.button) return;
    const tool = A.tool;
    if (tool === 'measure') { const q = snapPt(w, 0, ev.altKey); measure = { a: q, b: q }; drag = { measure: true }; return; }
    if (tool === 'cut') { const q = snapPt(w, 'room'); drag = { cut: true, size: true, box: [q[0], q[1], q[0], q[1]] }; dirty = true; return; }
    if (tool) {
      const t = T[tool].alias ? T[T[tool].alias] : T[tool], q = snapPt(w, t.id, ev.altKey);
      if (t.shape === 'path') {
        if (!draft) draft = { type: tool, pts: [] };
        const last = draft.pts[draft.pts.length - 1]; if (!last || Math.hypot(last[0] - q[0], last[1] - q[1]) > 0.2) draft.pts.push(q);
        if (ev.detail > 1) V.finishPath();
        dirty = true; return;
      }
      drag = { place: tool, t, a: q, box: ['rect', 'crect', 'len'].indexOf(t.shape) >= 0 ? [q[0], q[1], q[0], q[1]] : null, size: true, b: q }; dirty = true; return;
    }
    const h = handleAt(p[0], p[1]);
    if (h) { A.pt = h.pt === undefined ? -1 : h.pt; drag = { h, e: A.selected()[0], from: w, h0: [h.x, h.z] }; dirty = true; return; }
    const L = hits(w); let e = L[0];
    if (ev.detail > 1 && e && e.pts && A.sel.has(e.id)) {       // yola çift tık: araya nokta
      let best = 1, bd = 1e9; for (let i = 1; i < e.pts.length; i++) { const d = toSeg(w, e.pts[i - 1], e.pts[i]); if (d < bd) { bd = d; best = i; } }
      e.pts.splice(best, 0, snapPt(w, 0, ev.altKey)); if (e.t === 'lane' && best <= e.stage) e.stage++; A.pt = best; A.commit(); return;
    }
    if (!e) { drag = { select: true, box: [w[0], w[1], w[0], w[1]], add: ev.shiftKey, px: p }; return; }
    A.inGroup = ev.ctrlKey || ev.metaKey;
    const already = A.sel.has(e.id) || L.some(o => A.sel.has(o.id));
    if (ev.shiftKey) { A.pick([e.id], true); A.inGroup = false; if (!A.sel.has(e.id)) return; }
    else if (!already) A.pick([e.id]);
    // seçili olanın üstüne yeniden tıklandıysa ve sürüklenmezse: alttakine geç
    const cur = L.findIndex(o => A.sel.has(o.id)), next = already && !ev.shiftKey && L.length ? L[(cur + 1) % L.length] : null;
    A.inGroup = false;
    drag = { move: true, from: w, px: p, last: [0, 0], next, copy: ev.altKey, room: A.selected().some(o => T[o.t].int) };
  });
  cv.addEventListener('pointermove', ev => {
    if (!A.M) return;
    const p = at(ev), w = mouse = [wx(p[0]), wz(p[1])]; MapEd.status && MapEd.status(w);
    if (!drag) { const h = !A.tool && handleAt(p[0], p[1]), o = A.tool || h ? null : hits(w)[0] || null; cv.style.cursor = space ? 'grab' : A.tool ? 'crosshair' : h ? h.cur : o ? 'move' : 'default'; if (o !== over || draft) { over = o; dirty = true; } return; }
    dirty = true;
    if (drag.pan) { V.x = drag.x - (p[0] - drag.pan[0]) / V.s; V.z = drag.z - (p[1] - drag.pan[1]) / V.s; if (Math.hypot(p[0] - drag.pan[0], p[1] - drag.pan[1]) > 4) drag.moved = true; return; }
    if (drag.measure) { measure.b = snapPt(w, 0, ev.altKey); return; }
    if (drag.select) { drag.box[2] = w[0]; drag.box[3] = w[1]; return; }
    if (drag.cut) { const q = snapPt(w, 'room'); drag.box[2] = q[0]; drag.box[3] = q[1]; return; }
    if (drag.place) { const q = snapPt(w, drag.t.id, ev.altKey); drag.b = q; if (drag.box) { drag.box[2] = q[0]; drag.box[3] = q[1]; } return; }
    if (drag.h) {
      if (drag.h.free) drag.h.set(w[0], w[1], ev.shiftKey || ev.altKey);
      else { const q = [drag.h0[0] + w[0] - drag.from[0], drag.h0[1] + w[1] - drag.from[1]], s = snapPt(q, drag.e.t, ev.altKey && !T[drag.e.t].int); drag.h.set(s[0], s[1]); }
      drag.moved = true; A.emit('live'); return;
    }
    if (drag.move) {
      if (!drag.moved && Math.hypot(p[0] - drag.px[0], p[1] - drag.px[1]) < 4) return;
      if (!drag.moved) { drag.moved = true; if (drag.copy) copyDrag(); }
      let dx = w[0] - drag.from[0], dz = w[1] - drag.from[1];
      if (ev.shiftKey) { if (Math.abs(dx) > Math.abs(dz)) dz = 0; else dx = 0; }
      const step = drag.room ? 1 : ev.altKey && !drag.copy ? 0.01 : A.snap; dx = A.round(dx, step); dz = A.round(dz, step);
      A.selected().forEach(e => { if (A.free(e)) S.move(e, dx - drag.last[0], dz - drag.last[1]); }); drag.last = [dx, dz]; A.emit('live');
    }
  });
  function copyDrag() {                              // Alt ile sürükle: kopyası taşınır, aslı kalır
    const commit = A.commit; A.commit = () => {}; try { A.duplicate(0, 0); } finally { A.commit = commit; }
  }
  cv.addEventListener('pointerup', ev => {
    const d = drag, w = mouse; drag = null; dirty = true; if (!d) return;
    if (d.pan) { if (d.right && !d.moved) { if (draft) V.finishPath(); else if (A.tool) A.setTool(null); } return; }
    if (d.measure) return;
    if (d.select) {
      const b = [Math.min(d.box[0], d.box[2]), Math.min(d.box[1], d.box[3]), Math.max(d.box[0], d.box[2]), Math.max(d.box[1], d.box[3])];
      if ((b[2] - b[0]) * V.s < 4 && (b[3] - b[1]) * V.s < 4) { if (!d.add) A.pick([]); return; }
      A.pick(A.M.ents.filter(e => { if (!A.free(e)) return false; const r = S.rect(e); return r && r[0] >= b[0] && r[1] >= b[1] && r[2] <= b[2] && r[3] <= b[3]; }).map(e => e.id), d.add); return;
    }
    if (d.cut) { const b = d.box, n = S.cut(A.M, [Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.max(b[0], b[2]), Math.max(b[1], b[3])]); if (n && b[0] !== b[2] && b[1] !== b[3]) { A.sel = new Set(); A.commit(); A.emit('sel'); } if (!ev.shiftKey) A.setTool(null); return; }
    if (d.place) { place(d, ev.shiftKey); return; }
    if (d.h) { A.commit(); A.emit('sel'); return; }
    if (d.move) { if (d.moved) { if (!A.commit()) A.build(); A.emit('sel'); } else if (d.next && !A.sel.has(d.next.id)) A.pick([d.next.id]); else if (d.next && A.sel.size > 1 && !d.next.g) A.pick([d.next.id]); }
  });
  cv.addEventListener('pointercancel', () => { drag = null; dirty = true; });
  cv.addEventListener('pointerleave', () => { over = null; dirty = true; });

  function place(d, keep) {
    const t = d.t, e = MapEd.make(d.place), a = d.a, b = d.b, far = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (T[e.t].once && A.M.ents.some(o => o.t === e.t)) { MapEd.toast('Bu süs haritada zaten var.'); A.setTool(null); return; }
    if (d.box && Math.abs(b[0] - a[0]) * V.s > 5 && Math.abs(b[1] - a[1]) * V.s > 5) {
      const r = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      if (t.shape === 'len') e.alongX = r[2] - r[0] >= r[3] - r[1];
      S.setRect(e, r);
      if (e.t === 'opening') { const L = Math.max(e.w, e.d); if (e.w >= e.d) e.d = Math.min(e.d, 0.6); else e.w = Math.min(e.w, 0.6); e.open = Math.min(2, MapEd.r4(L * 0.5)); e.at = MapEd.r4((L - e.open) / 2); }
      if (e.t === 'stairs') e.n = Math.max(1, Math.ceil(e.h / 0.4));
    } else if (t.shape === 'len' && far * V.s > 5) { e.alongX = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]); e.len = MapEd.r4(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); e.x = Math.min(a[0], e.alongX ? b[0] : a[0]); e.z = Math.min(a[1], e.alongX ? a[1] : b[1]); }
    else if (t.shape === 'rect') { const q = [a[0] - e.w / 2, a[1] - e.d / 2]; e.x = t.int ? Math.round(q[0]) : A.round(q[0]); e.z = t.int ? Math.round(q[1]) : A.round(q[1]); }
    else if (t.shape === 'seg') { if (far > 0.5) Object.assign(e, { x1: a[0], z1: a[1], x2: b[0], z2: b[1] }); else S.move(e, a[0], a[1]); }
    else if (t.shape === 'gate') S.move(e, a[0], a[1]);
    else if (t.shape !== 'none') { e.x = a[0]; if ('z' in e) e.z = a[1]; }
    if ('lx' in e) { e.lx = far > 0.5 ? b[0] : a[0]; e.lz = far > 0.5 ? b[1] : a[1] - 5; }
    const ang = typeof e.yaw === 'number' ? 'yaw' : typeof e.rot === 'number' ? 'rot' : '';
    if (ang && far > 0.5) e[ang] = MapEd.r4(Math.round(Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) / (Math.PI / 12)) * Math.PI / 12);
    if (['crate', 'metal', 'block', 'column', 'l_gold', 'solid'].indexOf(e.t) >= 0 && far * V.s < 5) { const y = A.topAt(e.t === 'column' ? e.x : e.x + e.w / 2, e.t === 'column' ? e.z : e.z + e.d / 2); if (y && y < 4) e.y0 = MapEd.r4(y); }      // kasanın üstüne tıklanırsa üstüne konur
    if (e.t === 'site' && A.M.ents.some(o => o.t === 'site' && o.site === 'A')) e.site = 'B';
    if (e.t === 'ceiling') e.h = A.M.wallH || 4.6;
    if (A.toolSet) Object.assign(e, A.toolSet);
    A.add(e); if (!keep) A.setTool(null);
  }
  MapEd.placeAt = function (type, p, keep) {
    const t = T[type].alias ? T[T[type].alias] : T[type], q = snapPt(p, t.id);
    if (t.shape === 'path') { MapEd.toast('Yolları üstten görünüşte çiz.'); return; }
    place({ place: type, t, a: q, b: q, box: null }, keep);
  };
  V.placeCenter = function (type) { place({ place: type, t: T[type].alias ? T[T[type].alias] : T[type], a: [A.round(V.x), A.round(V.z)], b: [A.round(V.x), A.round(V.z)], box: null }, false); };
  V.finishPath = function () { const d = draft; draft = null; dirty = true; if (d && d.pts.length > 1) { const e = MapEd.make(d.type, { pts: d.pts }); if (A.toolSet) Object.assign(e, A.toolSet); if (e.t === 'lane') { let i = 1; while (A.M.ents.some(o => o.key === e.site.toLowerCase() + i)) i++; e.key = e.site.toLowerCase() + i; e.stage = Math.max(0, Math.floor(d.pts.length * 0.6) - 1); } A.add(e); } A.setTool(null); };
  V.cancel = function () { if (draft) { draft = null; dirty = true; return true; } if (measure) { measure = null; dirty = true; if (A.tool === 'measure') A.setTool(null); return true; } return false; };
  V.popPoint = function () { if (!draft) return false; draft.pts.pop(); if (!draft.pts.length) draft = null; dirty = true; return true; };
  V.space = v => { space = v; cv.style.cursor = v ? 'grab' : 'default'; };
  V.drafting = () => !!draft;
  A.on(w => { if (w === 'fit') V.fit(); if (w === 'tool') { draft = null; if (A.tool !== 'measure') measure = null; cv.style.cursor = A.tool ? 'crosshair' : 'default'; } dirty = true; });
  V.tick = () => { if (dirty) draw(); };
})();
