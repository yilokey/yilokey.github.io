/* BASIC-STRIKE · Dürbün
   AWP dürbünü (1x, 2x) ve ateş sonrası sürgü hareketi. */
'use strict';

var FOV_MIN = 60, FOV_MAX = 95, FOV_DEF = 65;      // görüş açısı ayarının sınırları ve ilk açılıştaki değeri
var baseFov = FOV_DEF, scopeLevel = 0;
function fovClean(v) { return Math.max(FOV_MIN, Math.min(FOV_MAX, Math.round(v) || FOV_DEF)); }
var AWP_BOLT_TIME = 1.2;           // ateşten sonra silahın kurulma süresi (sn); bitince dürbün açılır ve hemen ateş edilebilir
var AWP_EARLY = 0.15;              // kurulmaya bu kadar kala basılan ateş boşa gitmez, silah kurulur kurulmaz atılır
var awpBoltT = 0, awpRescopeLevel = 0, awpRescopePending = false, awpBoltSnd = 0;

function scopeFovFor(level) {
  if (level <= 0) return baseFov;
  return Math.max(8, Math.round(baseFov * (level === 1 ? 0.36 : 0.14)));
}
function applyScope() {
  scoped = scopeLevel > 0;
  camera.fov = scopeFovFor(scopeLevel);
  camera.updateProjectionMatrix();
  if (typeof scopeEl !== 'undefined' && scopeEl) scopeEl.style.display = scoped ? 'block' : 'none';
  // AWP dürbünsüzken de crosshair gösterme (CS2 davranışı)
  var noCross = scoped || (typeof currentWeapon === 'function' && currentWeapon().id === 'sniper');
  if (typeof crossEl !== 'undefined' && crossEl) crossEl.style.display = noCross ? 'none' : 'block';
  updateViewModelVisibility();
  updateHudAmmo();
}
function cancelSniperBolt() {
  awpBoltT = 0;
  reloadWant = false;
  awpRescopePending = false;
  awpRescopeLevel = 0;
  awpBoltSnd = 0;
}
function beginSniperBolt(scopeBeforeShot) {
  awpBoltT = boltTime(currentWeapon().id);      // pompalıda pompanın süresi
  awpRescopeLevel = scopeBeforeShot || 0;
  awpRescopePending = scopeBeforeShot > 0;
  awpBoltSnd = 0;
  scopeLevel = 0;
  applyScope();
  updateHudAmmo();
}
function setScoped(on) {
  if (on && (player.hp <= 0 || !currentWeapon().zoom)) on = false;
  if (awpBoltT > 0) awpRescopePending = false;
  scopeLevel = on ? 1 : 0;
  applyScope();
}

// AWP: 1. basış 1x, 2. basış 2x, 3. basış dürbünden çıkar
function cycleScope() {
  if (act.kind) return;
  if (player.hp <= 0) return;
  if (!currentWeapon().zoom || reloading) return;
  if (cockT >= 0) { cockScope = !cockScope; return; }      // önce silah kurulur, sonra açılır
  if (awpBoltT > 0) awpRescopePending = false; // kullanıcı müdahale etti
  scopeLevel = (scopeLevel + 1) % 3;
  applyScope();
  playScope();
}
