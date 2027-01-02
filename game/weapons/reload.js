/* BASIC-STRIKE · Şarjör değiştirme
   Kural: şarjörde mermi kaldıysa yalnız şarjör değişir; boşsa ardından silah kurulur ve iş daha uzun sürer.
   Mermi, yeni şarjör yerine oturduğu anda dolar. Süreler ve ellerin yeri silahın kendi dosyasında,
   "reload" bölümündedir. Aynı çizelgeyi senin ekranın (reload-view.js) ve askerler
   (game/character/soldier-reload.js) birlikte kullanır; sesler de aynı andan çalar. */
'use strict';

var RELOAD_PUSH = 0.17;            // şarjörün yuvaya itilme süresi (sn)
var RELOAD_BACK = 0.36;            // elin tutuş yerine dönme süresi (sn)
var RELOAD_BOLT = 0.9;             // boş AWP'ye şarjör takınca sürgünün çekilme süresi (sn)

// AWP sürgüsünün sesleri: hareketin neresinde (0..1) hangisi çalar. boltPose ile aynı anlar
// eject: kovan fırlar; şarjör değiştirirken çekilen sürgüden çıkmaz, namlu zaten boştur
var BOLT_SND = [[0.13, 'boltUp'], [0.23, 'boltBack'], [0.38, 'eject'], [0.51, 'boltFwd'], [0.70, 'boltDown']];
function boltSounds(a, b, fn, id) { var L = id && reloadKit(id) && reloadKit(id).pump ? PUMP_SND : BOLT_SND; for (var i = 0; i < L.length; i++) if (a <= L[i][0] && b > L[i][0]) fn(L[i][1]); }      // pompalı: shell-reload.js

/* silahın şarjör çizelgesi. t (sn): grab sol el şarjörü tutar, out şarjör çıkar ve düşer, fresh yenisi kemerden alınır,
   seat yerine oturur, cock kurma başlar, slam sürgü yerine çarpar */
var RELOAD_KITS = {};
function reloadKit(id) {
  if (RELOAD_KITS[id] !== undefined) return RELOAD_KITS[id];
  var D = WEAPON_DEFS[id], R = D && D.reload;
  if (!R) return RELOAD_KITS[id] = null;
  var k = D.hold.k, T = R.t, i;
  function grip(h, left) { var g = solveGrip(h, left, k); return { p: g.pos.multiplyScalar(1 / k), q: g.quat, pose: g.pose }; }
  function vec(a) { return new THREE.Vector3().fromArray(a || [0, 0, 0]); }
  var K = { id: id, T: T, fast: D.def.reloadFast, full: D.def.reloadTime, back: R.back || RELOAD_BACK,
    pivot: weaponGroups[id].userData.mag.userData.base.clone(), pull: vec(R.pull), pullQ: new THREE.Quaternion().setFromEuler(new THREE.Euler(R.pullRx || 0, 0, 0)),
    base: grip(D.hold.left, true), mag: grip(R.mag, true), right: grip(D.hold.right, false), cock: null, bolt: null };
  if (R.cock) { K.cock = grip(R.cock, true); K.cock.a = vec(R.cock.a); K.cock.b = vec(R.cock.b); K.cock.arc = vec(R.cock.arc); }
  if (R.bolt) K.bolt = grip(R.bolt, false);
  if (R.draw) { K.draw = R.draw.at ? grip(R.draw, true) : {}; K.draw.T = R.draw.t; K.draw.pull = vec(R.draw.pull); K.draw.arc = vec(R.draw.arc); K.draw.elbow = vec(R.draw.elbow); }      // ele alınca kurma: draw-cock.js
  if (R.shell) { K.shell = R.shell; K.plans = []; K.pump = { travel: weaponGroups[id].userData.pump.userData.travel }; return RELOAD_KITS[id] = K; }      // pompalı: çizelgeyi shellPlan verir
  // sesler ve olaylar, sırasıyla
  K.steps = [[T.grab - 0.09, 'grip'], [T.grab, 'release'], [T.grab + 0.05, 'out'], [T.out, 'drop'], [T.fresh - 0.10, 'fresh'], [T.seat - 0.14, 'insert'], [T.seat, 'seat']];
  if (K.bolt) BOLT_SND.forEach(function (b) { K.steps.push([T.cock + b[0] * RELOAD_BOLT, b[1], 1]); });
  else if (K.cock) { if (R.cock.handle) K.steps.push([T.cock, 'bolt', 1]); K.steps.push([T.slam, 'boltSlam', 1]); }
  else K.steps.push([T.slam, 'slideSlam', 1]);
  for (i = 0; i < K.steps.length; i++) K.steps[i][2] = !!K.steps[i][2];       // true: yalnız silah boşken
  return RELOAD_KITS[id] = K;
}
function reloadLength(K, empty) { return empty ? K.full : K.fast; }
// i. adımdan başlayıp t anına kadar gelenleri çalıştırır, sıradaki adımın sırasını verir
function reloadSteps(K, empty, i, t, fn) {
  while (i < K.steps.length && t >= K.steps[i][0]) {
    if (fn && (empty || !K.steps[i][2])) fn(K.steps[i][1]);
    i++;
  }
  return i;
}

// ---------- O ANKİ DURUŞ (silahın kendi ölçüsünde) ----------
function reloadPart() { return { p: new THREE.Vector3(), q: new THREE.Quaternion(), pose: '' }; }
function newReloadPose() { return { magOn: true, mag: reloadPart(), left: reloadPart(), right: reloadPart(), pull: 0, rack: 0, lift: 0, back: 0, tilt: 0, cock: 0, jolt: 0 }; }
var _rlA = reloadPart(), _rlB = reloadPart(), _rlM = reloadPart(), _rlV = new THREE.Vector3(), _rlQ = new THREE.Quaternion();
var _rlBeltQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0.25, 0.40));

function reloadMix(out, a, b, u, swap) {
  out.p.lerpVectors(a.p, b.p, u);
  out.q.slerpQuaternions(a.q, b.q, u);
  out.pose = u < (swap === undefined ? 0.5 : swap) ? a.pose : b.pose;
}
// eli şarjörle tek parça gibi taşır
function reloadOnMag(out, K, m) {
  out.p.copy(K.mag.p).sub(K.pivot).applyQuaternion(m.q).add(K.pivot).add(m.p);
  out.q.multiplyQuaternions(m.q, K.mag.q);
  out.pose = K.mag.pose;
}
function reloadMagAt(out, K, u, far) {            // u: 0 yuvada, 1 tamamen dışarıda
  out.p.copy(K.pull).multiplyScalar(u * (far || 1));
  out.q.slerpQuaternions(_rlQ.set(0, 0, 0, 1), K.pullQ, u);
}
function reloadMagBelt(out, K, belt) {
  out.p.copy(belt).sub(K.mag.p);
  out.q.copy(_rlBeltQ);
}
/* K: çizelge, t: geçen süre (sn), empty: silah boştu, belt: şarjörlüğün silaha göre yeri, o: newReloadPose() */
function reloadPose(K, t, empty, belt, o) {
  if (K.shell) return shellPose(K, t, empty, belt, o);      // game/weapons/shell-reload.js
  var T = K.T, u, up = T.seat - RELOAD_PUSH, len = reloadLength(K, empty), free = T.seat + 0.06, L = o.left;
  o.magOn = true; o.pull = o.lift = o.back = o.rack = 0;
  o.mag.p.set(0, 0, 0); o.mag.q.set(0, 0, 0, 1);
  // --- şarjör ---
  if (t >= T.grab && t < T.out) { u = (t - T.grab) / (T.out - T.grab); reloadMagAt(o.mag, K, u * (0.35 + 0.65 * u)); }
  else if (t >= T.out && t < T.fresh) o.magOn = false;
  else if (t >= T.fresh && t < up) {
    reloadMagBelt(_rlA, K, belt); reloadMagAt(_rlB, K, 1, 1.12);
    u = smooth01((t - T.fresh) / (up - T.fresh));
    o.mag.p.lerpVectors(_rlA.p, _rlB.p, u); o.mag.p.x -= Math.sin(Math.PI * u) * 0.05;
    o.mag.q.slerpQuaternions(_rlA.q, _rlB.q, u);
  } else if (t >= up && t < T.seat) { u = (t - up) / RELOAD_PUSH; reloadMagAt(o.mag, K, 1 - u * u, 1.12); }
  // --- sol el ---
  _rlM.p.set(0, 0, 0); _rlM.q.set(0, 0, 0, 1);
  if (t < T.grab) { reloadOnMag(_rlA, K, _rlM); reloadMix(L, K.base, _rlA, smooth01(t / (T.grab - 0.03)), 0.35); }
  else if (t < T.out || (t >= T.fresh && t < free)) reloadOnMag(L, K, o.mag);
  else if (t < T.fresh) {                                   // boş şarjörü bırakır, kemere iner
    reloadMagAt(_rlM, K, 1); reloadOnMag(_rlA, K, _rlM); _rlA.pose = 'open';
    reloadMagBelt(_rlM, K, belt); reloadOnMag(_rlB, K, _rlM);
    reloadMix(L, _rlA, _rlB, smooth01((t - T.out) / (T.fresh - T.out)), 0.85);
  } else {
    reloadOnMag(_rlA, K, _rlM);
    if (!empty || !K.cock) reloadMix(L, _rlA, K.base, smooth01((t - free) / K.back));
    else {
      u = clamp01((t - T.cock) / (T.slam - T.cock)); u = K.cock.a.lengthSq() ? u * u : smooth01(u * 1.12);
      _rlB.p.copy(K.cock.p).add(_rlV.lerpVectors(K.cock.a, K.cock.b, u)); _rlB.q.copy(K.cock.q); _rlB.pose = K.cock.pose;
      var go = t < T.slam + 0.05, v = smooth01(go ? (t - free) / (T.cock - free) : (t - T.slam - 0.05) / K.back);
      if (go) reloadMix(L, _rlA, _rlB, v, 0.4); else reloadMix(L, _rlB, K.base, v);
      L.p.addScaledVector(K.cock.arc, Math.sin(Math.PI * v) * (go ? 1 : 0.5));      // el silahın içinden değil üstünden dolaşır
      o.pull = t < T.slam ? u : 1 - clamp01((t - T.slam) / 0.05);
    }
  }
  // --- sağ el: sürgü kolu (AWP) ---
  if (empty && K.bolt) boltPose(K, (t - T.cock) / RELOAD_BOLT, o);
  else { o.right.p.copy(K.right.p); o.right.q.copy(K.right.q); o.right.pose = K.right.pose; }
  // --- silahın yatması: tilt şarjör için, cock kurmak için, jolt parça yerine otururken sarsıntı ---
  o.tilt = smooth01(t / (T.grab + 0.08)) * (1 - smooth01((t - T.seat - 0.10) / Math.min(0.40, len - T.seat - 0.12)));
  o.cock = empty ? smooth01((t - T.seat - 0.06) / 0.26) * (1 - smooth01((t - T.slam - 0.06) / Math.min(0.38, len - T.slam - 0.08))) : 0;
  o.jolt = (t >= T.seat ? Math.exp(-(t - T.seat) * 17) : 0) + (empty && t >= T.slam ? Math.exp(-(t - T.slam) * 17) : 0);
  return o;
}
/* AWP sürgüsü. q: 0..1; kol kalkar, geri çekilir, öne itilir, iner. Ateşten sonra da aynı hareket yapılır */
function boltPose(K, q, o) {
  o.lift = smooth01((q - 0.13) / 0.10) * (1 - smooth01((q - 0.68) / 0.10));
  o.back = smooth01((q - 0.22) / 0.22) * (1 - smooth01((q - 0.50) / 0.18));
  var hand = q <= 0 || q >= 1 ? 0 : smooth01(q / 0.13) * (1 - smooth01((q - 0.79) / 0.20)), c = AWP_BOLT, R = o.right;
  _rlV.set(0, 0, 1);
  _rlQ.setFromAxisAngle(_rlV, o.lift * c.lift);
  _rlA.p.copy(K.bolt.p); _rlA.p.x -= c.x; _rlA.p.y -= c.y;
  _rlA.p.applyQuaternion(_rlQ); _rlA.p.x += c.x; _rlA.p.y += c.y; _rlA.p.z += o.back * c.back;
  _rlQ.setFromAxisAngle(_rlV, o.lift * c.lift * 0.5);
  _rlA.q.multiplyQuaternions(_rlQ, K.bolt.q); _rlA.pose = K.bolt.pose;
  reloadMix(R, K.right, _rlA, hand);
}

// ---------- OYUNCU ----------
var reloading = false, reloadAt = 0, reloadEmpty = false, reloadStep = 0;
var uncocked = {};                 // şarjörü takılmış ama kurulmadan bırakılmış silahlar

function reloadTime() { return performance.now() / 1000 - reloadAt; }
function startReload() {
  if (player.hp <= 0 || act.kind) return;
  var w = currentWeapon();
  if (w.melee || reloading || ammo[curW] >= w.magSize || (reserve[curW] <= 0 && !infAmmo)) return;
  if (w.pellets && awpBoltT > 0) { reloadWant = true; return; }      // önce pompa çekilir
  cancelSniperBolt();
  reloadN = infAmmo ? w.magSize - ammo[curW] : Math.min(w.magSize - ammo[curW], reserve[curW]); shellCut = false;
  reloading = true; reloadEmpty = ammo[curW] <= 0 || !!uncocked[curW];
  reloadAt = performance.now() / 1000; reloadStep = 0;
  uncocked[curW] = false;
  if (scopeLevel) { scopeLevel = 0; applyScope(); }
  updateHudAmmo();
}
// silah değişti, bomba ele alındı: şarjör takılmışsa mermi kalır, kurma işi silah yeniden ele alınınca yapılır
function cancelReload() {
  if (!reloading) return;
  var K = playerReloadKit();
  if (K && reloadEmpty && ammo[curW] > 0) uncocked[curW] = reloadTime() < K.T.slam;
  reloading = false;
}
function finishCocking() {
  reloadN = 0; shellCut = false;
  var K = playerReloadKit();
  if (!uncocked[curW] || !K || ammo[curW] <= 0) return;
  uncocked[curW] = false;
  reloading = true; reloadEmpty = true;
  reloadAt = performance.now() / 1000 - K.T.seat - 0.02;
  reloadStep = reloadSteps(K, true, 0, K.T.seat + 0.02, null);
}
function fillMagazine() {
  var need = currentWeapon().magSize - ammo[curW], take = infAmmo ? need : Math.min(need, reserve[curW]);
  ammo[curW] += take;
  if (!infAmmo) reserve[curW] -= take;
  updateHudAmmo();
}
function stepReload() {
  if (!reloading) return;
  var K = playerReloadKit(), t = reloadTime();
  reloadStep = reloadSteps(K, reloadEmpty, reloadStep, t, function (kind) {
    if (kind === 'seat') fillMagazine(); else if (kind === 'shellIn') loadShell();
    if (paused) return;                       // menü açıkken ses çıkmaz, iş yine ilerler
    if (kind === 'drop') dropViewMag(K);
    else playReloadStage(kind, K.id, 1);
    if (kind === 'out' || kind === 'seat' || kind === 'shellIn') botHear(player.team, player.x, player.z, BOT_RELOAD_HEAR, 'reload', 'me');
  });
  if (t >= reloadLength(K, reloadEmpty)) { reloading = false; updateHudAmmo(); }
}
