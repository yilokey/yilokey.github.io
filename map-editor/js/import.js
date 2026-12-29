/* HARİTA EDİTÖRÜ · İçe aktarma
   Harita dosyası çalıştırılır; build ve postBuild'in çağırdığı her komut kaydedilip düzenlenebilir nesneye çevrilir.
   Döngüyle, hesapla ya da elle yazılmış haritalar da bu yüzden açılabilir. Komut dışı three.js parçaları "Serbest parça" olur. */
'use strict';

(function () {
  const T = MapEd.types, r4 = MapEd.r4;
  // on: kayıt açık · depth 0: haritanın kendi çağrısı, 1+: bir komutun içi
  const rec = { on: false, depth: 0, out: [], late: [], grp: null, groups: {}, warn: [], sites: {} };
  // meas.cur: önizlemede o an kurulan nesnenin kapladığı yer
  const meas = MapEd.meas = { cur: null, onMark: null, onError: null };
  const deep = v => JSON.parse(JSON.stringify(v));

  function put(e) { if (rec.grp) e.g = rec.grp; rec.out.push(e); return e; }
  function quiet(fn) { rec.depth++; try { return fn(); } finally { rec.depth--; } }
  const live = () => rec.on && rec.depth === 0;

  // ---------- malzeme tarifi ----------
  const texNames = Object.keys(MAP_KIT).filter(k => /^tex[A-Z]/.test(k) && MAP_KIT[k] && MAP_KIT[k].isTexture);
  const bmNames = Object.keys(MAP_KIT).filter(k => /^bm[A-Z]/.test(k));
  MapEd.texNames = texNames; MapEd.bmNames = bmNames;
  function describeMat(m) {
    if (!m || typeof m === 'string') return m || null;
    if (Array.isArray(m)) return m.map(describeMat);
    for (const k in worldMats) if (worldMats[k] === m) return 'world:' + k;
    for (const k of bmNames) if (MAP_KIT[k] === m) return 'kit:' + k;
    const o = { l: m.isMeshBasicMaterial ? 'basic' : 'lambert', tex: '', color: m.color ? m.color.getHex() : 0xffffff };
    if (m.map) {
      const t = texNames.find(k => MAP_KIT[k] === m.map) || texNames.find(k => MAP_KIT[k].image === m.map.image);
      if (t) { o.tex = t; const q = MAP_KIT[t].repeat, p = m.map.repeat; if (m.map !== MAP_KIT[t] && (p.x !== q.x || p.y !== q.y)) o.rep = [r4(p.x), r4(p.y)]; }
      else rec.warn.push('Bir malzemenin dokusu harita kitinde yok, düz renk olarak alındı.');
    }
    if (m.transparent) o.op = r4(m.opacity);
    if (m.side === THREE.DoubleSide) o.two = true;
    return o;
  }
  MapEd.describeMat = describeMat;

  // ---------- serbest three.js parçaları ----------
  function sameShape(g, h) {                      // g, yeni üretilen h'nin yalnız kaydırılmış hali mi
    const a = g.attributes.position, b = h.attributes.position;
    if (!a || !b || a.count !== b.count) return null;
    const d = [a.getX(0) - b.getX(0), a.getY(0) - b.getY(0), a.getZ(0) - b.getZ(0)];
    for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - b.getX(i) - d[0]) + Math.abs(a.getY(i) - b.getY(i) - d[1]) + Math.abs(a.getZ(i) - b.getZ(i) - d[2]) > 1e-4) return null;
    return d.map(r4);
  }
  function describeGeo(g) {
    const names = { BoxGeometry: ['width', 'height', 'depth'], PlaneGeometry: ['width', 'height'], CylinderGeometry: ['radiusTop', 'radiusBottom', 'height', 'radialSegments', 'heightSegments', 'openEnded', 'thetaStart', 'thetaLength'], ConeGeometry: ['radius', 'height', 'radialSegments'], SphereGeometry: ['radius', 'widthSegments', 'heightSegments', 'phiStart', 'phiLength', 'thetaStart', 'thetaLength'], CircleGeometry: ['radius', 'segments', 'thetaStart', 'thetaLength'], TorusGeometry: ['radius', 'tube', 'radialSegments', 'tubularSegments', 'arc'] };
    const P = names[g.type] && g.parameters;
    if (P) {
      const p = names[g.type].map(k => P[k]);
      while (p.length && p[p.length - 1] === undefined) p.pop();
      if (p.every(v => v !== undefined)) {
        const off = sameShape(g, new THREE[g.type](...p));
        if (off) return { geo: g.type, p: p.map(v => typeof v === 'number' ? r4(v) : v), uv: g.type === 'BoxGeometry' ? g.__uv || 0 : 0, off: off.some(v => v) ? off : null };
      }
    }
    const A = g.attributes, ar = q => q ? Array.from(q.array, r4) : [];
    if (!A.normal) g.computeVertexNormals();
    return { geo: 'buffer', p: { pos: ar(A.position), nor: ar(A.normal), uv: A.uv ? ar(A.uv) : new Array(A.position.count * 2).fill(0), idx: g.index ? Array.from(g.index.array) : null }, uv: 0, off: null };
  }
  const M4 = new THREE.Matrix4(), pos = new THREE.Vector3(), quat = new THREE.Quaternion(), scl = new THREE.Vector3(), eul = new THREE.Euler();
  function rawMesh(m, slot, grp) {
    m.matrixWorld.decompose(pos, quat, scl); eul.setFromQuaternion(quat);
    const e = Object.assign({ id: MapEd.newId(), t: 'mesh' }, describeGeo(m.geometry), {
      x: r4(pos.x), y: r4(pos.y), z: r4(pos.z), rx: r4(eul.x), ry: r4(eul.y), rz: r4(eul.z),
      scale: Math.abs(scl.x - 1) + Math.abs(scl.y - 1) + Math.abs(scl.z - 1) > 1e-4 ? [r4(scl.x), r4(scl.y), r4(scl.z)] : null,
      mat: describeMat(m.material), noHit: !!m.userData.noHit, cast: m.castShadow, recv: m.receiveShadow
    });
    if (grp) e.g = grp;
    slot.push(e);
  }
  function rawObject(o) {                         // konumu sonradan değişebilir: kayıt bitince okunur
    const slot = []; rec.out.push(slot); const grp = rec.grp;
    rec.late.push(() => {
      o.updateMatrixWorld(true);
      o.traverse(m => {
        if (m.isMesh) rawMesh(m, slot, grp);
        else if (m.isPointLight) slot.push({ id: MapEd.newId(), t: 'light', x: r4(m.position.x), y: r4(m.position.y), z: r4(m.position.z), color: m.color.getHex(), power: r4(m.intensity), dist: r4(m.distance) });
        else if (!m.isGroup && !m.isObject3D) rec.warn.push('Tanınmayan bir sahne nesnesi atlandı.');
      });
    });
  }

  // ---------- oyunun fonksiyonlarına kulak ver ----------
  brushWatch = p => { if (meas.cur) meas.cur.expandByPoint(BW.set(p[0], p[1], p[2])); };      // K.brush() ile çizilen parçanın kapladığı yer
  const BW = new THREE.Vector3();
  const protoAdd = THREE.Object3D.prototype.add;
  worldRoot.add = function (o) {
    if (live()) rawObject(o);
    if (meas.cur && !o.isLight) meas.cur.expandByObject(o);
    return protoAdd.apply(this, arguments);
  };
  const V1 = new THREE.Vector3();
  function watchArray(arr, type, toEnt) {
    Object.defineProperty(arr, 'push', { value: function (p) {
      if (live()) put(toEnt(p));
      if (meas.cur) {
        const a = p.zA === undefined ? [p.x0, p.y0, p.z0, p.x1, p.y1, p.z1] : [p.x0, Math.min(p.yA, p.yB), Math.min(p.zA, p.zB), p.x1, Math.max(p.yA, p.yB) + (p.h || 0), Math.max(p.zA, p.zB)];
        if (p.x0 !== undefined) { meas.cur.expandByPoint(V1.set(a[0], a[1], a[2])); meas.cur.expandByPoint(V1.set(a[3], a[4], a[5])); }
        else meas.cur.expandByPoint(V1.set(p.x - p.hx, p.y0, p.z - p.hz)).expandByPoint(V1.set(p.x + p.hx, p.y1, p.z + p.hz));
      }
      return Array.prototype.push.call(this, p);
    } });
  }
  watchArray(props, 'solid', p => ({ id: MapEd.newId(), t: 'solid', x: r4(p.x0), z: r4(p.z0), w: r4(p.x1 - p.x0), d: r4(p.z1 - p.z0), y0: r4(p.y0), h: r4(p.y1 - p.y0), roof: !!p.roof }));
  const slope = t => p => { const e = { id: MapEd.newId(), t }; T[t].fields.forEach(q => { e[q.k] = r4(p[q.k]); }); return e; };
  watchArray(ramps, 'r_ramp', slope('r_ramp')); watchArray(ledgeRamps, 'r_ledge', slope('r_ledge')); watchArray(rails, 'r_rail', slope('r_rail'));
  watchArray(climbZones, 'climb', p => Object.assign({ id: MapEd.newId(), t: 'climb' }, deep(p)));

  const byFn = {};                                // 'K.addCrate' → tür
  for (const id in T) if (T[id].fn && T[id].src !== 'C' && !T[id].alias) byFn[T[id].src + '.' + T[id].fn] = id;

  function wrap(src, name, fn) {
    const type = byFn[src + '.' + name];
    return function () {
      const a = arguments;
      if (live()) put(MapEd.fromArgs(type, a, describeMat));
      return quiet(() => fn.apply(this, a));
    };
  }
  for (const k in MAP_KIT) if (byFn['K.' + k]) MAP_KIT[k] = wrap('K', k, MAP_KIT[k]);
  // toplu çizim: hem oyunun kendi çağrıları hem haritanınkiler buradan geçer
  const batch0 = window.batchAdd;
  window.batchAdd = MAP_KIT.batchAdd = function (key, m, geo, s) {
    if (live()) {
      const o = new THREE.Mesh(geo, m); o.castShadow = !(s && s.cast === false); o.receiveShadow = !(s && s.recv === false);
      const slot = []; rec.out.push(slot); const g = rec.grp; rec.late.push(() => rawMesh(o, slot, g));
    }
    if (meas.cur) { geo.computeBoundingBox(); meas.cur.union(geo.boundingBox); }
    return batch0(key, m, geo, s);
  };
  const box0 = MAP_KIT.boxGeo;
  MAP_KIT.boxGeo = (w, h, d, uv) => { const g = box0(w, h, d, uv); g.__uv = uv; return g; };
  const part0 = MAP_KIT.part;
  MAP_KIT.part = function (w, h, d, x, y, z, m) {
    const mesh = quiet(() => part0(w, h, d, x, y, z, m));
    if (live()) {
      const e = put({ id: MapEd.newId(), t: 'deco', w: r4(w), h: r4(h), d: r4(d), x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, mat: describeMat(m), noHit: false, flat: false });
      rec.late.push(() => { const p = mesh.position, q = mesh.rotation; Object.assign(e, { x: r4(p.x), y: r4(p.y), z: r4(p.z), rx: r4(q.x), ry: r4(q.y), rz: r4(q.z), noHit: !!mesh.userData.noHit, flat: !mesh.castShadow }); });
    }
    return mesh;
  };
  ['labelTexture', 'letterTexture'].forEach(k => { const f0 = MAP_KIT[k]; MAP_KIT[k] = s => { const t = f0(s); t.__src = [k === 'labelTexture' ? 'label' : 'letter', s]; return t; }; });
  const decal0 = MAP_KIT.groundDecal;
  MAP_KIT.groundDecal = function (t, size, x, z, rot, lit) {
    if (live()) {
      const s = t.__src, n = s ? '' : texNames.find(k => MAP_KIT[k] === t) || '';
      if (!s && !n) rec.warn.push('Bir zemin çıkartmasının dokusu kitte yok, atlandı.');
      else put({ id: MapEd.newId(), t: 'decal', kind: s ? s[0] : 'tex', text: s ? s[1] : '', tex: n || 'texGrate', size: r4(size), x: r4(x), z: r4(z), rot: r4(rot || 0), lit: !!lit });
    }
    return quiet(() => decal0(t, size, x, z, rot, lit));
  };

  Object.keys(BS_MAP_PARTS).forEach(name => {
    const make = BS_MAP_PARTS[name];
    BS_MAP_PARTS[name] = function (K) {
      const o = quiet(() => make(K)), out = {};
      for (const k in o) out[k] = byFn[name + '.' + k] ? wrap(name, k, o[k]) : o[k];
      if (name === 'dust') {
        out.finish = () => quiet(o.finish);
        out.site = (s, ch) => {
          if (live()) {
            const key = Object.keys(rec.sites).find(k => rec.sites[k] === s || JSON.stringify(rec.sites[k]) === JSON.stringify(s));
            if (key) (rec.painted = rec.painted || {})[key] = 1; else rec.warn.push('Bomba bölgesi olmayan bir bölge çizimi atlandı.');
          }
          return quiet(() => o.site(s, ch));
        };
        out.trims = fn => {
          if (live()) {
            const base = fn.rects ? fn.base : fn;
            let code = base ? base.toString() : '';
            if (code) try { !!new Function('return (' + code + ')')()(0.5, 0.5); } catch (e) { rec.warn.push('Penceresiz yer kuralı dışarıdaki bir değişkene bağlı, alınamadı.'); code = ''; }
            put({ id: MapEd.newId(), t: 'd_trims', rects: fn.rects ? deep(fn.rects) : [], code });
          }
          return quiet(() => o.trims(fn));
        };
      }
      return out;
    };
  });

  /* Üretilen dosyalar hazır yapıları ve grupları bu kancaya bildirir; oyunda kanca yoktur, fonksiyon doğrudan çalışır */
  function hook(K, type, o, fn) {
    if (type === '#') { meas.onMark && meas.onMark(o); return; }
    if (type === '!') { meas.onError && meas.onError(o[0], o[1]); return; }
    if (type === 'group') { if (rec.on) { rec.grp = o ? Object.keys(rec.groups).find(k => rec.groups[k] === o) || 'g' + (Object.keys(rec.groups).length + 1) : null; if (o) rec.groups[rec.grp] = o; } return; }
    if (live() && T[type]) put(MapEd.fromArgs(type, T[type].fields.map(q => o[q.k]), describeMat));
    quiet(() => fn(K, o));
  }

  // ---------- dosyayı çalıştır ----------
  MapEd.evalMaps = function (code) {
    const w = { BS_MAPS: {}, BS_MAP_PARTS: window.BS_MAP_PARTS, BS_EDITOR_HOOK: hook, THREE };
    new Function('window', 'txt', code + '\n')(w, txt);
    return w.BS_MAPS;
  };

  // dünyayı oyundaki sırayla kurar (game/world/map-loader.js → loadMap)
  MapEd.buildWorld = function (def) {
    WALL_H = def.wallH || 4.6;
    clearWorld(); batchGroups = null;
    currentMap = Object.assign({}, def, { postBuild: def.postBuild && (K => { rec.depth--; try { def.postBuild(K); } finally { rec.depth++; } }) });
    currentMapId = 'editor';
    worldMats = makeWorldMaterials(def.theme); buildTheme = def.theme;
    applyTheme(def.theme); syncMapKit();
    const before = Object.assign({}, worldMats), floor0 = worldMats.floor.color.getHex();
    def.build(MAP_KIT);
    const empty = !ROOMS.length;
    if (empty) ROOMS.push({ x: -5, z: -5, w: 10, d: 10, name: '' });      // odasız harita da görünsün
    buildGrid();
    if (empty) { ROOMS.length = 0; grid.fill(0); }
    syncMapKit();
    quiet(() => { if (empty) buildEmptyFloor(); else buildWallsAndFloor(); });
    return { before, floor0 };
  };
  function buildEmptyFloor() {
    floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), worldMats.floor); floor.rotation.x = -Math.PI / 2;
    worldRoot.add(floor); flushBatches();
  }

  // elle yazılmış dosyada rampa ve merdiven birkaç parçadan oluşur: birlikte taşınsınlar
  function autoGroup(M) {
    const box = e => e.t === 'climb' ? [e.x - e.hx, e.z - e.hz, e.x + e.hx, e.z + e.hz] : [e.x0, Math.min(e.zA, e.zB), e.x1, Math.max(e.zA, e.zB)];
    let n = 0;
    M.ents.filter(e => e.t === 'r_ramp' || e.t === 'climb').forEach(e => {
      const b = box(e), id = 'g' + (++n), ramp = e.t === 'r_ramp', kinds = ramp ? ['mesh', 'r_rail', 'r_ledge'] : ['l_ladx', 'l_ladz'];
      const mates = M.ents.filter(o => {
        if (o.g || kinds.indexOf(o.t) < 0) return false;
        const q = o.x0 !== undefined ? box(o) : [o.x, o.z, o.x, o.z];
        return q[0] > b[0] - 0.6 && q[2] < b[2] + 0.6 && q[1] > b[1] - 0.3 && q[3] < b[3] + 0.3;
      });
      if (!mates.length) return;
      M.groups[id] = (ramp ? 'Rampa ' : 'Merdiven ') + n;
      e.g = id; mates.forEach(o => { o.g = id; });
    });
  }

  const LEGO_KEYS = ['goldSide', 'goldTop', 'gold', 'trim', 'ladder'];
  const KNOWN = ['name', 'desc', 'theme', 'wallH', 'restricted', 'duel', 'street', 'buy', 'casual', 'spawns', 'spawnsFn', 'miniLabels', 'routes', 'sites', 'tactics', 'build', 'postBuild', 'menu', 'decor'];

  // harita tanımı → düzenlenebilir model
  MapEd.toModel = function (id, def) {
    if (!def || typeof def.build !== 'function') throw new Error('Bu dosyadaki haritada "build" fonksiyonu yok.');
    Object.assign(rec, { on: true, depth: 0, out: [], late: [], grp: null, groups: {}, warn: [], sites: def.sites || {}, painted: null });
    let made, lists = null;
    try {
      made = MapEd.buildWorld(def);
      rec.late.forEach(fn => fn());
    } finally { rec.on = false; }
    if (def.spawnsFn) lists = def.spawnsFn(MAP_KIT);

    const M = { id, name: def.name || id, desc: def.desc || '', theme: def.theme || 'sand', wallH: def.wallH || 0, restricted: !!def.restricted, duel: !!def.duel, street: !!def.street, buy: def.buy ? deep(def.buy) : null, casual: def.casual ? deep(def.casual) : null, menu: def.menu || null, mats: {}, floorColor: null, extra: {}, ents: [].concat(...rec.out), groups: rec.groups };
    for (const k in worldMats) if (worldMats[k] !== made.before[k] && !(M.theme !== 'legofield' && LEGO_KEYS.indexOf(k) >= 0)) M.mats[k] = describeOverride(worldMats[k]);
    if (worldMats.floor.color.getHex() !== made.floor0) M.floorColor = worldMats.floor.color.getHex();
    for (const k in def) if (KNOWN.indexOf(k) < 0 && typeof def[k] !== 'function') try { M.extra[k] = deep(def[k]); } catch (e) { rec.warn.push('"' + k + '" alanı alınamadı.'); }

    const add = (t, o) => M.ents.push(Object.assign({ id: MapEd.newId(), t }, o));
    ['blue', 'red'].forEach(t => { const s = (def.spawns || {})[t]; if (s) add('base', { team: t, x: s.x, z: s.z, yaw: r4(s.yaw || 0), name: s.name || '' }); });
    if (lists) ['blue', 'red'].forEach(t => (lists[t] || []).forEach(s => add('spawn', { team: t, x: r4(s.x), z: r4(s.z), yaw: r4(s.yaw || 0) })));
    for (const k in def.sites || {}) { const s = def.sites[k]; add('site', { site: k, x: s.x, z: s.z, w: s.w, d: s.d, paint: !!(rec.painted && rec.painted[k]) }); }
    ['blue', 'red'].forEach(t => ((def.routes || {})[t] || []).forEach(p => add('route', { team: t, pts: deep(p) })));
    (def.miniLabels || []).forEach(l => add('label', { text: l.t, x: l.x, z: l.z }));
    const C = def.tactics;
    if (C) {
      if (C.lanes && !C.lanes.blue) for (const k in C.lanes) add('lane', { key: k, site: C.lanes[k].site, stage: C.lanes[k].stage, pts: deep(C.lanes[k].way) });
      ['guard', 'peek', 'post'].forEach(n => { for (const k in C[n] || {}) C[n][k].forEach(p => add(n, { site: k, x: p[0], z: p[1], lx: p[2], lz: p[3] })); });
      ['plant', 'retake'].forEach(n => { for (const k in C[n] || {}) C[n][k].forEach(p => add(n, { site: k, x: p[0], z: p[1] })); });
      for (const k in C.nades || {}) C.nades[k].forEach(p => add('nade', { site: k, kind: p[0], x: p[1], z: p[2] }));
    }
    if (!Object.keys(M.groups).length) autoGroup(M);
    MapEd.importNotes = Array.from(new Set(rec.warn));
    return M;
  };
  function describeOverride(m) { const w = worldMats; worldMats = {}; try { return describeMat(m); } finally { worldMats = w; } }
})();
