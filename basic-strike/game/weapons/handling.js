/* BASIC-STRIKE · Silah kullanımı
   Silah değiştirme, tuş yuvaları ve mermi saçılması. Şarjör değiştirme: game/weapons/reload.js */
'use strict';

var raiseT = 1, gunKick = 0, bloom = 0;
var nextShotTime = 0, triggerHeld = false, triggerQueued = false, triggerHeavyQueued = false, heavyHeld = false;
var shotReady = {};                // elde olmayan silahların ne zaman ateş edebileceği; her silahın beklemesi kendine

function updateViewModelVisibility() {
  for (var gid in weaponGroups) weaponGroups[gid].visible = false;
  gadgetLeft.visible = false; clearKnifeTrail();
  if (player.hp <= 0) { gadgetGroup.visible = false; return; }
  if (gadgetSel) {
    gadgetGroup.visible = true;
  } else {
    var gwv = weaponGroups[currentWeapon().id];
    if (gwv) gwv.visible = !scoped;
    gadgetGroup.visible = false;
  }
}

var VALID_HELD_ITEMS = { rifle: 1, pistol: 1, sniper: 1, rifle2: 1, pistol2: 1, glock: 1, knife: 1, smoke: 1, flash: 1, he: 1 };

function heldItemId() {
  if (gadgetSel && VALID_HELD_ITEMS[gadgetSel]) return gadgetSel;
  var w = currentWeapon();
  return w ? w.id : 'rifle';
}
function resolveHeldItemId(v) {
  if (typeof v === 'number' && WEAPONS[v]) return WEAPONS[v].id;
  if (typeof v === 'string') {
    if (VALID_HELD_ITEMS[v]) return v;
    var num = parseInt(v, 10);
    if (!isNaN(num) && String(num) === v && WEAPONS[num]) return WEAPONS[num].id;
  }
  return mapRestricted() ? 'sniper' : 'rifle';
}

function switchWeapon(idx, instant, force) {
  if (idx < 0 || idx >= WEAPONS.length) return;
  if (mapRestricted()) {
    var wid = WEAPONS[idx].id;
    if (wid !== 'sniper' && wid !== 'pistol2' && wid !== 'knife') {
      playClack(240, 0.05, 0.05);
      return;
    }
  }
  if (idx === curW && !force && !gadgetSel) return;   // zaten elde: kaldırma animasyonu yok
  var wasGadget = !!gadgetSel;
  cancelSniperBolt();
  cancelReload();
  if (gadgetSel) {
    gadgetSel = null;
    resetNade();
  }
  shotReady[curW] = nextShotTime;
  curW = idx;
  nextShotTime = shotReady[idx] || 0;
  updateViewModelVisibility();
  scopeLevel = 0;
  applyScope();
  raiseT = instant ? 1 : 0;
  meleeSwingT = 0;
  slideT = gunRise = gunRiseV = 0;
  triggerHeavyQueued = false;
  if (!instant) playEquip(WEAPONS[idx].id);
  finishCocking();                        // şarjörü takılıp kurulmadan bırakıldıysa şimdi kurulur
  updateHudAmmo();
  mpNotifyWeaponSwitch(instant && !wasGadget);
}

function chooseSlot(slot) {
  if (player.hp <= 0) {
    if (slot === 1) chooseSpawnClass('rifle');
    else if (slot === 2) chooseSpawnClass('pistol');
    return;
  }
  if (slot === 1) switchWeapon(effectiveRifle());
  else if (slot === 2) switchWeapon(effectivePistol());
  else if (slot === 3) switchWeapon(5);
  else if (slot === 4) equipGadget('smoke');
  else if (slot === 5) equipGadget('flash');
  else if (slot === 6) equipGadget('he');
}

var STILL_SPREAD = 0.6;            // dururken atılan ilk mermide silahın sapmasının ne kadarı kalır; yürüyünce ve seri ateşte tamamı döner
// hareket/eğilme/dürbüne göre anlık nişan saçılması (radyan)
function computeSpread() {
  var w = currentWeapon();
  var crouch = player.crouch || 0;
  var mv = Math.min(1, Math.max(0, moveAmt));
  if (w.id === 'sniper' && !scoped) {
    // dürbünsüz AWP: cross'a göre belirgin saçılma, hareket/zıplama ile artar
    var su = 0.048 + mv * 0.075;
    if (!player.grounded) su += 0.05;
    return su * (1 - crouch * 0.3);
  }
  // dürbün açıkken de yürümek isabeti bozar (koşarken AWP ıskalar)
  if (scoped) {
    var sc = (w.spread * (scopeLevel === 2 ? 0.12 : 0.25) + mv * w.moveSpread * 0.85) * (1 - crouch * 0.3);
    // havadayken dürbünlü AWP de ıskalar: zıplayarak dürbünlü vuruş imkansız
    if (!player.grounded) sc += 0.045 + Math.abs(player.vy) * 0.012;
    return sc;
  }
  var own = w.spread * (player.grounded ? STILL_SPREAD + (1 - STILL_SPREAD) * Math.max(Math.min(1, mv * 3), shotHeat) : 1);
  var s = (own + Math.min(w.bloomMax, bloom + shotHeat * w.bloom)) * (1 - crouch * 0.35);
  // hareket cezası: koşarken tüfekler belirgin seker, yürürken hafifler
  s += mv * w.moveSpread * (held('walk') ? 0.8 : 2.4) * (1 - crouch * 0.45);
  if (!player.grounded) s += w.moveSpread * 1.6 + 0.02;
  return s;
}
