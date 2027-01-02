/* BASIC-STRIKE · Eller ve kollar
   Birinci şahıs görünümündeki eller ve ön kollar. Eller askerlerdeki eldivenlerin aynısıdır
   (game/character/hands.js); tutuş noktaları silahın kendi dosyasındaki "hold" bölümündedir. */
'use strict';

var viewArmParts = [];            // takım değişince kıyafeti değişecek parçalar
var viewArmsLook = 'blue';          // ekrandaki kolların görünüşü: takım ya da ajan

// bilekten dirseğe ön kol; boyu metredir, ekranda yalnız bileğe yakın kısmı görünür
function buildSleeveGeometry(id) {
  var L = SOLDIER_LOOK[id], S = new ShapeBuilder(), bare = L.sleeve !== undefined && L.sleeve === L.skin, y0 = bare ? 0.012 : -0.006;      // kumaş kol bileği örter, çıplak kol eldivenin içinde biter
  S.tube([
    { c: [0, y0, 0], r: [0.022, 0.024], ao: 0.5 }, { c: [0, y0 + 0.001, 0], r: [0.0365, 0.0395], ao: 0.7 }, { c: [0, y0 + 0.006, 0], r: [0.0385, 0.0410], ao: 0.9 }, { c: [0, 0.050, 0], r: [0.0425, 0.0450] },
    { c: [0, 0.058, 0], r: [0.041, 0.044], ao: 0.8 }, { c: [0, 0.120, 0], r: [0.047, 0.049] }, { c: [0, 0.200, 0], r: [0.054, 0.056] }, { c: [0, 0.300, 0], r: [0.058, 0.060] }, { c: [0, 0.460, 0], r: [0.062, 0.064] }, { c: [0, 0.640, 0], r: [0.066, 0.068] }
  ], L.sleeveMat || 0, L.sleeve === undefined ? L.cloth : L.sleeve, { seg: 14, girth: 0.42 });
  S.tube([{ c: [0, 0.066, 0], r: [0.0425, 0.0455], ao: 0.6 }, { c: [0, 0.067, 0], r: [0.0465, 0.0495] }, { c: [0, 0.086, 0], r: [0.0485, 0.0510] }, { c: [0, 0.087, 0], r: [0.0445, 0.0470], ao: 0.6 }], 1, L.cuff || L.bright, { seg: 14, girth: 0.4 });
  return S.build(false);
}
var SLEEVE_GEO = {};
function dressViewPart(m) {
  var d = m.userData, g = d.sleeve ? (SLEEVE_GEO[viewArmsLook] || (SLEEVE_GEO[viewArmsLook] = buildSleeveGeometry(viewArmsLook)))
    : handGeometry(viewArmsLook, d.pose, d.left);
  m.geometry = g;
  m.material = soldierMats(g, viewArmsLook, 'rigid');
}
function setViewArmsLook(look) {
  if (look === viewArmsLook) return;
  viewArmsLook = look;
  viewArmParts.forEach(dressViewPart);
}
// tutuşa göre el + ön kol. elbow: dirseğin silah uzayındaki yeri, k: silahın askerdeki ölçeği
function addViewArm(parent, hold, left, k, elbow) {
  var grip = solveGrip(hold, left, k), arm = new THREE.Group(), s = 1 / k;
  arm.scale.setScalar(s);
  arm.position.copy(grip.pos).multiplyScalar(s);
  parent.add(arm);
  var hand = new THREE.Mesh(), sleeve = new THREE.Mesh();
  hand.userData = { noHit: true, pose: hold.pose, left: left };
  hand.quaternion.copy(grip.quat);
  sleeve.userData = { noHit: true, sleeve: true };
  var dir = new THREE.Vector3(elbow[0], elbow[1], elbow[2]).sub(arm.position).normalize();
  sleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  arm.add(hand); arm.add(sleeve);
  dressViewPart(hand); dressViewPart(sleeve);
  viewArmParts.push(hand, sleeve);
  arm.userData.base = arm.position.clone();
  arm.userData.hand = hand; arm.userData.sleeve = sleeve;
  // dinlenme hâli: şarjör değiştirme bitince buna dönülür (reload-view.js)
  arm.userData.elbow = new THREE.Vector3(elbow[0], elbow[1], elbow[2]);
  arm.userData.baseQ = hand.quaternion.clone(); arm.userData.sleeveQ = sleeve.quaternion.clone(); arm.userData.basePose = hold.pose;
  return arm;
}
function addViewArms(g, id) {
  g.updateMatrixWorld(true);
  var mag = g.userData.mag;
  if (mag) { mag.userData.base = mag.position.clone(); mag.userData.baseQ = mag.quaternion.clone(); }
  var h = WEAPON_DEFS[id].hold, long = !!h.butt;
  g.userData.rightArm = addViewArm(g, h.right, false, h.k, long ? [0.27, -0.34, 0.74] : [0.24, -0.32, 0.62]);
  if (!h.left) return;                 // bıçak: ön kolu her karede knife-motion.js çevirir
  g.userData.leftArm = addViewArm(g, h.left, true, h.k, h.left.elbow || (long ? [-0.36, -0.58, 0.24] : [-0.30, -0.38, 0.52]));
}
