/* BASIC-STRIKE · Botlar: yol bulma
   A* ile engelleri dolaşan rota ve yürüme. */
'use strict';

// botların birbirinin ve oyuncunun içinden geçmesini engelle
function botBlocked(nx, nz, self) {
  if (player.hp > 0) {
    var pdx = nx - player.x, pdz = nz - player.z;
    if (pdx * pdx + pdz * pdz < 0.55 * 0.55) return true;
  }
  for (var bi = 0; bi < targets.length; bi++) {
    var o = targets[bi];
    if (o === self || o.state !== 'alive') continue;
    var dx = nx - o.group.position.x, dz = nz - o.group.position.z;
    if (dx * dx + dz * dz < 0.62 * 0.62) return true;
  }
  return false;
}
function nearestClearCell(cx, cz) {
  for (var r = 0; r <= 6; r++) {
    for (var i = -r; i <= r; i++) {
      for (var j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        if (npcClear(cx + i + 0.5, cz + j + 0.5, 0.4)) return [cx + i, cz + j];
      }
    }
  }
  return null;
}
function lineClearCells(ax, az, bx, bz) {
  var dx = bx - ax, dz = bz - az;
  var len = Math.sqrt(dx * dx + dz * dz);
  var steps = Math.ceil(len / 0.4);
  for (var s = 1; s < steps; s++) {
    var t2 = s / steps;
    if (!npcClear(ax + dx * t2, az + dz * t2, 0.4)) return false;
  }
  return true;
}
function smoothPath(p) {
  if (p.length <= 2) return p;
  var out = [p[0]];
  var i = 0;
  while (i < p.length - 1) {
    var j = p.length - 1;
    while (j > i + 1 && !lineClearCells(p[i][0], p[i][1], p[j][0], p[j][1])) j--;
    out.push(p[j]);
    i = j;
  }
  return out;
}
// hücreler ve aralarındaki geçişler bir kez hesaplanır, harita değişince sıfırlanır. 0 bilinmiyor, 1 açık, 2 kapalı
var navId = '', navCell = null, navStep = null;
var NAV_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function navCheck() {
  var id = currentMapId + ':' + props.length + ':' + GW + ':' + GX;
  if (navId === id) return;
  navId = id; navCell = new Uint8Array(GW * GD); navStep = new Uint8Array(GW * GD * 8);
}
function navOpen(cx, cz, i) {
  if (!navCell[i]) navCell[i] = npcClear(cx + 0.5, cz + 0.5, 0.4) ? 1 : 2;
  return navCell[i] === 1;
}
// iki hücrenin ortası da açık mı: kapı kanadı gibi ince engeller iki hücrenin arasında kalabilir
function navPass(cx, cz, i, d) {
  var k = i * 8 + d;
  if (!navStep[k]) navStep[k] = npcClear(cx + 0.5 + NAV_DIRS[d][0] * 0.5, cz + 0.5 + NAV_DIRS[d][1] * 0.5, 0.36) ? 1 : 2;
  return navStep[k] === 1;
}
function findPath(sx, sz, tx, tz) {
  navCheck();
  var scx = Math.floor(sx), scz = Math.floor(sz);
  var tcx = Math.floor(tx), tcz = Math.floor(tz);
  if (!npcClear(tcx + 0.5, tcz + 0.5, 0.4)) {
    var nb = nearestClearCell(tcx, tcz);
    if (!nb) return null;
    tcx = nb[0]; tcz = nb[1];
  }
  if (scx === tcx && scz === tcz) return null;
  var n = GW * GD;
  var si = (scz - GZ) * GW + (scx - GX);
  var ti = (tcz - GZ) * GW + (tcx - GX);
  var g = new Float64Array(n); g.fill(1e15);
  var par = new Int32Array(n); par.fill(-1);
  var closed = new Uint8Array(n);
  var hf = [], hi = [];
  function hpush(f, idx) {
    hf.push(f); hi.push(idx);
    var c = hf.length - 1;
    while (c > 0) {
      var p = (c - 1) >> 1;
      if (hf[p] <= hf[c]) break;
      var tf = hf[p]; hf[p] = hf[c]; hf[c] = tf;
      var ti2 = hi[p]; hi[p] = hi[c]; hi[c] = ti2;
      c = p;
    }
  }
  function hpop() {
    var rf = hf[0], ri = hi[0];
    var lf = hf.pop(), li = hi.pop();
    if (hf.length) { hf[0] = lf; hi[0] = li; }
    var p = 0;
    while (true) {
      var l = p * 2 + 1, r = l + 1, m = p;
      if (l < hf.length && hf[l] < hf[m]) m = l;
      if (r < hf.length && hf[r] < hf[m]) m = r;
      if (m === p) break;
      var tf = hf[p]; hf[p] = hf[m]; hf[m] = tf;
      var ti2 = hi[p]; hi[p] = hi[m]; hi[m] = ti2;
      p = m;
    }
    return [rf, ri];
  }
  g[si] = 0;
  hpush(0, si);
  var DIRS = NAV_DIRS;
  var found = false, expanded = 0;
  while (hf.length && expanded < 20000) {
    var cur = hpop();
    var ci = cur[1];
    if (closed[ci]) continue;
    closed[ci] = 1;
    if (ci === ti) { found = true; break; }
    expanded++;
    var cx = GX + (ci % GW), cz = GZ + ((ci / GW) | 0);
    for (var d = 0; d < 8; d++) {
      var nx = cx + DIRS[d][0], nz = cz + DIRS[d][1];
      if (d >= 4 && (!walkable(cx + DIRS[d][0], cz) || !walkable(cx, cz + DIRS[d][1]))) continue;
      if (nx < GX || nz < GZ || nx >= GX + GW || nz >= GZ + GD) continue;
      var ni = (nz - GZ) * GW + (nx - GX);
      if (!navOpen(nx, nz, ni) || !navPass(cx, cz, ci, d)) continue;
      var ng = g[ci] + (d >= 4 ? 1.4142 : 1);
      if (ng < g[ni]) {
        g[ni] = ng;
        par[ni] = ci;
        var dxa = Math.abs(nx - tcx), dza = Math.abs(nz - tcz);
        var h = Math.max(dxa, dza) + 0.4142 * Math.min(dxa, dza);
        // açık haritalarda aramayı daraltan bağ kırıcı (düz hatta yakınlık)
        h += Math.abs(dxa * (scz - tcz) - dza * (scx - tcx)) * 0.0002;
        hpush(ng + h, ni);
      }
    }
  }
  if (!found) return null;
  var path = [];
  var cur2 = ti;
  while (cur2 !== -1 && path.length < 500) {
    path.push([GX + (cur2 % GW) + 0.5, GZ + ((cur2 / GW) | 0) + 0.5]);
    if (cur2 === si) break;
    cur2 = par[cur2];
  }
  path.reverse();
  return smoothPath(path);
}

// hedefe doğru yürü: önce doğrudan dene, tıkanınca A* rotasına geç
function botMoveTo(t, tx, tz, maxStep, dt) {
  var px = t.group.position.x, pz = t.group.position.z;
  var key = Math.floor(tx) + ':' + Math.floor(tz);
  if (t.route && t.routeKey !== key) { t.route = null; t.routeI = 0; }
  var moving = false;
  var gx, gz, gd, st;
  if (t.route && !t.route[t.routeI]) { t.route = null; t.routeI = 0; }
  if (t.route) {
    var node = t.route[t.routeI];
    var ddx = node[0] - px, ddz = node[1] - pz;
    var dnd = Math.sqrt(ddx * ddx + ddz * ddz);
    if (dnd < 0.4) {
      t.routeI++;
      t.stuckT = 0;
      if (t.routeI >= t.route.length) { t.route = null; t.routeI = 0; }
      return false;
    }
    gx = ddx; gz = ddz; gd = dnd;
  } else {
    gx = tx - px; gz = tz - pz;
    gd = Math.sqrt(gx * gx + gz * gz);
    if (gd < 0.05) return false;
  }
  st = Math.min(gd, maxStep);
  var nx = px + (gx / gd) * st, nz = pz + (gz / gd) * st;
  var ox2 = px, oz2 = pz;
  var slid = mapLine && slideBot(t, nx, nz);       // eğik duvarda duvar boyunca kayar
  if (!slid && npcClear(nx, pz, 0.4) && !botBlocked(nx, pz, t)) { t.group.position.x = nx; }
  if (!slid && npcClear(px, nz, 0.4) && !botBlocked(px, nz, t)) { t.group.position.z = nz; }
  var rdx = t.group.position.x - ox2, rdz = t.group.position.z - oz2;
  if (rdx * rdx + rdz * rdz > st * st * 0.09) {            // adıma göre: yüksek FPS'te adım küçüktür, takıldı sanılmasın
   moving = true; t.slide = null; t.slideT = 0; }
  if (!moving) {
    // duvar boyunca kay: mevcut yönü koru (köşe dönmek için), yoksa yenisini seç
    var slideMoved = false;
    if (t.slide) {
      var lx2 = px, lz2 = pz;
      if (t.slide.axis === 'x') lx2 = px + t.slide.dir * st;
      else lz2 = pz + t.slide.dir * st;
      if (npcClear(lx2, lz2, 0.4) && !botBlocked(lx2, lz2, t)) {
        t.group.position.x = lx2; t.group.position.z = lz2; moving = true; slideMoved = true;
      } else t.slide = null;
    }
    if (!moving) {
      var sgnx = gx > 0.01 ? 1 : gx < -0.01 ? -1 : 0;
      var sgnz = gz > 0.01 ? 1 : gz < -0.01 ? -1 : 0;
      if (sgnx) {
        var nx3 = px + sgnx * st;
        if (npcClear(nx3, pz, 0.4) && !botBlocked(nx3, pz, t)) { t.group.position.x = nx3; t.slide = { axis: 'x', dir: sgnx }; moving = true; slideMoved = true; }
      }
      if (!moving && sgnz) {
        var nz3 = pz + sgnz * st;
        if (npcClear(px, nz3, 0.4) && !botBlocked(px, nz3, t)) { t.group.position.z = nz3; t.slide = { axis: 'z', dir: sgnz }; moving = true; slideMoved = true; }
      }
    }
    if (slideMoved) {
      // toplam kayma süresi: yön değişse de sayacı sıfırlama
      t.slideT = (t.slideT || 0) + dt;
      if (t.slideT > 2.2) {
        // duvar takibi uzadı: A* rotasına geç
        t.slide = null; t.slideT = 0; t.stuckT = 1.1;
        t.repathT = 1.6;
        var r2 = findPath(px, pz, tx, tz);
        if (r2 && r2.length > 1) { t.route = r2; t.routeI = 0; t.routeKey = key; }
      }
    }
  }
  var wasUnstuck = false;
  if (!moving) {
    t.stuckT += dt;
    if (t.stuckT > 0.55 && (t.repathT || 0) <= 0 && (!t.route || t.stuckT > 1.8)) {
      t.repathT = 1.6;
      t.route = null;
      var r = findPath(px, pz, tx, tz);
      if (r && r.length > 1) { t.route = r; t.routeI = 0; t.routeKey = key; }
    }
    if (t.stuckT > 0.9) {
      // yana kayarak engelden kurtul (stuckT sıfırlanmaz: takılı kalırsa A* devreye girer)
      var ry = t.group.rotation.y;
      var dir = t.unstickDir || 1;
      var sx = -Math.cos(ry) * dir, sz = Math.sin(ry) * dir;
      var ax = px + sx * 0.55, az = pz + sz * 0.55;
      if (npcClear(ax, pz, 0.4) && !botBlocked(ax, pz, t)) { t.group.position.x = ax; moving = true; wasUnstuck = true; }
      else if (npcClear(px, az, 0.4) && !botBlocked(px, az, t)) { t.group.position.z = az; moving = true; wasUnstuck = true; }
      else t.unstickDir = -dir;
    }
  } else if (!wasUnstuck) t.stuckT = 0;
  if (t.repathT > 0) t.repathT -= dt;
  return moving;
}
