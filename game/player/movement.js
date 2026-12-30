/* BASIC-STRIKE · Hareket
   Yürüme, koşma, eğilme, zıplama ve yerçekimi. Merdiven: climb.js · öbür oyunculara çarpma: bodies.js */
'use strict';

/* Kasaya ya da basamağa çıkıp inince ayak bir anda yer değiştirir; göz onu yumuşakça izler. stepEase: gözün o an ne kadar
   geride olduğu (m, inişte eksi). Rampa zaten yumuşaktır, sayılmaz */
var STEP_EASE_RATE = 12;          // büyütürsen göz daha çabuk yetişir
var stepEase = 0;
var STEP_DOWN = 0.36;             // bu kadar alçalan yerde ayak yerden kesilmez: rampa ve basamak inişi

function updatePlayer(dt) {
  stepEase = Math.abs(stepEase) > 0.001 ? stepEase * Math.exp(-STEP_EASE_RATE * dt) : 0;
  var wasX = player.x, wasZ = player.z;
  var dead = player.hp <= 0;
  var ctl = !paused && !menuOpen && !chatOpen && !loadOpen && !dead;
  var go = ctl && !roundNoFire();                 // tur başında ve bomba kurarken yerinden oynanmaz
  var crTarget = (ctl && (held('crouch') || act.kind)) ? 1 : 0;
  player.crouch += (crTarget - player.crouch) * Math.min(1, dt * (crTarget ? 10 : 8));
  if (player.crouch < 0.002) player.crouch = 0;
  var f = (go && held('forward') ? 1 : 0) - (go && held('back') ? 1 : 0);
  var s = (go && held('right') ? 1 : 0) - (go && held('left') ? 1 : 0);
  if (stepClimb(dt, f, s)) return;                // merdivende: climb.js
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
  var acc = player.grounded ? 1 - Math.exp(-16 * dt) : 1 - Math.exp(-4 * dt);
  player.vx += (wx - player.vx) * acc;
  player.vz += (wz - player.vz) * acc;

  bodySlide(dt);
  var slid = mapLine && !noclip && slidePlayer(dt);       // eğik duvar: outline.js
  var nx = player.x + player.vx * dt;
  if (slid) { /* yeri değişti */ }
  else if (noclip || !moveBlocked(nx, player.z, player.y)) player.x = nx;
  else player.vx *= 0.2;
  var nz = player.z + player.vz * dt;
  if (slid) { /* yeri değişti */ }
  else if (noclip || !moveBlocked(player.x, nz, player.y)) player.z = nz;
  else player.vz *= 0.2;
  if (bodyClash(player.x, player.y, player.z, wasX, player.y, wasZ)) { player.x = wasX; player.z = wasZ; }      // gövde ile duvar arasına sıkıştı

  var g0 = Math.max(groundHeight(player.x, player.z, player.y), bodyGround(player.y));
  var slope = 1.3 * Math.sqrt((player.x - wasX) * (player.x - wasX) + (player.z - wasZ) * (player.z - wasZ));
  if (g0 > player.y && g0 - player.y <= STEP + 0.01) {
    var rise = g0 - player.y;
    if (rise > slope + 0.03) stepEase = Math.min(STEP + 0.05, stepEase + rise);
    player.y = g0;
  } else if (player.grounded && g0 < player.y && player.y - g0 <= STEP_DOWN && !(go && held('jump'))) {
    var drop = player.y - g0;                      // rampadan inerken her karede havalanıp konma
    if (drop > slope + 0.03) stepEase = Math.max(-STEP_DOWN - 0.05, stepEase - drop);
    player.y = g0;
  }

  {
    if (go && held('jump') && player.grounded && !jumpLatch) {
      player.vy = JUMP * (1 - player.crouch * 0.15);
      player.grounded = false;
      jumpLatch = true;
    }
    if (!held('jump')) jumpLatch = false;
    player.vy -= GRAV * dt;
    var ny = player.y + (player.vy + GRAV * dt * 0.5) * dt;      // yarım adım payı: zıplama yüksekliği FPS'e göre değişmez

    if (player.vy > 0) {
      ny = bodyCeil(railCeil(ny));
      for (var k = 0; k < props.length; k++) {
        var p = props[k];
        if (propNear(p, player.x, player.z, PR)) {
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
      var gy = Math.max(groundHeight(player.x, player.z, player.y + 0.001), bodyGround(player.y));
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
  if (go) bodyPush(dt);                           // en sonda: itilmek yürümek sayılmaz, nişanı bozmaz
}

var bobT = 0, bobAmt = 0, stepAcc = 0, stepFlip = false, moveAmt = 0;
