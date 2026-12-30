/* BASIC-STRIKE · Flaş bombası
   Parlama, görüş hattı ve kör olma. Bomba görüş açısındaysa ve arada engel yoksa tam kör eder; nişanın ona ne kadar
   yakın olduğu fark etmez. Arkası dönük ya da duvarın ardındaki etkilenmez. */
'use strict';

var FLASH_TIME = 3.5;              // körlük (sn); son 1,2 saniyesinde görüş yavaşça açılır
var FLASH_BOT = 3.8, FLASH_BOT_COS = 0.55;      // botta körlük süresi ve görüş açısının yarısının kosinüsü
var FLASH_RANGE = 156;             // en uzak etki (m)
var flashBlind = 0, flashBlindT = 0, _flV = new THREE.Vector3();

function losClear(ax, ay, az, bx, by, bz) {
  var dx = bx - ax, dy = by - ay, dz = bz - az;
  var dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  var steps = Math.max(2, Math.ceil(dist / 0.6));
  if (mapLine && lineCrossed(ax, az, bx, bz)) return false;
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    var x = ax + dx * f, y = ay + dy * f, z = az + dz * f;
    if (y < WALL_H && !openAt(x, z)) return false;
    for (var k = 0; k < props.length; k++) {
      var p = props[k];
      if (p.ob) { if (i === 1 && propCuts(p, ax, ay, az, bx, by, bz)) return false; continue; }
      if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && y > p.y0 && y < p.y1) return false;
    }
  }
  return true;
}
// nokta ekranda mı; dürbün açıkken de dürbünsüz görüş açısına bakılır
function flashSeen(x, y, z) {
  camera.updateMatrixWorld();
  camera.worldToLocal(_flV.set(x, y, z));
  var f = -_flV.z, k = Math.tan(baseFov * Math.PI / 360);
  if (f <= 0) return false;
  return _flV.length() < 1 || (Math.abs(_flV.x) < f * k * camera.aspect * 1.05 && Math.abs(_flV.y) < f * k * 1.3);
}
// y: bombanın durduğu zemin; parlama en az göğüs hizasından yayılır
function startFlash(x, y, z) {
  flashBlast(x, y, z);
  soundFrom(x, z, function () { playFlashBang(nadeVolume(x, z, 60)); });
  var fy = Math.max(1.4, y + 0.3);
  // ayaktaysan kendi gözün, ölüyken gözünden izlediğin kişinin gözü
  var eye = camera.position, dx = eye.x - x, dz = eye.z - z;
  if ((player.hp > 0 || specEyes()) && dx * dx + dz * dz < FLASH_RANGE * FLASH_RANGE
    && ((flashSeen(x, fy, z) && losClear(x, fy, z, eye.x, eye.y, eye.z)) || (flashSeen(x, y + 0.1, z) && losClear(x, y + 0.1, z, eye.x, eye.y, eye.z)))) {
    flashBlind = 1;
    flashBlindT = FLASH_TIME;
    playFlashRing(1);
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.isRemote || t.isGhost) continue;
    if (t.state !== 'alive') continue;
    var bdx = t.group.position.x - x, bdz = t.group.position.z - z;
    var bd = Math.sqrt(bdx * bdx + bdz * bdz);
    if (bd < FLASH_RANGE && losClear(x, fy, z, t.group.position.x, t.group.position.y + 1.2, t.group.position.z)) {
      var face = bd < 0.01 ? 1 : (Math.sin(t.group.rotation.y) * bdx + Math.cos(t.group.rotation.y) * bdz) / bd;      // 1: bot tam ona bakıyor
      if (face > FLASH_BOT_COS) {
        t.stunT = Math.max(t.stunT || 0, FLASH_BOT);
        t.target = null;
        t.group.rotation.y += (Math.random() - 0.5) * 1.4;
      }
    }
  }
}
function updateFlashBlind(dt) {
  if (flashBlindT <= 0) return;
  flashBlindT -= dt;
  if (flashOvEl) flashOvEl.style.opacity = String(flashBlindT > 0 ? Math.min(1, flashBlind * Math.min(1, flashBlindT / 1.2)) : 0);
  if (flashBlindT <= 0) flashBlind = 0;
}
