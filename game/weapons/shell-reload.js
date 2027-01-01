/* BASIC-STRIKE · Pompalı: fişek doldurma ve pompa
   Fişekler tek tek dolar; her biri yerine oturduğu anda sayılır. Ateşe basınca doldurma yarıda kesilir:
   namluda fişek varsa hemen atılır, silah boşalmışsa önce pompa çekilir. Her atıştan sonra da pompa çekilir.
   Süreler silahın kendi dosyasındadır: "reload" içindeki "shell" satırı, "def" içindeki "bolt" (weapons/nova.js).
   Aynı çizelgeyi senin ekranın, askerler ve ağdaki oyuncular birlikte kullanır. */
'use strict';

var SHELL_REACH = 0.50, SHELL_IN = 0.74;      // bir fişeğin süresi içinde: ağza varış, yerine oturuş (0..1)
var SHELL_HAND = 0.60;                        // fişek girerken elin durduğu yer: 0 gövdenin içi, 1 ağzın altı
// atıştan sonraki pompa: hareketin neresinde (0..1) hangi ses çalar. pumpPose ile aynı anlar
// eject: boş fişek sağdan fırlar (game/effects/dropped-mags.js). Boş silah doldurulunca çekilen pompadan çıkmaz, namlu zaten boştur
var PUMP_SND = [[0.20, 'pumpBack'], [0.32, 'eject'], [0.56, 'pumpFwd']];

// n fişeklik doldurma çizelgesi; reloadKit'in verdiği çizelgenin yerine geçer
function shellPlan(K, n) {
  if (!K || !K.shell) return K;
  n = Math.max(0, Math.min(WEAPON_DEFS[K.id].def.magSize, n | 0));
  if (K.plans[n]) return K.plans[n];
  var P = Object.create(K), S = K.shell, seat = n ? S.lead + (n - 1 + SHELL_IN) * S.each : 0, i, t;
  P.n = n; P.steps = [];
  P.T = { grab: S.lead, seat: seat, cock: seat + S.pump[0], slam: seat + S.pump[1] };
  P.fast = seat + 0.03 + S.back; P.full = P.T.slam + 0.16;
  for (i = 0; i < n; i++) {
    t = S.lead + i * S.each;
    P.steps.push([t, 'shellGrab', false], [t + SHELL_IN * S.each, 'shellIn', false]);
  }
  P.steps.push([P.T.cock + 0.05, 'pumpBack', true], [P.T.slam, 'pumpFwd', true]);
  return K.plans[n] = P;
}
// t anına kadar yerine oturan fişek sayısı
function shellsIn(K, t) { return Math.max(0, Math.min(K.n, Math.floor((t - K.shell.lead) / K.shell.each + 1 - SHELL_IN))); }

// doldurmanın t anındaki duruşu; değerler reloadPose ile aynı (game/weapons/reload.js)
function shellPose(K, t, empty, belt, o) {
  var S = K.shell, T = K.T, L = o.left, free = T.seat + 0.03, i, c, u, last = 0;
  o.magOn = false; o.pull = o.lift = o.back = o.rack = 0;
  o.mag.p.set(0, 0, 0); o.mag.q.set(0, 0, 0, 1);
  o.right.p.copy(K.right.p); o.right.q.copy(K.right.q); o.right.pose = K.right.pose;
  if (K.n && t < S.lead) {                                // el kemerdeki ilk fişeğe iner
    reloadMagBelt(_rlM, K, belt); reloadOnMag(_rlB, K, _rlM);
    reloadMix(L, K.base, _rlB, smooth01(t / (S.lead - 0.02)), 0.3);
  } else if (K.n && t < free) {
    i = Math.min(K.n - 1, Math.floor((t - S.lead) / S.each));
    c = (t - S.lead) / S.each - i;
    if (c < SHELL_REACH) {
      o.magOn = true;
      reloadMagBelt(_rlA, K, belt); reloadMagAt(_rlB, K, 1);
      u = smooth01(c / SHELL_REACH);
      o.mag.p.lerpVectors(_rlA.p, _rlB.p, u); o.mag.p.x -= Math.sin(Math.PI * u) * 0.03;
      o.mag.q.slerpQuaternions(_rlA.q, _rlB.q, u);
      reloadOnMag(L, K, o.mag);
    } else if (c < SHELL_IN) {                            // başparmak fişeği içeri iter; el ağızda kalır
      o.magOn = true;
      u = (c - SHELL_REACH) / (SHELL_IN - SHELL_REACH); u = 1 - u * u;
      reloadMagAt(o.mag, K, u);
      reloadMagAt(_rlM, K, Math.max(SHELL_HAND, u)); reloadOnMag(L, K, _rlM);
    } else {
      reloadMagAt(_rlM, K, SHELL_HAND); reloadOnMag(_rlA, K, _rlM); _rlA.pose = 'open';
      reloadMagBelt(_rlM, K, belt); reloadOnMag(_rlB, K, _rlM);
      reloadMix(L, _rlA, _rlB, i < K.n - 1 ? smooth01((c - SHELL_IN) / (1 - SHELL_IN)) : 0, 0.7);
    }
  } else {
    reloadMagAt(_rlM, K, SHELL_HAND); reloadOnMag(_rlA, K, _rlM); _rlA.pose = 'open';
    if (!empty) reloadMix(L, _rlA, K.base, smooth01((t - free) / S.back), 0.4);
    else {
      reloadMix(L, _rlA, K.base, smooth01((t - free) / (T.cock - free)), 0.4);
      o.rack = smooth01((t - T.cock) / 0.15) * (1 - smooth01((t - T.slam + 0.12) / 0.12));
      L.p.z += o.rack * K.pump.travel;
    }
  }
  o.tilt = (K.n ? smooth01(t / 0.30) : 1) * (1 - smooth01((t - free) / 0.26));
  o.cock = empty ? smooth01((t - free) / 0.20) * (1 - smooth01((t - T.slam - 0.02) / 0.14)) : 0;
  for (i = shellsIn(K, t); i > 0; i = 0) last = t - S.lead - (i - 1 + SHELL_IN) * S.each;
  o.jolt = (shellsIn(K, t) ? 0.45 * Math.exp(-last * 17) : 0) + (empty && t >= T.slam ? Math.exp(-(t - T.slam) * 17) : 0);
  return o;
}
// atıştan sonra pompa: q 0..1, sol el pompayla birlikte gider gelir
function pumpPose(K, q, o) {
  o.rack = smooth01((q - 0.16) / 0.22) * (1 - smooth01((q - 0.42) / 0.16));
  o.left.p.copy(K.base.p); o.left.p.z += o.rack * K.pump.travel;
  o.left.q.copy(K.base.q); o.left.pose = K.base.pose;
}

// atıştan sonra silahın kurulma süresi (sn): AWP'de sürgü, pompalıda pompa
function boltTime(id) { var D = WEAPON_DEFS[id]; return D && D.def.bolt || AWP_BOLT_TIME; }

// ---------- OYUNCU ----------
var reloadN = 0;                   // bu doldurmada girecek fişek sayısı (yalnız pompalı)
var reloadWant = false;            // pompa çekilirken R'ye basıldı: pompa bitince doldurur
var shellCut = false;              // doldururken ateşe basıldı ama silah kurulu değil: pompa çekilir çekilmez atılır

// eldeki silahın o anki çizelgesi
function playerReloadKit() {
  var K = reloadKit(currentWeapon().id);
  return K && K.shell ? shellPlan(K, reloadN) : K;
}
function loadShell() {
  if (ammo[curW] >= currentWeapon().magSize || (!infAmmo && reserve[curW] <= 0)) return;
  ammo[curW]++;
  if (!infAmmo) reserve[curW]--;
  updateHudAmmo();
}
// doldururken ateşe basıldı. true: silah hazır, hemen ateş edebilir
function shellStop() {
  var K = playerReloadKit(), t = reloadTime(), n;
  if (!K || !K.shell || ammo[curW] <= 0) return false;
  if (!reloadEmpty) { reloading = false; updateHudAmmo(); return true; }
  shellCut = true;
  n = shellsIn(K, t);
  if (n < K.n) {                                          // kalan fişekler girmez, el pompaya gider
    reloadN = n; K = shellPlan(K, n);
    reloadAt = performance.now() / 1000 - K.T.seat - 0.01;
    reloadStep = reloadSteps(K, true, 0, K.T.seat + 0.01, null);
  }
  return false;
}
