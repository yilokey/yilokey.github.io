/* BASIC-STRIKE · Eldeki bomba
   Bombayı ele alma ve atma. Tıklayınca sol el pimi çeker, kol geriye gerilir; tuşu bırakınca bomba atılır.
   Sol tık omuz üstünden uzağa, sağ tık alttan yakına, ikisi birden orta mesafeye.
   a: parmakların uzandığı yön, u: bombanın altının baktığı yön (game/weapons/view-clips.js). */
'use strict';

var NADE_PULL = 0.30;                                                     // pim çekme süresi (sn)
var NADE_POWER = { far: 1, mid: 0.74, near: 0.5 };                        // atış gücü
var NADE_LET = { far: 0.075, mid: 0.075, near: 0.095 };                   // kol savrulurken bombanın elden çıktığı an

var NADE_IDLE = { p: [0.175, -0.150, -0.430], a: [-0.72, 0.26, -0.64], u: [-0.12, -0.95, -0.28], el: [0.62, -0.44, -0.02] };
var NADE_CLIPS = {
  draw: viewClip([
    { t: 0, p: [0.30, -0.58, -0.32], a: [-0.40, 0.60, -0.70], u: [0.30, -0.80, -0.50], el: [0.66, -0.80, 0.06] },
    { t: 0.65, p: [0.170, -0.132, -0.425], a: [-0.75, 0.22, -0.62], u: [-0.20, -0.95, -0.20], el: [0.62, -0.42, -0.02], k: 'o' },
    { t: 1, p: NADE_IDLE.p, a: NADE_IDLE.a, u: NADE_IDLE.u, el: NADE_IDLE.el }
  ]),
  pull: viewClip([
    { t: 0, p: NADE_IDLE.p, a: NADE_IDLE.a, u: NADE_IDLE.u, el: NADE_IDLE.el },
    { t: 0.110, p: [0.105, -0.125, -0.420], a: [-0.74, 0.22, -0.63], u: [-0.10, -0.96, -0.22], el: [0.58, -0.42, -0.04] },
    { t: 0.200, p: [0.150, -0.118, -0.410], a: [-0.62, 0.36, -0.70], u: [0.05, -0.92, -0.38], el: [0.60, -0.42, -0.02], k: 'o' }
  ]),
  // gerilmiş kol: omuz üstü ve alttan
  high: viewClip([{ p: [0.335, 0.015, -0.350], a: [-0.18, 0.82, -0.54], u: [0.90, 0.05, -0.30], el: [0.46, -0.44, -0.08] }]),
  low: viewClip([{ p: [0.300, -0.265, -0.330], a: [-0.30, -0.10, -0.95], u: [0.62, -0.72, -0.10], el: [0.52, -0.40, 0.10] }]),
  far: viewClip([
    { t: 0, p: [0.335, 0.015, -0.350], a: [-0.18, 0.82, -0.54], u: [0.90, 0.05, -0.30], el: [0.46, -0.44, -0.08] },
    { t: 0.075, p: [0.150, 0.050, -0.620], a: [-0.34, 0.40, -0.85], u: [0.92, 0.08, -0.33], el: [0.42, -0.38, -0.22], k: 'i' },
    { t: 0.170, p: [0.010, -0.170, -0.600], a: [-0.40, -0.42, -0.81], u: [0.86, -0.46, -0.18], el: [0.38, -0.44, -0.20], k: 'l' },
    { t: 0.400, p: [0.080, -0.620, -0.420], a: [-0.34, -0.66, -0.66], u: [0.80, -0.58, 0.10], el: [0.42, -0.90, -0.06], k: 'o' }
  ]),
  near: viewClip([
    { t: 0, p: [0.300, -0.265, -0.330], a: [-0.30, -0.10, -0.95], u: [0.62, -0.72, -0.10], el: [0.52, -0.40, 0.10] },
    { t: 0.095, p: [0.150, -0.135, -0.600], a: [-0.36, 0.34, -0.87], u: [0.70, -0.60, -0.38], el: [0.48, -0.42, -0.14], k: 'i' },
    { t: 0.200, p: [0.110, -0.020, -0.590], a: [-0.30, 0.74, -0.60], u: [0.78, -0.10, -0.60], el: [0.44, -0.42, -0.16], k: 'o' },
    { t: 0.420, p: [0.200, -0.600, -0.400], a: [-0.40, 0.10, -0.90], u: [0.60, -0.80, -0.10], el: [0.50, -0.90, -0.04] }
  ])
};
// pimi çeken sol el; halkaya uzandığı an bombanın yerinden hesaplanır
var NADE_LEFT = viewClip([
  { t: 0, p: [-0.26, -0.56, -0.30], a: [0.62, 0.52, -0.58], u: [0.10, -0.85, -0.50], el: [-0.40, -0.80, 0.02] },
  { t: 0.110, p: [0, 0, 0], a: [0.70, 0.30, -0.65], u: [0.16, -0.88, -0.44], el: [-0.40, -0.52, -0.04], k: 'o' },
  { t: 0.140, p: [0, 0, 0], a: [0.70, 0.30, -0.65], u: [0.16, -0.88, -0.44], el: [-0.40, -0.52, -0.04] },
  { t: 0.215, p: [-0.190, -0.130, -0.410], a: [0.52, 0.42, -0.74], u: [0.34, -0.84, -0.42], el: [-0.46, -0.52, -0.02], k: 'o' },
  { t: 0.360, p: [-0.300, -0.580, -0.320], a: [0.50, 0.40, -0.77], u: [0.30, -0.85, -0.42], el: [-0.50, -0.86, 0.02], k: 'i' }
]);

function buildGadgetView() {
  var g = new THREE.Group(), types = ['smoke', 'flash', 'he'];
  g.userData.parts = {};
  for (var i = 0; i < types.length; i++) {
    var P = buildNadeParts(types[i]);
    P.all = new THREE.Group();
    P.all.add(P.body); P.all.add(P.lever); P.all.add(P.pin);
    P.all.visible = false;
    g.add(P.all); g.userData.parts[types[i]] = P;
  }
  g.userData.rightArm = addViewArm(g, NADE_HOLD.right, false, 1, [0.20, -0.36, 0.34]);
  g.scale.setScalar(0.78);
  g.visible = false;
  return g;
}
function buildGadgetLeft() {
  var g = new THREE.Group();
  g.userData.arm = addViewArm(g, { at: [0, 0, 0], f: [0, 0, -1], p: [1, 0, 0], pose: 'hook' }, true, 1, [-0.2, -0.3, 0.3]);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0014, 8, 26), nadePinMat), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.028, 8), nadePinMat);
  ring.position.set(0.004, 0, -0.004); ring.rotation.y = 0.9;
  rod.position.set(0.026, 0.002, 0.002); rod.rotation.z = Math.PI / 2;
  g.userData.ring = new THREE.Group();
  g.userData.ring.add(ring); g.userData.ring.add(rod);
  g.add(g.userData.ring);
  g.traverse(function (o) { o.userData.noHit = true; });
  g.scale.setScalar(0.78);
  g.visible = false;
  return g;
}
var gadgetGroup = buildGadgetView(), gadgetLeft = buildGadgetLeft();
camera.add(gadgetGroup); camera.add(gadgetLeft);
var gadgetSel = null;
// phase: idle elde, pull pim çekiliyor, hold gerildi (tuş basılı), throw savruluyor
var nadeAct = { phase: 'idle', t: 0, all: 0, mode: 'far', low: 0, out: false };
var _ndPose = viewPose(), _ndHold = viewPose(), _ndLeft = viewPose(), _ndRing = new THREE.Vector3();

function gadgetName(type) {
  return type === 'c4' ? txt('C4 BOMBASI') : type === 'smoke' ? txt('SİS BOMBASI') : type === 'flash' ? txt('FLAŞ BOMBASI') : txt('HE EL BOMBASI');
}
function setNadeHand(pose) {
  var h = gadgetGroup.userData.rightArm.userData.hand;
  if (h.userData.pose === pose) return;
  h.userData.pose = pose;
  dressViewPart(h);
}
// bomba yeniden pimi takılı hâliyle elde
function resetNade() {
  nadeAct.phase = 'idle'; nadeAct.t = 0; nadeAct.all = 0; nadeAct.out = false;
  for (var k in gadgetGroup.userData.parts) {
    var P = gadgetGroup.userData.parts[k];
    P.all.visible = k === gadgetSel; P.pin.visible = true;
  }
  gadgetLeft.visible = false;
  setNadeHand('can');
}
function nadePrimed() { return !!gadgetSel && (nadeAct.phase === 'pull' || nadeAct.phase === 'hold'); }
// menü açıldı, pencere değişti: atmadan vazgeç
function cancelNade() { if (nadePrimed()) resetNade(); }

function equipGadget(type) {
  if (type !== 'smoke' && type !== 'flash' && type !== 'he' && type !== 'c4') return false;
  if (player.hp <= 0 || act.kind) return false;
  if (type === 'c4' ? !bombMine() : !nades[type] || nades[type] <= 0) { playClack(240, 0.05, 0.05); updateHudAmmo(); return false; }
  if (gadgetSel === type) { switchWeapon(curW, false, true); return true; }
  cancelSniperBolt();
  cancelReload();
  scopeLevel = 0;
  gadgetSel = type;
  resetNade();
  applyScope();
  raiseT = 0;
  triggerQueued = false;
  triggerHeavyQueued = false;
  playNoiseSweep(1300, 750, 0.09, 0.03, 1.7);
  updateViewModelVisibility();
  updateHudAmmo();
  slotNote();
  mpNotifyWeaponSwitch(false);
  return true;
}

function updateNadeView(dt) {
  if (gadgetSel === 'c4') { updateC4View(dt); return; }                 // bomb-view.js
  var A = nadeAct, parts = gadgetGroup.userData.parts[gadgetSel];
  var active = !paused && !menuOpen && !chatOpen && !buyOpen && player.hp > 0 && !roundNoFire();
  if (!active) cancelNade();
  else if (A.phase === 'idle' && raiseT > 0.6 && (triggerQueued || triggerHeavyQueued) && performance.now() / 1000 >= nextThrowTime) {
    A.phase = 'pull'; A.t = 0; A.all = 0;
    A.mode = triggerQueued ? 'far' : 'near';
    A.low = A.mode === 'near' ? 1 : 0;
  }
  triggerQueued = false; triggerHeavyQueued = false;
  if (!paused) { A.t += dt; A.all += dt; }

  // --- aşamalar ---
  if (nadePrimed()) {
    if (triggerHeld && heavyHeld) A.mode = 'mid';
    if (A.phase === 'pull') {
      if (parts.pin.visible && A.t >= 0.135) { parts.pin.visible = false; playPin(); }
      if (A.t >= NADE_PULL) { A.phase = 'hold'; A.t = 0; }
    } else if (!triggerHeld && !heavyHeld) { A.phase = 'throw'; A.t = 0; playThrow(1); }
  } else if (A.phase === 'throw') {
    if (!A.out && A.t >= NADE_LET[A.mode]) {
      A.out = true;
      parts.all.visible = false;
      setNadeHand('open');
      throwGrenade(gadgetSel, NADE_POWER[A.mode]);
    }
    if (A.t >= clipLength(NADE_CLIPS[A.mode === 'near' ? 'near' : 'far'])) {
      if (nades[gadgetSel] > 0) { raiseT = 0; resetNade(); }
      else { switchWeapon(curW, false, true); return; }
    }
  }

  drawNadeView(dt);
}
// bombanın ve ellerin ekrandaki yeri
function drawNadeView(dt) {
  var A = nadeAct, parts = gadgetGroup.userData.parts[gadgetSel];
  // --- sağ el ve bomba ---
  var d = viewDrift(dt), back = Math.min(0.18, Math.max(0, viewWallPush() - 0.45) * 0.45), now = performance.now() / 1000;
  A.low += ((A.mode === 'near' ? 1 : 0) - A.low) * Math.min(1, dt * 12);
  if (A.phase === 'throw') sampleClip(NADE_CLIPS[A.mode === 'near' ? 'near' : 'far'], A.t, _ndPose);
  else if (A.phase === 'idle') {
    sampleClip(NADE_CLIPS.draw, raiseT, _ndPose);
    _ndPose.p.y -= d.run * 0.03;
  } else {
    blendPose(_ndHold, NADE_CLIPS.high[0], NADE_CLIPS.low[0], A.low);
    _ndHold.p.y += Math.sin(now * 9) * 0.0016; _ndHold.p.x += Math.sin(now * 6.3) * 0.0012;       // gerilmiş kolun titremesi
    if (A.phase === 'hold') blendPose(_ndPose, _ndHold, _ndHold, 0);
    else blendPose(_ndPose, sampleClip(NADE_CLIPS.pull, A.t, _ndPose), _ndHold, smooth01((A.t - 0.17) / (NADE_PULL - 0.17)));
  }
  applyViewPose(gadgetGroup, _ndPose, d, back);
  pointSleeve(gadgetGroup.userData.rightArm, _ndPose.el, d);

  // --- sol el: pime uzanır, çeker, halkayla birlikte iner ---
  var on = nadePrimed() && A.all < clipLength(NADE_LEFT);
  gadgetLeft.visible = on;
  if (!on) return;
  if (A.all <= 0.15) _ndRing.copy(camera.worldToLocal(gadgetGroup.localToWorld(_ndRing.copy(parts.ring))));       // halka eldeyken bombayı izle
  NADE_LEFT[1].p.copy(_ndRing).sub(_vcX.set(d.x, d.y, d.z)); NADE_LEFT[2].p.copy(NADE_LEFT[1].p);
  sampleClip(NADE_LEFT, A.all, _ndLeft);
  applyViewPose(gadgetLeft, _ndLeft, d, 0);
  pointSleeve(gadgetLeft.userData.arm, _ndLeft.el, d);
  gadgetLeft.userData.ring.visible = !parts.pin.visible;
}
