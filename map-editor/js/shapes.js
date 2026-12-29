/* HARİTA EDİTÖRÜ · Taşıma, boyutlandırma, döndürme
   Her nesne türünün haritadaki yeri (types.js → shape) ve onu değiştiren işlemler. */
'use strict';

(function () {
  const T = MapEd.types, r4 = MapEd.r4, S = MapEd.shape = {};
  const kind = e => T[e.t].shape;

  // yukarıdan bakınca kapladığı dikdörtgen: [x0, z0, x1, z1]
  S.rect = function (e) {
    const t = T[e.t], b = MapEd.bounds[e.id];
    switch (t.shape) {
      case 'rect': return [e.x, e.z, e.x + e.w, e.z + e.d];
      case 'crect': return [e.x - e.w / 2, e.z - e.d / 2, e.x + e.w / 2, e.z + e.d / 2];
      case 'len': { const o = t.mid ? t.thick / 2 : 0; return e.alongX ? [e.x, e.z - o, e.x + e.len, e.z - o + t.thick] : [e.x - o, e.z, e.x - o + t.thick, e.z + e.len]; }
      case 'gate': return e.axis === 'x' ? [e.a, e.at - 0.31, e.b, e.at + 0.31] : [e.at - 0.31, e.a, e.at + 0.31, e.b];
      case 'raw': return [e.x0, Math.min(e.zA, e.zB), e.x1, Math.max(e.zA, e.zB)];
      case 'seg': return [Math.min(e.x1, e.x2) - 0.2, Math.min(e.z1, e.z2) - 0.2, Math.max(e.x1, e.x2) + 0.2, Math.max(e.z1, e.z2) + 0.2];
      case 'path': { if (!e.pts.length) return [0, 0, 0, 0]; const X = e.pts.map(p => p[0]), Z = e.pts.map(p => p[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; }
      case 'none': return null;
    }
    if (b && !t.data && e.t !== 'decal') return [b.min.x, b.min.z, b.max.x, b.max.z];
    const q = e.t === 'decal' ? e.size / 2 : 0.4;
    return [e.x - q, (e.z || 0) - q, e.x + q, (e.z || 0) + q];
  };
  S.sizable = e => ['rect', 'crect', 'raw', 'len'].indexOf(kind(e)) >= 0;
  S.setRect = function (e, r) {
    const t = T[e.t], m = t.int ? 1 : 0.1, R = t.int ? Math.round : r4;
    const x0 = R(Math.min(r[0], r[2])), z0 = R(Math.min(r[1], r[3])), w = Math.max(m, R(Math.abs(r[2] - r[0]))), d = Math.max(m, R(Math.abs(r[3] - r[1])));
    if (t.shape === 'rect') Object.assign(e, { x: x0, z: z0, w, d });
    else if (t.shape === 'crect') Object.assign(e, { x: r4(x0 + w / 2), z: r4(z0 + d / 2), w, d });
    else if (t.shape === 'raw') { const f = e.zA <= e.zB; Object.assign(e, { x0, x1: r4(x0 + w), zA: f ? z0 : r4(z0 + d), zB: f ? r4(z0 + d) : z0 }); }
    else if (t.shape === 'len') { const o = t.mid ? t.thick / 2 : 0; if (e.alongX) Object.assign(e, { x: x0, z: r4(z0 + o), len: w }); else Object.assign(e, { x: r4(x0 + o), z: z0, len: d }); }
  };
  S.center = e => { const r = S.rect(e); return r ? [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2] : null; };

  S.move = function (e, dx, dz, dy) {
    const add = (k, v) => { if (typeof e[k] === 'number') e[k] = r4(e[k] + v); };
    if (T[e.t].int) { dx = Math.round(dx); dz = Math.round(dz); }
    switch (kind(e)) {
      case 'none': return;
      case 'gate': add('at', e.axis === 'x' ? dz : dx); ['a', 'b', 'o1', 'o2'].forEach(k => add(k, e.axis === 'x' ? dx : dz)); break;
      case 'raw': add('x0', dx); add('x1', dx); add('zA', dz); add('zB', dz); if (dy) { add('yA', dy); add('yB', dy); } return;
      case 'seg': add('x1', dx); add('x2', dx); add('z1', dz); add('z2', dz); break;
      case 'path': e.pts.forEach(p => { p[0] = r4(p[0] + dx); p[1] = r4(p[1] + dz); }); break;
      default: add('x', dx); add('z', dz); add('lx', dx); add('lz', dz);
    }
    if (e.lamps) e.lamps.forEach(p => { p[0] = r4(p[0] + dx); p[1] = r4(p[1] + dz); });
    if (dy) ['y0', 'y1', 'y'].forEach(k => { if (k !== 'y1' || T[e.t].fields.some(f => f.k === 'y1')) add(k, dy); });
    const b = MapEd.bounds[e.id]; if (b) b.translate(new THREE.Vector3(dx, dy || 0, dz));
  };

  /* op: r90 saat yönünde çeyrek, r180 yarım tur, mx doğu-batı aynası, mz kuzey-güney aynası. false: bu tür desteklemez */
  S.turn = function (e, op, cx, cz) {
    const t = T[e.t], F = { r90: (x, z) => [cx - (z - cz), cz + (x - cx)], r180: (x, z) => [2 * cx - x, 2 * cz - z], mx: (x, z) => [2 * cx - x, z], mz: (x, z) => [x, 2 * cz - z] }[op];
    const A = { r90: a => a - Math.PI / 2, r180: a => a + Math.PI, mx: a => -a, mz: a => Math.PI - a }[op];
    const norm = a => { a = Math.atan2(Math.sin(a), Math.cos(a)); return r4(Math.abs(a + Math.PI) < 1e-4 ? Math.PI : a); };
    if (op === 'r90' && ['ramp', 'ladder', 'climb', 'r_ramp', 'r_ledge', 'r_rail', 'l_ladx', 'l_ladz'].indexOf(e.t) >= 0) return false;
    if (t.shape === 'none' || e.t === 'l_arch') return false;
    if (['rect', 'crect', 'raw', 'len'].indexOf(t.shape) >= 0) {
      const r = S.rect(e), p = F(r[0], r[1]), q = F(r[2], r[3]);
      if (t.shape === 'raw' && op !== 'mx') { const a = e.zA; e.zA = e.zB; e.zB = a; const y = e.yA; if (op === 'mz' || op === 'r180') { e.zA = r4(2 * cz - a); e.zB = r4(2 * cz - (r[1] + r[3] - a)); e.yA = y; } }
      if (t.shape === 'len' && op === 'r90') e.alongX = !e.alongX;
      S.setRect(e, [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]);
      if (e.t === 'opening') {                      // boşluk duvarla birlikte döner
        const wasX = r[2] - r[0] >= r[3] - r[1], back = op === 'r180' || (op === 'mx' && wasX) || (op === 'mz' && !wasX) || (op === 'r90' && !wasX);
        if (back) e.at = r4(Math.max(e.w, e.d) - e.at - e.open);
      }
    } else if (t.shape === 'gate') {
      const xs = e.axis === 'x', P = v => xs ? F(v, e.at) : F(e.at, v), a = P(e.a), b = P(e.b), o1 = P(e.o1), o2 = P(e.o2), ax = op === 'r90' ? (xs ? 'z' : 'x') : e.axis, i = ax === 'x' ? 0 : 1;
      const side = xs ? F(e.a, e.at + 1)[1 - i] - a[1 - i] : F(e.at + 1, e.a)[1 - i] - a[1 - i];
      let l1 = e.leaf1, l2 = e.leaf2; const turn = l => typeof l === 'number' && l ? l * Math.sign(side) : l;
      e.axis = ax; e.at = r4(a[1 - i]);
      const back = a[i] > b[i]; if (back) [l1, l2] = [l2, l1];
      e.a = r4(back ? b[i] : a[i]); e.b = r4(back ? a[i] : b[i]); e.o1 = r4(back ? o2[i] : o1[i]); e.o2 = r4(back ? o1[i] : o2[i]);
      e.leaf1 = turn(l1); e.leaf2 = turn(l2);
    } else if (t.shape === 'seg') { const p = F(e.x1, e.z1), q = F(e.x2, e.z2); e.x1 = r4(p[0]); e.z1 = r4(p[1]); e.x2 = r4(q[0]); e.z2 = r4(q[1]); }
    else if (t.shape === 'path') e.pts = e.pts.map(p => F(p[0], p[1]).map(r4));
    else {
      const p = F(e.x, e.z); e.x = r4(p[0]); e.z = r4(p[1]);
      if ('lx' in e) { const q = F(e.lx, e.lz); e.lx = r4(q[0]); e.lz = r4(q[1]); }
      if (e.t === 'deco' && op === 'r90' && !e.rx && !e.ry && !e.rz) { const w = e.w; e.w = e.d; e.d = w; }
      else if (t.shape === 'box') {                 // serbest dönüş: dönme dönüşümü uygulanır, ayna eksenleri ters çevirir
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.rx, e.ry, e.rz));
        if (op[0] === 'r') q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), op === 'r90' ? -Math.PI / 2 : Math.PI));
        else if (op === 'mx') q.set(q.x, -q.y, -q.z, q.w); else q.set(-q.x, -q.y, q.z, q.w);
        const u = new THREE.Euler().setFromQuaternion(q); e.rx = r4(u.x); e.ry = r4(u.y); e.rz = r4(u.z);
      }
      if (e.t === 'd_sign') { const v = F(cx + e.nx, cz + e.nz); e.nx = r4(v[0] - cx); e.nz = r4(v[1] - cz); if (op[0] === 'm') e.dir = -e.dir || 0; }
    }
    if (typeof e.rot === 'number') e.rot = norm(A(e.rot));
    if (typeof e.yaw === 'number') e.yaw = norm(A(e.yaw));
    if (e.lamps) e.lamps = e.lamps.map(p => F(p[0], p[1]).map(r4));
    if (e.t === 'ramp' && op !== 'mx') e.dir = -e.dir;
    if (e.t === 'ladder' && op !== 'mz') e.dir = -e.dir;
    if (e.t === 'climb' && op !== 'mz') e.n = -e.n;
    if (e.t === 'stairs') e.dir = { r90: { n: 'e', e: 's', s: 'w', w: 'n' }, r180: { n: 's', s: 'n', e: 'w', w: 'e' }, mx: { e: 'w', w: 'e', n: 'n', s: 's' }, mz: { n: 's', s: 'n', e: 'e', w: 'w' } }[op][e.dir];
    return true;
  };

  // odalardan dikdörtgen kes: kalan parçalar ayrı oda olur
  S.cut = function (M, r) {
    const [x0, z0, x1, z1] = r; let n = 0; const out = [];
    M.ents.forEach(e => {
      if (e.t !== 'room' || x1 <= e.x || x0 >= e.x + e.w || z1 <= e.z || z0 >= e.z + e.d) { out.push(e); return; }
      n++;
      const ex = e.x + e.w, ez = e.z + e.d, a = Math.max(z0, e.z), b = Math.min(z1, ez);
      [[e.x, e.z, ex, z0], [e.x, z1, ex, ez], [e.x, a, x0, b], [x1, a, ex, b]].forEach(q => {
        const w = Math.min(q[2], ex) - Math.max(q[0], e.x), d = Math.min(q[3], ez) - Math.max(q[1], e.z);
        if (w >= 1 && d >= 1) out.push(Object.assign({}, e, { id: MapEd.newId(), x: Math.max(q[0], e.x), z: Math.max(q[1], e.z), w, d }));
      });
    });
    M.ents = out;
    return n;
  };

  // fareyle tutulan yerler
  S.handles = function (e) {
    const t = T[e.t], H = [];
    if (S.sizable(e)) {
      const r = S.rect(e), mx = (r[0] + r[2]) / 2, mz = (r[1] + r[3]) / 2, thin = t.shape === 'len';
      [[0, 1], [2, 1], [0, 3], [2, 3], [0, -1], [2, -1], [-1, 1], [-1, 3]].forEach(([i, j]) => {
        if (thin && !(e.alongX ? j < 0 : i < 0)) return;
        H.push({ x: i < 0 ? mx : r[i], z: j < 0 ? mz : r[j], cur: i < 0 ? 'ns-resize' : j < 0 ? 'ew-resize' : (i === 0) === (j === 1) ? 'nwse-resize' : 'nesw-resize',
          set: (x, z) => { const q = r.slice(); if (i >= 0) q[i] = x; if (j >= 0) q[j] = z; S.setRect(e, q); } });
      });
    } else if (t.shape === 'path') e.pts.forEach((p, i) => H.push({ x: p[0], z: p[1], pt: i, cur: 'move', set: (x, z) => { e.pts[i] = [r4(x), r4(z)]; } }));
    else if (t.shape === 'seg') [1, 2].forEach(i => H.push({ x: e['x' + i], z: e['z' + i], cur: 'move', set: (x, z) => { e['x' + i] = r4(x); e['z' + i] = r4(z); } }));
    else if (t.shape === 'look') H.push({ x: e.lx, z: e.lz, cur: 'crosshair', round: true, set: (x, z) => { e.lx = r4(x); e.lz = r4(z); } });
    else if (t.shape === 'gate') ['a', 'o1', 'o2', 'b'].forEach(k => H.push({ x: e.axis === 'x' ? e[k] : e.at, z: e.axis === 'x' ? e.at : e[k], cur: e.axis === 'x' ? 'ew-resize' : 'ns-resize', set: (x, z) => { e[k] = r4(e.axis === 'x' ? x : z); } }));
    const a = typeof e.rot === 'number' ? 'rot' : typeof e.yaw === 'number' ? 'yaw' : t.shape === 'box' && !e.rx && !e.rz ? 'ry' : '';
    if (a) {
      const r = S.rect(e), R = Math.max(1.4, Math.hypot(r[2] - r[0], r[3] - r[1]) / 2 + 0.6);
      H.push({ x: e.x - Math.sin(e[a]) * R, z: e.z - Math.cos(e[a]) * R, cur: 'grab', round: true, free: true, set: (x, z, fine) => { const g = fine ? Math.PI / 180 : Math.PI / 12; e[a] = r4(Math.round(Math.atan2(-(x - e.x), -(z - e.z)) / g) * g); } });
    }
    return H;
  };
})();
