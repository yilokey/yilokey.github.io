/* HARİTA EDİTÖRÜ · Durum
   Açık harita, seçim, geri alma, taslak kaydı ve düzenleme komutları. Değişiklik yapan her iş sonunda commit() çağırır. */
'use strict';

(function () {
  const T = MapEd.types, S = MapEd.shape, DRAFT = 'bs-map-editor:';
  const A = MapEd.app = { M: null, sel: new Set(), tool: null, pt: -1, snap: 0.5, layers: {}, undo: [], redo: [], saved: '', dirty: false, clip: null, issues: [] };
  Object.keys(MapEd.cats).forEach(c => { A.layers[c] = { show: true, lock: false }; });
  const subs = [];
  A.on = fn => subs.push(fn);
  A.emit = what => subs.forEach(fn => fn(what));          // model, sel, tool, view, build

  A.get = id => A.M.ents.find(e => e.id === id);
  A.selected = () => A.M.ents.filter(e => A.sel.has(e.id));
  A.shown = e => A.layers[T[e.t].cat].show && !(A.hidden && A.hidden.has(e.id));
  A.free = e => A.shown(e) && !A.layers[T[e.t].cat].lock;
  A.hidden = new Set();
  A.round = (v, step) => { const s = step || A.snap; return s ? MapEd.r4(Math.round(v / s) * s) : MapEd.r4(v); };

  // ---------- seçim ----------
  A.pick = function (ids, add) {
    const L = new Set(add ? A.sel : []);
    ids.forEach(id => {
      const e = A.get(id); if (!e) return;
      const mates = e.g && !A.inGroup ? A.M.ents.filter(o => o.g === e.g).map(o => o.id) : [id];
      if (add && A.sel.has(id)) mates.forEach(i => L.delete(i)); else mates.forEach(i => L.add(i));
    });
    A.sel = L; A.pt = -1; A.emit('sel');
  };

  // ---------- geri alma ----------
  const pack = () => JSON.stringify(A.M);
  A.commit = function () {
    const now = pack();
    if (now === A.saved) return false;
    A.undo.push(A.saved); if (A.undo.length > 120) A.undo.shift();
    A.saved = now; A.redo = []; A.dirty = true;
    changed();
    return true;
  };
  function jump(from, to) {
    if (!from.length) return;
    to.push(A.saved); A.saved = from.pop(); A.M = JSON.parse(A.saved); A.dirty = true;
    A.sel = new Set(Array.from(A.sel).filter(id => A.get(id))); A.pt = -1;
    changed(); A.emit('sel');
  }
  A.doUndo = () => jump(A.undo, A.redo);
  A.doRedo = () => jump(A.redo, A.undo);
  let draftT = 0;
  function changed() {
    A.emit('model'); A.build();
    clearTimeout(draftT); draftT = setTimeout(A.saveDraft, 500);
  }

  // ---------- taslaklar (tarayıcıda) ----------
  A.drafts = function () { try { return JSON.parse(localStorage.getItem(DRAFT + 'list') || '{}'); } catch (e) { return {}; } };
  A.saveDraft = function () {
    clearTimeout(draftT);
    if (!A.M || !A.dirty) return;
    try {
      const L = A.drafts(); L[A.M.id] = { name: A.M.name, at: Date.now() };
      localStorage.setItem(DRAFT + 'map:' + A.M.id, A.saved);
      localStorage.setItem(DRAFT + 'list', JSON.stringify(L)); localStorage.setItem(DRAFT + 'last', A.M.id);
      A.draftFail = false;
    } catch (e) { if (!A.draftFail) MapEd.toast('Taslak tarayıcıya kaydedilemedi (yer yok ya da kapalı). Haritayı JS olarak indir.', 'err'); A.draftFail = true; }
    A.emit('draft');
  };
  A.loadDraft = id => { const s = localStorage.getItem(DRAFT + 'map:' + id); return s ? JSON.parse(s) : null; };
  A.dropDraft = function (id) { const L = A.drafts(); delete L[id]; localStorage.setItem(DRAFT + 'list', JSON.stringify(L)); localStorage.removeItem(DRAFT + 'map:' + id); if (localStorage.getItem(DRAFT + 'last') === id) localStorage.removeItem(DRAFT + 'last'); };
  A.lastDraft = () => localStorage.getItem(DRAFT + 'last');
  window.addEventListener('beforeunload', () => A.saveDraft());

  // ---------- harita aç ----------
  A.open = function (M, o) {
    A.saveDraft();
    A.M = M; MapEd.seqFrom(M.ents);
    A.saved = pack(); A.undo = []; A.redo = []; A.sel = new Set(); A.hidden = new Set(); A.tool = null; A.pt = -1;
    A.dirty = !!(o && o.dirty);
    A.emit('open'); A.emit('model'); A.emit('sel'); A.build(true); A.emit('fit');
    if (A.dirty) A.saveDraft();
  };

  // ---------- önizleme ----------
  let buildT = 0;
  A.build = function (now) {
    clearTimeout(buildT);
    if (now) run(); else buildT = setTimeout(run, 60);
  };
  function run() {
    const t0 = performance.now();
    A.buildError = '';
    try { MapEd.preview(A.M); } catch (e) { A.buildError = e.message; console.error(e); }
    A.buildMs = Math.round(performance.now() - t0);
    try { A.issues = A.buildError ? [['err', 'Harita kurulamadı: ' + A.buildError]] : MapEd.validate(A.M); } catch (e) { console.error(e); A.issues = [['err', 'Denetim yapılamadı: ' + e.message]]; }
    A.emit('build');
  }

  // ---------- komutlar ----------
  A.add = function (e) { A.M.ents.push(e); A.sel = new Set([e.id]); A.pt = -1; A.commit(); A.emit('sel'); return e; };
  A.remove = function () {
    const L = A.selected(); if (!L.length) return;
    if (A.pt >= 0 && L.length === 1 && L[0].pts) {
      if (L[0].pts.length > 2) { L[0].pts.splice(A.pt, 1); if (L[0].t === 'lane') L[0].stage = Math.min(L[0].stage, L[0].pts.length - 1); A.pt = -1; A.commit(); return; }
    }
    const keep = L.filter(e => e.t === 'base');
    if (keep.length) MapEd.toast('Takım üssü silinemez, taşıyabilirsin.');
    A.M.ents = A.M.ents.filter(e => !A.sel.has(e.id) || e.t === 'base');
    A.sel = new Set(); A.commit(); A.emit('sel');
  };
  // kopya: grup da yenilenir; üs ve bir kez konabilen süsler kopyalanmaz
  function clone(L) {
    const g = {};
    return L.filter(e => e.t !== 'base' && !T[e.t].once).map(e => {
      const c = JSON.parse(JSON.stringify(e)); c.id = MapEd.newId();
      if (c.g) { if (!g[c.g]) { g[c.g] = MapEd.newId().replace('e', 'gg'); A.M.groups[g[c.g]] = A.groupName((A.clipGroups || A.M.groups)[c.g] || 'Grup'); } c.g = g[c.g]; }
      if (c.t === 'lane') { let i = 2; const k = c.key.replace(/\d+$/, ''); while (A.M.ents.some(o => o.key === k + i)) i++; c.key = k + i; }
      return c;
    });
  }
  A.groupName = function (s) { const used = Object.values(A.M.groups); if (used.indexOf(s) < 0) return s; s = s.replace(/ \d+$/, ''); let i = 2; while (used.indexOf(s + ' ' + i) >= 0) i++; return s + ' ' + i; };
  A.insert = function (L) { A.M.ents.push(...L); A.sel = new Set(L.map(e => e.id)); A.pt = -1; };
  A.duplicate = function (dx, dz) { A.clipGroups = null; const L = clone(A.selected()); L.forEach(e => S.move(e, dx, dz)); A.insert(L); A.commit(); A.emit('sel'); };
  A.copy = function () { const L = A.selected(); if (L.length) { A.clip = JSON.stringify({ L, G: A.M.groups }); MapEd.toast(L.length + ' nesne kopyalandı.'); } };
  A.paste = function (at) {
    if (!A.clip) return;
    const c = JSON.parse(A.clip); A.clipGroups = c.G; const L = clone(c.L); A.clipGroups = null;
    if (!L.length) return;
    const P = L.map(S.center).filter(Boolean), mx = P.reduce((s, p) => s + p[0], 0) / (P.length || 1), mz = P.reduce((s, p) => s + p[1], 0) / (P.length || 1);
    const dx = at ? Math.round(at[0] - mx) : 1, dz = at ? Math.round(at[1] - mz) : 1;
    L.forEach(e => S.move(e, dx, dz)); A.insert(L); A.commit(); A.emit('sel');
  };
  A.nudge = function (dx, dz, dy) { const L = A.selected(); if (!L.length) return; L.forEach(e => S.move(e, dx, dz, dy)); A.commit(); };
  function middle(L) {
    const R = L.map(S.rect).filter(Boolean); if (!R.length) return [0, 0];
    return [(Math.min(...R.map(r => r[0])) + Math.max(...R.map(r => r[2]))) / 2, (Math.min(...R.map(r => r[1])) + Math.max(...R.map(r => r[3]))) / 2];
  }
  A.turn = function (op) {
    const L = A.selected(); if (!L.length) return;
    let c = middle(L); const step = L.some(e => T[e.t].int) ? 0.5 : 0.05; c = c.map(v => Math.round(v / step) * step);
    if (op === 'r90' && L.some(e => T[e.t].int) && Math.abs(c[0] % 1) !== Math.abs(c[1] % 1)) c[0] = Math.floor(c[0]) + Math.abs(c[1] % 1);      // odalar tam metrede kalsın
    const no = L.filter(e => !S.turn(e, op, c[0], c[1]));
    if (no.length) MapEd.toast('Bu yöne dönemeyen ' + no.length + ' parça yerinde kaldı (rampa ve merdiven tek eksende çalışır).');
    A.commit();
  };
  // haritanın merkezi: iki üssün ortası
  A.mapCenter = function () { const b = A.M.ents.filter(e => e.t === 'base'); return b.length === 2 ? [(b[0].x + b[1].x) / 2, (b[0].z + b[1].z) / 2].map(v => Math.round(v * 2) / 2) : [0, 0]; };
  A.symmetric = function (op) {
    A.clipGroups = null; const L = clone(A.selected()), c = A.mapCenter(); if (!L.length) return;
    const ok = L.filter(e => S.turn(e, op, c[0], c[1]));
    ok.forEach(e => { if (e.team) e.team = e.team === 'blue' ? 'red' : 'blue'; if (e.color === 0x3d7fd4) e.color = 0xa33b30; else if (e.color === 0xa33b30) e.color = 0x3d7fd4; });
    A.insert(ok); A.commit(); A.emit('sel');
    MapEd.toast(ok.length + ' nesnenin karşı eşi eklendi (merkez ' + c.join(', ') + ').');
  };
  A.group = function () {
    const L = A.selected().filter(e => !T[e.t].data); if (L.length < 2) { MapEd.toast('Gruplamak için en az iki yapı seç.'); return; }
    const g = MapEd.newId().replace('e', 'gg'); A.M.groups[g] = A.groupName('Grup 1'); L.forEach(e => { e.g = g; }); cleanGroups(); A.commit(); A.emit('sel');
  };
  A.ungroup = function () { A.selected().forEach(e => { delete e.g; }); cleanGroups(); A.commit(); A.emit('sel'); };
  function cleanGroups() { for (const g in A.M.groups) if (!A.M.ents.some(e => e.g === g)) delete A.M.groups[g]; }
  A.align = function (k) {
    const L = A.selected().filter(e => S.rect(e)); if (L.length < 2) return;
    const R = L.map(S.rect), v = { l: Math.min(...R.map(r => r[0])), r: Math.max(...R.map(r => r[2])), t: Math.min(...R.map(r => r[1])), b: Math.max(...R.map(r => r[3])) };
    L.forEach((e, i) => { const r = R[i]; S.move(e, k === 'l' ? v.l - r[0] : k === 'r' ? v.r - r[2] : 0, k === 't' ? v.t - r[1] : k === 'b' ? v.b - r[3] : 0); });
    A.commit();
  };
  A.setTool = function (t) { A.tool = t; A.emit('tool'); };
  // yeni nesnenin duracağı yükseklik: imlecin altındaki en yüksek yüzey
  A.topAt = function (x, z) { let y = 0; props.forEach(p => { if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && !p.roof) y = Math.max(y, p.y1); }); return y; };

  // ---------- yeni harita ----------
  MapEd.blank = function (o) {
    const w = o.w, d = o.d, x = -Math.round(w / 2), z = -Math.round(d / 2), ez = d / 2 - 3, ents = [], put = (t, v) => ents.push(MapEd.make(t, v));
    put('room', { x, z, w, d, name: 'Arena' });
    put('base', { team: 'blue', x: x + w / 2, z: z + d - 3, yaw: 0, name: 'Mavi Doğuş' });
    put('base', { team: 'red', x: x + w / 2, z: z + 3, yaw: MapEd.r4(Math.PI), name: 'Kırmızı Doğuş' });
    if (o.mode === 'bomb') {
      const s = Math.max(5, Math.min(9, Math.round(w / 5)));
      put('site', { site: 'A', x: x + w - s - 2, z: z + Math.round(d * 0.25), w: s, d: s });
      put('site', { site: 'B', x: x + 2, z: z + Math.round(d * 0.25), w: s, d: s });
    }
    if (o.sample) {
      [[0, 0, 3, 1.2, 1.6], [w * 0.24, d * 0.12, 2, 2, 1.6], [w * 0.1, d * 0.24, 1.6, 1.6, 0.9], [-w * 0.26, d * 0.22, 1.6, 1.6, 1.6]].forEach((c, i) => {
        const one = s => put('crate', { x: MapEd.r4(Math.round((s * c[0] - c[2] / 2) * 2) / 2), z: MapEd.r4(Math.round((s * c[1] - c[3] / 2) * 2) / 2), w: c[2], d: c[3], h: c[4] });
        one(1); if (i) one(-1);
      });
    }
    put('label', { text: 'MAVİ', x: x + w / 2, z: z + d - 1.5 }); put('label', { text: 'KIRMIZI', x: x + w / 2, z: z + 1.5 });
    const M = { id: o.id, name: o.name, desc: '', theme: o.theme, wallH: o.theme === 'warehouse' ? 7.5 : o.theme === 'village' ? 6.8 : 4.6, restricted: false, duel: o.mode === 'duel', street: false, buy: { blue: ['rifle', 'pistol'], red: ['rifle2', 'pistol'] }, casual: o.mode === 'duel' || o.mode === 'dm' ? null : { bomb: o.mode === 'bomb', money: o.mode === 'bomb' }, menu: null, mats: {}, floorColor: null, extra: {}, ents, groups: {} };
    MapEd.preview(M);
    try { MapEd.autoRoutes(M); if (o.mode === 'bomb') MapEd.autoTactics(M); } catch (e) { MapEd.toast(e.message, 'err'); }
    return M;
  };
})();
