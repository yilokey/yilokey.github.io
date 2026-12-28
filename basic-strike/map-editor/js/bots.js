/* HARİTA EDİTÖRÜ · Bot yolları, taktikler ve denetim
   Otomatik yol ve casual taktiği üretir, haritadaki hataları bulur. Oyunun kendi engel hesabını (npcClear) kullanır;
   o yüzden önce önizleme kurulmuş olmalıdır. */
'use strict';

(function () {
  const T = MapEd.types;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const clear = (x, z) => npcClear(x, z, 0.42);
  const near = (x, z) => { const c = nearestClearCell(Math.floor(x), Math.floor(z)); return c && [c[0] + 0.5, c[1] + 0.5]; };
  const half = v => Math.round(v * 2) / 2;

  // en kısa yol; cost: hücre başına ek bedel (aynı yolu ikinci kez seçmesin diye)
  function route(a, b, cost) {
    a = near(a[0], a[1]); b = near(b[0], b[1]);
    if (!a || !b || !grid) return null;
    navId = ''; navCheck();
    const N = GW * GD, g = new Float64Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = [];
    const ix = p => (Math.floor(p[1]) - GZ) * GW + Math.floor(p[0]) - GX, s = ix(a), t = ix(b);
    const push = (f, i) => { let c = heap.push([f, i]) - 1; while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let p = 0; for (;;) { let m = p, q = p * 2 + 1; if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (++q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === p) break; [heap[p], heap[m]] = [heap[m], heap[p]]; p = m; } } return r; };
    g[s] = 0; push(0, s);
    while (heap.length) {
      const c = pop()[1];
      if (done[c]) continue; done[c] = 1;
      if (c === t) break;
      const cx = GX + c % GW, cz = GZ + (c / GW | 0);
      for (let k = 0; k < 8; k++) {
        const nx = cx + NAV_DIRS[k][0], nz = cz + NAV_DIRS[k][1];
        if (nx < GX || nz < GZ || nx >= GX + GW || nz >= GZ + GD) continue;
        const i = (nz - GZ) * GW + nx - GX;
        if (k > 3 && (!walkable(nx, cz) || !walkable(cx, nz)) || !navOpen(nx, nz, i) || !navPass(cx, cz, c, k)) continue;
        const v = g[c] + (k > 3 ? 1.414 : 1) * (1 + (cost ? cost[i] : 0));
        if (v < g[i]) { g[i] = v; par[i] = c; push(v, i); }
      }
    }
    if (!done[t]) return null;
    const out = [];
    for (let c = t; c >= 0; c = par[c]) out.push([GX + c % GW + 0.5, GZ + (c / GW | 0) + 0.5]);
    return out.reverse();
  }
  MapEd.route = route;
  // hücre yolundan az sayıda ara nokta
  function thin(p) {
    const s = smoothPath(p), out = [s[0]];
    for (let i = 1; i < s.length; i++) {
      const a = out[out.length - 1], n = Math.floor(dist(a, s[i]) / 14);
      for (let k = 1; k <= n; k++) out.push([a[0] + (s[i][0] - a[0]) * k / (n + 1), a[1] + (s[i][1] - a[1]) * k / (n + 1)]);
      if (dist(out[out.length - 1], s[i]) > 1.2 || i === s.length - 1) out.push(s[i]);
    }
    return out.map(q => [half(q[0]), half(q[1])]);
  }
  // birbirinden ayrı n yol
  function variants(a, b, n) {
    const cost = new Float32Array(GW * GD), out = [], seen = {};
    for (let i = 0; i < n * 2 && out.length < n; i++) {
      const p = route(a, b, cost);
      if (!p) break;
      const len = p.length;
      p.forEach((q, k) => {
        if (k < len * 0.12 || k > len * 0.88) return;
        for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
          const cx = Math.floor(q[0]) + dx - GX, cz = Math.floor(q[1]) + dz - GZ;
          if (cx >= 0 && cz >= 0 && cx < GW && cz < GD) cost[cz * GW + cx] += 0.25;
        }
      });
      const t = thin(p), key = JSON.stringify(t);
      if (!seen[key]) { seen[key] = 1; out.push(t); }
    }
    return out;
  }
  const base = (M, t) => M.ents.find(e => e.t === 'base' && e.team === t);

  MapEd.autoRoutes = function (M) {
    const b = base(M, 'blue'), r = base(M, 'red');
    if (!b || !r) throw new Error('Önce iki takımın üssü gerekli.');
    const L = variants([b.x, b.z], [r.x, r.z], 4);
    if (!L.length) throw new Error('Üsler arasında yürünebilir yol yok.');
    M.ents = M.ents.filter(e => e.t !== 'route');
    L.forEach(p => M.ents.push(MapEd.make('route', { team: 'blue', pts: p })));
    L.forEach(p => M.ents.push(MapEd.make('route', { team: 'red', pts: p.slice().reverse() })));
    return L.length;
  };

  // takım üssünün çevresine 15 nokta (oyunun kendi dizilişi)
  MapEd.autoSpawns = function (M, team) {
    const b = base(M, team); if (!b) return 0;
    M.ents = M.ents.filter(e => !(e.t === 'spawn' && e.team === team));
    const seen = {};
    makeSpawnList({ x: b.x, z: b.z, yaw: b.yaw }, 15).forEach(s => {
      const k = s.x.toFixed(1) + ',' + s.z.toFixed(1); if (seen[k]) return; seen[k] = 1;
      M.ents.push(MapEd.make('spawn', { team, x: MapEd.r4(s.x), z: MapEd.r4(s.z), yaw: b.yaw }));
    });
    return Object.keys(seen).length;
  };

  // göz hizasında görüş: duvar ya da 1,5 m'den yüksek engel keser
  function sees(a, b) {
    const n = Math.ceil(dist(a, b) / 0.4);
    for (let i = 1; i < n; i++) {
      const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n;
      if (!walkable(Math.floor(x), Math.floor(z))) return false;
      for (const p of props) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && p.y1 > 1.5 && p.y0 < 1.5) return false;
    }
    return true;
  }
  function around(c, r0, r1, test) {
    const out = [];
    for (let x = Math.floor(c[0] - r1); x <= c[0] + r1; x++) for (let z = Math.floor(c[1] - r1); z <= c[1] + r1; z++) {
      const p = [x + 0.5, z + 0.5], d = dist(p, c);
      if (d >= r0 && d <= r1 && clear(p[0], p[1]) && (!test || test(p))) out.push(p);
    }
    return out;
  }
  // birbirine uzak n nokta
  function spread(L, n, score) {
    const out = [];
    while (out.length < n && L.length) {
      let best = null, bs = -Infinity;
      L.forEach(p => { const d = out.length ? Math.min(...out.map(q => dist(p, q))) : 6, s = Math.min(d, 9) + (score ? score(p) : 0); if (d > 1.5 && s > bs) { bs = s; best = p; } });
      if (!best) break;
      out.push(best);
    }
    return out;
  }
  MapEd.autoTactics = function (M) {
    const b = base(M, 'blue'), r = base(M, 'red'), S = {};
    M.ents.forEach(e => { if (e.t === 'site') S[e.site] = e; });
    if (!b || !r) throw new Error('Önce iki takımın üssü gerekli.');
    if (!S.A || !S.B) throw new Error('Taktik için A ve B bomba bölgesi gerekli.');
    const add = [], put = (t, o) => add.push(MapEd.make(t, o)), look = (t, site, p, q) => put(t, { site, x: p[0], z: p[1], lx: half(q[0]), lz: half(q[1]) });
    ['A', 'B'].forEach(k => {
      const s = S[k], mid = [s.x + s.w / 2, s.z + s.d / 2], goal = near(mid[0], mid[1]);
      const L = goal ? variants([b.x, b.z], goal, 2) : [];
      if (!L.length) throw new Error(k + ' bölgesine mavi üsten yol yok.');
      const entries = L.map((p, i) => {
        const w = p.length > 2 ? p.slice(1) : p; let len = 0; const at = w.map((q, j) => len += j ? dist(q, w[j - 1]) : 0);
        let stage = 0; at.forEach((v, j) => { if (v <= len * 0.62 && j < w.length - 1) stage = j; });
        put('lane', { key: k.toLowerCase() + (i + 1), site: k, stage, pts: w });
        // bölgeye 9 m kala giriş ağzı
        let e = w[0]; for (let j = w.length - 1; j >= 0; j--) if (dist(w[j], goal) > 9) { e = w[j]; break; }
        return e;
      });
      const entry = p => entries.slice().sort((q, v) => (sees(p, v) - sees(p, q)) || dist(p, q) - dist(p, v))[0];
      const ring = around(goal, 4, 15, p => sees(p, goal));
      const all = ring.length > 4 ? ring : around(goal, 1.5, 15);
      spread(all.slice(), 5, p => entries.some(e => sees(p, e)) ? 3 : 0).forEach(p => look('guard', k, p, entry(p)));
      spread(all.slice(), 5, p => dist(p, goal) > 6 ? 2 : 0).forEach(p => look('post', k, p, goal));
      entries.forEach(e => { const c = around(e, 1, 6, p => sees(p, e)); const p = spread(c, 1, q => -dist(q, goal))[0] || near(e[0], e[1]); look('peek', k, p, e); });
      const inside = around(mid, 0, 20, p => p[0] > s.x + 0.5 && p[0] < s.x + s.w - 0.5 && p[1] > s.z + 0.5 && p[1] < s.z + s.d - 0.5);
      if (!inside.length) throw new Error(k + ' bölgesinin içinde bomba kurulacak boş yer yok.');
      spread(inside, 4).forEach(p => put('plant', { site: k, x: p[0], z: p[1] }));
      put('nade', { site: k, kind: 'smoke', x: half(entries[0][0]), z: half(entries[0][1]) });
      put('nade', { site: k, kind: 'flash', x: half(goal[0]), z: half(goal[1]) });
      spread(all.slice(), 2, p => dist(p, goal)).forEach((p, i) => put('nade', { site: k, kind: i ? 'flash' : 'he', x: p[0], z: p[1] }));
      variants([r.x, r.z], goal, 2).forEach(p => { const q = p.slice().reverse().find(v => dist(v, goal) > 10) || p[0]; put('retake', { site: k, x: q[0], z: q[1] }); });
    });
    const m = route([b.x, b.z], [r.x, r.z]), c = m[Math.floor(m.length * 0.5)], from = m[Math.floor(m.length * 0.32)];
    const mids = around(c, 0, 9);
    spread(mids.slice(), 3, p => sees(p, c) ? 2 : 0).forEach(p => look('guard', 'mid', p, from));
    look('peek', 'mid', near(c[0], c[1]), from);
    const kinds = ['lane', 'guard', 'peek', 'plant', 'post', 'nade', 'retake'];
    M.ents = M.ents.filter(e => kinds.indexOf(e.t) < 0).concat(add);
    return add.length;
  };

  // ---------- denetim ----------
  /* [önem, yazı, nesne no]: err oyunda bozulur, warn kötü oynanır */
  MapEd.validate = function (M) {
    const out = [], err = (s, e) => out.push(['err', s, e && e.id]), warn = (s, e) => out.push(['warn', s, e && e.id]);
    const of = t => M.ents.filter(e => e.t === t), cell = e => walkable(Math.floor(e.x), Math.floor(e.z));
    if (!/^[a-z_][a-z0-9_]*$/.test(M.id)) err('Harita kimliği küçük harf, rakam ve alt çizgiden oluşmalı.');
    else if (['preview', 'constructor', 'prototype'].indexOf(M.id) >= 0) err('Bu harita kimliği kullanılamaz.');
    if (!M.name.trim()) err('Haritanın adı boş.');
    for (const id in MapEd.errors) err('Kurulamadı: ' + MapEd.errors[id], { id });
    if (!of('room').length) { err('Hiç oda yok. Oyuncular yalnız odaların içinde yürür.'); return out; }
    of('room').forEach(e => { if ([e.x, e.z, e.w, e.d].some(v => v !== Math.round(v)) || e.w < 1 || e.d < 1) err('"' + e.name + '" odası tam metre değil.', e); });
    const B = {};
    ['blue', 'red'].forEach(t => {
      const n = t === 'blue' ? 'Mavi' : 'Kırmızı', b = B[t] = base(M, t), s = of('spawn').filter(e => e.team === t), r = of('route').filter(e => e.team === t);
      if (!b) { err(n + ' takımın üssü yok.'); return; }
      if (of('base').filter(e => e.team === t).length > 1) err(n + ' takımın birden fazla üssü var.', b);
      if (!cell(b)) err(n + ' üs yürünebilir alanın dışında.', b);
      else if (M.duel && !clear(b.x, b.z)) err(n + ' üs bir engelin içinde; 1v1 oyuncusu tam orada doğar.', b);
      s.forEach(e => { if (!cell(e)) err(n + ' doğuş noktası alanın dışında.', e); else if (!clear(e.x, e.z)) err(n + ' doğuş noktası bir engelin içinde.', e); });
      if (!M.duel && s.length && s.length < 8) warn(n + ' takımın yalnız ' + s.length + ' doğuş noktası var (takımlar 15 kişiye kadar çıkar).', s[0]);
      if (!r.length) err(n + ' takımın bot yolu yok; botlar oyunu bozar. "Yolları üret" düğmesini kullan.');
      r.forEach((e, i) => {
        if (e.pts.length < 2) { err(n + ' ' + (i + 1) + '. yol iki noktadan az.', e); return; }
        const list = f => e.pts.map((p, k) => f(p) ? k + 1 : 0).filter(Boolean), inside = p => walkable(Math.floor(p[0]), Math.floor(p[1]));
        const away = list(p => !inside(p)), stuck = list(p => inside(p) && !npcClear(p[0], p[1], 0.3)), name = n + ' ' + (i + 1) + '. yol: ';
        if (away.length) warn(name + away.join(', ') + '. nokta alanın dışında.', e);
        if (stuck.length) warn(name + stuck.join(', ') + '. nokta bir engelin içinde; bot yanına gider.', e);
        for (let k = 1; k < e.pts.length; k++) if (!route(e.pts[k - 1], e.pts[k])) { warn(name + k + ' ile ' + (k + 1) + '. nokta arasında geçit yok.', e); break; }
      });
    });
    // üsten yürüyerek varılamayan yerler
    if (B.blue && B.red && cell(B.blue) && cell(B.red)) {
      if (!route([B.blue.x, B.blue.z], [B.red.x, B.red.z])) err('Mavi üsten kırmızı üsse yol yok (botlar rampa ve basamak çıkmaz).');
      const seen = new Uint8Array(GW * GD), q = [[Math.floor(B.blue.x), Math.floor(B.blue.z)]];
      seen[(q[0][1] - GZ) * GW + q[0][0] - GX] = 1;
      while (q.length) { const c = q.pop(); for (let k = 0; k < 4; k++) { const x = c[0] + NAV_DIRS[k][0], z = c[1] + NAV_DIRS[k][1]; if (!walkable(x, z)) continue; const i = (z - GZ) * GW + x - GX; if (!seen[i]) { seen[i] = 1; q.push([x, z]); } } }
      of('room').forEach(e => { const i = (Math.floor(e.z) - GZ) * GW + Math.floor(e.x) - GX; if (!seen[i]) warn('"' + e.name + '" odası öbür odalara bağlı değil.', e); });
    }
    const sites = of('site'), has = (t, k) => of(t).some(e => e.site === k);
    ['A', 'B'].forEach(k => { if (sites.filter(e => e.site === k).length > 1) err('Birden fazla ' + k + ' bölgesi var.', sites.find(e => e.site === k)); });
    if (M.casual && M.casual.bomb) {
      ['A', 'B'].forEach(k => {
        const s = sites.find(e => e.site === k);
        if (!s) { err('Bombalı casual için ' + k + ' bölgesi gerekli.'); return; }
        const miss = ['lane', 'guard', 'peek', 'plant', 'post', 'retake'].filter(t => !has(t, k)).map(t => T[t].label.toLocaleLowerCase('tr'));
        if (miss.length) err(k + ' bölgesinde eksik bot taktiği: ' + miss.join(', ') + '. "Taktikleri üret" düğmesini kullan.', s);
        of('plant').filter(e => e.site === k).forEach(e => { if (e.x < s.x || e.x > s.x + s.w || e.z < s.z || e.z > s.z + s.d) err(k + ' kurma noktası bölgenin dışında; bot bombayı kuramaz.', e); else if (!clear(e.x, e.z)) warn(k + ' kurma noktası bir engele değiyor.', e); });
      });
      ['guard', 'peek'].forEach(t => { if (!has(t, 'mid')) err('Orta için "' + T[t].label.toLocaleLowerCase('tr') + '" gerekli.'); });
    } else if (sites.length) warn('Bomba bölgesi var ama casual ayarında bomba kapalı.', sites[0]);
    const keys = {};
    of('lane').forEach(e => { if (keys[e.key]) err('İki saldırı hattının adı aynı: ' + e.key, e); keys[e.key] = 1; if (!e.pts.length || e.stage < 0 || e.stage >= e.pts.length) err('"' + e.key + '" hattında beklenen nokta sırası yanlış.', e); });
    ['guard', 'peek', 'post', 'retake'].forEach(t => of(t).forEach(e => { if (!clear(e.x, e.z)) warn(T[t].label + ' (' + e.site + ') bir engele değiyor ya da alanın dışında.', e); }));
    of('d_house').forEach(e => { for (let x = Math.floor(e.x); x < e.x + e.w; x++) for (let z = Math.floor(e.z); z < e.z + e.d; z++) if (walkable(x, z)) { warn('Çöl binası yürünen yerin üstünde; oyun onu kurmaz.', e); return; } });
    of('stairs').forEach(e => { if (e.h / e.n > 0.55) warn('Basamak çok yüksek (' + (e.h / e.n).toFixed(2) + ' m); en çok 0,55 m çıkılır.', e); });
    of('opening').forEach(e => { if (e.sill < 0.5 && e.open < 0.9) warn('Kapı boşluğu dar; oyuncu 0,84 m genişliğinde.', e); if (e.at < 0 || e.at + e.open > Math.max(e.w, e.d) + 0.001) warn('Boşluk duvarın dışına taşıyor.', e); });
    if (of('light').length > 8) warn(of('light').length + ' nokta ışık var; oyunu yavaşlatır.', of('light')[0]);
    if (!M.casual && !M.duel) warn('Casual ayarı kapalı: harita yalnız ölüm maçında oynanır.');
    return out;
  };
})();
