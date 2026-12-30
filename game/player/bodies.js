/* BASIC-STRIKE · Gövdeler
   Oyuncular ve botlar birbirinin içinden geçemez: çarpınca durur, yandan giderken gövdenin çevresinden kayar.
   Casual ve 1v1'de herkes engeldir; ölüm maçında yalnız rakip engeldir, takım arkadaşının içinden geçilir (bodySolid).
   Çok oyunculuda herkes kendi oyuncusunu durdurur. Konumlar internetten biraz geç gelir: yine de iç içe kalan iki
   oyuncu yavaşça birbirinden ayrılır (bodyPush). */
'use strict';

var BODY_GAP = 0.78;               // iki gövdenin ortası bundan (m) yakına gelemez; kapılar 1 m'den geniştir
var BODY_PART = 3;                 // iç içe kalanların ayrılma hızı (m/sn)
var BODY_HEAD = 0.55;              // başının üstünde bu kadar ortada olan orada durur, kenardaki kayıp düşer
var BODY_LIP = 0.12;               // baş ve ayak hizasında boyca pay
var BOT_GAP = 0.55;                // iki bot arası: dar kapıda birbirini kilitlemesinler diye daha az

function bodySolid(team, other) { return team !== other || casualMode() || duelMap(); }
function bodyTall(crouch) { return PH - 0.5 * (crouch || 0); }

// oyuncuya engel olan her asker için iş yapar: fn(asker, yeri, boyu)
function eachBody(fn) {
  if (player.hp <= 0 || noclip || watching) return;
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.state === 'alive' && bodySolid(player.team, t.team)) fn(t, t.group.position, bodyTall(t.crouchAmt));
  }
}
// ayağı y'de duran oyuncu, bu askerle aynı yükseklikte mi (başına basan ya da altından geçen çarpmaz)
function bodyLevel(o, tall, y) { return y < o.y + tall - BODY_LIP && y + bodyTall(player.crouch) > o.y + BODY_LIP; }
// (ox, oy, oz)'den (x, y, z)'ye gidince birinin içine giriyor mu; zaten içindeyse uzaklaşabilir
function bodyClash(x, y, z, ox, oy, oz) {
  var hit = false;
  eachBody(function (t, o, tall) {
    if (hit || !bodyLevel(o, tall, y)) return;
    var a = (x - o.x) * (x - o.x) + (z - o.z) * (z - o.z), b = (ox - o.x) * (ox - o.x) + (oz - o.z) * (oz - o.z);
    if (a < (BODY_GAP - 0.002) * (BODY_GAP - 0.002) && (a < b - 1e-6 || !bodyLevel(o, tall, oy))) hit = true;
  });
  return hit;
}
// adımdan önce: hızın gövdeye giren payını siler, kalanla çevresinden kayılır
function bodySlide(dt) {
  if (dt <= 0) return;
  for (var n = 0; n < 2; n++) eachBody(function (t, o, tall) {
    var dx = player.x - o.x, dz = player.z - o.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 0.01 || d > 2 || !bodyLevel(o, tall, player.y)) return;
    var ex = dx + player.vx * dt, ez = dz + player.vz * dt;
    if (ex * ex + ez * ez >= BODY_GAP * BODY_GAP) return;
    dx /= d; dz /= d;
    var into = player.vx * dx + player.vz * dz, most = -Math.max(0, d - BODY_GAP) / dt;      // tam gövdeye değecek kadar yaklaşabilir
    if (into < most) { player.vx += dx * (most - into); player.vz += dz * (most - into); }
  });
}
// iç içe kalındı (gecikme, doğuş): dışarı it
function bodyPush(dt) {
  eachBody(function (t, o, tall) {
    var dx = player.x - o.x, dz = player.z - o.z, d = Math.sqrt(dx * dx + dz * dz), by = Math.min(BODY_GAP - d, BODY_PART * dt);
    if (by <= 0.001 || !bodyLevel(o, tall, player.y)) return;
    if (d < 0.01) { dx = Math.cos(player.yaw); dz = -Math.sin(player.yaw); } else { dx /= d; dz /= d; }
    var x = player.x + dx * by, z = player.z + dz * by;
    if (!moveBlocked(x, player.z, player.y)) player.x = x;
    if (!moveBlocked(player.x, z, player.y)) player.z = z;
  });
}
// ayağın altındaki baş; yoksa 0
function bodyGround(y) {
  var g = 0;
  eachBody(function (t, o, tall) {
    var top = o.y + tall, dx = player.x - o.x, dz = player.z - o.z;
    if (top > g && top <= y + BODY_LIP && dx * dx + dz * dz < BODY_HEAD * BODY_HEAD) g = top;
  });
  return g;
}
// zıplarken başın üstünde duran biri varsa ona çarpar
function bodyCeil(ny) {
  eachBody(function (t, o) {
    var h = bodyTall(player.crouch), dx = player.x - o.x, dz = player.z - o.z;
    if (dx * dx + dz * dz < BODY_HEAD * BODY_HEAD && player.y + h <= o.y + BODY_LIP && ny + h > o.y) { ny = Math.max(player.y, o.y - h); player.vy = 0; }
  });
  return ny;
}

// ---------- botlar ----------
// bot buraya geçerse birinin içine girer mi; zaten içindeyse uzaklaşabilir. gap: botlar arası
function botBodyAt(t, x, z, gap) {
  var p = t.group.position;
  function hit(ox, oy, oz, r) {
    var a = (x - ox) * (x - ox) + (z - oz) * (z - oz);
    return a < r * r && a < (p.x - ox) * (p.x - ox) + (p.z - oz) * (p.z - oz) && Math.abs(p.y - oy) < PH - BODY_LIP;
  }
  if (player.hp > 0 && !watching && !noclip && bodySolid(t.team, player.team) && hit(player.x, player.y, player.z, BODY_GAP)) return true;
  for (var i = 0; i < targets.length; i++) {
    var o = targets[i], q = o.group.position;
    if (o === t || o.state !== 'alive' || (o.isRemote && !bodySolid(t.team, o.team))) continue;
    if (hit(q.x, q.y, q.z, o.isRemote ? BODY_GAP : gap || BOT_GAP)) return true;
  }
  return false;
}
// önünde duran oyuncunun yanından dolaşır: yürüme yönünü (birim) gövdeden uzağa ve yana kırar
function botSteer(t, dx, dz, dt) {
  var p = t.group.position, ax = 0, az = 0, k = t.side || 1;
  function by(x, y, z) {
    var ex = p.x - x, ez = p.z - z, q = Math.sqrt(ex * ex + ez * ez);
    if (q > 1.15 || q < 0.01 || Math.abs(p.y - y) > PH || -(ex * dx + ez * dz) / q < 0.2) return;
    ax += ex / q * 0.8 - dz * 0.9 * k; az += ez / q * 0.8 + dx * 0.9 * k;
  }
  if (player.hp > 0 && !watching && bodySolid(t.team, player.team)) by(player.x, player.y, player.z);
  for (var i = 0; i < targets.length; i++) if (targets[i].isRemote && targets[i].state === 'alive' && bodySolid(t.team, targets[i].team)) by(targets[i].group.position.x, targets[i].group.position.y, targets[i].group.position.z);
  if (!ax && !az) { t.steerT = 0; return { x: dx, z: dz }; }
  t.steerT = (t.steerT || 0) + dt;
  if (t.steerT > 1.2) { t.steerT = 0; t.side = -k; }             // bu taraf kapalı: öbür yanından dene
  dx += ax; dz += az;
  var l = Math.sqrt(dx * dx + dz * dz) || 1;
  return { x: dx / l, z: dz / l };
}
// takım arkadaşı olan oyuncu dayanınca bot yol verir: kapıda duran bot yolu kapatmaz
function botGiveWay(t, dt) {
  if (!casualOn() || roundFrozen() || t.busy) return;
  var p = t.group.position, near = BODY_GAP + 0.05, dx = 0, dz = 0;
  function by(x, y, z) {
    var ex = p.x - x, ez = p.z - z, d = Math.sqrt(ex * ex + ez * ez);
    if (d < near && d > 0.01 && Math.abs(p.y - y) < PH) { dx += ex / d; dz += ez / d; }
  }
  if (player.hp > 0 && !watching && player.team === t.team) by(player.x, player.y, player.z);
  for (var i = 0; i < targets.length; i++) if (targets[i].isRemote && targets[i].state === 'alive' && targets[i].team === t.team) by(targets[i].group.position.x, targets[i].group.position.y, targets[i].group.position.z);
  if (!dx && !dz) return;
  var s = 2.4 * dt, k = t.side || 1, go = [[dx, dz], [dx - dz * k, dz + dx * k], [dx + dz * k, dz - dx * k], [-dz * k, dx * k], [dz * k, -dx * k]];
  for (i = 0; i < go.length; i++) {
    var l = Math.sqrt(go[i][0] * go[i][0] + go[i][1] * go[i][1]) || 1, x = p.x + go[i][0] / l * s, z = p.z + go[i][1] / l * s;
    if (npcClear(x, z, 0.36) && !botBodyAt(t, x, z)) { p.x = x; p.z = z; return; }
  }
}
