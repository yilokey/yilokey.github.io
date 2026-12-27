/* BASIC-STRIKE · Eldeki silah modelleri
   weapons/ klasöründeki modelleri kurup kameraya takar. */
'use strict';

var weaponGroups = {};

// --- silah modelleri: her silah kendi dosyasında kurulur ---
var WEAPON_KIT = {
  wp: wp, wpr: wpr, cylZ: cylZ,
  mMat: mMat, wMat: wMat, bMat: bMat, oMat: oMat, kMat: kMat,
  steelMat: steelMat, steelDarkMat: steelDarkMat, lensMat: lensMat,
  bladeMat: bladeMat, bladeEdgeMat: bladeEdgeMat, sightMat: sightMat, holeMat: holeMat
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
