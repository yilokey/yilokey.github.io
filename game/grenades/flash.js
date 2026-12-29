/* BASIC-STRIKE · Flaş bombası
   Parlama, görüş hattı ve kör olma. */
'use strict';

var flashBlind = 0, flashBlindT = 0;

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
// y: bombanın durduğu zemin; parlama en az göğüs hizasından yayılır
function startFlash(x, y, z) {
  flashBlast(x, y, z);
  soundFrom(x, z, function () { playFlashBang(nadeVolume(x, z, 60)); });
  var fy = Math.max(1.4, y + 0.3);
  var dx = player.x - x, dy = (player.y + 1.5) - fy, dz = player.z - z;
  var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (d < 156 && losClear(x, fy, z, player.x, player.y + 1.5, player.z)) {
    var dot;
    if (d < 0.5) dot = 1;
    else {
      var toFlash = new THREE.Vector3(-dx / d, -dy / d, -dz / d);
      var fwd = new THREE.Vector3(); camera.getWorldDirection(fwd);
      dot = toFlash.dot(fwd);
    }
    var eff = Math.max(0, (dot - 0.25) / 0.75) * Math.max(0, 1 - d / 156);
    if (eff > 0.04) {
      flashBlind = Math.min(1, eff * (d < 6 ? 1.1 : 0.9));
      flashBlindT = 1.1 + 2.4 * eff;
      playFlashRing(Math.max(0.1, eff));
    }
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.isRemote || t.isGhost) continue;
    if (t.state !== 'alive') continue;
    var bdx = t.group.position.x - x, bdz = t.group.position.z - z;
    var bd = Math.sqrt(bdx * bdx + bdz * bdz);
    if (bd < 144 && losClear(x, fy, z, t.group.position.x, t.group.position.y + 1.2, t.group.position.z)) {
      var face = bd < 0.01 ? 1 : (-Math.sin(t.group.rotation.y) * bdx - Math.cos(t.group.rotation.y) * bdz) / bd;
      var seff = Math.max(0, (face - 0.2) / 0.8) * Math.max(0, 1 - bd / 144);
      if (seff > 0.1) {
        t.stunT = Math.max(t.stunT || 0, 1.2 + seff * 2.6);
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
