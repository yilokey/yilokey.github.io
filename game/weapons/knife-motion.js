/* BASIC-STRIKE · Bıçak hareketleri
   Elde duruş, sol tıkta art arda gelen iki savurma, sağ tıkta saplama ve bıçağın havada bıraktığı iz.
   a: bıçağın ucunun, u: ağzının baktığı yön (game/weapons/view-clips.js). */
'use strict';

var KNIFE_IDLE = { p: [0.205, -0.205, -0.440], a: [-0.42, 0.80, -0.43], u: [-0.52, -0.30, -0.80], el: [0.60, -0.46, -0.02] };
function knifeIdleAt(t, k) { return { t: t, k: k, p: KNIFE_IDLE.p, a: KNIFE_IDLE.a, u: KNIFE_IDLE.u, el: KNIFE_IDLE.el }; }

var KNIFE_CLIPS = {
  // ele alma: aşağıdan gelir, bilekte dönüp yerine oturur
  draw: viewClip([
    { t: 0, p: [0.34, -0.60, -0.30], a: [0.30, -0.35, -0.89], u: [-0.40, -0.90, 0.10], el: [0.62, -0.80, 0.10] },
    { t: 0.6, p: [0.215, -0.175, -0.430], a: [-0.66, 0.66, -0.36], u: [-0.50, -0.45, -0.74], el: [0.60, -0.44, -0.02], k: 'o' },
    knifeIdleAt(1)
  ]),
  // sol tık, 1: sağ üstten sola savurma
  slashA: viewClip([
    knifeIdleAt(0),
    { t: 0.065, p: [0.350, -0.050, -0.400], a: [0.52, 0.80, -0.10], u: [-0.35, 0.10, -0.93], el: [0.50, -0.50, -0.02], k: 'o' },
    { t: 0.125, p: [0.085, -0.090, -0.560], a: [0.22, 0.74, -0.63], u: [-0.92, -0.20, -0.32], el: [0.46, -0.46, -0.12], k: 'i' },
    { t: 0.180, p: [-0.190, -0.190, -0.500], a: [-0.26, 0.68, -0.68], u: [-0.88, -0.34, -0.10], el: [0.26, -0.50, -0.10], k: 'l' },
    { t: 0.255, p: [-0.250, -0.290, -0.430], a: [-0.70, 0.66, -0.26], u: [-0.52, -0.30, -0.70], el: [0.16, -0.54, -0.04], k: 'o' },
    { t: 0.345, p: [0.040, -0.300, -0.410], a: [-0.62, 0.70, -0.36], u: [-0.55, -0.40, -0.72], el: [0.46, -0.54, -0.02] },
    knifeIdleAt(0.450, 'o')
  ]),
  // sol tık, 2: soldan sağa ters savurma
  slashB: viewClip([
    knifeIdleAt(0),
    { t: 0.075, p: [-0.120, -0.130, -0.440], a: [-0.88, 0.40, 0.10], u: [-0.05, 0.25, -0.95], el: [0.34, -0.48, -0.04], k: 'o' },
    { t: 0.135, p: [0.090, -0.100, -0.560], a: [-0.88, 0.42, -0.20], u: [0.26, 0.40, -0.87], el: [0.42, -0.46, -0.10], k: 'i' },
    { t: 0.190, p: [0.320, -0.120, -0.500], a: [-0.40, 0.82, -0.38], u: [0.36, -0.10, -0.92], el: [0.56, -0.48, -0.02], k: 'l' },
    { t: 0.265, p: [0.370, -0.170, -0.420], a: [0.22, 0.94, -0.26], u: [-0.30, -0.10, -0.94], el: [0.62, -0.50, 0.02], k: 'o' },
    knifeIdleAt(0.450)
  ]),
  // sağ tık: kolu geri çekip ileri saplama
  stab: viewClip([
    knifeIdleAt(0),
    { t: 0.090, p: [0.330, -0.170, -0.300], a: [-0.20, 0.10, -0.97], u: [-0.72, -0.68, 0.10], el: [0.66, -0.20, 0.16], k: 'o' },
    { t: 0.160, p: [0.110, -0.150, -0.690], a: [-0.24, 0.32, -0.92], u: [-0.90, -0.36, 0.10], el: [0.52, -0.24, -0.24], k: 'i' },
    { t: 0.260, p: [0.105, -0.165, -0.670], a: [-0.28, 0.27, -0.92], u: [-0.74, -0.64, 0.00], el: [0.52, -0.26, -0.22], k: 'o' },
    { t: 0.440, p: [0.250, -0.250, -0.400], a: [-0.34, 0.48, -0.81], u: [-0.60, -0.62, -0.30], el: [0.64, -0.40, 0.00] },
    knifeIdleAt(0.720)
  ])
};
var KNIFE_CUT = { slashA: [0.075, 0.215], slashB: [0.085, 0.225], stab: [0.095, 0.180] };     // izin göründüğü aralık (sn)

var meleeClip = 'slashA', meleeSwingT = 0, meleeCombo = 0, meleeComboAt = 0, meleeImpact = null;      // meleeSwingT: hareketin bitmesine kalan süre
var _knPose = viewPose(), _knFrom = viewPose(), _knLast = viewPose(), _knFresh = true;

function startKnifeSwing(heavy) {
  var now = performance.now() / 1000;
  if (heavy) meleeClip = 'stab';
  else {
    meleeCombo = now - meleeComboAt < 0.9 ? 1 - meleeCombo : 0;      // art arda basınca bir sağdan bir soldan
    meleeClip = meleeCombo ? 'slashB' : 'slashA';
    meleeComboAt = now;
  }
  meleeSwingT = clipLength(KNIFE_CLIPS[meleeClip]);
  blendPose(_knFrom, _knLast, _knLast, 0);
  meleeImpact = null;
  clearKnifeTrail();
}
function updateKnifeView(dt, gw) {
  var back = Math.min(0.20, Math.max(0, viewWallPush() - 0.45) * 0.5), d = viewDrift(dt), age = 0;
  if (meleeSwingT > 0) {
    var clip = KNIFE_CLIPS[meleeClip];
    if (!paused) meleeSwingT = Math.max(0, meleeSwingT - dt);
    age = clipLength(clip) - meleeSwingT;
    sampleClip(clip, age, _knPose);
    if (age < 0.06) blendPose(_knPose, _knFrom, _knPose, smooth01(age / 0.06));      // önceki hareketten kopmadan geç
  } else {
    sampleClip(KNIFE_CLIPS.draw, raiseT, _knPose);
    // koşarken bıçak biraz iner, ucu öne yatar
    _knPose.p.y -= d.run * 0.035; _knPose.p.x += d.run * 0.02;
  }
  blendPose(_knLast, _knPose, _knPose, 0);
  applyViewPose(gw, _knPose, d, back);
  pointSleeve(gw.userData.rightArm, _knPose.el, d);
  var cut = meleeSwingT > 0 ? KNIFE_CUT[meleeClip] : null;
  updateKnifeTrail(dt, gw, !!cut && age >= cut[0] && age <= cut[1]);
  // bıçak duvara değdiği an: çizik, kıvılcım, ses
  if (meleeImpact && cut && age >= (cut[0] + cut[1]) / 2 - 0.02) {
    addKnifeMark(meleeImpact.p, meleeImpact.n, meleeImpact.heavy);
    spawnSparks(meleeImpact.p, meleeImpact.n, meleeImpact.heavy ? 9 : 6, 3.2, 0.32);
    playKnifeWall(meleeImpact.heavy);
    meleeImpact = null;
  }
}

// ---------- havadaki iz ----------
var TRAIL_N = 12, trailPos = new Float32Array(TRAIL_N * 6), trailCol = new Float32Array(TRAIL_N * 6), trailPts = [];
var trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
(function () {
  var ix = [];
  for (var i = 0; i < TRAIL_N - 1; i++) { var a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  trailGeo.setIndex(ix);
})();
var knifeTrail = new THREE.Mesh(trailGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
knifeTrail.userData.noHit = true; knifeTrail.frustumCulled = false; knifeTrail.visible = false;
camera.add(knifeTrail);

function clearKnifeTrail() { trailPts.length = 0; knifeTrail.visible = false; }
function updateKnifeTrail(dt, gw, on) {
  var i, T = gw.userData.trail;
  for (i = trailPts.length - 1; i >= 0; i--) { trailPts[i].age += dt; if (trailPts[i].age > 0.09) trailPts.splice(i, 1); }
  if (on) {
    trailPts.unshift({ a: camera.worldToLocal(T[0].getWorldPosition(new THREE.Vector3())), b: camera.worldToLocal(T[1].getWorldPosition(new THREE.Vector3())), age: 0 });
    if (trailPts.length > TRAIL_N) trailPts.length = TRAIL_N;
  }
  knifeTrail.visible = trailPts.length > 1 && gw.visible;
  if (!knifeTrail.visible) return;
  for (i = 0; i < TRAIL_N; i++) {
    var p = trailPts[Math.min(i, trailPts.length - 1)], c = i < trailPts.length ? 1 - p.age / 0.09 : 0;
    p.a.toArray(trailPos, i * 6); p.b.toArray(trailPos, i * 6 + 3);
    trailCol[i * 6] = trailCol[i * 6 + 1] = trailCol[i * 6 + 2] = c * 0.03;
    trailCol[i * 6 + 3] = c * 0.24; trailCol[i * 6 + 4] = c * 0.27; trailCol[i * 6 + 5] = c * 0.31;
  }
  trailGeo.attributes.position.needsUpdate = true; trailGeo.attributes.color.needsUpdate = true;
}

// ---------- askerin elindeki bıçak: yerler göğsün üst ortasına göre ----------
var KNIFE_3P_IDLE = { p: [0.215, -0.235, -0.300], a: [-0.26, 0.60, -0.75], u: [-0.25, -0.72, -0.64], el: [0, 0, 0] };
function knife3P(keys) {
  return viewClip(keys.map(function (k) { return k.p ? { t: k.t, k: k.k, p: k.p, a: k.a, u: k.u, el: [0, 0, 0] } : { t: k.t, k: k.k, p: KNIFE_3P_IDLE.p, a: KNIFE_3P_IDLE.a, u: KNIFE_3P_IDLE.u, el: [0, 0, 0] }; }));
}
var KNIFE_3P = {        // t: hareketin ilerlemesi (0..1)
  light: knife3P([{ t: 0 },
    { t: 0.20, p: [0.360, 0.070, -0.160], a: [0.50, 0.80, 0.10], u: [-0.20, 0.10, -0.95], k: 'o' },
    { t: 0.45, p: [0.080, -0.010, -0.540], a: [-0.05, 0.50, -0.86], u: [-0.95, -0.20, -0.10], k: 'i' },
    { t: 0.66, p: [-0.200, -0.170, -0.400], a: [-0.70, 0.20, -0.68], u: [-0.60, -0.55, 0.50], k: 'l' }, { t: 1 }]),
  heavy: knife3P([{ t: 0 },
    { t: 0.20, p: [0.300, -0.110, -0.060], a: [-0.05, 0.08, -0.99], u: [-0.55, -0.83, 0], k: 'o' },
    { t: 0.40, p: [0.060, -0.030, -0.640], a: [0, 0.04, -1], u: [-0.60, -0.80, 0], k: 'i' },
    { t: 0.58, p: [0.070, -0.045, -0.620], a: [0, 0.02, -1], u: [-0.40, -0.92, 0] }, { t: 1 }])
};
var _kn3 = viewPose();
// ms: 1'den 0'a inen vuruş süresi
function knifePose3P(ms, heavy) { return sampleClip(heavy ? KNIFE_3P.heavy : KNIFE_3P.light, ms > 0 ? 1 - ms : 0, _kn3); }
