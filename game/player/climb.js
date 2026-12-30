/* BASIC-STRIKE · Merdivene tırmanma
   Merdivene doğru yürüyünce tutunursun ve tuşa basmasan da düşmezsin. İleri tuşu yukarı, geri tuşu aşağı götürür;
   aşağı bakarak ileri basınca inersin. Zıplama merdivenden iter. Tepeye varınca kendiliğinden üste geçersin.
   Merdivenlerin yeri harita dosyasında: addClimb(x, z, alt, üst, yarı en, yarı boy, n) · n: merdivenin baktığı yön (+1 ya da -1, x ekseni) */
'use strict';

var CLIMB_UP = 3.1, CLIMB_DOWN = 3.7, CLIMB_SIDE = 1.3;      // çıkış, iniş, yana kayma hızı (m/sn)
var CLIMB_RATE = 13;               // hızlanma ve durma; büyütürsen daha sert
var ladder = null, ladderV = 0, ladderOff = 0, ladderPath = 0;

function climbZoneAt() {
  for (var i = 0; i < climbZones.length; i++) {
    var c = climbZones[i];
    if (Math.abs(player.x - c.x) < c.hx && Math.abs(player.z - c.z) < c.hz && player.y > c.y0 - 0.6 && player.y < c.y1 - 0.05) return c;
  }
  return null;
}
// tepeden inmeye başlıyor mu: aşağı bakarak ya da geri geri merdivenin üstüne geldi
function climbFromTop(wx) {
  for (var i = 0; i < climbZones.length; i++) {
    var c = climbZones[i], out = (player.x - c.x) * c.n;
    if (out < 0.25 || out > c.hx || Math.abs(player.z - c.z) > c.hz || player.y < c.y1 - 0.1 || player.y > c.y1 + 0.35 || wx * c.n < 0.3) continue;
    if (player.pitch < -0.6 || Math.sin(player.yaw) * c.n > 0.5) return c;
  }
  return null;
}
// tutunsun mu: yerdeyken merdivene doğru yürüyorsa, havadayken ona bakıyor ya da aşağı bakıyorsa
function climbCatch(c, wx) {
  if (-wx * c.n > 0.3) return !player.grounded || player.y < c.y1 - 0.6;
  return !player.grounded && (Math.sin(player.yaw) * c.n > 0.5 || player.pitch < -0.6 || held('walk'));
}
function climbLeave(vx, vy, wait) {
  ladder = null; ladderV = 0; ladderOff = wait;
  player.vx = vx; player.vz = 0; player.vy = vy;
}
// f, s: ileri ve yan tuşlar. true: bu karede merdivendesin, yürüme hesabı yapılmaz
function stepClimb(dt, f, s) {
  ladderOff = Math.max(0, ladderOff - dt);
  if (player.hp <= 0 || noclip || !climbZones.length) { ladder = null; return false; }
  var sy = Math.sin(player.yaw), cy = Math.cos(player.yaw), len = Math.sqrt(f * f + s * s) || 1;
  var wx = (-sy * f + cy * s) / len, wz = (-cy * f - sy * s) / len, c = ladder, n;
  if (c && (climbZones.indexOf(c) < 0 || Math.abs(player.x - c.x) > c.hx + 0.2 || Math.abs(player.z - c.z) > c.hz || player.y < c.y0 - 0.6 || player.y > c.y1 + 0.1)) c = ladder = null;
  if (!c) {
    if (ladderOff > 0) return false;
    c = climbFromTop(wx);
    if (c) {                                         // göz bir anda alçalmasın
      n = c.y1 - 0.06;
      stepEase = Math.max(-0.45, stepEase - (player.y - n));
      player.y = n; player.vy = 0;
    } else {
      c = climbZoneAt();
      if (!c || !climbCatch(c, wx)) return false;
    }
    ladder = c;
    ladderV = Math.max(-2.5, Math.min(1.5, player.vy * 0.5));
    player.grounded = false;
  }
  n = c.n;
  if (held('jump') && !jumpLatch && !inputBlocked()) {          // iterek ayrıl
    jumpLatch = true;
    climbLeave(n * 3.2, 3, 0.35);
    return false;
  }
  if (!held('jump')) jumpLatch = false;
  // merdivene bakarken aşağı bakmak ileri tuşunu inişe çevirir
  var into = Math.max(-1, Math.min(1, -wx * n * 1.5));
  if (sy * n > 0.2) into *= clamp01((player.pitch + 0.85) / 0.35) * 2 - 1;
  var want = into * (into > 0 ? CLIMB_UP : CLIMB_DOWN) * (held('walk') ? 0.5 : 1) * (1 - player.crouch * 0.4);
  ladderV += (want - ladderV) * (1 - Math.exp(-CLIMB_RATE * dt));
  if (Math.abs(ladderV) < 0.02 && !want) ladderV = 0;
  var y = player.y + ladderV * dt;
  if (ladderV > 0 && hitsProp(player.x, player.z, y)) { y = player.y; ladderV = 0; }
  if (bodyClash(player.x, y, player.z, player.x, player.y, player.z)) { y = player.y; ladderV = 0; }      // merdivende biri var
  var wasX = player.x, wasZ = player.z;
  // merdivenin yüzüne yanaş, yana kay
  var nx = player.x + (c.x + n * (PR + 0.05) - player.x) * Math.min(1, dt * 9), nz = player.z + wz * CLIMB_SIDE * dt;
  if ((nx - player.x) * n > 0 ? !circleHitsWall(nx, player.z) && !hitsProp(nx, player.z, y) : !moveBlocked(nx, player.z, y)) player.x = nx;
  if (!moveBlocked(player.x, nz, y)) player.z = nz;
  if (bodyClash(player.x, y, player.z, wasX, y, wasZ)) { player.x = wasX; player.z = wasZ; }
  ladderPath += Math.abs(y - player.y);
  if (ladderPath > 0.58) { ladderPath = 0; playLadder(held('walk')); }
  player.y = y;
  player.vx = player.vz = 0; player.vy = ladderV; player.grounded = false;
  if (y >= c.y1 - 0.02 && want > 0) { player.y = c.y1; climbLeave(-n * 3.4, 1.4, 0.35); }          // tepede: üste geç
  else if (y < c.y0 + 0.6 && want < 0) {
    var g = groundHeight(player.x, player.z, y + 0.001);
    if (y <= g + 0.01) { player.y = g; climbLeave(0, 0, 0.1); player.grounded = true; }
  }
  // tırmanırken hafif sallanma
  moveAmt = 0;
  bobAmt += (Math.min(1, Math.abs(ladderV) / CLIMB_UP) * 0.5 - bobAmt) * Math.min(1, dt * 8);
  bobT += dt * 9 * Math.max(bobAmt, 0.001);
  return true;
}
