/* BASIC-STRIKE · Cephanelik
   weapons/ klasöründeki silahları listeler; mermi, yedek ve seçili silahlar. */
'use strict';

// silah tanımları weapons/ klasöründeki dosyalardan gelir (index.html'de bu dosyadan önce yüklenir)
var WEAPON_ORDER = ['rifle', 'pistol', 'sniper', 'rifle2', 'pistol2', 'knife', 'glock'];
var WEAPON_DEFS = window.BS_WEAPONS || {};
var WEAPONS = [], RELOAD_SFX = {};
for (var wd = 0; wd < WEAPON_ORDER.length; wd++) {
  var wdef = WEAPON_DEFS[WEAPON_ORDER[wd]];
  WEAPONS.push(wdef.def);
  if (wdef.reloadSfx) RELOAD_SFX[wdef.def.id] = wdef.reloadSfx;
}
var ammo = [], reserve = [], curW = 0, scoped = false, wi;

for (wi = 0; wi < WEAPONS.length; wi++) { ammo.push(WEAPONS[wi].magSize); reserve.push(WEAPONS[wi].reserveMax); }
var spawnClass = 'rifle';
var loadout = { rifle: 0, pistol: 1 };   // her maçın başında haritaya göre verilir (game/ui/buy-menu.js)

var RIFLE_SLOTS = [0, 2, 3], PISTOL_SLOTS = [1, 6, 4];     // silah menüsündeki sıra

function mapRestricted() { return !!(currentMap && currentMap.restricted); }
// yalnız AWP + Deagle haritasında diğer ateşli silahlar kapalı
function weaponAllowed(idx) { return !mapRestricted() || idx === 2 || idx === 4 || !!WEAPONS[idx].melee; }
function effectivePistol() { return mapRestricted() ? 4 : loadout.pistol; }

// susturuculu silah: namlu alevi yok, sesi uzaktan duyulmaz
function isSilenced(id) { return !!(WEAPON_DEFS[id] && WEAPON_DEFS[id].def.silenced); }
function shotRange(id) { return isSilenced(id) ? 22 : 55; }       // atış sesinin duyulduğu uzaklık (m)

function currentWeapon() { return WEAPONS[curW]; }
function effectiveRifle() { return mapRestricted() ? 2 : loadout.rifle; }
