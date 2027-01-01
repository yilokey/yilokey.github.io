/* BASIC-STRIKE · Karakter: eller
   Parmakları eklemli eldivenler. Aynı eller hem askerlerde hem de senin ekranındaki
   silahta kullanılır. Bir silahın nereden tutulduğu, silahın kendi dosyasındaki
   "hold" bölümünde yazar; burada yalnız elin şekli ve o noktaya oturması var. */
'use strict';

/* Sağ el, bilek 0 noktasında: parmaklar -Y'ye uzanır, avuç içi -X'e bakar, başparmak -Z tarafındadır.
   curl: işaret, orta, yüzük, serçe parmaklarının üç boğumunun bükülmesi (radyan)
   thumb: başparmağın iki boğumunun yönü, at: tutulan nesnenin ortasının ele göre yeri */
var HAND_POSES = {
  // kabza: işaret parmağı tetikte, diğer üçü kabzayı sarar
  grip:    { curl: [[0.42, 0.62, 0.30], [1.02, 1.42, 0.85], [1.08, 1.42, 0.85], [1.14, 1.40, 0.85]],
    thumb: [[-0.62, -0.52, -0.58], [-0.42, -0.88, -0.10]], at: [-0.036, -0.078, 0.004] },
  // tetik eli (MP9, MAC-10, M4A4, Nova, AWP): işaret parmağı korkuluğun içinde bükülür, ucu tetikte biter; silahın öbür yanına taşmaz
  trigger: { curl: [[-0.45, 1.35, 0.80], [1.02, 1.42, 0.85], [1.08, 1.42, 0.85], [1.20, 1.85, 2.20]],
    thumb: [[-0.58, -0.62, -0.42], [-0.12, -0.98, -0.02]], at: [-0.036, -0.078, 0.004] },
  // aynısı, tetiği kabzadan uzak olan silahta (AK-47): işaret parmağı daha düz
  reach:   { curl: [[-0.20, 0.75, 0.70], [1.02, 1.42, 0.85], [1.08, 1.42, 0.85], [1.20, 1.85, 2.20]],
    thumb: [[-0.58, -0.62, -0.42], [-0.12, -0.98, -0.02]], at: [-0.036, -0.078, 0.004] },
  // dik ön kabza (MP9, MAC-10): dört parmak önden sarar, başparmak gövdenin altında kabzanın arkasından kapanır
  post:    { curl: [[1.12, 1.40, 0.72], [1.14, 1.44, 0.72], [1.17, 1.44, 0.72], [1.20, 1.42, 0.72]],
    thumb: [[-0.52, -0.82, -0.14], [-0.84, -0.50, 0.16]], root: [-0.004, -0.006, -0.016], at: [-0.037, -0.078, 0.002] },
  // tabanca kabzası: bilek kabzanın tam arkasında, avuç arkayı ve yanı kaplar
  pistol:  { curl: [[0.44, 0.66, 0.30], [0.98, 1.40, 0.85], [1.04, 1.42, 0.85], [1.10, 1.40, 0.85]],
    thumb: [[-0.80, -0.50, -0.34], [-0.30, -0.94, -0.02]], at: [-0.041, -0.078, 0.004] },
  // kurulan bombanın iki yanı: avuç yandan kavrar
  fore:    { curl: [[0.62, 0.92, 0.48], [0.66, 0.95, 0.50], [0.70, 0.95, 0.50], [0.74, 0.95, 0.50]],
    thumb: [[-0.80, -0.22, -0.56], [-0.86, -0.48, 0.12]], at: [-0.046, -0.076, 0.000] },
  // yuvarlak ahşap kundak (AK-47): avuç alttan oturur, parmaklar öbür yanı, başparmak bu yanı sarar
  wood:    { curl: [[0.64, 0.77, 0.50], [1.12, 0.70, 0.50], [1.36, 0.49, 0.40], [1.54, 0.14, 0.30]],
    thumb: [[-0.95, -0.28, -0.12], [-0.75, -0.54, -0.39]], at: [-0.042, -0.060, 0.000] },
  // aynısı, düz köşeli kundakta (M4A4, AWP): parmaklar köşeden dönüp yan yüze yapışır
  rail:    { curl: [[0.46, 1.12, 0.10], [1.06, 0.70, 0.10], [1.42, 0.14, 0.40], [1.54, 0.07, 0.10]],
    thumb: [[-0.91, -0.36, -0.21], [-0.78, -0.42, -0.47]], at: [-0.042, -0.060, 0.000] },
  // pompa (Nova): avuç alttan tam oturur, dört parmak öbür yanı sarar, başparmak bu yandan üste dolanır; parmaklar üstteki namluya girmez
  pump:    { curl: [[0.62, 0.95, 0.66], [0.78, 1.45, 0.18], [1.02, 1.35, 0.06], [1.46, 0.50, 0.30]],
    thumb: [[-0.93, -0.34, -0.13], [-0.69, -0.66, -0.29]], at: [-0.042, -0.060, 0.000] },
  // tabancada destek eli: diğer elin parmaklarının üstünü sarar
  support: { curl: [[0.84, 1.10, 0.60], [0.86, 1.12, 0.62], [0.90, 1.12, 0.62], [0.96, 1.12, 0.62]],
    thumb: [[-0.34, -0.80, -0.48], [-0.06, -0.98, 0.10]], at: [-0.052, -0.064, 0.000] },
  // bıçak: yumruk, başparmak üstten kapatır
  fist:    { curl: [[1.10, 1.50, 0.90], [1.14, 1.52, 0.95], [1.18, 1.52, 0.95], [1.22, 1.50, 0.95]],
    thumb: [[-0.80, -0.50, -0.32], [-0.52, -0.62, 0.58]], at: [-0.031, -0.082, 0.002] },
  // karambit: işaret parmağı halkadan geçer, öbürleri kabzayı sarar
  claw:    { curl: [[1.42, 0.92, 0.85], [1.14, 1.52, 0.95], [1.18, 1.52, 0.95], [1.22, 1.50, 0.95]],
    thumb: [[-0.80, -0.52, -0.30], [-0.40, -0.66, 0.63]], at: [-0.031, -0.082, 0.002] },
  // karambiti bırakırken ve yakalarken: parmaklar açılır, işaret parmağı halkayla ileri gider
  letgo:   { curl: [[0.95, 0.60, 0.40], [0.52, 0.58, 0.36], [0.50, 0.62, 0.38], [0.52, 0.64, 0.40]],
    thumb: [[-0.55, -0.60, -0.58], [-0.34, -0.88, -0.32]], at: [-0.031, -0.082, 0.002] },
  // karambit parmakta dönerken: işaret parmağı ileri uzanır, öbürleri yumrukta toplanır; bıçak yumruğun önünde döner
  twirl:   { curl: [[0.08, 0.38, 0.30], [1.42, 1.38, 0.80], [1.46, 1.40, 0.82], [1.48, 1.40, 0.85]],
    thumb: [[-0.80, -0.50, -0.32], [-0.56, -0.62, 0.52]], at: [-0.031, -0.082, 0.002] },
  // bomba: avuç içinde silindir
  can:     { curl: [[0.70, 0.98, 0.55], [0.74, 1.00, 0.58], [0.78, 1.00, 0.58], [0.82, 1.00, 0.58]],
    thumb: [[-0.86, -0.34, -0.38], [-0.80, -0.60, 0.05]], at: [-0.054, -0.074, 0.000] },
  // pim halkasını çeken el: işaret parmağı kanca gibi
  hook:    { curl: [[0.55, 1.25, 0.70], [1.05, 1.45, 0.90], [1.12, 1.48, 0.90], [1.18, 1.46, 0.90]],
    thumb: [[-0.70, -0.62, -0.36], [-0.40, -0.85, 0.30]], at: [-0.030, -0.112, -0.030] },
  // tuşa basan el: işaret parmağı uzanmış, diğerleri kapalı
  point:   { curl: [[0.16, 0.26, 0.14], [0.98, 1.38, 0.80], [1.08, 1.42, 0.85], [1.14, 1.40, 0.85]],
    thumb: [[-0.66, -0.58, -0.46], [-0.52, -0.80, 0.22]], at: [-0.026, -0.176, -0.032] },
  // boş el
  open:    { curl: [[0.22, 0.36, 0.22], [0.30, 0.42, 0.26], [0.38, 0.48, 0.30], [0.46, 0.52, 0.32]],
    thumb: [[-0.42, -0.72, -0.55], [-0.22, -0.95, -0.20]], at: [-0.030, -0.080, 0.000] }
};
var HAND_FINGERS = [        // [kökün y'si, z'si, boğum uzunlukları, kök yarıçapı, uç yarıçapı]
  [-0.092, -0.0315, [0.042, 0.026, 0.021], 0.0118, 0.0092],
  [-0.096, -0.0105, [0.046, 0.029, 0.022], 0.0120, 0.0094],
  [-0.091, 0.0105, [0.043, 0.027, 0.021], 0.0116, 0.0091],
  [-0.082, 0.0305, [0.034, 0.021, 0.018], 0.0105, 0.0084]
];

/* karambitin ara duruşları (claw1, claw2...): parmaklar birden değil, açılıp kapanarak yer değiştirir.
   0: claw, CLAW_OPEN: letgo, CLAW_STEPS: twirl */
var CLAW_STEPS = 10, CLAW_OPEN = 4;
function clawPose(i) { return i <= 0 ? 'claw' : i >= CLAW_STEPS ? 'twirl' : 'claw' + i; }
(function () {
  function mix(a, b, k) { return a.map(function (v, j) { return v.map ? mix(v, b[j], k) : v + (b[j] - v) * k; }); }
  for (var i = 1; i < CLAW_STEPS; i++) {
    var out = i > CLAW_OPEN, A = HAND_POSES[out ? 'letgo' : 'claw'], B = HAND_POSES[out ? 'twirl' : 'letgo'], k = out ? (i - CLAW_OPEN) / (CLAW_STEPS - CLAW_OPEN) : i / CLAW_OPEN;
    HAND_POSES[clawPose(i)] = { curl: mix(A.curl, B.curl, k), thumb: mix(A.thumb, B.thumb, k), at: A.at };
  }
})();

function buildHandGeometry(team, pose, left, scale) {
  var L = SOLDIER_LOOK[team], P = HAND_POSES[pose], S = new ShapeBuilder(), GE = 1, SM = 2, i, k;
  S.mirror = left;
  // avuç: bilekten boğumlara genişleyen yassı gövde
  S.tube([
    { c: [0, 0.012, 0], r: [0.022, 0.027] }, { c: [0, -0.012, 0], r: [0.021, 0.030] }, { c: [-0.001, -0.036, 0], r: [0.0195, 0.039] },
    { c: [-0.001, -0.064, 0], r: [0.0180, 0.0435] }, { c: [-0.002, -0.088, 0], r: [0.0160, 0.0430] }, { c: [-0.003, -0.100, 0], r: [0.0105, 0.0370] }, { c: [-0.004, -0.104, 0], r: [0.0030, 0.0260], ao: 0.8 }
  ], SM, L.glove, { seg: 12, e: 2.6, girth: 0.2 });
  S.blob(-0.012, -0.040, -0.024, 0.032, 0.058, 0.034, 0.9, SM, L.glove, 0, { su: 9, sv: 6, rx: 0.35 });      // başparmak yastığı
  S.blob(-0.011, -0.046, 0.026, 0.026, 0.062, 0.030, 0.9, SM, L.glove, 0, { su: 8, sv: 5 });                 // avuç kenarı
  // parmaklar
  for (i = 0; i < 4; i++) {
    var F = HAND_FINGERS[i], a = 0, x = -0.002, y = F[0], z = F[1], r = F[3], dr = (F[3] - F[4]) / 3;
    for (k = 0; k < 3; k++) {
      a += P.curl[i][k];
      var nx = x - Math.sin(a) * F[2][k], ny = y - Math.cos(a) * F[2][k];
      S.capsule([x, y, z], [nx, ny, z], r, r - dr, SM, L.glove, 0, { seg: 8 });
      if (k === 1) S.capsule([x + Math.cos(a) * 0.004, y - Math.sin(a) * 0.004, z], [(x + nx) / 2 + Math.cos(a) * 0.004, (y + ny) / 2 - Math.sin(a) * 0.004, z], r * 0.92, r * 0.86, GE, L.strap, 0, { seg: 6 });   // boğum pedi
      x = nx; y = ny; r -= dr;
    }
    // yumruk koruması: her parmağın kökünde sert çıkıntı
    S.blob(0.0125, F[0] + 0.006, F[1], 0.020, 0.026, 0.0195, 0.7, SM, L.pad, 0, { su: 8, sv: 5 });
  }
  // başparmak
  var T = [-0.010, -0.030, -0.034], len = [0.040, 0.034], tr = 0.0136;
  if (P.root) S.capsule(P.root, T, tr - 0.0012, tr - 0.0008, SM, L.glove, 0, { seg: 8 });      // başparmağın kökü bileğe kaynar
  for (k = 0; k < 2; k++) {
    var d = P.thumb[k], n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    var E = [T[0] + d[0] / n * len[k], T[1] + d[1] / n * len[k], T[2] + d[2] / n * len[k]];
    S.capsule(T, E, tr, tr - 0.0016, SM, L.glove, 0, { seg: 8 });
    T = E; tr -= 0.0018;
  }
  // el sırtı plakası, bilek bandı, manşet
  S.blob(0.017, -0.052, 0.000, 0.014, 0.050, 0.060, 0.5, GE, L.strap, 0, { su: 10, sv: 5 });
  S.tube([{ c: [0, 0.006, 0], r: [0.0245, 0.0320], ao: 0.7 }, { c: [0, 0.004, 0], r: [0.0275, 0.0345] }, { c: [0, -0.012, 0], r: [0.0265, 0.0350] }, { c: [0, -0.014, 0], r: [0.0225, 0.0315], ao: 0.7 }], GE, L.strap, { seg: 12, girth: 0.2 });
  S.box(0.027, -0.004, 0.004, 0.006, 0.014, 0.026, GE, L.bright, 0, { b: 0.002 });
  S.blob(0, 0.006, 0, 0.054, 0.060, 0.061, 1, GE, L.strap, 0, { su: 12, sv: 7 });      // bilek: el bükülünce açıklık kalmasın
  var g = S.build(false);
  if (scale && scale !== 1) g.scale(scale, scale, scale);
  return g;
}
var HAND_GEO = {};
function handGeometry(team, pose, left) {
  var key = team + pose + (left ? 'L' : 'R');
  return HAND_GEO[key] || (HAND_GEO[key] = buildHandGeometry(team, pose, left));
}

/* tutuş: { at: tutulan yerin silah üzerindeki noktası, f: parmakların uzandığı yön,
   p: avuç içinin baktığı yön, pose: elin şekli }  ->  bileğin yeri ve dönüşü.
   k: silahın askerdeki ölçeği; el gerçek boyda kaldığı için gerekli.
   Sol elde elbow da yazılabilir: senin ekranında dirseğin yeri (game/weapons/arms.js) */
var _hgX = new THREE.Vector3(), _hgY = new THREE.Vector3(), _hgZ = new THREE.Vector3(), _hgM = new THREE.Matrix4();
function solveGrip(h, left, k) {
  if (!h) return null;
  _hgY.set(-h.f[0], -h.f[1], -h.f[2]).normalize();
  _hgX.set(h.p[0], h.p[1], h.p[2]).multiplyScalar(left ? 1 : -1);
  _hgX.addScaledVector(_hgY, -_hgX.dot(_hgY)).normalize();
  _hgZ.crossVectors(_hgX, _hgY);
  _hgM.makeBasis(_hgX, _hgY, _hgZ);
  var q = new THREE.Quaternion().setFromRotationMatrix(_hgM), a = HAND_POSES[h.pose].at;
  var off = new THREE.Vector3(left ? -a[0] : a[0], a[1], a[2]).applyQuaternion(q);
  // asker ölçeğinde (metre) bilek noktası
  return { pos: new THREE.Vector3(h.at[0] * k, h.at[1] * k, h.at[2] * k).sub(off), quat: q, pose: h.pose };
}
