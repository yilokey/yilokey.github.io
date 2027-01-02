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

/* eldivenin boğumlu parçası (parmak, başparmak, avuç). Sırtı dokuma kumaş, içi ve ucu koyu deridir; ikisi arasında dikiş çizgisi kalır.
   R: kesitler { c: orta, d: uzandığı yön, b: sırtın baktığı yön, r: [yan, sırt, iç], ao, tip: bu kesitten sonrası bütünüyle deri } */
function gloveTube(S, R, side, cloth, hide, e) {
  var n = R.length, len = 0, L = [], tip = n, i, j;
  for (i = 0; i < n; i++) {
    if (i) len += Math.sqrt(Math.pow(R[i].c[0] - R[i - 1].c[0], 2) + Math.pow(R[i].c[1] - R[i - 1].c[1], 2) + Math.pow(R[i].c[2] - R[i - 1].c[2], 2)) + 0.002;
    L.push(len);
    if (R[i].tip && tip === n) tip = i;
  }
  // from..to: çevredeki açı (0 sırt, PI iç); i0..i1: kesitler
  function strip(from, to, seg, i0, i1, mat, hex) {
    if (i1 <= i0) return;
    var color = shapeColor(hex), base = S.pos.length / 3, w = seg + 1, ex = 2 / (e || 2.4);
    for (i = i0; i <= i1; i++) for (j = 0; j <= seg; j++) {
      var q = R[i], a = from + (to - from) * j / seg, C = shapePow(Math.cos(a), ex), D = shapePow(Math.sin(a), ex), rb = C > 0 ? q.r[1] : q.r[2], rs = q.r[0];
      var nb = shapePow(Math.cos(a), 2 - ex) / rb, ns = shapePow(Math.sin(a), 2 - ex) / rs, l = Math.sqrt(nb * nb + ns * ns) || 1, s = side, ao = (q.ao || 1) * (j === 0 || j === seg ? 0.72 : 1) * (1 - 0.16 * Math.abs(Math.sin(a)));
      S.vert(q.c[0] + q.b[0] * rb * C + s[0] * rs * D, q.c[1] + q.b[1] * rb * C + s[1] * rs * D, q.c[2] + q.b[2] * rb * C + s[2] * rs * D,
        (q.b[0] * nb + s[0] * ns) / l, (q.b[1] * nb + s[1] * ns) / l, (q.b[2] * nb + s[2] * ns) / l, a * rs * 30, L[i] * 30, color, ao, 0);
    }
    for (i = 0; i < i1 - i0; i++) for (j = 0; j < seg; j++) {
      var v = base + i * w + j;
      S.tri(mat, v, v + 1, v + w); S.tri(mat, v + 1, v + w + 1, v + w);
    }
  }
  var k = 1.28;      // sırt kumaşının genişliği (radyan, ortadan iki yana)
  strip(-k, k, S.far ? 4 : 6, 0, Math.min(tip, n - 1), 1, cloth);
  strip(k, Math.PI * 2 - k, S.far ? 5 : 8, 0, Math.min(tip, n - 1), 2, hide);
  strip(0, Math.PI * 2, S.far ? 8 : 14, tip, n - 1, 2, hide);
}
function shadeHex(hex, k) { return (Math.min(255, (hex >> 16) * k) | 0) << 16 | (Math.min(255, (hex >> 8 & 255) * k) | 0) << 8 | (Math.min(255, (hex & 255) * k) | 0); }
/* parmak: P eklem noktaları, side bükülme ekseni, r0 - r1 kök ve uç yarıçapı.
   Eklemde kesit kendi çevresinde döner: dışı yuvarlak boğum, içi kıvrım olur */
function gloveFinger(S, P, side, r0, r1, cloth, hide) {
  var n = P.length - 1, D = [], R = [], k, i, tot = 0, at = 0, B = [];
  for (k = 0; k < n; k++) { var d = [P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1], P[k + 1][2] - P[k][2]], l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); D.push([d[0] / l, d[1] / l, d[2] / l, l]); tot += l; }
  function ring(k, t, dir, f, fp, ao, tip) {
    var q = D[k], r = r0 + (r1 - r0) * Math.min(1, (at + t) / tot), b = [side[1] * dir[2] - side[2] * dir[1], side[2] * dir[0] - side[0] * dir[2], side[0] * dir[1] - side[1] * dir[0]], m = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]);
    R.push({ c: [P[k][0] + q[0] * t, P[k][1] + q[1] * t, P[k][2] + q[2] * t], b: [b[0] / m, b[1] / m, b[2] / m], r: [r * f, r * f, r * fp], ao: ao, tip: tip });
  }
  for (k = 0; k < n; k++) {
    var q = D[k], l = q[3];
    if (S.far) {                       // askerin eli: az kesit
      if (k) ring(k, 0, D[k - 1], 1.05, 1.0, 0.82);
      ring(k, 0, q, 1.05, 1.0, 0.82);
      if (k < n - 1) ring(k, l * 0.6, q, 0.95, 1.0, 1);
      else { ring(k, l * 0.36, q, 1.0, 1.05, 0.8, true); ring(k, l * 0.84, q, 0.96, 1.04, 1, true); ring(k, l + r1 * 0.60, q, 0.66, 0.74, 0.95, true); ring(k, l + r1 * 0.97, q, 0.02, 0.02, 0.9, true); }
      at += l;
      continue;
    }
    if (k) for (i = 0; i < 3; i++) { var u = i / 2, p = D[k - 1]; ring(k, 0, [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u], 1.05, 1.0, 0.82); }
    else ring(k, 0, q, 1.03, 1.0, 0.8);
    if (k < n - 1) { ring(k, l * 0.30, q, 0.97, 1.02, 1); ring(k, l * 0.62, q, 0.93, 0.99, 1); ring(k, l * 0.88, q, 1.0, 0.97, 0.94); }
    else {
      ring(k, l * 0.34, q, 0.98, 1.02, 0.95); ring(k, l * 0.36, q, 1.0, 1.05, 0.7, true); ring(k, l * 0.42, q, 1.02, 1.08, 1, true); ring(k, l * 0.80, q, 0.98, 1.06, 1, true); ring(k, l + r1 * 0.30, q, 0.86, 0.94, 1, true);
      ring(k, l + r1 * 0.66, q, 0.62, 0.70, 0.95, true); ring(k, l + r1 * 0.90, q, 0.30, 0.34, 0.9, true); ring(k, l + r1 * 0.97, q, 0.02, 0.02, 0.9, true);
    }
    at += l;
  }
  gloveTube(S, R, side, cloth, hide, 2.3);
}
// far: askerdeki sade hâli (uzaktan görünür, üçgeni yarıdan azdır)
function buildHandGeometry(team, pose, left, far) {
  var L = SOLDIER_LOOK[team], P = HAND_POSES[pose], S = new ShapeBuilder(), GE = 1, SM = 2, i, k;
  var cloth = L.glove, hide = shadeHex(L.glove, 0.58);
  S.mirror = left;
  S.far = far;
  function N(v) { return far ? Math.max(3, Math.round(v * 0.6)) : v; }
  // avuç: bilekten boğumlara genişleyen yassı gövde
  gloveTube(S, [[0.014, 0, 0.0005, 0.0005], [0.012, 0, 0.027, 0.022], [-0.012, 0, 0.030, 0.021], [-0.036, -0.001, 0.039, 0.0195], [-0.064, -0.001, 0.0435, 0.0185], [-0.084, -0.0015, 0.0435, 0.0172], [-0.096, -0.003, 0.0405, 0.0135], [-0.103, -0.004, 0.0330, 0.0070], [-0.106, -0.004, 0.0200, 0.0005]].map(function (q) {
    return { c: [q[1], q[0], 0], b: [1, 0, 0], r: [q[2], q[3], q[3]], ao: q[0] < -0.09 ? 0.85 : 1 };
  }), [0, 0, 1], cloth, hide, 2.6);
  S.blob(-0.012, -0.040, -0.024, 0.032, 0.058, 0.034, 0.9, SM, hide, 0, { su: N(12), sv: N(8), rx: 0.35 });      // başparmak yastığı
  S.blob(-0.011, -0.046, 0.026, 0.026, 0.062, 0.030, 0.9, SM, hide, 0, { su: N(10), sv: N(7) });                 // avuç kenarı
  // parmaklar
  for (i = 0; i < 4; i++) {
    var F = HAND_FINGERS[i], a = 0, pts = [[-0.002, F[0], F[1]]];
    for (k = 0; k < 3; k++) {
      var p = pts[k];
      a += P.curl[i][k];
      pts.push([p[0] - Math.sin(a) * F[2][k], p[1] - Math.cos(a) * F[2][k], p[2]]);
      // sırttaki ince koruma: ilk iki boğumda
      if (k < 2) S.blob((p[0] + pts[k + 1][0]) / 2 + Math.cos(a) * F[3] * 0.84, (p[1] + pts[k + 1][1]) / 2 - Math.sin(a) * F[3] * 0.84, p[2], 0.0070, F[2][k] * 0.66, F[3] * 1.42, 0.5, SM, L.pad, 0, { su: N(10), sv: N(5), rz: -a });
    }
    gloveFinger(S, pts, [0, 0, 1], F[3], F[4], cloth, hide);
  }
  // yumruk koruması: dört boğumu örten tek parça, her boğumda hafif kabarık
  S.blob(0.0135, -0.087, 0.0005, 0.0130, 0.024, 0.080, 0.45, SM, L.pad, 0, { su: N(12), sv: N(5) });
  for (i = 0; i < 4; i++) S.blob(0.0165, HAND_FINGERS[i][0] + 0.006, HAND_FINGERS[i][1], 0.0135, 0.021, 0.0180, 0.62, SM, L.pad, 0, { su: N(10), sv: N(6), ao: 1.25 });
  // başparmak: bükülme ekseni iki boğumun yönünden çıkar
  var T = [[-0.010, -0.030, -0.034]], tl = [0.040, 0.034], tr = 0.0136, dir = [];
  if (P.root) S.capsule(P.root, T[0], tr - 0.0012, tr - 0.0008, SM, hide, 0, { seg: 10 });      // başparmağın kökü bileğe kaynar
  for (k = 0; k < 2; k++) {
    var d = P.thumb[k], n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]), q = T[k];
    dir.push([d[0] / n, d[1] / n, d[2] / n]);
    T.push([q[0] + dir[k][0] * tl[k], q[1] + dir[k][1] * tl[k], q[2] + dir[k][2] * tl[k]]);
  }
  var x = [dir[1][1] * dir[0][2] - dir[1][2] * dir[0][1], dir[1][2] * dir[0][0] - dir[1][0] * dir[0][2], dir[1][0] * dir[0][1] - dir[1][1] * dir[0][0]], xl = Math.sqrt(x[0] * x[0] + x[1] * x[1] + x[2] * x[2]);
  S.blob(T[0][0], T[0][1], T[0][2], tr * 2, tr * 2, tr * 2, 1, SM, hide, 0, { su: N(12), sv: N(8) });      // kökü avuca yuvarlak bağlanır
  gloveFinger(S, T, [x[0] / xl, x[1] / xl, x[2] / xl], tr, tr - 0.0034, cloth, hide);
  // el sırtı plakası, bilek bandı, manşet
  S.blob(0.0165, -0.050, 0.000, 0.012, 0.046, 0.056, 0.42, SM, L.pad, 0, { su: N(12), sv: N(5) });
  S.tube([{ c: [0, 0.006, 0], r: [0.0245, 0.0320], ao: 0.7 }, { c: [0, 0.004, 0], r: [0.0275, 0.0345] }, { c: [0, -0.012, 0], r: [0.0265, 0.0350] }, { c: [0, -0.014, 0], r: [0.0225, 0.0315], ao: 0.7 }], GE, L.strap, { seg: N(16), girth: 0.2, uv: 12 });
  S.box(0.027, -0.004, 0.004, 0.006, 0.014, 0.026, GE, L.bright, 0, { b: 0.002 });
  // bilek: kıvrımlı örgü manşet. Küre biçimindedir, el ne yana bükülürse bükülsün kolla arası açılmaz
  for (var W = [], w = 0, wn = far ? 8 : 14; w <= wn; w++) {
    var f = -Math.PI / 2 + w / wn * Math.PI, rr = Math.max(0.02, Math.cos(f)) * (w % 2 ? 1 : 0.95);
    W.push({ c: [0, 0.006 + Math.sin(f) * 0.030, 0], r: [0.0275 * rr, 0.0310 * rr], ao: w % 2 ? 1 : 0.55 });
  }
  S.tube(W, GE, L.glove, { seg: N(18), girth: 0.2, uv: 16 });
  return S.build(false);
}
var HAND_GEO = {};
function handGeometry(team, pose, left, far) {
  var key = team + pose + (left ? 'L' : 'R') + (far ? '-' : '');
  return HAND_GEO[key] || (HAND_GEO[key] = buildHandGeometry(team, pose, left, far));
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
