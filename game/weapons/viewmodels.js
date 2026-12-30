/* BASIC-STRIKE · Eldeki silah modelleri
   weapons/ klasöründeki modelleri kurup kameraya takar. */
'use strict';

var weaponGroups = {};

// --- silah modelleri: her silah kendi dosyasında kurulur ---
var WEAPON_KIT = {
  wp: wp, wpr: wpr, cylZ: cylZ, cylX: cylX, cylY: cylY,
  plateZ: plateZ, plateX: plateX, arcPts: arcPts, notchPts: notchPts, loft: loft, slabX: slabX, slabZ: slabZ, turn: turn, lens: lens, fuse: fuse,
  mMat: mMat, wMat: wMat, blueMat: blueMat, satinMat: satinMat, rubberMat: rubberMat, scopeMat: scopeMat, glassMat: glassMat, bMat: bMat, oMat: oMat, kMat: kMat,
  steelMat: steelMat, steelDarkMat: steelDarkMat,
  bladeMat: bladeMat, bladeEdgeMat: bladeEdgeMat, sightMat: sightMat, matteMat: matteMat, holeMat: holeMat
};
var wid;
for (wid = 0; wid < WEAPON_ORDER.length; wid++) {
  var wreg = WEAPON_DEFS[WEAPON_ORDER[wid]];
  weaponGroups[wreg.def.id] = wreg.build(WEAPON_KIT);
  addViewArms(weaponGroups[wreg.def.id], wreg.def.id);
}
for (wid in weaponGroups) {
  weaponGroups[wid].scale.set(0.62, 0.62, 0.62);
  weaponGroups[wid].visible = false;
  camera.add(weaponGroups[wid]);
}
