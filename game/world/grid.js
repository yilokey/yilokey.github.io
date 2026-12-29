/* BASIC-STRIKE · Harita motoru: ızgara
   Yürünebilir alan ızgarası ve boş nokta bulma. */
'use strict';

function walkable(cx, cz) {
  if (!grid) return false;
  if (cx < GX || cz < GZ || cx >= GX + GW || cz >= GZ + GD) return false;
  return grid[(cz - GZ) * GW + (cx - GX)] === 1;
}

// --- 1 m ızgara ---
function buildGrid() {
  if (mapLine) { gridFromLine(); return; }                 // sınırı çizgiyle verilen harita: outline.js
  var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, i, r;
  for (i = 0; i < ROOMS.length; i++) {
    r = ROOMS[i];
    minX = Math.min(minX, r.x); maxX = Math.max(maxX, r.x + r.w);
    minZ = Math.min(minZ, r.z); maxZ = Math.max(maxZ, r.z + r.d);
  }
  var PAD = 2;
  GX = minX - PAD; GZ = minZ - PAD;
  GW = (maxX + PAD) - GX; GD = (maxZ + PAD) - GZ;
  grid = new Uint8Array(GW * GD);
  for (i = 0; i < ROOMS.length; i++) {
    r = ROOMS[i];
    for (var cx = r.x; cx < r.x + r.w; cx++)
      for (var cz = r.z; cz < r.z + r.d; cz++)
        if (cx >= GX && cz >= GZ && cx < GX + GW && cz < GZ + GD)
          grid[(cz - GZ) * GW + (cx - GX)] = 1;
  }
}

// --- yürünebilir spawn noktaları ---
function findClearSpot(x, z, r) {
  if (openAt(x, z) && npcClear(x, z, r)) return { x: x, z: z };
  for (var d = 0.6; d <= 7; d += 0.5) {
    for (var a = 0; a < 12; a++) {
      var ang = a * Math.PI / 6;
      var nx = x + Math.cos(ang) * d, nz = z + Math.sin(ang) * d;
      if (openAt(nx, nz) && npcClear(nx, nz, r)) return { x: nx, z: nz };
    }
  }
  return null;
}
function makeSpawnList(sp, n) {
  var list = [], f = { x: -Math.sin(sp.yaw), z: -Math.cos(sp.yaw) }, rgt = { x: Math.cos(sp.yaw), z: -Math.sin(sp.yaw) };
  for (var i = 0; i < n; i++) {
    var x = sp.x, z = sp.z;
    if (i > 0) {
      var row = Math.floor((i - 1) / 5), col = (i - 1) % 5;
      var side = (col - 2) * 1.9, back = 2.0 + row * 2.0;
      x = sp.x + rgt.x * side - f.x * back;
      z = sp.z + rgt.z * side - f.z * back;
    }
    var spot = findClearSpot(x, z, 0.55) || { x: x, z: z };
    list.push({ x: spot.x, z: spot.z, yaw: sp.yaw });
  }
  return list;
}
