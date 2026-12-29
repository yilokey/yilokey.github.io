/* BASIC-STRIKE · Harita motoru: eğik sınır ve eğik engel
   Haritaların çoğu 1 metrelik karelerden kurulur (addRoom), duvarları düz açılıdır. Kıvrılan yol isteyen harita sınırını
   setMapLine ile köşe köşe verir; o zaman duvar istenen açıda durur (Banana 1v1). addSlant döndürülmüş engel koyar.
   Çarpışma, bot, bomba, görüş ve mini harita bu dosyadaki sorguları kullanır; sınır verilmeyen haritada hiçbiri devreye girmez. */
'use strict';

var mapLine = null;                // sınırın köşeleri [x, z], mini haritaya bakarken saat yönünde
var lineSegs = [];                 // duvarlar: a → b, d yönü, n içeri bakan yön, h yükseklik
var lineCut = null;                // içinden duvar geçen 1 m'lik kareler

function setMapLine(pts, heights) {
  mapLine = pts; lineSegs = [];
  for (var i = 0; i < pts.length; i++) {
    var a = pts[i], b = pts[(i + 1) % pts.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz);
    lineSegs.push({ ax: a[0], az: a[1], bx: b[0], bz: b[1], dx: dx / l, dz: dz / l, nx: -dz / l, nz: dx / l, len: l, h: heights && heights[i] || 0 });
  }
}
function clearMapLine() { mapLine = null; lineSegs = []; lineCut = null; }

function inMapLine(x, z) {
  for (var i = 0, n = mapLine.length, j = n - 1, c = false; i < n; j = i++) {
    var a = mapLine[i], b = mapLine[j];
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
// ızgarayı sınırdan doldurur: içine azıcık giren kare de açıktır, kesin sınırı duvarın kendisi tutar
function gridFromLine() {
  var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, i, j, k, s, t;
  mapLine.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
  GX = Math.floor(x0) - 2; GZ = Math.floor(z0) - 2; GW = Math.ceil(x1) + 2 - GX; GD = Math.ceil(z1) + 2 - GZ;
  grid = new Uint8Array(GW * GD); lineCut = new Uint8Array(GW * GD);
  for (k = 0; k < lineSegs.length; k++) for (s = lineSegs[k], t = 0; t <= s.len; t += 0.04) {
    i = Math.floor(s.ax + s.dx * t + s.nx * 0.02) - GX; j = Math.floor(s.az + s.dz * t + s.nz * 0.02) - GZ;
    grid[j * GW + i] = lineCut[j * GW + i] = 1;
  }
  for (j = 0; j < GD; j++) for (i = 0; i < GW; i++) if (inMapLine(GX + i + 0.5, GZ + j + 0.5)) grid[j * GW + i] = 1;
}

// bu nokta haritanın içinde mi (her harita)
function openAt(x, z) {
  var cx = Math.floor(x), cz = Math.floor(z);
  return walkable(cx, cz) && (!mapLine || !lineCut[(cz - GZ) * GW + cx - GX] || inMapLine(x, z));
}
function segFar2(s, x, z) {        // noktanın duvara uzaklığının karesi
  var t = Math.max(0, Math.min(s.len, (x - s.ax) * s.dx + (z - s.az) * s.dz)), dx = x - s.ax - s.dx * t, dz = z - s.az - s.dz * t;
  return dx * dx + dz * dz;
}
function lineHits(x, z, r) {
  for (var i = 0; i < lineSegs.length; i++) if (segFar2(lineSegs[i], x, z) < r * r) return true;
  return !inMapLine(x, z);
}
// iki nokta arasına duvar giriyor mu
function lineCrossed(ax, az, bx, bz) {
  for (var i = 0; i < lineSegs.length; i++) {
    var s = lineSegs[i], p = (ax - s.ax) * s.nx + (az - s.az) * s.nz, q = (bx - s.ax) * s.nx + (bz - s.az) * s.nz;
    if ((p > 0) === (q > 0)) continue;
    var k = p / (p - q), t = (ax + (bx - ax) * k - s.ax) * s.dx + (az + (bz - az) * k - s.az) * s.dz;
    if (t >= 0 && t <= s.len) return true;
  }
  return false;
}

// ---------- eğik engel ----------
// (x, z) ortası, rot dönüşü (brush'ın at() fonksiyonuyla aynı yön), hx ve hz yarı ölçüler
function addSlant(x, z, rot, hx, hz, y0, y1) {
  var c = Math.cos(rot), s = Math.sin(rot), ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
  props.push({ x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, y0: y0, y1: y1, ob: { x: x, z: z, c: c, s: s, hx: hx, hz: hz, rot: rot } });
}
function obLocal(o, x, z) { return { u: (x - o.x) * o.c - (z - o.z) * o.s, v: (x - o.x) * o.s + (z - o.z) * o.c }; }
// r yarıçaplı cisim engelin üstüne geliyor mu (yüksekliğe bakmaz)
function propNear(p, x, z, r) {
  if (x + r <= p.x0 || x - r >= p.x1 || z + r <= p.z0 || z - r >= p.z1) return false;
  if (!p.ob) return true;
  var q = obLocal(p.ob, x, z), a = Math.max(0, Math.abs(q.u) - p.ob.hx), b = Math.max(0, Math.abs(q.v) - p.ob.hz);
  return a * a + b * b < Math.max(1e-9, r * r);
}
// bakış çizgisi eğik engeli kesiyor mu: ince tahta iki adım arasında kaçmasın diye tam hesap
function propCuts(p, ax, ay, az, bx, by, bz) {
  var o = p.ob, a = obLocal(o, ax, az), b = obLocal(o, bx, bz), lo = 0, hi = 1, i;
  var k = [[a.u, b.u, -o.hx, o.hx], [a.v, b.v, -o.hz, o.hz], [ay, by, p.y0, p.y1]];
  for (i = 0; i < 3; i++) {
    var d = k[i][1] - k[i][0];
    if (Math.abs(d) < 1e-9) { if (k[i][0] <= k[i][2] || k[i][0] >= k[i][3]) return false; continue; }
    var t0 = (k[i][2] - k[i][0]) / d, t1 = (k[i][3] - k[i][0]) / d;
    lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
  }
  return lo < hi;
}

// ---------- duvar boyunca kayma ----------
function pushFrom(o, nx, nz, by, v) {
  o.x += nx * by; o.z += nz * by; o.nx = nx; o.nz = nz; o.hit = true;
  if (v) { var k = v.x * nx + v.z * nz; if (k < 0) { v.x -= nx * k; v.z -= nz * k; } }
}
/* o noktasını r uzaklığa kadar duvarlardan ve eğik engellerden iter, v hızının duvara giren payını siler.
   y0..y1: cismin boyu; engel bu aralığın dışındaysa itmez */
function pushOut(o, r, y0, y1, v) {
  var n, i, d, s, q;
  for (n = 0; n < 4; n++) {
    var moved = false;
    for (i = 0; i < lineSegs.length; i++) {
      s = lineSegs[i]; d = segFar2(s, o.x, o.z); if (d >= r * r || d < 1e-10) continue;
      d = Math.sqrt(d); q = Math.max(0, Math.min(s.len, (o.x - s.ax) * s.dx + (o.z - s.az) * s.dz));
      pushFrom(o, (o.x - s.ax - s.dx * q) / d, (o.z - s.az - s.dz * q) / d, r - d + 0.0005, v); moved = true;
    }
    for (i = 0; i < props.length; i++) {
      var p = props[i], b = p.ob; if (!b || p.y1 <= y0 || p.y0 >= y1 || !propNear(p, o.x, o.z, r)) continue;
      q = obLocal(b, o.x, o.z);
      var u = Math.max(-b.hx, Math.min(b.hx, q.u)), w = Math.max(-b.hz, Math.min(b.hz, q.v)), du = q.u - u, dw = q.v - w; d = Math.sqrt(du * du + dw * dw);
      if (d < 1e-5) { if (b.hx - Math.abs(q.u) < b.hz - Math.abs(q.v)) { du = q.u < 0 ? -1 : 1; dw = 0; d = Math.abs(q.u) - b.hx; } else { dw = q.v < 0 ? -1 : 1; du = 0; d = Math.abs(q.v) - b.hz; } } else { du /= d; dw /= d; }
      pushFrom(o, du * b.c + dw * b.s, dw * b.c - du * b.s, r - d + 0.0005, v); moved = true;
    }
    if (!moved) break;
  }
  return o;
}
// oyuncunun adımı; olmazsa false döner ve bilinen yoldan (önce x, sonra z) denenir
function slidePlayer(dt) {
  var v = { x: player.vx, z: player.vz }, o = pushOut({ x: player.x + v.x * dt, z: player.z + v.z * dt }, PR + 0.001, player.y + STEP + 0.001, player.y + PH, v);
  if (moveBlocked(o.x, o.z, player.y) || (o.hit && lineCrossed(player.x, player.z, o.x, o.z))) return false;
  player.x = o.x; player.z = o.z; player.vx = v.x; player.vz = v.z;
  return true;
}
// botun adımı
function slideBot(t, x, z) {
  var o = pushOut({ x: x, z: z }, 0.402, 0.25, 1.7), g = t.group.position;
  if (!npcClear(o.x, o.z, 0.4) || botBlocked(o.x, o.z, t)) return false;
  g.x = o.x; g.z = o.z;
  return true;
}
// bomba eğik yüzeye çarptı mı; çarptıysa geldiği açıyla seker
function slantBounce(gr, h) {
  var p = gr.mesh.position, v = gr.vel, o = pushOut({ x: p.x + v.x * h, z: p.z + v.z * h }, NADE_R, p.y - NADE_R + 0.02, p.y + NADE_R), k;
  if (!o.hit) return false;
  k = v.x * o.nx + v.z * o.nz; if (k >= 0) return false;
  nadeHitSound(gr, -k);
  v.x = (v.x - o.nx * k) * 0.85 - o.nx * k * 0.42; v.z = (v.z - o.nz * k) * 0.85 - o.nz * k * 0.42;
  gr.spin.multiplyScalar(-0.6);
  return true;
}
