/* BASIC-STRIKE · Karakter: ragdoll
   Ölen askerin gövdesi fiziğe bırakılır: vurulduğu noktadan, merminin geldiği yöne göre
   itilir, eklemleri bükülerek yığılır; yere, duvara, kasaya ve rampaya çarpar. Silahı
   elinden düşer. İtme gücünü değiştirmek için RAG_PUSH tablosuna bak. */
'use strict';

var RAG_PUSH = { rifle: 3.6, rifle2: 3.3, pistol: 2.5, glock: 2.4, pistol2: 5.0, sniper: 7.0, smg: 2.4, smg2: 2.5, shotgun: 6.2, knife: 2.2, he: 3.4, bomb: 8.5 };   // vurulan noktanın hızı (m/s)
var RAG_GRAV = 13, RAG_STEP = 1 / 90, RAG_ITER = 8, RAG_MAX_T = 3.4;

// noktalar: 0-1 kalça, 2 bel, 3-4 omuz, 5 baş, 6-7 dirsek, 8-9 bilek, 10-11 diz, 12-13 ayak bileği, 14-15 burun
var RAG_IM = [0.11, 0.11, 0.09, 0.11, 0.11, 0.22, 0.42, 0.42, 0.62, 0.62, 0.24, 0.24, 0.40, 0.40, 1.2, 1.2];     // 1 / kütle
var RAG_R = [0.115, 0.115, 0.12, 0.115, 0.115, 0.122, 0.052, 0.052, 0.040, 0.040, 0.068, 0.068, 0.058, 0.058, 0.034, 0.034];
var RAG_HIPMID = 0.93, RAG_WAIST = 0.25, RAG_CHEST = 0.265, RAG_HEAD = 0.24;
// sabit boylar: [a, b, uzunluk]
var RAG_LINKS = [
  [0, 1, 0.20], [0, 2, Math.sqrt(0.01 + RAG_WAIST * RAG_WAIST)], [1, 2, Math.sqrt(0.01 + RAG_WAIST * RAG_WAIST)], [3, 4, 0.38],
  [2, 3, Math.sqrt(0.0361 + RAG_CHEST * RAG_CHEST)], [2, 4, Math.sqrt(0.0361 + RAG_CHEST * RAG_CHEST)],
  [3, 6, ARM_UPPER], [4, 7, ARM_UPPER], [6, 8, ARM_FORE], [7, 9, ARM_FORE],
  [0, 10, LEG_THIGH], [1, 11, LEG_THIGH], [10, 12, LEG_SHIN], [11, 13, LEG_SHIN], [12, 14, 0.139], [13, 15, 0.139]
];
// eklem sınırları: [a, b, en az, en çok]
var RAG_LIMITS = [
  [0, 3, 0.43, 0.545], [1, 4, 0.43, 0.545], [0, 4, 0.515, 0.62], [1, 3, 0.515, 0.62],       // bel bükülmesi ve dönmesi
  [5, 3, 0.262, 0.345], [5, 4, 0.262, 0.345], [5, 2, 0.440, 0.515],                           // boyun
  [3, 8, 0.17, 9], [4, 9, 0.17, 9], [6, 2, 0.21, 9], [7, 2, 0.21, 9], [8, 2, 0.17, 9], [9, 2, 0.17, 9], [6, 5, 0.17, 9], [7, 5, 0.17, 9],
  [0, 12, 0.32, 9], [1, 13, 0.32, 9], [10, 11, 0.135, 0.80], [12, 13, 0.12, 1.15], [14, 10, 0.39, 0.52], [15, 11, 0.39, 0.52], [10, 2, 0.30, 9], [11, 2, 0.30, 9]
];

var _rA = new THREE.Vector3(), _rB = new THREE.Vector3(), _rC = new THREE.Vector3(), _rX = new THREE.Vector3(), _rY = new THREE.Vector3(), _rZ = new THREE.Vector3();
var _rM = new THREE.Matrix4(), _rQ = new THREE.Quaternion(), _rQp = new THREE.Quaternion(), _rQc = new THREE.Quaternion(), _rI = new THREE.Quaternion();
var _toe = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.atan2(0.05, 0.13));

// haritanın çizilen zemini (köy temasında taş döşeme 6 cm yukarıdadır)
function floorLift() { return currentMap && currentMap.theme === 'village' ? 0.06 : 0; }

/* hit: { x, y, z: merminin girdiği nokta, dx, dy, dz: gidiş yönü, w: silah, part: 'head' | 'body' | 'leg' } */
function startRagdoll(t, hit) {
  endSoldierReload(t);
  var i, B = SOLDIER_BONES, g = t.group.position, yaw = t.group.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw);
  // iskeletin o anki hâli (model uzayı)
  for (i = 0; i < B.length; i++) {
    var par = B[i][1], b = t.bones[i];
    if (par < 0) { _mq[i].copy(b.quaternion); _mp[i].copy(b.position); }
    else { _mq[i].multiplyQuaternions(_mq[par], b.quaternion); _mp[i].copy(b.position).applyQuaternion(_mq[par]).add(_mp[par]); }
  }
  var R = { p: new Float64Array(48), q: new Float64Array(48), rad: RAG_R.slice(), t: 0, acc: 0, still: 0, sleep: false, contact: 0,
    near: null, nearT: 0, floor: floorLift(), hand: [t.bones[BN.handL].quaternion.clone(), t.bones[BN.handR].quaternion.clone()], legHold: [0, 0], hold: 0 };
  function put(k, v) {                 // model uzayı -> dünya
    R.p[k * 3] = g.x + v.x * c + v.z * s; R.p[k * 3 + 1] = g.y + v.y; R.p[k * 3 + 2] = g.z - v.x * s + v.z * c;
  }
  function at(k, bone, x, y, z) { put(k, _rA.set(x, y, z).applyQuaternion(_mq[bone]).add(_mp[bone])); }
  at(0, BN.hips, -0.10, -0.04, 0); at(1, BN.hips, 0.10, -0.04, 0); at(2, BN.spine, 0, 0.08, 0);
  put(3, _mp[BN.armL]); put(4, _mp[BN.armR]); at(5, BN.head, 0, 0.10, 0);
  put(6, _mp[BN.foreL]); put(7, _mp[BN.foreR]); put(8, _mp[BN.handL]); put(9, _mp[BN.handR]);
  put(10, _mp[BN.shinL]); put(11, _mp[BN.shinR]); put(12, _mp[BN.footL]); put(13, _mp[BN.footR]);
  at(14, BN.footL, 0, -0.05, -0.13); at(15, BN.footR, 0, -0.05, -0.13);

  // --- itme: vurulan noktaya yakın yerler hızlı, gövdenin kalanı yavaş gider ---
  var vx = (t.velX || 0) * 0.8, vz = (t.velZ || 0) * 0.8;
  if (!hit) hit = { x: g.x, y: g.y + 1.25, z: g.z, dx: s, dy: 0, dz: c, w: 'pistol', part: 'body' };       // yön bilinmiyorsa geriye
  var push = RAG_PUSH[hit.w] || 3.2, blast = hit.w === 'he' || hit.w === 'bomb', dx = hit.dx, dy = hit.dy, dz = hit.dz, dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
  dx /= dl; dy /= dl; dz /= dl;
  if (!blast) dy = Math.max(-0.35, Math.min(0.35, dy));
  var part = hit.part || 'body', body = blast ? 0.6 : part === 'head' ? 0.10 : part === 'leg' ? 0.05 : 0.24, sig = blast ? 1.2 : part === 'body' ? 0.24 : 0.17, best = 0;
  var w = [];
  for (i = 0; i < 16; i++) {
    var ex = R.p[i * 3] - hit.x, ey = R.p[i * 3 + 1] - hit.y, ez = R.p[i * 3 + 2] - hit.z;
    w[i] = Math.exp(-(ex * ex + ey * ey + ez * ez) / (2 * sig * sig)); best = Math.max(best, w[i]);
  }
  for (i = 0; i < 16; i++) {
    var k = push * ((best > 1e-4 ? w[i] / best : 0) + body);
    var ux = vx + dx * k, uy = dy * k + (blast ? push * 0.55 : 0), uz = vz + dz * k;
    R.q[i * 3] = R.p[i * 3] - ux * RAG_STEP; R.q[i * 3 + 1] = R.p[i * 3 + 1] - uy * RAG_STEP; R.q[i * 3 + 2] = R.p[i * 3 + 2] - uz * RAG_STEP;
  }
  // kaslar hemen bırakmaz: kafadan vurulan anında, gövdeden vurulan biraz geç yığılır; vurulan bacak hiç tutmaz
  R.hold = blast ? 0.05 : part === 'head' ? 0.09 : 0.30;
  for (i = 0; i < 2; i++) R.legHold[i] = ragDist(R, i, 12 + i) * 0.97;
  if (part === 'leg') R.legHold[ragHitLeg(R, hit)] = 0;

  // --- silah elden düşer ---
  // casual'da yere alınabilen gerçek silah düşer (dropped-guns.js), bomba da öyle (bomb.js): elindeki ayrıca düşerse iki tane görünür
  if (t.curGunId === 'c4' || casualOn()) setAvatarGunVisible(t, false);
  var gm = t.gunModels[t.curGunId], box = gm.userData.span;
  R.gun = { za: box[1] * 0.92, zb: box[0] * 0.92, p: new Float64Array(6), q: new Float64Array(6), up: new THREE.Vector3(0, 1, 0).applyQuaternion(t.gunG.quaternion) };
  R.gun.up.applyAxisAngle(_rA.set(0, 1, 0), yaw);
  for (i = 0; i < 2; i++) {
    _rA.set(0, 0, i ? R.gun.zb : R.gun.za).applyQuaternion(t.gunG.quaternion).add(t.gunG.position);
    var gx = g.x + _rA.x * c + _rA.z * s, gy = g.y + _rA.y, gz = g.z - _rA.x * s + _rA.z * c;
    R.gun.p[i * 3] = gx; R.gun.p[i * 3 + 1] = gy; R.gun.p[i * 3 + 2] = gz;
    var gk = push * (blast ? 0.6 : 0.16), kick = i ? 0.5 : -0.2;
    R.gun.q[i * 3] = gx - (vx + dx * gk - s * 0.5 + c * kick) * RAG_STEP; R.gun.q[i * 3 + 1] = gy - (blast ? 2.0 : 0.5 - i * 0.7) * RAG_STEP; R.gun.q[i * 3 + 2] = gz - (vz + dz * gk - c * 0.5 - s * kick) * RAG_STEP;
  }
  setHandPose(t, -1, 'open'); setHandPose(t, 1, 'open');
  t.rag = R;
  poseRagdoll(t);
}
function ragHitLeg(R, hit) {
  var d = [0, 0];
  for (var i = 0; i < 2; i++) { var k = (10 + i) * 3; d[i] = Math.pow(R.p[k] - hit.x, 2) + Math.pow(R.p[k + 2] - hit.z, 2); }
  return d[0] < d[1] ? 0 : 1;
}
function ragDist(R, a, b) {
  var p = R.p, x = p[a * 3] - p[b * 3], y = p[a * 3 + 1] - p[b * 3 + 1], z = p[a * 3 + 2] - p[b * 3 + 2];
  return Math.sqrt(x * x + y * y + z * z);
}
function ragPull(p, a, b, lo, hi) {          // iki nokta arası uzaklığı [lo, hi] aralığında tutar
  a *= 3; b *= 3;
  var x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z);
  if ((d >= lo && d <= hi) || d < 1e-7) return;
  var ia = RAG_IM[a / 3], ib = RAG_IM[b / 3], k = (d - (d < lo ? lo : hi)) / d / (ia + ib);
  p[a] += x * k * ia; p[a + 1] += y * k * ia; p[a + 2] += z * k * ia;
  p[b] -= x * k * ib; p[b + 1] -= y * k * ib; p[b + 2] -= z * k * ib;
}

// --- dünya ile çarpışma ---
function ragNear(x, y, z) {
  var out = { props: [], ramps: [] }, k, M = 2.6;
  for (k = 0; k < props.length; k++) { var p = props[k]; if (x + M > p.x0 && x - M < p.x1 && z + M > p.z0 && z - M < p.z1 && p.y0 < y + 3) out.props.push(p); }
  var all = ramps.concat(ledgeRamps);
  for (k = 0; k < all.length; k++) { var r = all[k]; if (x + M > r.x0 && x - M < r.x1 && z + M > Math.min(r.zA, r.zB) && z - M < Math.max(r.zA, r.zB)) out.ramps.push(r); }
  return out;
}
function ragCollide(p, q, k, r, near, floorY) {
  var x = p[k], y = p[k + 1], z = p[k + 2], hit = false, i;
  // duvarlar (1 m'lik ızgara; duvar kalınlığının yarısı içeri taşar)
  if (y < WALL_H) {
    var m = r * 0.8 + WALL_T / 2;
    if (mapLine) { var ro = pushOut({ x: x, z: z }, r, 9e9, 9e9); if (ro.hit) { x = ro.x; z = ro.z; hit = true; } }
    else for (var cx = Math.floor(x - m); cx <= Math.floor(x + m); cx++) for (var cz = Math.floor(z - m); cz <= Math.floor(z + m); cz++) {
      if (walkable(cx, cz)) continue;
      var nx = Math.max(cx, Math.min(x, cx + 1)), nz = Math.max(cz, Math.min(z, cz + 1)), ddx = x - nx, ddz = z - nz, d2 = ddx * ddx + ddz * ddz;
      if (d2 >= m * m) continue;
      if (d2 > 1e-9) { var d = Math.sqrt(d2); x += ddx / d * (m - d); z += ddz / d * (m - d); }
      else {                               // duvarın içinde: en yakın açık komşuya
        var bestD = 9, bx = x, bz = z;
        if (walkable(cx - 1, cz) && x - cx < bestD) { bestD = x - cx; bx = cx - m; bz = z; }
        if (walkable(cx + 1, cz) && cx + 1 - x < bestD) { bestD = cx + 1 - x; bx = cx + 1 + m; bz = z; }
        if (walkable(cx, cz - 1) && z - cz < bestD) { bestD = z - cz; bx = x; bz = cz - m; }
        if (walkable(cx, cz + 1) && cz + 1 - z < bestD) { bestD = cz + 1 - z; bx = x; bz = cz + 1 + m; }
        x = bx; z = bz;
      }
      hit = true;
    }
  }
  // kasalar
  for (i = 0; i < near.props.length; i++) {
    var P = near.props[i];
    if (P.ob) {                              // eğik engel: üstünde kal ya da yanından itil
      if (y <= P.y0 - r || y >= P.y1 + r || !propNear(P, x, z, r)) continue;
      if (P.y1 + r - y < 0.3) y = P.y1 + r;
      else { var po = pushOut({ x: x, z: z }, r, P.y0, P.y1); x = po.x; z = po.z; }
      hit = true; continue;
    }
    if (x <= P.x0 - r || x >= P.x1 + r || z <= P.z0 - r || z >= P.z1 + r || y <= P.y0 - r || y >= P.y1 + r) continue;
    var a = x - (P.x0 - r), b = P.x1 + r - x, e = z - (P.z0 - r), f = P.z1 + r - z, up = P.y1 + r - y, mn = Math.min(a, b, e, f, up);
    if (mn === up) y = P.y1 + r; else if (mn === a) x = P.x0 - r; else if (mn === b) x = P.x1 + r; else if (mn === e) z = P.z0 - r; else z = P.z1 + r;
    hit = true;
  }
  // zemin ve rampalar
  var h = floorY;
  for (i = 0; i < near.ramps.length; i++) {
    var Q = near.ramps[i];
    if (x <= Q.x0 || x >= Q.x1 || z <= Math.min(Q.zA, Q.zB) || z >= Math.max(Q.zA, Q.zB)) continue;
    var ry = rampYAt(Q, z);
    if (ry > h && y > ry - 0.45) h = ry;
  }
  if (y < h + r) { y = h + r; hit = true; }
  p[k] = x; p[k + 1] = y; p[k + 2] = z;
  if (hit) {                                 // sürtünme
    q[k] += (x - q[k]) * 0.20; q[k + 2] += (z - q[k + 2]) * 0.20;
    q[k + 1] += (y - q[k + 1]) * 0.55;
  }
  return hit;
}

function ragStep(R) {
  var p = R.p, q = R.q, i, k, n, dt2 = RAG_GRAV * RAG_STEP * RAG_STEP, moved = 0;
  R.t += RAG_STEP;
  if (!R.near || (R.nearT -= RAG_STEP) <= 0) { R.near = ragNear(p[6], p[7], p[8]); R.nearT = 0.25; }
  for (i = 0; i < 48; i++) {
    var v = (p[i] - q[i]) * 0.994;
    v = Math.max(-0.16, Math.min(0.16, v));
    q[i] = p[i]; p[i] += v - (i % 3 === 1 ? dt2 : 0);
  }
  // yatarken yeleğin ve çantanın kalınlığı kadar yukarıda dur
  ragTorso(R);
  var back = -_rZ.y, thick = Math.max(0, back) * 0.085 + Math.max(0, -back) * 0.050;
  RAG_R.forEach(function (r0, j) { if (j === 2 || j === 3 || j === 4) R.rad[j] += (r0 + thick - R.rad[j]) * 0.25; });
  var hold = R.hold > 0 ? clamp01(1 - R.t / R.hold) : 0;
  for (n = 0; n < RAG_ITER; n++) {
    for (k = 0; k < RAG_LINKS.length; k++) ragPull(p, RAG_LINKS[k][0], RAG_LINKS[k][1], RAG_LINKS[k][2], RAG_LINKS[k][2]);
    for (k = 0; k < RAG_LIMITS.length; k++) ragPull(p, RAG_LIMITS[k][0], RAG_LIMITS[k][1], RAG_LIMITS[k][2], RAG_LIMITS[k][3]);
    if (hold > 0) for (k = 0; k < 2; k++) if (R.legHold[k]) ragPull(p, k, 12 + k, 0.32 + (R.legHold[k] - 0.32) * hold, 9);
    ragNeck(p); ragKnees(R);
    for (k = 0; k < 16; k++) if (ragCollide(p, n === RAG_ITER - 1 ? q : p, k * 3, R.rad[k], R.near, R.floor)) R.contact = 1;
  }
  for (i = 0; i < 48; i++) moved = Math.max(moved, Math.abs(p[i] - q[i]));
  R.still = moved < 0.0011 ? R.still + 1 : 0;
  if (R.t > RAG_MAX_T || (R.t > 0.7 && R.still > 16)) R.sleep = true;
  ragGun(R);
}
function ragNeck(p) {                        // baş, omuzların ortasından sabit uzaklıkta
  var mx = (p[9] + p[12]) / 2, my = (p[10] + p[13]) / 2, mz = (p[11] + p[14]) / 2, x = p[15] - mx, y = p[16] - my, z = p[17] - mz;
  var d = Math.sqrt(x * x + y * y + z * z) || 1e-6, k = (d - RAG_HEAD) / d;
  x *= k; y *= k; z *= k;
  p[15] -= x * 0.7; p[16] -= y * 0.7; p[17] -= z * 0.7;
  for (var i = 9; i < 15; i += 3) { p[i] += x * 0.3; p[i + 1] += y * 0.3; p[i + 2] += z * 0.3; }
}
// leğen (_rQp için _rX,_rY,_rZ) eksenleri; ragTorso göğsünkini verir
function ragAxes(p, a, b, tx, ty, tz) {
  a *= 3; b *= 3;
  _rY.set(tx - (p[a] + p[b]) / 2, ty - (p[a + 1] + p[b + 1]) / 2, tz - (p[a + 2] + p[b + 2]) / 2).normalize();
  _rX.set(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]);
  _rX.addScaledVector(_rY, -_rX.dot(_rY)).normalize();
  _rZ.crossVectors(_rX, _rY);
}
function ragTorso(R) {
  var p = R.p;
  _rY.set((p[9] + p[12]) / 2 - p[6], (p[10] + p[13]) / 2 - p[7], (p[11] + p[14]) / 2 - p[8]).normalize();
  _rX.set(p[12] - p[9], p[13] - p[10], p[14] - p[11]);
  _rX.addScaledVector(_rY, -_rX.dot(_rY)).normalize();
  _rZ.crossVectors(_rX, _rY);
}
function ragKnees(R) {                       // diz yalnız arkaya kırılır, uyluk arkaya fazla açılmaz
  var p = R.p;
  ragAxes(p, 0, 1, p[6], p[7], p[8]);
  var fx = -_rZ.x, fy = -_rZ.y, fz = -_rZ.z;   // leğenin önü
  for (var s = 0; s < 2; s++) {
    var h = s * 3, k = (10 + s) * 3, a = (12 + s) * 3;
    var e = (p[k] - (p[h] + p[a]) / 2) * fx + (p[k + 1] - (p[h + 1] + p[a + 1]) / 2) * fy + (p[k + 2] - (p[h + 2] + p[a + 2]) / 2) * fz;
    if (e < 0.012) {
      e = (0.012 - e) * 0.35;
      p[k] += fx * e; p[k + 1] += fy * e; p[k + 2] += fz * e;
      p[a] -= fx * e * 0.8; p[a + 1] -= fy * e * 0.8; p[a + 2] -= fz * e * 0.8;
      p[h] -= fx * e * 0.2; p[h + 1] -= fy * e * 0.2; p[h + 2] -= fz * e * 0.2;
    }
    var o = (p[k] - p[h]) * fx + (p[k + 1] - p[h + 1]) * fy + (p[k + 2] - p[h + 2]) * fz;
    if (o < -0.14) { o = (-0.14 - o) * 0.5; p[k] += fx * o; p[k + 1] += fy * o; p[k + 2] += fz * o; p[h] -= fx * o * 0.4; p[h + 1] -= fy * o * 0.4; p[h + 2] -= fz * o * 0.4; }
  }
}
function ragGun(R) {                         // silah: iki ucu olan çubuk, yere değince yan yatar
  var G = R.gun, p = G.p, q = G.q, i, L = Math.abs(G.za - G.zb), dt2 = RAG_GRAV * RAG_STEP * RAG_STEP, down = false;
  for (i = 0; i < 6; i++) { var v = (p[i] - q[i]) * 0.995; q[i] = p[i]; p[i] += v - (i % 3 === 1 ? dt2 : 0); }
  for (var n = 0; n < 3; n++) {
    var x = p[3] - p[0], y = p[4] - p[1], z = p[5] - p[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, k = (d - L) / d / 2;
    p[0] += x * k; p[1] += y * k; p[2] += z * k; p[3] -= x * k; p[4] -= y * k; p[5] -= z * k;
    for (i = 0; i < 6; i += 3) if (ragCollide(p, n === 2 ? q : p, i, 0.034, R.near, R.floor)) down = true;
  }
  _rA.set(p[0] - p[3], p[1] - p[4], p[2] - p[5]).normalize();
  if (down) {
    _rB.set(0, 1, 0); _rC.crossVectors(_rA, _rB);
    if (_rC.lengthSq() > 1e-6) { _rC.normalize(); if (_rC.dot(G.up) < 0) _rC.negate(); G.up.lerp(_rC, 0.10); }
  }
  G.up.addScaledVector(_rA, -G.up.dot(_rA)).normalize();
}

// --- noktalardan kemiklere ---
var _rP = [];
for (var _ri = 0; _ri < 16; _ri++) _rP.push(new THREE.Vector3());
function poseRagdoll(t) {
  var R = t.rag, p = R.p, g = t.group.position, yaw = t.group.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), i;
  for (i = 0; i < 16; i++) {                 // dünya -> model uzayı
    var x = p[i * 3] - g.x, z = p[i * 3 + 2] - g.z;
    _rP[i].set(x * c - z * s, p[i * 3 + 1] - g.y, x * s + z * c);
  }
  function basis(out, a, b, bx, by, bz) {
    _rY.set(bx, by, bz).normalize(); _rX.subVectors(_rP[b], _rP[a]);
    _rX.addScaledVector(_rY, -_rX.dot(_rY)).normalize(); _rZ.crossVectors(_rX, _rY);
    return out.setFromRotationMatrix(_rM.makeBasis(_rX, _rY, _rZ));
  }
  _rA.addVectors(_rP[0], _rP[1]).multiplyScalar(0.5);
  basis(_rQp, 0, 1, _rP[2].x - _rA.x, _rP[2].y - _rA.y, _rP[2].z - _rA.z);
  _rB.addVectors(_rP[3], _rP[4]).multiplyScalar(0.5);
  basis(_rQc, 3, 4, _rB.x - _rP[2].x, _rB.y - _rP[2].y, _rB.z - _rP[2].z);
  t.bones[BN.hips].position.copy(_rC.set(0, 0.04, 0).applyQuaternion(_rQp).add(_rA));
  boneTo(t, BN.hips, _rQp);
  boneTo(t, BN.spine, _rQ.copy(_rQp).slerp(_rQc, 0.5));
  boneTo(t, BN.chest, _rQc);
  // baş
  basis(_rQ, 3, 4, _rP[5].x - _rB.x, _rP[5].y - _rB.y, _rP[5].z - _rB.z);
  _rI.copy(_rQc).slerp(_rQ, 0.5);
  boneTo(t, BN.neck, _rI); boneTo(t, BN.head, _rQ);
  // kollar, eller, bacaklar, ayaklar
  var limp = clamp01(R.t / 0.25);
  _rA.set(1, 0, 0).applyQuaternion(_rQc);
  for (i = 0; i < 2; i++) {
    var UA = i ? BN.armR : BN.armL;
    limbTo(t, UA, _rP[3 + i], _rP[6 + i], _rP[8 + i], 1, _rA);
    t.bones[UA + 2].quaternion.copy(R.hand[i]).slerp(_rI.identity(), limp);
  }
  _rA.set(1, 0, 0).applyQuaternion(_rQp);
  for (i = 0; i < 2; i++) {
    var TH = i ? BN.thighR : BN.thighL;
    limbTo(t, TH, _rP[i], _rP[10 + i], _rP[12 + i], -1, _rA);
    _rC.subVectors(_rP[14 + i], _rP[12 + i]).normalize();
    _rY.subVectors(_rP[10 + i], _rP[12 + i]); _rY.addScaledVector(_rC, -_rY.dot(_rC)).normalize();
    _rX.crossVectors(_rC, _rY); _rZ.crossVectors(_rX, _rY);
    boneTo(t, TH + 2, _rQ.setFromRotationMatrix(_rM.makeBasis(_rX, _rY, _rZ)).multiply(_toe));
  }
  // silah
  var G = R.gun, gp = G.p;
  _rZ.set(gp[0] - gp[3], gp[1] - gp[4], gp[2] - gp[5]).normalize(); _rY.copy(G.up);
  _rX.crossVectors(_rY, _rZ).normalize(); _rY.crossVectors(_rZ, _rX);
  _rI.setFromAxisAngle(_rA.set(0, 1, 0), -yaw);
  t.gunG.quaternion.setFromRotationMatrix(_rM.makeBasis(_rX, _rY, _rZ)).premultiply(_rI);
  var wx = gp[0] - _rZ.x * G.za - g.x, wy = gp[1] - _rZ.y * G.za - g.y, wz = gp[2] - _rZ.z * G.za - g.z;
  t.gunG.position.set(wx * c - wz * s, wy, wx * s + wz * c);
}
function updateRagdoll(t, dt) {
  var R = t.rag;
  if (R.sleep) return;
  R.acc = Math.min(R.acc + dt, 0.06);
  while (R.acc >= RAG_STEP && !R.sleep) { R.acc -= RAG_STEP; ragStep(R); }
  poseRagdoll(t);
}
function endRagdoll(t) {                     // yeniden doğuş: iskelet ayağa kalkar
  t.rag = null; t.deathHit = null; t.hipY = undefined; t.moveAmt = 0; t.velX = t.velZ = 0; t.prevX = undefined;
  t.group.rotation.x = 0; t.group.rotation.z = 0;
  setAvatarWeapon(t, t.curGunId, false);
}

// --- ölüm bilgisini ağ paketine sığdır / geri aç ---
function packHit(h) {
  if (!h) return null;
  return [+h.x.toFixed(2), +h.y.toFixed(2), +h.z.toFixed(2), +h.dx.toFixed(2), +h.dy.toFixed(2), +h.dz.toFixed(2), h.w || 'rifle', h.part || 'body'];
}
function unpackHit(a) {
  if (!Array.isArray(a) || a.length < 8) return null;
  for (var i = 0; i < 6; i++) if (typeof a[i] !== 'number' || !isFinite(a[i])) return null;
  return { x: a[0], y: a[1], z: a[2], dx: a[3], dy: a[4], dz: a[5], w: String(a[6]), part: String(a[7]) };
}
function makeHit(point, dir, weaponId, part) {
  return { x: point.x, y: point.y, z: point.z, dx: dir.x, dy: dir.y, dz: dir.z, w: weaponId, part: part || 'body' };
}
