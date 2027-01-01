/* BASIC-STRIKE · Bıçak hareketleri
   Elde duruş, sol tıkta art arda gelen iki savurma, sağ tıkta saplama, bıçağa bakma ve havada bırakılan iz.
   a: bıçağın ucunun, u: ağzının baktığı yön (game/weapons/view-clips.js). Karambitte a halkadan namluya,
   u pençenin kıvrıldığı yöndür. İki bıçağın vuruş süreleri eşittir, değiştirirsen ikisini de değiştir. */
'use strict';

var KNIFE_IDLE = { p: [0.205, -0.205, -0.440], a: [-0.42, 0.80, -0.43], u: [-0.52, -0.30, -0.80], el: [0.60, -0.46, -0.02] };
function knifeIdleAt(t, k) { return { t: t, k: k, p: KNIFE_IDLE.p, a: KNIFE_IDLE.a, u: KNIFE_IDLE.u, el: KNIFE_IDLE.el }; }

var KNIFE_CLIPS = {
  // ele alma: aşağıdan gelir, bilekte dönüp yerine oturur
  draw: viewClip([
    { t: 0, p: [0.34, -0.60, -0.30], a: [0.30, -0.35, -0.89], u: [-0.45, -0.87, 0.18], el: [0.67, -0.44, 0.02] },
    { t: 0.6, p: [0.215, -0.175, -0.430], a: [-0.66, 0.66, -0.36], u: [-0.50, -0.45, -0.74], el: [0.61, -0.36, -0.02], k: 'o' },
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
  ]),
  // bakma tuşu: bıçağı öne alır, iki yüzünü gösterir. Bilek bükülmez, el ön kolla birlikte döner
  show: viewClip([
    knifeIdleAt(0),
    { t: 0.40, p: [0.115, -0.120, -0.430], a: [0.05, 0.93, -0.36], u: [-0.84, -0.15, -0.51], el: [0.50, -0.46, 0.02] },
    { t: 0.95, p: [0.112, -0.114, -0.428], a: [-0.08, 0.97, -0.24], u: [-0.73, -0.22, -0.64], el: [0.50, -0.46, 0.02] },
    { t: 1.18, p: [0.115, -0.116, -0.430], a: [-0.74, 0.67, 0.04], u: [-0.09, -0.04, -0.99], el: [0.50, -0.46, 0.02], k: 'i' },
    { t: 1.42, p: [0.118, -0.118, -0.430], a: [-0.95, -0.04, -0.32], u: [0.22, 0.65, -0.73], el: [0.50, -0.46, 0.02], k: 'o' },
    { t: 1.95, p: [0.116, -0.114, -0.428], a: [-0.88, -0.15, -0.46], u: [0.18, 0.78, -0.61], el: [0.50, -0.46, 0.02] },
    knifeIdleAt(2.40)
  ])
};
var KNIFE_CUT = { slashA: [0.075, 0.215], slashB: [0.085, 0.225], stab: [0.095, 0.180] };     // izin göründüğü aralık (sn)

// ---------- karambit: ters tutuş ----------
// avuç yere bakar, halka solda işaret parmağındadır, pençe serçe parmağın yanından sağa çıkıp yukarı kıvrılır
var CLAW_IDLE = { p: [0.196, -0.146, -0.400], a: [0.98, 0.12, 0.04], u: [-0.06, 0.40, -0.91], el: [0.46, -0.58, 0.02] };
function clawIdleAt(t, k) { return { t: t, k: k, p: CLAW_IDLE.p, a: CLAW_IDLE.a, u: CLAW_IDLE.u, el: CLAW_IDLE.el }; }
var CLAW_CLIPS = {
  // ele alma: aşağıdan gelir, çevirmeden yerine oturur
  draw: viewClip([
    { t: 0, p: [0.32, -0.60, -0.30], a: [0.60, -0.60, -0.50], u: [-0.40, 0.30, -0.86], el: [0.60, -0.90, 0.10] },
    clawIdleAt(1, 'o')
  ]),
  // bakma tuşu: parmakta çevirir, durdurup gösterir; bilek bükülmez, el ön kolla birlikte döner
  show: viewClip([
    clawIdleAt(0),
    { t: 0.12, p: [0.120, -0.105, -0.440], a: [-0.05, 0.34, -0.94], u: [-0.40, 0.86, 0.22], el: [0.44, -0.60, 0.00] },
    { t: 0.30, p: [0.075, -0.090, -0.430], a: [-0.95, -0.10, -0.26], u: [-0.06, 0.97, -0.20], el: [0.40, -0.62, -0.02], k: 'o' },
    { t: 1.55, p: [0.075, -0.085, -0.430], a: [-0.95, -0.06, -0.28], u: [-0.02, 0.97, -0.22], el: [0.40, -0.62, -0.02], k: 'l' },
    { t: 1.76, p: [0.082, -0.092, -0.430], a: [-0.03, -0.25, -0.97], u: [-0.65, 0.74, -0.17], el: [0.40, -0.62, -0.02], k: 'i' },
    { t: 1.96, p: [0.090, -0.098, -0.430], a: [0.67, 0.50, -0.55], u: [-0.74, 0.34, -0.59], el: [0.40, -0.62, -0.02], k: 'o' },
    { t: 2.38, p: [0.090, -0.094, -0.428], a: [0.67, 0.64, -0.39], u: [-0.68, 0.30, -0.67], el: [0.40, -0.62, -0.02] },
    clawIdleAt(2.75, 'o')
  ]),
  // sol tık, 1: sağdan sola kanca; pençe öne döner, ağzı sola bakar
  slashA: viewClip([
    clawIdleAt(0),
    { t: 0.065, p: [0.330, -0.030, -0.420], a: [0.74, 0.44, -0.50], u: [-0.60, 0.20, -0.77], el: [0.62, -0.36, 0.00], k: 'o' },
    { t: 0.125, p: [0.140, -0.060, -0.500], a: [0.10, 0.34, -0.93], u: [-0.96, 0.26, 0.00], el: [0.60, -0.34, -0.06], k: 'i' },
    { t: 0.180, p: [-0.080, -0.125, -0.480], a: [-0.49, 0.20, -0.85], u: [-0.85, 0.13, 0.51], el: [0.66, -0.34, -0.12], k: 'l' },
    { t: 0.255, p: [-0.170, -0.190, -0.430], a: [-0.59, 0.00, -0.81], u: [-0.79, 0.19, 0.58], el: [0.66, -0.44, -0.12], k: 'o' },
    { t: 0.345, p: [0.040, -0.210, -0.410], a: [0.10, 0.10, -0.99], u: [-0.80, 0.58, -0.05], el: [0.44, -0.54, 0.00] },
    clawIdleAt(0.450, 'o')
  ]),
  // sol tık, 2: sağ alttan sol üste yırtma
  slashB: viewClip([
    clawIdleAt(0),
    { t: 0.075, p: [0.300, -0.250, -0.390], a: [0.72, -0.24, -0.65], u: [-0.40, 0.62, -0.68], el: [0.62, -0.66, 0.04], k: 'o' },
    { t: 0.135, p: [0.130, -0.130, -0.490], a: [-0.30, 0.04, -0.95], u: [-0.56, 0.82, 0.10], el: [0.54, -0.56, -0.04], k: 'i' },
    { t: 0.190, p: [-0.050, 0.010, -0.470], a: [-0.82, 0.24, -0.52], u: [-0.22, 0.94, 0.26], el: [0.28, -0.72, -0.14], k: 'l' },
    { t: 0.265, p: [-0.100, 0.050, -0.420], a: [-0.80, 0.30, -0.51], u: [-0.03, 0.84, 0.54], el: [0.20, -0.78, -0.14], k: 'o' },
    clawIdleAt(0.450)
  ]),
  // sağ tık: baş üstünden öne ve aşağı saplayıp yarar
  stab: viewClip([
    clawIdleAt(0),
    { t: 0.090, p: [0.215, 0.105, -0.360], a: [-0.10, 0.50, -0.86], u: [-0.23, 0.83, 0.51], el: [0.55, -0.44, -0.10], k: 'o' },
    { t: 0.160, p: [0.110, 0.020, -0.560], a: [-0.34, -0.42, -0.84], u: [-0.40, 0.86, -0.32], el: [0.50, -0.34, -0.14], k: 'i' },
    { t: 0.260, p: [0.085, -0.120, -0.540], a: [-0.40, -0.80, -0.44], u: [-0.50, 0.50, -0.70], el: [0.50, -0.44, -0.12], k: 'o' },
    { t: 0.440, p: [0.150, -0.190, -0.430], a: [-0.10, 0.18, -0.98], u: [-0.52, 0.82, 0.22], el: [0.48, -0.58, 0.00] },
    clawIdleAt(0.720)
  ])
};
/* sol el boş ve açık, denge için öndedir. Bileğin yeri; a: parmakların, u: avucun baktığı yön */
var CLAW_LEFT = { p: [-0.245, -0.190, -0.365], a: [0.74, 0.24, -0.62], u: [0.16, -0.80, -0.56], el: [-0.52, -0.52, 0.04] };
function clawLeft(keys) {
  return viewClip(keys.map(function (k) { var o = k[1] || [0, 0, 0], L = CLAW_LEFT, r = k[2] || 0; return { t: k[0], p: [L.p[0] + o[0], L.p[1] + o[1], L.p[2] + o[2]], a: [L.a[0] + r, L.a[1], L.a[2]], u: L.u, el: [L.el[0] + o[0], L.el[1] + o[1], L.el[2]] }; }));
}
var CLAW_LEFT_CLIPS = {       // [saniye, yerinden kayma, içe dönme]
  draw: clawLeft([[0, [-0.08, -0.40, 0.06]], [1]]),
  show: clawLeft([[0], [0.30, [-0.08, -0.36, 0.06]], [2.30, [-0.08, -0.36, 0.06]], [2.75]]),
  slashA: clawLeft([[0], [0.150, [-0.075, -0.035, 0.05], -0.3], [0.255, [-0.085, -0.045, 0.06], -0.3], [0.450]]),
  slashB: clawLeft([[0], [0.150, [-0.060, -0.050, 0.05], -0.2], [0.265, [-0.070, -0.060, 0.05], -0.2], [0.450]]),
  stab: clawLeft([[0], [0.100, [-0.030, 0.020, -0.03]], [0.200, [-0.080, -0.060, 0.07], -0.3], [0.320, [-0.080, -0.060, 0.07], -0.3], [0.720]])
};
/* parmakta dönüş: from-to arası (sn) kaç tur; sonunda hep avuca oturur. open: parmakların açık kaldığı aralık */
var CLAW_TWIRL = { show: { from: 0.24, to: 1.62, turns: 4, open: [0.20, 1.56] } };

var KNIFE_SETS = [{ clips: KNIFE_CLIPS, cut: KNIFE_CUT }, { clips: CLAW_CLIPS, cut: KNIFE_CUT, twirl: CLAW_TWIRL, left: CLAW_LEFT_CLIPS }];      // sıra: KNIFE_LOOKS

var meleeClip = 'slashA', meleeSwingT = 0, meleeCombo = 0, meleeComboAt = 0, meleeImpact = null;      // meleeSwingT: hareketin bitmesine kalan süre
var _knPose = viewPose(), _knFrom = viewPose(), _knLast = viewPose();
var knifeShow = '', knifeShowT = 0, knifeRaise = 1;      // 'show': bıçağa bakılıyor, süresi

function startKnifeSwing(heavy) {
  var now = performance.now() / 1000;
  if (heavy) meleeClip = 'stab';
  else {
    meleeCombo = now - meleeComboAt < 0.9 ? 1 - meleeCombo : 0;      // art arda basınca bir sağdan bir soldan
    meleeClip = meleeCombo ? 'slashB' : 'slashA';
    meleeComboAt = now;
  }
  meleeSwingT = clipLength(KNIFE_SETS[viewKnife].clips[meleeClip]);
  blendPose(_knFrom, _knLast, _knLast, 0);
  meleeImpact = null;
  knifeShow = '';
  clearKnifeTrail();
}
// bakma tuşu: vuruş ve ele alma sürerken çalışmaz, vurunca yarıda kesilir
function inspectKnife() {
  if (player.hp <= 0 || gadgetSel || act.kind || !currentWeapon().melee || meleeSwingT > 0 || knifeShow || raiseT < 1) return;
  knifeShow = 'show'; knifeShowT = 0;
  blendPose(_knFrom, _knLast, _knLast, 0);
}
// karambit parmakta döner: bıçak halkanın ortasından geçen eksende, el ise parmakları açık
function twirlKnife(gw, T, t, dt) {
  var S = gw.userData.spin, arm = gw.userData.rightArm, hand = arm.userData.hand, open = !!T && t >= T.open[0] && t < T.open[1], pose = open ? 'twirl' : 'claw';
  if (hand.userData.pose !== pose) { hand.userData.pose = pose; dressViewPart(hand); }
  if (T && t < T.to) {
    var was = S.a || 0;
    S.a = -Math.PI * 2 * T.turns * (1 - smooth01(clamp01((t - T.from) / (T.to - T.from))));
    if (t > T.from && Math.floor(was / (Math.PI * 2) + 0.5) !== Math.floor(S.a / (Math.PI * 2) + 0.5)) playSwing(false, 0.10);      // her turda hafif hava sesi
  } else S.a = Math.atan2(Math.sin(S.a || 0), Math.cos(S.a || 0)) * Math.exp(-dt * 45);
  S.out = (S.out || 0) + ((open ? 0.014 : 0) - (S.out || 0)) * Math.min(1, dt * 22);      // dönerken avuçtan biraz ayrılır
  var c = Math.cos(S.a), s = Math.sin(S.a);
  S.part.rotation.x = S.a;
  S.part.position.set(S.out, S.y - (S.y * c - S.z * s), S.z - (S.y * s + S.z * c));
}
// boştaki sol el: bıçağın grubuna bağlıdır ama kameraya göre durur, bıçakla birlikte dönmez
var _knLeft = viewPose(), _knInv = new THREE.Quaternion();
function placeFreeHand(gw, clip, t, d, back) {
  var arm = gw.userData.leftArm;
  sampleClip(clip, t, _knLeft);
  _knInv.copy(gw.quaternion).invert();
  arm.position.set(_knLeft.p.x + back * 0.45 + d.x * 0.8, _knLeft.p.y + d.y * 0.8 - d.run * 0.05, _knLeft.p.z + back).sub(gw.position).applyQuaternion(_knInv).divideScalar(gw.scale.x);
  arm.quaternion.copy(_knInv).multiply(_knLeft.q);
  arm.updateMatrixWorld(true);
  pointSleeve(arm, _knLeft.el, d);
}
function updateKnifeView(dt, gw) {
  var K = KNIFE_SETS[viewKnife], back = Math.min(0.20, Math.max(0, viewWallPush() - 0.45) * 0.5), d = viewDrift(dt), age = 0, move = 'draw', moveT = raiseT;
  if (raiseT < knifeRaise) knifeShow = '';      // yeni ele alındı: yarım kalan bakma sürmez
  knifeRaise = raiseT;
  if (meleeSwingT > 0) {
    var clip = K.clips[meleeClip];
    if (!paused) meleeSwingT = Math.max(0, meleeSwingT - dt);
    age = clipLength(clip) - meleeSwingT; move = meleeClip; moveT = age;
    sampleClip(clip, age, _knPose);
    if (age < 0.06) blendPose(_knPose, _knFrom, _knPose, smooth01(age / 0.06));      // önceki hareketten kopmadan geç
  } else {
    if (knifeShow) {
      if (!paused) knifeShowT += dt;
      move = knifeShow; moveT = knifeShowT;
      sampleClip(K.clips[knifeShow], knifeShowT, _knPose);
      if (knifeShowT < 0.12) blendPose(_knPose, _knFrom, _knPose, smooth01(knifeShowT / 0.12));
    } else sampleClip(K.clips.draw, raiseT, _knPose);
    // koşarken bıçak biraz iner, ucu öne yatar
    _knPose.p.y -= d.run * 0.035; _knPose.p.x += d.run * 0.02;
  }
  if (gw.userData.spin) twirlKnife(gw, knifeShow ? K.twirl[knifeShow] : null, knifeShowT, dt);
  if (knifeShow && knifeShowT >= clipLength(K.clips[knifeShow])) knifeShow = '';
  blendPose(_knLast, _knPose, _knPose, 0);
  if (K.left) _knPose.p.x -= back * 0.45;      // duvar dibinde el geri gelince ekrandan taşmasın
  applyViewPose(gw, _knPose, d, back);
  pointSleeve(gw.userData.rightArm, _knPose.el, d);
  if (K.left) placeFreeHand(gw, K.left[move], moveT, d, back);
  var cut = meleeSwingT > 0 ? K.cut[meleeClip] : null;
  updateKnifeTrail(dt, gw, !!cut && age >= cut[0] && age <= cut[1]);
  // bıçak duvara değdiği an: çizik, kıvılcım, ses
  if (meleeImpact && cut && age >= (cut[0] + cut[1]) / 2 - 0.02) {
    var wet = surfaceAt(meleeImpact.p, meleeImpact.n);
    if (wet.hole === 'water') splashAt(meleeImpact.p.clone().addScaledVector(meleeImpact.n, wet.lift), 0.6);
    else {
      addKnifeMark(meleeImpact.p, meleeImpact.n, meleeImpact.heavy);
      spawnSparks(meleeImpact.p, meleeImpact.n, meleeImpact.heavy ? 9 : 6, 3.2, 0.32);
      playKnifeWall(meleeImpact.heavy);
    }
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
// yeri yazılmayan kare durağan duruştur
function knife3P(keys, I) {
  return viewClip(keys.map(function (k) { var q = k.p ? k : I; return { t: k.t, k: k.k, p: q.p, a: q.a, u: q.u, el: [0, 0, 0] }; }));
}
var KNIFE_3P = {        // t: hareketin ilerlemesi (0..1)
  light: knife3P([{ t: 0 },
    { t: 0.20, p: [0.360, 0.070, -0.160], a: [0.50, 0.80, 0.10], u: [-0.20, 0.10, -0.95], k: 'o' },
    { t: 0.45, p: [0.080, -0.010, -0.540], a: [-0.05, 0.50, -0.86], u: [-0.95, -0.20, -0.10], k: 'i' },
    { t: 0.66, p: [-0.200, -0.170, -0.400], a: [-0.70, 0.20, -0.68], u: [-0.60, -0.55, 0.50], k: 'l' }, { t: 1 }], KNIFE_3P_IDLE),
  heavy: knife3P([{ t: 0 },
    { t: 0.20, p: [0.300, -0.110, -0.060], a: [-0.05, 0.08, -0.99], u: [-0.55, -0.83, 0], k: 'o' },
    { t: 0.40, p: [0.060, -0.030, -0.640], a: [0, 0.04, -1], u: [-0.60, -0.80, 0], k: 'i' },
    { t: 0.58, p: [0.070, -0.045, -0.620], a: [0, 0.02, -1], u: [-0.40, -0.92, 0] }, { t: 1 }], KNIFE_3P_IDLE)
};
var CLAW_3P_IDLE = { p: [0.200, -0.190, -0.345], a: [0.80, -0.04, -0.60], u: [-0.34, 0.82, -0.46] };
var CLAW_3P = {
  light: knife3P([{ t: 0 },
    { t: 0.20, p: [0.360, 0.040, -0.240], a: [0.80, 0.24, -0.52], u: [-0.46, 0.72, -0.50], k: 'o' },
    { t: 0.45, p: [0.080, -0.030, -0.560], a: [0.05, 0.10, -0.99], u: [-0.84, 0.54, 0.00], k: 'i' },
    { t: 0.66, p: [-0.170, -0.170, -0.430], a: [-0.66, 0.00, -0.75], u: [-0.62, 0.52, 0.58], k: 'l' }, { t: 1 }], CLAW_3P_IDLE),
  heavy: knife3P([{ t: 0 },
    { t: 0.20, p: [0.260, 0.200, -0.200], a: [-0.10, 0.10, -0.99], u: [-0.10, 0.99, 0.10], k: 'o' },
    { t: 0.40, p: [0.080, 0.010, -0.560], a: [-0.10, -0.76, -0.64], u: [-0.15, 0.62, -0.76], k: 'i' },
    { t: 0.58, p: [0.080, -0.160, -0.520], a: [-0.12, -0.96, -0.24], u: [-0.18, 0.22, -0.95] }, { t: 1 }], CLAW_3P_IDLE)
};
var _kn3 = viewPose();
// ms: 1'den 0'a inen vuruş süresi
function knifePose3P(ms, heavy, claw) {
  var set = claw ? CLAW_3P : KNIFE_3P;
  return sampleClip(heavy ? set.heavy : set.light, ms > 0 ? 1 - ms : 0, _kn3);
}
