/* BASIC-STRIKE · Karakter: duruş ve yürüyüş
   Her karede iskeleti kurar: nişan alma, adım atma, çömelme, geri tepme, şarjör
   değiştirme, bıçak ve bomba hareketleri. Eller silaha, ayaklar yere oturur. */
'use strict';

var AIM_LEAN = -0.13;             // ayakta öne eğilme (radyan, eksi = öne)
var CROUCH_DROP = 0.43;           // çömelince kalçanın indiği yükseklik (m)

// o anda işlenen askerin kemiklerinin model uzayındaki yeri ve yönü
var _mp = [], _mq = [];
(function () { for (var i = 0; i < SOLDIER_BONES.length; i++) { _mp.push(new THREE.Vector3()); _mq.push(new THREE.Quaternion()); } })();
var _pE = new THREE.Euler(0, 0, 0, 'YXZ'), _pQ = new THREE.Quaternion(), _pQ2 = new THREE.Quaternion(), _pI = new THREE.Quaternion();
var _pV = new THREE.Vector3(), _pV2 = new THREE.Vector3(), _pV3 = new THREE.Vector3(), _pT = new THREE.Vector3(), _pS = new THREE.Vector3(),
    _pEl = new THREE.Vector3(), _pW = new THREE.Vector3(), _pX = new THREE.Vector3(), _pY = new THREE.Vector3(), _pZ = new THREE.Vector3(), _pM = new THREE.Matrix4();
var _foot = [{ x: 0, y: 0, z: 0, pitch: 0, yaw: 0, hold: 0 }, { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, hold: 0 }];

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function smooth01(v) { v = clamp01(v); return v * v * (3 - 2 * v); }
function mix(a, b, k) { return a + (b - a) * k; }
function eulerQ(out, y, x, z) { _pE.set(x, y, z || 0, 'YXZ'); return out.setFromEuler(_pE); }

// kemiği model uzayında istenen yöne çevirir (üst kemik daha önce işlenmiş olmalı)
function boneTo(t, i, q) {
  var par = SOLDIER_BONES[i][1], b = t.bones[i];
  if (par < 0) { b.quaternion.copy(q); _mp[i].copy(b.position); }
  else {
    _pI.copy(_mq[par]).invert();
    b.quaternion.multiplyQuaternions(_pI, q);
    _mp[i].copy(b.position).applyQuaternion(_mq[par]).add(_mp[par]);
  }
  _mq[i].copy(q);
}
// iki parçalı uzuv: üst kemik S->E, alt kemik E->W. flex: dirsek 1, diz -1
function limbTo(t, up, S, E, W, flex, hint) {
  _pV.subVectors(E, S).normalize(); _pV2.subVectors(W, E).normalize();
  _pX.crossVectors(_pV, _pV2).multiplyScalar(flex).addScaledVector(hint, 0.06);
  for (var k = 0; k < 2; k++) {
    var d = k ? _pV2 : _pV;
    _pY.copy(d).negate();
    _pX.addScaledVector(_pY, -_pX.dot(_pY));
    if (_pX.lengthSq() < 1e-9) _pX.copy(hint).addScaledVector(_pY, -hint.dot(_pY));
    _pX.normalize();
    _pZ.crossVectors(_pX, _pY);
    _pM.makeBasis(_pX, _pY, _pZ);
    boneTo(t, up + k, _pQ2.setFromRotationMatrix(_pM));
  }
}
// S'den T'ye uzanan uzvun eklemi (dirsek / diz); erişemezse T'yi yaklaştırır
function solveJoint(S, T, L1, L2, pole, out) {
  _pV3.subVectors(T, S);
  var d = _pV3.length(), max = L1 + L2 - 0.004, min = Math.abs(L1 - L2) + 0.06;
  if (d < 1e-5) { _pV3.set(0, -1, 0); d = 1e-5; } else _pV3.multiplyScalar(1 / d);
  var use = Math.max(min, Math.min(max, d));
  if (use !== d) T.copy(S).addScaledVector(_pV3, use);
  var c = Math.max(-1, Math.min(1, (L1 * L1 + use * use - L2 * L2) / (2 * L1 * use))), s = Math.sqrt(1 - c * c);
  _pV2.copy(pole).addScaledVector(_pV3, -pole.dot(_pV3));
  if (_pV2.lengthSq() < 1e-8) _pV2.set(0, -1, 0).addScaledVector(_pV3, _pV3.y);
  _pV2.normalize();
  return out.copy(S).addScaledVector(_pV3, L1 * c).addScaledVector(_pV2, L1 * s);
}

/* --- adım: ayak yerdeyken gövdenin hızıyla geriye kalır (kaymaz), sonra öne savrulur ---
   ph: 0..1 adım evresi, v: hız, dx/dz: gidiş yönü */
function gaitFoot(f, ph, v, dx, dz, amt, bx, bz) {
  var run = clamp01((v - 1.6) / 3), duty = mix(0.60, 0.38, run), S = gaitLength(v) * duty, off, lift = 0, pitch = 0;
  ph -= Math.floor(ph);
  if (ph < duty) {
    var s = ph / duty;
    off = S * (0.5 - s);
    pitch = -smooth01((s - 0.62) / 0.38) * mix(0.62, 0.85, run) + (1 - smooth01(s / 0.16)) * 0.24;   // topuktan basar, burundan kalkar
    f.hold = 1 - smooth01((s - 0.7) / 0.3);
  } else {
    var u = (ph - duty) / (1 - duty);
    off = S * (-0.5 + smooth01(u));
    lift = Math.sin(Math.PI * Math.pow(u, 0.8)) * mix(0.07, 0.20, run);
    pitch = mix(-mix(0.62, 0.95, run), 0.24, smooth01(u * 1.15));
    f.hold = 0;
  }
  f.x = bx + dx * off * amt; f.z = bz + dz * off * amt;
  f.pitch = pitch * amt; f.y = lift * amt;
}
function gaitLength(v) { return 0.62 + 0.42 * v; }          // iki adımın toplam boyu (m)

/* P: { pitch, crouch, vx, vz (yerel hız), recoil, reload, cock, rl (şarjör: soldier-reload.js), sw, melee, thr } */
var _poseP = { pitch: 0, crouch: 0, vx: 0, vz: 0, recoil: 0, reload: 0, cock: 0, rl: null, sw: 0, melee: 0, heavy: false, thr: 0, prime: 0 };
function poseSoldier(t, dt, P, now) {
  var H = t.hold, cls = H.cls, cr = P.crouch, i;
  var v = Math.sqrt(P.vx * P.vx + P.vz * P.vz), want = clamp01((v - 0.12) / 0.5);
  t.moveAmt = (t.moveAmt || 0) + (want - (t.moveAmt || 0)) * Math.min(1, dt * 9);
  var mv = t.moveAmt, run = clamp01((v - 1.6) / 3);
  if (v > 0.12) {
    t.gaitDX = mix(t.gaitDX || 0, P.vx / v, Math.min(1, dt * 12)); t.gaitDZ = mix(t.gaitDZ === undefined ? -1 : t.gaitDZ, P.vz / v, Math.min(1, dt * 12));
    t.walkPhase += dt * v / gaitLength(v);
  }
  var gdx = t.gaitDX || 0, gdz = t.gaitDZ === undefined ? -1 : t.gaitDZ, ph = t.walkPhase, idle = 1 - mv;
  var br = Math.sin(now * 1.7 + t.seed), side = Math.sin(ph * Math.PI * 2), lift = floorLift();

  // --- ayakların yeri ---
  var FL = _foot[0], FR = _foot[1], rifle = cls === 'long', kneel = cr * idle, wide = 0.115;
  gaitFoot(FL, ph, v, gdx, gdz, mv, -wide, mix(rifle ? -0.15 : -0.07, -0.29, cr) * idle - 0.03 * mv);
  gaitFoot(FR, ph + 0.5, v, gdx, gdz, mv, wide + 0.02 * idle, mix(rifle ? 0.17 : 0.10, 0.36, cr) * idle - 0.03 * mv);
  FR.pitch -= 1.05 * kneel;                             // çömelince sağ diz yere iner, ayak parmak ucunda
  FL.yaw = 0.10; FR.yaw = mix(-0.12, rifle ? -0.55 : -0.32, idle * (1 - cr * 0.7));

  // --- kalça ---
  var hipYaw = mix(gdz > 0.2 ? gdx * 0.42 : -gdx * 0.42, rifle ? -0.30 : -0.12, idle) + side * 0.07 * mv;      // yan yürürken kalça gidiş yönüne döner
  var hipLean = AIM_LEAN * 0.35 - run * 0.08 * mv - cr * 0.05;
  var hipY = 0.97 - 0.035 * idle - 0.022 * mv - 0.030 * run * mv - CROUCH_DROP * cr + br * 0.003 * idle + Math.cos(ph * Math.PI * 4) * 0.014 * mv * (1 + run) + lift;
  // ayakta kalan bacak yetişsin diye kalça biraz iner (ters sarkaç)
  for (i = 0; i < 2; i++) {
    var ft = _foot[i];
    ft.y += lift + ANKLE_H * Math.cos(ft.pitch) + 0.115 * Math.sin(Math.max(0, -ft.pitch)) + 0.05 * Math.sin(Math.max(0, ft.pitch));
    var hx = ft.x - (i ? 0.10 : -0.10), reach = LEG_THIGH + LEG_SHIN - 0.012, h2 = reach * reach - hx * hx - ft.z * ft.z;
    var top = ft.y + Math.sqrt(Math.max(0.04, h2)) + 0.04;
    if (hipY > top) hipY = mix(hipY, top, ft.hold || (1 - mv));
  }
  if (t.hipY === undefined) t.hipY = hipY;
  t.hipY += (hipY - t.hipY) * Math.min(1, dt * 22);
  var hips = t.bones[BN.hips];
  hips.position.set(side * -0.016 * mv + 0.01 * idle, t.hipY, 0.02 * idle + cr * 0.03);
  boneTo(t, BN.hips, eulerQ(_pQ, hipYaw, hipLean, side * 0.025 * mv));

  // --- gövde: nişana göre döner ve eğilir ---
  var ms = P.melee, th = P.thr, rl = P.reload, sw = P.sw;
  var chestYaw = cls === 'long' ? -0.50 : cls === 'pistol' ? -0.10 : cls === 'knife' ? 0.10 - ms * 0.10 : cls === 'c4' ? 0 : -0.20;
  chestYaw += -side * 0.05 * mv;
  // bomba: pim çekilince kol geriye gerilir (prime), atılınca öne savrulur (thr)
  var windup = cls === 'nade' ? P.prime : 0, fling = 0;
  if (th > 0) { var u = 1 - th, go = smooth01(u / 0.20); windup *= 1 - go; fling = go * (1 - smooth01((u - 0.42) / 0.58)); }
  chestYaw += -0.55 * windup + 0.45 * fling;
  if (ms > 0) chestYaw += mix(-0.45, 0.55, smooth01((1 - ms) * 1.7)) * Math.sin(Math.PI * clamp01(ms));
  var chestLean = AIM_LEAN - run * 0.07 * mv - cr * 0.16 + P.pitch * 0.34 + P.recoil * 0.035 + br * 0.006 - fling * 0.18 + windup * 0.10;
  eulerQ(_pQ, chestYaw, chestLean, 0);
  _pQ2.copy(_mq[BN.hips]).slerp(_pQ, 0.5);
  boneTo(t, BN.spine, _pQ2);
  boneTo(t, BN.chest, _pQ);

  // --- baş: hep nişana bakar; tüfekte yanağını dipçiğe yaslar ---
  var cheek = cls === 'long' ? 1 - clamp01(rl + sw) * 0.7 : 0;
  eulerQ(_pQ, chestYaw * 0.45, chestLean - 0.16 - cheek * 0.10, -0.16 * cheek);
  boneTo(t, BN.neck, _pQ);
  eulerQ(_pQ, 0.02 * cheek, P.pitch * 0.92 - 0.03 - cheek * 0.05 - rl * 0.16, -0.13 * cheek);
  boneTo(t, BN.head, _pQ);

  // --- silah ---
  poseHeldItem(t, P, H, now, windup, fling);
  poseArms(t, P, H, now, mv, side, windup, fling);

  // --- bacaklar ---
  for (i = 0; i < 2; i++) {
    var F = _foot[i], TH = i ? BN.thighR : BN.thighL, sx = i ? 1 : -1;
    _pS.copy(t.bones[TH].position).applyQuaternion(_mq[BN.hips]).add(_mp[BN.hips]);
    _pT.set(F.x + hips.position.x * 0.3, F.y, F.z);
    var fy = hipYaw * 0.5 * mv + F.yaw;
    _pW.set(-Math.sin(fy) + sx * 0.10, 0.05, -Math.cos(fy));
    solveJoint(_pS, _pT, LEG_THIGH, LEG_SHIN, _pW, _pEl);
    _pW.set(Math.cos(fy), 0, -Math.sin(fy));
    limbTo(t, TH, _pS.clone(), _pEl, _pT, -1, _pW);
    boneTo(t, TH + 2, eulerQ(_pQ, fy, F.pitch, 0));
  }
}

// silahın gövdeye göre yeri: tüfek omuzda, tabanca iki elle ileride, bıçak ve bomba sağ elde
function poseHeldItem(t, P, H, now, windup, fling) {
  var g = t.gunG, k = H.k, rl = P.reload, ck = P.cock, sw = smooth01(P.sw), ms = P.melee, cls = H.cls;
  var A = _pV.set(0, 1.46 - 1.26, -0.01).applyQuaternion(_mq[BN.chest]).add(_mp[BN.chest]);     // göğsün üst ortası
  var ax = A.x, ay = A.y, az = A.z, br = Math.sin(now * 1.7 + t.seed) * 0.003;
  if (cls === 'long') {
    _pV2.set(0.108, 1.462 - 1.26, -0.118).applyQuaternion(_mq[BN.chest]).add(_mp[BN.chest]);     // omuz çukuru
    eulerQ(g.quaternion, 0.03 + sw * 0.55, P.pitch - rl * 0.20 - sw * 0.75 + P.recoil * 0.022, -rl * 0.42 + ck * (H.roll || 0) - sw * 0.25);
    _pV3.set(H.butt[0] * k, H.butt[1] * k, H.butt[2] * k).applyQuaternion(g.quaternion);
    g.position.copy(_pV2).sub(_pV3);
    g.position.y += br - Math.max(rl, ck) * 0.045 - sw * 0.10;
    g.position.z += P.recoil * 0.022;
  } else if (cls === 'pistol') {
    eulerQ(g.quaternion, 0.02 + sw * 0.4, P.pitch - sw * 0.9 + P.recoil * (0.09 + H.rise * 0.7) + rl * 0.22, -rl * 0.5);
    _pV3.set(0.030 - sw * 0.02, 0.055 - sw * 0.20 - rl * 0.045, -0.470 + sw * 0.13 + rl * 0.13 + P.recoil * 0.030);
    eulerQ(_pQ, 0, P.pitch, 0);
    g.position.copy(_pV3.applyQuaternion(_pQ)); g.position.x += ax; g.position.y += ay + br; g.position.z += az;
  } else if (cls === 'knife') {
    var kp = knifePose3P(ms, P.heavy, H.claw);             // game/weapons/knife-motion.js
    g.quaternion.copy(kp.q).premultiply(eulerQ(_pQ, 0, P.pitch * 0.55, 0));
    g.position.set(ax + kp.p.x, ay + kp.p.y - sw * 0.14 + br, az + kp.p.z + sw * 0.10 - P.pitch * 0.02);
  } else if (cls === 'c4') {
    // C4: iki elle göbek hizasında, üstü yüzüne dönük
    eulerQ(g.quaternion, 0, 0.62 - sw * 0.5, br * 2);
    g.position.set(ax, ay - 0.235 - sw * 0.10 + br, az - 0.330 + sw * 0.05);
  } else {
    // bomba: göğüs hizasında tutulur, atarken kol arkaya gidip öne savrulur
    eulerQ(g.quaternion, 0.10, 0.18 + windup * 1.05 - fling * 0.8, -0.10);
    g.position.set(ax + mix(mix(0.165, 0.31, windup), 0.06, fling), ay + mix(mix(-0.085, 0.24, windup), 0.02, fling) - sw * 0.16 + br, az + mix(mix(-0.300, 0.09, windup), -0.52, fling));
  }
}

var _gR = new THREE.Vector3(), _gRQ = new THREE.Quaternion(), _pole = new THREE.Vector3();
function reachHand(t, side, target, handQ, px, py, pz) {
  var UA = side < 0 ? BN.armL : BN.armR;
  _pS.copy(t.bones[UA].position).applyQuaternion(_mq[BN.chest]).add(_mp[BN.chest]);
  _pole.set(px, py, pz);
  solveJoint(_pS, target, ARM_UPPER, ARM_FORE, _pole, _pEl);
  _pW.set(1, 0, 0).applyQuaternion(_mq[BN.chest]);
  limbTo(t, UA, _pS.clone(), _pEl, target, 1, _pW);
  boneTo(t, UA + 2, handQ);
}
function poseArms(t, P, H, now, mv, side, windup, fling) {
  var g = t.gunG, cls = H.cls, R = t.gripR, Lg = t.gripL, RL = P.rl ? soldierReloadPose(t, P, H) : P.bolt >= 0 ? soldierBoltPose(t, P) : null;
  // sağ el (AWP'de sürgü çekilirken kolda)
  if (RL) _gR.copy(RL.right.p).multiplyScalar(H.k); else _gR.copy(R.pos);
  _gR.applyQuaternion(g.quaternion).add(g.position);
  _gRQ.multiplyQuaternions(g.quaternion, RL ? RL.right.q : R.quat);
  if (cls === 'long') reachHand(t, 1, _gR, _gRQ, 0.62, -0.78, 0.12);
  else if (cls === 'pistol') reachHand(t, 1, _gR, _gRQ, 0.60, -0.80, 0.05);
  else if (cls === 'knife') reachHand(t, 1, _gR, _gRQ, 0.55, -0.70, 0.45);
  else reachHand(t, 1, _gR, _gRQ, 0.75, -0.65 + windup * 0.5, 0.25);
  // sol el
  if (Lg) {
    if (RL) _gR.copy(RL.left.p).multiplyScalar(H.k); else _gR.copy(Lg.pos);
    _gR.applyQuaternion(g.quaternion).add(g.position);
    _gRQ.multiplyQuaternions(g.quaternion, RL ? RL.left.q : Lg.quat);
    if (cls === 'long') reachHand(t, -1, _gR, _gRQ, -0.40, -0.90, 0.10);
    else reachHand(t, -1, _gR, _gRQ, -0.62, -0.78, 0.05);
    return;
  }
  // serbest sol kol: bıçakta gardda, bombada dengede; koşarken sallanır
  var ax = _mp[BN.chest].x, ay = _mp[BN.chest].y, az = _mp[BN.chest].z;
  if (cls === 'knife') _gR.set(ax - 0.165, ay - 0.045 + 0.02 * Math.sin(now * 1.7 + t.seed), az - 0.300 + side * 0.06 * mv);
  else _gR.set(ax - 0.150 - 0.10 * windup + 0.02 * fling, ay + mix(-0.02, 0.18, windup) - 0.12 * fling, az - 0.330 - 0.10 * windup + 0.24 * fling + side * 0.04 * mv);
  _hgY.set(-0.30, -0.35, 0.90).normalize(); _hgX.set(0.95, -0.10, 0.28).addScaledVector(_hgY, -_hgX.dot(_hgY)).normalize();
  _hgZ.crossVectors(_hgX, _hgY); _hgM.makeBasis(_hgX, _hgY, _hgZ);
  reachHand(t, -1, _gR, _gRQ.setFromRotationMatrix(_hgM), -0.60, -0.75, 0.25);
}
