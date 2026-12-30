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
// bıçağın iki görünüşü: weaponGroups.knife ekranda olandır (game/weapons/knife-looks.js değiştirir)
var knifeViews = [weaponGroups.knife, WEAPON_DEFS.karambit.build(WEAPON_KIT)];
addViewArms(knifeViews[1], 'karambit');
// karambitte boştaki sol el de görünür; yerini her karede knife-motion.js verir
knifeViews[1].userData.leftArm = addViewArm(knifeViews[1], { at: [0, 0, 0], f: [0, 0, -1], p: [0, -1, 0], pose: 'open' }, true, WEAPON_DEFS.karambit.hold.k, [-0.4, -0.4, 0.4]);
function mountView(g) {
  g.scale.set(0.62, 0.62, 0.62);
  g.visible = false;
  camera.add(g);
}
for (wid in weaponGroups) mountView(weaponGroups[wid]);
mountView(knifeViews[1]);
