/* BASIC-STRIKE · Karakter: elde taşınan silah
   Askerin elindeki silah ve bomba modelleri; silahı değiştirme. Silahın nereden tutulduğu
   weapons/ klasöründeki dosyasında, "hold" bölümünde yazar. */
'use strict';

// bomba modelleri ve tutuşu: game/grenades/nade-models.js

/* oyuncunun elindeki ayrıntılı silahı askerler için tek parçaya indirir: aynı malzemeli
   parçalar birleşir, bütün askerler ortak kullanır */
function mergeModel(src) {
  var mats = [], geos = [];
  src.updateMatrixWorld(true);
  src.traverse(function (o) {
    if (!o.isMesh) return;
    var g = o.geometry.clone().applyMatrix4(o.matrixWorld), i = mats.indexOf(o.material);
    if (!g.index) { var ix = []; for (var n = 0; n < g.attributes.position.count; n++) ix.push(n); g.setIndex(ix); }
    if (i < 0) { i = mats.length; mats.push(o.material); geos.push([]); }
    geos[i].push(g); o.geometry.dispose();
  });
  var parts = geos.map(mergeGeos), geo = mergeGeos(parts), start = 0;
  for (var m = 0; m < parts.length; m++) { geo.addGroup(start, parts[m].index.count, m); start += parts[m].index.count; }
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo: geo, mats: mats };
}
var HELD_MODELS = {};
function heldModel(id) {
  if (HELD_MODELS[id]) return HELD_MODELS[id];
  var c4 = id === 'c4', nade = !!NADE_MATS[id] || c4, root = c4 ? buildC4Held() : nade ? buildNade3P(id) : WEAPON_DEFS[id].build(WEAPON_KIT);
  var src = root.userData.model || root, hold = c4 ? C4_HOLD : nade ? NADE_HOLD : WEAPON_DEFS[id].hold;
  var mz = root.userData.muzzle;
  if (src.parent) src.parent.remove(src);
  src.position.set(0, 0, 0); src.rotation.set(0, 0, 0); src.scale.set(nade ? 1 : hold.k * 0.84, hold.k, hold.k);      // askerde biraz daha ince durur
  var mm = mergeModel(src), geo = mm.geo, mats = mm.mats, body = null, mag = null, pump = null, mo = root.userData.mag, po = root.userData.pump;
  function part(o) {
    var v = o.getWorldPosition(new THREE.Vector3()), P = mergeModel(o);
    P.geo.translate(-v.x, -v.y, -v.z); P.pivot = v; o.parent.remove(o);
    return P;
  }
  if (mo) {                                // şarjör değiştirirken kullanılan parçalar (soldier-reload.js, dropped-mags.js)
    mag = part(mo);
    if (po) pump = part(po);               // pompalının pompası
    body = mergeModel(src);
  }
  var def = nade ? null : WEAPON_DEFS[id].def;
  return HELD_MODELS[id] = { geo: geo, mats: mats, body: body, mag: mag, pump: pump, span: [geo.boundingBox.min.z, geo.boundingBox.max.z],
    muzzle: mz && mz.isObject3D ? mz.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, 0, -0.06),
    hold: { cls: c4 ? 'c4' : nade ? 'nade' : def.cls === 'rifle' ? 'long' : def.cls, k: hold.k, claw: !!hold.claw, butt: hold.butt, roll: id === 'rifle' ? 0.35 : 0, rise: hold.rise || 0,
      right: solveGrip(hold.right, false, hold.k), left: solveGrip(hold.left, true, hold.k) } };
}

function setHandPose(t, side, pose) {
  var h = side < 0 ? t.handL : t.handR;
  h.geometry = handGeometry(t.look, pose, side < 0, true);
  h.material = soldierMats(h.geometry, t.look, 'rigid');
  h.userData.pose = pose;
}
function setAvatarGunVisible(t, vis) { if (t && t.gunG) t.gunG.visible = !!vis; }
// iş yapan asker: kurarken bomba elinde, imha ederken eli boş. Bağlı oyuncunun elindeki zaten ağdan gelir
function avatarWork(t, kind) {
  if (!t) return;
  setAvatarGunVisible(t, kind !== 'defuse');
  if (t.isRemote || t.isGhost) return;
  if (kind === 'plant') setAvatarWeapon(t, 'c4', true);
  else if (t.curGunId === 'c4') setAvatarWeapon(t, t.gunId || 'knife', true);
}
function setAvatarWeapon(t, id, animate) {
  if (!t || !t.gunG) return;
  id = resolveHeldItemId(id);
  var look = id === 'knife' ? knifeModel(t.knife) : id;             // klasik ya da karambit
  var changed = t.curGunId !== id, M = heldModel(look), k, old = t.gunModels[id];
  if (old && old.userData.look !== look && !t.rag) { t.gunG.remove(old); old = null; }
  if (!old) {
    var gm = new THREE.Mesh(M.geo, M.mats);
    gm.userData.noHit = true; gm.castShadow = true;
    gm.userData.muzzle = M.muzzle; gm.userData.span = M.span; gm.userData.look = look;
    t.gunModels[id] = gm;
    t.gunG.add(gm);
  }
  if (t.rag) return;                       // ölünün elindeki silah değişmez; doğunca yenisi gelir
  if (changed) endSoldierReload(t);
  for (k in t.gunModels) t.gunModels[k].visible = k === id;
  t.curGunId = id;
  t.hold = M.hold; t.gripR = M.hold.right; t.gripL = M.hold.left;
  setHandPose(t, 1, t.gripR.pose);
  setHandPose(t, -1, t.gripL ? t.gripL.pose : 'open');
  if (animate && changed) t.switchT = 0;
  else if (t.switchT === undefined) t.switchT = 1;
}
// silahın namlu ucu (dünya): alev ve mermi izi buradan çıkar
function gunMuzzleWorld(t) {
  t.group.updateMatrixWorld(true);
  return t.gunG.localToWorld(t.gunModels[t.curGunId].userData.muzzle.clone());
}
