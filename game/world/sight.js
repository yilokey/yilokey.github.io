/* BASIC-STRIKE · Görüş hattı
   İki nokta arasında duvar ya da engel var mı, tam hesapla: ince tahta ve duvar köşesi araya kaçmaz.
   Botların gözü, mini haritadaki görünme, flaş ve el bombası bunu kullanır. Sis ayrıdır: smokeBlocks (game/grenades/smoke.js) */
'use strict';

// doğru parçası kutuyu nerede keser (0..1); kesmiyorsa ya da kutunun içinden başlıyorsa 1
function sightBox(ax, ay, az, dx, dy, dz, x0, x1, y0, y1, z0, z1) {
  var lo = 0, hi = 1, a, b, t;
  if (Math.abs(dx) < 1e-9) { if (ax <= x0 || ax >= x1) return 1; }
  else { a = (x0 - ax) / dx; b = (x1 - ax) / dx; if (a > b) { t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; if (lo >= hi) return 1; }
  if (Math.abs(dz) < 1e-9) { if (az <= z0 || az >= z1) return 1; }
  else { a = (z0 - az) / dz; b = (z1 - az) / dz; if (a > b) { t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; if (lo >= hi) return 1; }
  if (Math.abs(dy) < 1e-9) { if (ay <= y0 || ay >= y1) return 1; }
  else { a = (y0 - ay) / dy; b = (y1 - ay) / dy; if (a > b) { t = a; a = b; b = t; } if (a > lo) lo = a; if (b < hi) hi = b; if (lo >= hi) return 1; }
  return lo > 0 ? lo : 1;
}
// a'dan b'ye giderken ilk engelin yeri (0..1), yol açıksa 1. any: yerini aramaz, bir engel bulunca döner
function sightHit(ax, ay, az, bx, by, bz, any) {
  var dx = bx - ax, dy = by - ay, dz = bz - az, best = 1, i, k, s, p, q;
  for (i = 0; i < lineSegs.length; i++) {                    // eğik dış duvarlar
    s = lineSegs[i]; p = (ax - s.ax) * s.nx + (az - s.az) * s.nz; q = (bx - s.ax) * s.nx + (bz - s.az) * s.nz;
    if ((p > 0) === (q > 0)) continue;
    k = p / (p - q);
    var along = (ax + dx * k - s.ax) * s.dx + (az + dz * k - s.az) * s.dz;
    if (along >= 0 && along <= s.len && k < best) { best = k; if (any) return best; }
  }
  // kare duvarlar: çizginin geçtiği her kareye sırayla bakılır
  var cx = Math.floor(ax), cz = Math.floor(az), ex = Math.floor(bx), ez = Math.floor(bz), sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  var ix = dx ? 1 / Math.abs(dx) : 1e9, iz = dz ? 1 / Math.abs(dz) : 1e9, tx = (sx > 0 ? cx + 1 - ax : ax - cx) * ix, tz = (sz > 0 ? cz + 1 - az : az - cz) * iz, n = 0;
  while ((cx !== ex || cz !== ez) && n++ < 500) {
    if (tx < tz) { k = tx; tx += ix; cx += sx; } else { k = tz; tz += iz; cz += sz; }
    if (k >= best) break;
    if (!walkable(cx, cz) && ay + dy * k < WALL_H) { best = k; if (any) return best; break; }
  }
  for (i = 0; i < props.length; i++) {
    p = props[i];
    if (p.ob) { var a = obLocal(p.ob, ax, az), b = obLocal(p.ob, bx, bz); k = sightBox(a.u, ay, a.v, b.u - a.u, dy, b.v - a.v, -p.ob.hx, p.ob.hx, p.y0, p.y1, -p.ob.hz, p.ob.hz); }
    else k = sightBox(ax, ay, az, dx, dy, dz, p.x0, p.x1, p.y0, p.y1, p.z0, p.z1);
    if (k < best) { best = k; if (any) return best; }
  }
  return best;
}
function losClear(ax, ay, az, bx, by, bz) { return sightHit(ax, ay, az, bx, by, bz, true) === 1; }
// iki yer birbirini görüyor mu (ayakta, sis sayılmaz)
function sightClear(ax, az, bx, bz) { return losClear(ax, 1.4, az, bx, 1.4, bz); }
// bu yönde kaç metre ilerisi görünüyor
function sightFar(x, z, dx, dz, max) { return sightHit(x, 1.4, z, x + dx * max, 1.4, z + dz * max, false) * max; }
