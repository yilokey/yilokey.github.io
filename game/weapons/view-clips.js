/* BASIC-STRIKE · Birinci şahıs hareket kareleri
   Bıçak ve bombanın elde hareketleri, zamanı belli duruşlar arasında akar. Yerler kameraya göredir:
   x sağ, y yukarı, -z ileri (metre). Hareketlerin kendisi knife-motion.js ve grenade-view.js içindedir. */
'use strict';

var _vcX = new THREE.Vector3(), _vcY = new THREE.Vector3(), _vcZ = new THREE.Vector3(), _vcM = new THREE.Matrix4();

// nesnenin -Z ekseni "ahead" yönüne, -Y ekseni "under" yönüne (en yakın dik yöne) bakar
function aimQuat(out, ahead, under) {
  _vcZ.set(-ahead[0], -ahead[1], -ahead[2]).normalize();
  _vcY.set(-under[0], -under[1], -under[2]);
  _vcY.addScaledVector(_vcZ, -_vcY.dot(_vcZ)).normalize();
  _vcX.crossVectors(_vcY, _vcZ);
  return out.setFromRotationMatrix(_vcM.makeBasis(_vcX, _vcY, _vcZ));
}

/* duruş: { t: saniye, p: yer, a: -Z'nin baktığı yön, u: -Y'nin baktığı yön, el: dirseğin yeri,
   k: bu duruşa gelirken hız ('i' hızlanarak, 'o' yavaşlayarak, 'l' düz; yazılmazsa yumuşak) } */
function viewClip(keys) {
  return keys.map(function (k) {
    return { t: k.t || 0, k: k.k, p: new THREE.Vector3().fromArray(k.p), q: aimQuat(new THREE.Quaternion(), k.a, k.u), el: new THREE.Vector3().fromArray(k.el) };
  });
}
function clipLength(c) { return c[c.length - 1].t; }
function viewPose() { return { p: new THREE.Vector3(), q: new THREE.Quaternion(), el: new THREE.Vector3() }; }
function blendPose(out, a, b, k) {
  out.p.lerpVectors(a.p, b.p, k);
  out.q.slerpQuaternions(a.q, b.q, k);
  out.el.lerpVectors(a.el, b.el, k);
  return out;
}
function sampleClip(c, t, out) {
  var i = 1;
  while (i < c.length - 1 && t > c[i].t) i++;
  if (c.length < 2) return blendPose(out, c[0], c[0], 0);
  var a = c[i - 1], b = c[i], u = clamp01((t - a.t) / Math.max(1e-4, b.t - a.t));
  if (b.k === 'i') u = u * u; else if (b.k === 'o') u = 1 - (1 - u) * (1 - u); else if (b.k !== 'l') u = smooth01(u);
  return blendPose(out, a, b, u);
}

/* Koşma duruşu: koşarken silah biraz yana kayıp yatar. Zıplayınca ve yere değince bir anda değil,
   yumuşak geçer; yoksa arka arkaya zıplarken silah titrer ve oyun kasıyor gibi görünür */
var RUN_POSE_RATE = 9;            // büyütürsen duruş daha çabuk değişir
var runPose = 0;
function stepRunPose(dt, on) {
  var want = on && !paused && player.grounded ? Math.min(1, moveAmt) * (held('walk') ? 0.35 : 0.75) : 0;
  runPose += (want - runPose) * (1 - Math.exp(-RUN_POSE_RATE * dt));
  return runPose;
}

// yürüme, nefes ve fare hareketinin eldeki etkisi
var _drift = { x: 0, y: 0, z: 0, run: 0 };
function viewDrift(dt) {
  var now = performance.now() / 1000;
  swayX *= Math.max(0, 1 - dt * 5);
  swayY *= Math.max(0, 1 - dt * 5);
  _drift.run = stepRunPose(dt, true);
  _drift.x = Math.sin(bobT * 0.5) * 0.013 * bobAmt + swayX;
  _drift.y = Math.cos(bobT) * 0.012 * bobAmt + Math.sin(now * 1.7) * 0.0022 - player.crouch * 0.02 + swayY;
  _drift.z = _drift.run * 0.03;
  return _drift;
}
var _vcE = new THREE.Euler(), _vcQ = new THREE.Quaternion();
// duruşu ekrandaki nesneye uygular; back: duvara yaklaşınca geri çekilme
function applyViewPose(g, pose, d, back) {
  g.position.set(pose.p.x + d.x, pose.p.y + d.y + back * 0.12, pose.p.z + d.z + back);
  _vcE.set(-swayY * 1.6 + d.run * 0.05 - back * 0.35, swayX * 2.2, swayX * 1.8 - d.run * 0.06);
  g.quaternion.copy(pose.q).premultiply(_vcQ.setFromEuler(_vcE));
  g.updateMatrixWorld(true);
}
// ön kol bilekten, kameraya göre verilen dirseğe uzanır: el dönerken kol sopa gibi dönmez
var _slV = new THREE.Vector3(), _slY = new THREE.Vector3(0, 1, 0);
function pointSleeve(arm, el, d) {
  _slV.set(el.x + d.x * 0.5, el.y + d.y * 0.5, el.z);
  arm.worldToLocal(camera.localToWorld(_slV));
  arm.userData.sleeve.quaternion.setFromUnitVectors(_slY, _slV.normalize());
}
