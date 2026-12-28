/* BASIC-STRIKE · Hareket
   Yürüme, koşma, eğilme, zıplama, tırmanma ve yerçekimi. */
'use strict';

/* Kasaya ya da basamağa çıkınca ayak bir anda üste geçer; göz onu yumuşakça izler. stepEase: gözün o an ne kadar
   geride olduğu (m). Rampa zaten yumuşaktır, sayılmaz */
var STEP_EASE_RATE = 12;          // büyütürsen göz daha çabuk yetişir
var stepEase = 0;

function updatePlayer(dt) {
  stepEase = stepEase > 0.001 ? stepEase * Math.exp(-STEP_EASE_RATE * dt) : 0;
  var wasX = player.x, wasZ = player.z;
  var dead = player.hp <= 0;
  var ctl = !paused && !menuOpen && !chatOpen && !loadOpen && !dead;
  var crTarget = (ctl && held('crouch')) ? 1 : 0;
  player.crouch += (crTarget - player.crouch) * Math.min(1, dt * (crTarget ? 10 : 8));
  if (player.crouch < 0.002) player.crouch = 0;
  var f = (ctl && held('forward') ? 1 : 0) - (ctl && held('back') ? 1 : 0);
  var s = (ctl && held('right') ? 1 : 0) - (ctl && held('left') ? 1 : 0);
  var climb = null, climbDir = 0;
  if (ctl) {
    for (var czi = 0; czi < climbZones.length; czi++) {
      var cz = climbZones[czi];
      if (player.x > cz.x - cz.hx && player.x < cz.x + cz.hx &&
          player.z > cz.z - cz.hz && player.z < cz.z + cz.hz &&
          player.y > cz.y0 - 0.6 && player.y < cz.y1 + 0.1) { climb = cz; break; }
    }
    if (climb) {
      var cup = held('forward') ? 1 : 0;
      var cdn = held('back') ? 1 : 0;
      climbDir = (cup && player.y < climb.y1 - 0.04 ? 1 : 0) - (cdn && player.y > climb.y0 + 0.04 ? 1 : 0);
    }
  }
  // dürbün açık AWP ile yürürken %30 yavaşla
  var scopeSlow = (scoped && currentWeapon().zoom) ? 0.7 : 1;
  var speed = (held('walk') ? WALK : RUN) * (1 - player.crouch * 0.62) * (currentWeapon().speedMul || 1) * scopeSlow;
  var wx = 0, wz = 0;
  var len = Math.sqrt(f * f + s * s);
  if (len > 0) {
    f /= len; s /= len;
    var sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
    wx = (-sy * f + cy * s) * speed;
    wz = (-cy * f - sy * s) * speed;
  }
  if (climbDir) { wx = 0; wz = 0; }
  var acc = player.grounded ? 1 - Math.exp(-16 * dt) : 1 - Math.exp(-4 * dt);
  player.vx += (wx - player.vx) * acc;
  player.vz += (wz - player.vz) * acc;

  var nx = player.x + player.vx * dt;
  if (noclip || (!circleHitsWall(nx, player.z) && !hitsProp(nx, player.z, player.y) && !rampBlocksAt(nx, player.z, player.y))) player.x = nx;
  else player.vx *= 0.2;
  var nz = player.z + player.vz * dt;
  if (noclip || (!circleHitsWall(player.x, nz) && !hitsProp(player.x, nz, player.y) && !rampBlocksAt(player.x, nz, player.y))) player.z = nz;
  else player.vz *= 0.2;

  var g0 = groundHeight(player.x, player.z, player.y);
  if (!climbDir && g0 > player.y && g0 - player.y <= STEP + 0.01) {
    var rise = g0 - player.y, slope = 1.3 * Math.sqrt((player.x - wasX) * (player.x - wasX) + (player.z - wasZ) * (player.z - wasZ));
    if (rise > slope + 0.03) stepEase = Math.min(STEP + 0.05, stepEase + rise);
    player.y = g0;
  }

  if (climbDir) {
    player.vy = 0;
    player.vx = 0;
    player.vz = 0;
    player.grounded = false;
    player.y += climbDir * CLIMB * dt;
    if (player.y < climb.y0) player.y = climb.y0;
    if (player.y > climb.y1) player.y = climb.y1;
  } else {
    if (ctl && held('jump') && player.grounded && !jumpLatch) {
      player.vy = JUMP * (1 - player.crouch * 0.15);
      player.grounded = false;
      jumpLatch = true;
    }
    if (!held('jump')) jumpLatch = false;
    player.vy -= GRAV * dt;
    var ny = player.y + (player.vy + GRAV * dt * 0.5) * dt;      // yarım adım payı: zıplama yüksekliği FPS'e göre değişmez

    if (player.vy > 0) {
      for (var k = 0; k < props.length; k++) {
        var p = props[k];
        if (player.x + PR > p.x0 && player.x - PR < p.x1 && player.z + PR > p.z0 && player.z - PR < p.z1) {
          if (player.y + PH <= p.y0 + 0.001 && ny + PH > p.y0) { ny = p.y0 - PH; player.vy = 0; }
        }
      }
      // rampa altında zıplarken kafa rampanın alt yüzeyine çarpar
      for (var rq = 0; rq < ramps.length; rq++) {
        var rr = ramps[rq];
        if (player.x > rr.x0 && player.x < rr.x1 && player.z > Math.min(rr.zA, rr.zB) && player.z < Math.max(rr.zA, rr.zB)) {
          var underside = rampYAt(rr, player.z) - 0.32;
          if (player.y + PH <= underside + 0.001 && ny + PH > underside) { ny = underside - PH; player.vy = 0; }
        }
      }
    }
    if (player.vy <= 0) {
      var gy = groundHeight(player.x, player.z, player.y + 0.001);
      if (ny <= gy) { ny = gy; player.vy = 0; player.grounded = true; }
      else player.grounded = false;
    } else player.grounded = false;
    player.y = ny;
  }

  // hareket miktarı (sekmeye etki) + baş sallanması — render döngüsünden bağımsız hesaplanır
  var movedDist = Math.sqrt((player.x - wasX) * (player.x - wasX) + (player.z - wasZ) * (player.z - wasZ));
  moveAmt = Math.min(movedDist / dt / RUN, 1) * (player.grounded ? 1 : 0);
  if (!isFinite(moveAmt)) moveAmt = 0;
  bobAmt += (moveAmt - bobAmt) * Math.min(1, dt * 8);
  bobT += dt * 10 * Math.max(bobAmt, 0.001);
}

var bobT = 0, bobAmt = 0, stepAcc = 0, stepFlip = false, moveAmt = 0;
