/* BASIC-STRIKE · Bombalar: ortak
   Bomba sayıları, atış anı, patlama ve efektlerin temizlenmesi.
   Elde duruş ve kol hareketi grenade-view.js, uçuş ve sekme flight.js içindedir. */
'use strict';

var grenades = [], smokes = [];
var nades = { smoke: 1, flash: 2, he: 1 };
var nextThrowTime = 0;
var NADE_SPEED = 15.2, NADE_LIFT = 1.9;       // tam güçte hız ve hafif yukarı kaldırma (m/s)

// bomba elden çıkar. power: 1 tam, 0.5 yarım güç
function throwGrenade(type, power) {
  var nowS2 = performance.now() / 1000;
  if (nowS2 < nextThrowTime || player.hp <= 0) return;
  if (!nades[type] || nades[type] <= 0) { uiSound('no'); updateHudNades(); updateHudAmmo(); return; }
  power = power || 1;
  nades[type]--;
  nextThrowTime = nowS2 + 0.45;
  // yön nişandan; koşarken ve zıplarken bomba oyuncunun hızını da alır
  var fwd = new THREE.Vector3(), right = new THREE.Vector3();
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(fwd);
  right.crossVectors(fwd, camera.up).normalize();
  var vel = fwd.clone().multiplyScalar(NADE_SPEED * power);
  vel.x += player.vx * 0.6; vel.z += player.vz * 0.6;
  vel.y += NADE_LIFT * power + (player.grounded ? 0 : player.vy * 0.4);
  // duvara dayalıyken bomba duvarın içinden çıkmasın
  var pos = new THREE.Vector3(), from = [0.55, 0.35, 0.18, 0];
  for (var i = 0; i < from.length; i++) {
    pos.copy(camera.position).addScaledVector(fwd, from[i]).addScaledVector(right, from[i] * 0.16);
    if (!nadeSolid(pos.x, pos.y, pos.z)) break;
  }
  launchNade(type, player.team, null, pos, vel);
  if (mpConnected && mpRole) {
    mpSend({ t: 'gn', frm: mpSelfId, rd: mpRoundNo(), ty: type, kt: player.team, x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z });
  }
  updateHudNades();
  updateHudAmmo();
}
function throwSmoke() { throwGrenade('smoke'); }
function throwFlash() { throwGrenade('flash'); }
function throwHE() { throwGrenade('he'); }

// y: bombanın durduğu zemin
function detonateGrenade(gr, x, y, z) {
  if (gr.type === 'flash') startFlash(x, y, z);
  else if (gr.type === 'he') startHE(x, y, z, gr.team, gr.own);
  else startSmoke(x, y, z, gr.mesh);
}

function clearEffects() {
  for (var i = 0; i < decals.length; i++) scene.remove(decals[i]);
  decals.length = 0;
  clearNadeFlight();
  clearSmokes();
  clearBlasts();
  clearDroppedMags();
  clearCasings();
  clearWater();
  flashBlind = 0; flashBlindT = 0;
  if (typeof flashOvEl !== 'undefined' && flashOvEl) flashOvEl.style.opacity = '0';
  for (var p = 0; p < PUFF_N; p++) { puffLife[p] = 0; puffPos[p * 3 + 1] = -50; }
  if (typeof puffGeo !== 'undefined' && puffGeo.attributes.position) puffGeo.attributes.position.needsUpdate = true;
  for (var bl = 0; bl < BLOOD_N; bl++) { bloodLife[bl] = 0; bloodPos[bl * 3 + 1] = -50; }
  if (bloodGeo.attributes.position) bloodGeo.attributes.position.needsUpdate = true;
  for (var t = 0; t < tracerPool.length; t++) { tracerPool[t].life = 0; tracerPool[t].line.visible = false; }
  if (typeof flashGroup !== 'undefined') flashGroup.visible = false;
}
