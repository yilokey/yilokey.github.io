/* BASIC-STRIKE · Çarpışma
   Oyuncu ve botların duvar, kasa ve rampalarla teması; zemin yüksekliği. */
'use strict';

// motorun her haritada kullandığı rampa sorguları
function rampYAt(r, z) {
  var span = r.zB - r.zA;
  if (Math.abs(span) < 1e-6) return Math.max(r.yA, r.yB);
  var k = (z - r.zA) / span;
  k = Math.max(0, Math.min(1, k));
  return r.yA + (r.yB - r.yA) * k;
}
function rampBlocksAt(x, z, y) {
  for (var i = 0; i < ramps.length; i++) {
    var r = ramps[i];
    if (x <= r.x0 || x >= r.x1) continue;
    if (z <= Math.min(r.zA, r.zB) || z >= Math.max(r.zA, r.zB)) continue;
    var ry = rampYAt(r, z);
    if (ry > y + STEP + 0.01 && ry - 0.32 < y + PH) return true;
  }
  return false;
}

/* Eğimli ya da düz ince engel: rampa korkuluğu, merdiven çerçevesi. zA'dan zB'ye alt kenarı yA'dan yB'ye çıkar, h yüksekliğidir */
function railBottom(r, z) { return rampYAt(r, Math.max(Math.min(r.zA, r.zB), Math.min(Math.max(r.zA, r.zB), z))); }
function nearRail(r, x, z, d) { return x + d > r.x0 && x - d < r.x1 && z + d > Math.min(r.zA, r.zB) && z - d < Math.max(r.zA, r.zB); }
function railBlocks(x, z, y) {
  for (var i = 0; i < rails.length; i++) {
    var r = rails[i], b;
    if (!nearRail(r, x, z, PR)) continue;
    b = railBottom(r, z);
    if (b + r.h > y + STEP + 0.001 && b < y + PH) return true;
  }
  return false;
}
// zıplarken baş korkuluğun altına çarpar
function railCeil(ny) {
  for (var i = 0; i < rails.length; i++) {
    var r = rails[i], b;
    if (!nearRail(r, player.x, player.z, PR)) continue;
    b = railBottom(r, player.z);
    if (player.y + PH <= b + 0.001 && ny + PH > b) { ny = b - PH; player.vy = 0; }
  }
  return ny;
}
// oyuncu bu noktaya geçemez mi; korkuluğun içinde kalmışsa çıkabilsin
function moveBlocked(x, z, y) {
  return circleHitsWall(x, z) || hitsProp(x, z, y) || rampBlocksAt(x, z, y) || (railBlocks(x, z, y) && !railBlocks(player.x, player.z, y));
}
function circleHitsWall(x, z) {
  var i0 = Math.floor(x - PR), i1 = Math.floor(x + PR);
  var j0 = Math.floor(z - PR), j1 = Math.floor(z + PR);
  for (var cx = i0; cx <= i1; cx++) {
    for (var cz = j0; cz <= j1; cz++) {
      if (!walkable(cx, cz)) {
        var nx = Math.max(cx, Math.min(x, cx + 1));
        var nz = Math.max(cz, Math.min(z, cz + 1));
        var dx = x - nx, dz = z - nz;
        if (dx * dx + dz * dz < PR * PR) return true;
      }
    }
  }
  return false;
}
function propBlocks(p, x, z, y) {
  if (x + PR <= p.x0 || x - PR >= p.x1 || z + PR <= p.z0 || z - PR >= p.z1) return false;
  if (p.y1 <= y + STEP + 0.001) return false;   // basamak olarak çıkılabilir
  if (p.y0 >= y + PH) return false;             // baş üstünde kalır
  return true;
}
function hitsProp(x, z, y) {
  for (var k = 0; k < props.length; k++) if (propBlocks(props[k], x, z, y)) return true;
  return false;
}
function groundHeight(x, z, y) {
  var g = 0;
  for (var k = 0; k < props.length; k++) {
    var p = props[k];
    if (x + PR > p.x0 && x - PR < p.x1 && z + PR > p.z0 && z - PR < p.z1) {
      if (p.y1 <= y + STEP + 0.001 && p.y1 > g) g = p.y1;
    }
  }
  for (var q = 0; q < ramps.length; q++) {
    var r = ramps[q];
    if (x > r.x0 && x < r.x1 && z > Math.min(r.zA, r.zB) && z < Math.max(r.zA, r.zB)) {
      var ry = rampYAt(r, z);
      if (ry <= y + STEP + 0.01 && ry > g) g = ry;
    }
  }
  for (var lq = 0; lq < ledgeRamps.length; lq++) {
    var lr = ledgeRamps[lq];
    if (x > lr.x0 && x < lr.x1 && z > Math.min(lr.zA, lr.zB) && z < Math.max(lr.zA, lr.zB)) {
      var ly = rampYAt(lr, z);
      if (ly <= y + STEP + 0.01 && ly > g) g = ly;
    }
  }
  for (var rl = 0; rl < rails.length; rl++) {
    if (!nearRail(rails[rl], x, z, PR)) continue;
    var rt = railBottom(rails[rl], z) + rails[rl].h;
    if (rt <= y + STEP + 0.001 && rt > g) g = rt;
  }
  return g;
}

function npcClear(x, z, r) {
  var i0 = Math.floor(x - r), i1 = Math.floor(x + r), j0 = Math.floor(z - r), j1 = Math.floor(z + r);
  for (var cx = i0; cx <= i1; cx++) {
    for (var cz = j0; cz <= j1; cz++) {
      if (!walkable(cx, cz)) {
        var nx = Math.max(cx, Math.min(x, cx + 1)), nz = Math.max(cz, Math.min(z, cz + 1));
        var dx = x - nx, dz = z - nz;
        if (dx * dx + dz * dz < r * r) return false;
      }
    }
  }
  for (var k = 0; k < props.length; k++) {
    var p = props[k];
    if (x + r > p.x0 && x - r < p.x1 && z + r > p.z0 && z - r < p.z1 && p.y1 > 0.25 && p.y0 < 1.7) return false;
  }
  for (var q = 0; q < ramps.length; q++) {
    var rp = ramps[q];
    if (x + r > rp.x0 && x - r < rp.x1 && z + r > Math.min(rp.zA, rp.zB) && z - r < Math.max(rp.zA, rp.zB)) {
      var ry = rampYAt(rp, z);
      if (ry > 0.02 && ry - 0.32 < 1.7) return false;   // botlar rampa yüzeyine/altına girmesin (alçak ucuna da: iki korkuluğun arası çıkmaz)
    }
  }
  for (var ra = 0; ra < rails.length; ra++) {
    if (!nearRail(rails[ra], x, z, r)) continue;
    var rb = railBottom(rails[ra], z);
    if (rb + rails[ra].h > 0.25 && rb < 1.7) return false;
  }
  return true;
}
