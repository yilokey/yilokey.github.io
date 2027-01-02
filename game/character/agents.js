/* BASIC-STRIKE · Karakter: ajanlar
   Envanterden seçilen 8 ajanın çizimi: 4 mavi, 4 kırmızı. Klasik askerle (body.js) aynı iskeleti,
   aynı şekil üreticiyi ve aynı malzemeleri kullanır; isabet kutuları da aynıdır, ajan yalnız görünüştür.
   Asker -Z yönüne bakar, sağı +X'tir. Model ilk gerektiğinde kurulur. Seçim: agent-looks.js */
'use strict';

var AGENTS = (function () {
var CL = 0, GE = 1, SM = 2, GL = 3;       // kumaş, dokuma teçhizat, düz (deri, plastik, metal), cam

// ------------------------------------------------------------------ ortak parçalar
function scaledRings(list, k) {
  return yRings(list.map(function (q) { var c = q.slice(); c[1] *= k; c[2] *= k; c[3] *= k; return c; }));
}
function aTorso(S, hex, mat, k) {
  var hs = [BN.hips, BN.spine, 0.5], sc = [BN.spine, BN.chest, 0.5];
  S.tube(scaledRings([
    [0.835, 0.03, 0.04, 0.04, BN.hips, 0.6], [0.865, 0.115, 0.095, 0.085, BN.hips, 0.7], [0.92, 0.168, 0.122, 0.108, BN.hips, 0.9],
    [0.98, 0.170, 0.122, 0.114, BN.hips], [1.04, 0.160, 0.112, 0.110, hs, 0.85]], 1), mat.legs || 0, mat.legHex || hex, { seg: 18, girth: 0.9 });
  S.tube(scaledRings([
    [1.01, 0.166, 0.118, 0.118, hs, 0.7], [1.08, 0.158, 0.110, 0.116, BN.spine, 0.85], [1.16, 0.158, 0.112, 0.120, sc], [1.26, 0.172, 0.122, 0.128, BN.chest],
    [1.35, 0.186, 0.128, 0.126, BN.chest], [1.42, 0.182, 0.118, 0.110, BN.chest], [1.465, 0.145, 0.098, 0.088, BN.chest], [1.50, 0.092, 0.076, 0.070, BN.chest, 0.85], [1.52, 0.070, 0.068, 0.062, [BN.chest, BN.neck, 0.5], 0.7]
  ], k), mat.top || 0, hex, { seg: 18, girth: 0.9 });
}
// gövdenin y yüksekliğindeki yüzeyi. a: 0 sağ, -90° ön, 90° arka
var BODY_PROFILE = [[0.98, 0.176, 0.128, 0.120], [1.08, 0.160, 0.112, 0.118], [1.16, 0.160, 0.114, 0.122], [1.26, 0.174, 0.124, 0.130], [1.35, 0.188, 0.130, 0.128], [1.42, 0.182, 0.120, 0.112], [1.465, 0.145, 0.100, 0.090], [1.51, 0.100, 0.050, 0.050]];
function bodyPoint(a, y, grow, k) {
  var P = BODY_PROFILE, i = 0;
  while (i < P.length - 2 && y > P[i + 1][0]) i++;
  var u = Math.max(0, Math.min(1, (y - P[i][0]) / (P[i + 1][0] - P[i][0]))), s = Math.sin(a);
  function at(n) { return (P[i][n] + (P[i + 1][n] - P[i][n]) * u) * (k || 1) + grow; }
  return [Math.cos(a) * at(1), y, s * (s > 0 ? at(2) : at(3))];
}
function v3sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function v3norm(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function v3cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function v3mad(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
/* şerit: bir yol boyunca uzanan kayış, hortum, sargı. w: en, t: kalınlık (yarım),
   ref: yüzeyin dışa baktığı yönü veren fonksiyon, o.closed: halka */
function strand(S, pts, w, t, mat, hex, bone, ref, o) {
  o = o || {};
  var n = pts.length, seg = o.seg || 8, c = shapeColor(hex), base = S.pos.length / 3, len = 0, m = o.closed ? n + 1 : n, i, j, frames = [];
  for (i = 0; i < m; i++) {
    var p = pts[i % n], a = o.closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], b = o.closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    var T = v3norm(v3sub(b, a)), N0 = ref(p), d = N0[0] * T[0] + N0[1] * T[1] + N0[2] * T[2], N = v3norm(v3mad(N0, T, -d)), B = v3cross(T, N);
    if (i) len += Math.sqrt(Math.pow(p[0] - pts[(i - 1) % n][0], 2) + Math.pow(p[1] - pts[(i - 1) % n][1], 2) + Math.pow(p[2] - pts[(i - 1) % n][2], 2));
    var end = !o.closed && (i === 0 || i === m - 1) ? 0.55 : 1, wi = typeof w === 'function' ? w(i / (m - 1)) : w;
    frames.push({ p: p, T: T, N: N, B: B });
    for (j = 0; j <= seg; j++) {
      var g = j / seg * Math.PI * 2, cg = Math.cos(g), sg = Math.sin(g), nn = v3norm([B[0] * cg / wi + N[0] * sg / t, B[1] * cg / wi + N[1] * sg / t, B[2] * cg / wi + N[2] * sg / t]);
      var q = v3mad(v3mad(p, B, cg * wi * end), N, sg * t * end);
      S.vert(q[0], q[1], q[2], nn[0], nn[1], nn[2], j / seg * 0.2, len * 2, c, o.ao || 1, Array.isArray(bone) && bone.length === n ? bone[i % n] : bone);
    }
  }
  for (i = 0; i < m - 1; i++) for (j = 0; j < seg; j++) {
    var v0 = base + i * (seg + 1) + j, v2 = v0 + seg + 1;
    S.tri(mat, v0, v2, v0 + 1); S.tri(mat, v0 + 1, v2, v2 + 1);
  }
  return frames;
}
function fromAxis(p) { return [p[0], 0, p[2]]; }          // gövde eksenine göre dışarı
function curve(ctrl, n) {                                  // verilen noktalardan geçen yumuşak yol
  var c = new THREE.CatmullRomCurve3(ctrl.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  return c.getPoints(n || 14).map(function (v) { return [v.x, v.y, v.z]; });
}
function hose(S, ctrl, r, mat, hex, bone, o) { return strand(S, curve(ctrl, (o && o.n) || 16), r, r, mat, hex, bone, function () { return [0.13, 0.31, 0.94]; }, o); }
function headToChest(n) {                                  // başta başlayıp göğse bağlanan hortumun kemikleri
  var out = [];
  for (var i = 0; i < n; i++) out.push([BN.head, BN.chest, Math.max(0, Math.min(1, i / (n - 1) * 1.8 - 0.3))]);
  return out;
}
// iki ucu kapalı silindir (tüp, filtre, teneke)
function cyl(S, p0, p1, r, mat, hex, bone, seg) {
  var ax = v3sub(p1, p0), L = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2]); ax = v3norm(ax);
  var u = v3norm(v3cross(Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], ax)), v = v3cross(ax, u), rings = [];
  [[-0.08 * r, 0.02], [0, 0.88], [0.10 * r, 1], [L - 0.10 * r, 1], [L, 0.88], [L + 0.08 * r, 0.02]].forEach(function (q) { rings.push({ c: v3mad(p0, ax, q[0]), r: [r * q[1], r * q[1]] }); });
  S.tube(rings, mat, hex, { seg: seg || 14, u: u, v: v, w: bone, girth: 0.3 });
}
// kask, bere, şapka tepesi. rim(arka, yan): kenarın açısı
function dome(S, o) {
  var rows = 8, cols = 26, base = S.pos.length / 3, c = shapeColor(o.hex), i, j, zc = o.z === undefined ? -0.004 : o.z;
  for (i = -1; i <= rows; i++) for (j = 0; j <= cols; j++) {
    var a = j / cols * Math.PI * 2, back = Math.sin(a), side = Math.abs(Math.cos(a)), rim = o.rim(back, side);
    var al = rim + (Math.PI / 2 - rim) * (Math.max(0, i) / rows), k = i < 0 ? 0.93 : 1, ca = Math.pow(Math.max(0, Math.cos(al)), 0.86);
    var rz = back > 0 ? o.rb : o.rf, px = o.rx * k * ca * Math.cos(a), pz = rz * k * ca * back, py = o.ry * Math.sin(al);
    var n = v3norm([px / (o.rx * o.rx), py / (o.ry * o.ry), pz / (rz * rz)]);
    S.vert(px, o.y + py, pz + zc, n[0], n[1], n[2], j / cols * 1.4, i / rows * 0.4, c, i < 0 ? 0.35 : i === 0 ? 0.8 : 1, BN.head);
  }
  for (i = 0; i <= rows; i++) for (j = 0; j < cols; j++) {
    var v0 = base + i * (cols + 1) + j, v2 = v0 + cols + 1;
    S.tri(o.mat, v0, v2, v0 + 1); S.tri(o.mat, v0 + 1, v2, v2 + 1);
  }
}
function helmetRim(back, side) { return 0.10 + side * side * 0.14 - Math.max(0, back) * 0.42 * (1 - side * 0.6); }

function aNeck(S, hex, mat) {
  S.tube(yRings([[1.465, 0.078, 0.078, 0.072, BN.chest, 0.6, 0, 0.01], [1.51, 0.066, 0.068, 0.062, BN.neck, 0.7, 0, 0.012], [1.56, 0.060, 0.064, 0.058, [BN.neck, BN.head, 0.5], 0.75, 0, 0.008], [1.61, 0.062, 0.070, 0.060, BN.head, 0.8, 0, 0]]), mat, hex, { seg: 12, girth: 0.4 });
}
function aHead(S, hex, mat, k) {
  k = k || 1;
  S.tube(scaledRings([
    [1.553, 0.012, 0.020, 0.030, BN.head, 0.8, 0, -0.045], [1.560, 0.038, 0.040, 0.044, BN.head, 0.85, 0, -0.040], [1.585, 0.056, 0.062, 0.058, BN.head, 0.95, 0, -0.030], [1.615, 0.066, 0.080, 0.070, BN.head, 1, 0, -0.022],
    [1.650, 0.072, 0.092, 0.080, BN.head, 1, 0, -0.016], [1.690, 0.076, 0.098, 0.082, BN.head, 1, 0, -0.012], [1.730, 0.076, 0.098, 0.080, BN.head, 1, 0, -0.010], [1.770, 0.062, 0.080, 0.066, BN.head, 1, 0, -0.008], [1.795, 0.030, 0.040, 0.032, BN.head, 1, 0, -0.006], [1.802, 0.004, 0.005, 0.004, BN.head, 1, 0, -0.006]
  ], k), mat, hex, { seg: 18, girth: 0.5 });
}
function aFace(S, skin, covered) {        // burun, kulaklar, ağız
  if (!covered) S.blob(0, 1.640, -0.103, 0.030, 0.052, 0.038, 0.9, SM, skin, BN.head, { su: 8, sv: 6, rx: -0.25 });
  S.blob(0, 1.606, -0.090, 0.042, 0.009, 0.014, 0.9, SM, 0x8d5a48, BN.head, { su: 8, sv: 4 });
  for (var s = -1; s <= 1; s += 2) S.blob(s * 0.079, 1.668, 0.002, 0.018, 0.052, 0.034, 0.9, SM, skin, BN.head, { su: 8, sv: 6, ry: s * 0.3 });
}
function aGoggles(S, frame, lens, strap, k, dz) {
  k = k || 1; dz = dz || 0;
  S.tube([
    { c: [0, 1.692, -0.072 + dz], r: [0.086 * k, 0.036 * k], w: BN.head, ao: 0.7 }, { c: [0, 1.692, -0.098 + dz], r: [0.082 * k, 0.038 * k], w: BN.head }, { c: [0, 1.691, -0.116 + dz], r: [0.070 * k, 0.033 * k], w: BN.head }, { c: [0, 1.691, -0.118 + dz], r: [0.058 * k, 0.024 * k], w: BN.head, ao: 0.6 }
  ], SM, frame, { seg: 18, e: 3, u: [1, 0, 0], v: [0, 1, 0], girth: 0.4 });
  S.blob(0, 1.691, -0.108 + dz, 0.132 * k, 0.056 * k, 0.034, 0.55, GL, lens, BN.head, { su: 14, sv: 6 });
  if (strap) S.tube(yRings([[1.680, 0.084, 0.101, 0.070, BN.head, 1, 0, -0.006], [1.706, 0.085, 0.102, 0.070, BN.head, 1, 0, -0.006]]), GE, strap, { seg: 14, girth: 0.5 });
}
function aWrap(S, hex, mat, k) { // yüzü ve boynu saran atkı
  S.tube(scaledRings([
    [1.500, 0.095, 0.095, 0.090, BN.chest, 0.7, 0, 0], [1.520, 0.106, 0.104, 0.104, [BN.chest, BN.neck, 0.5], 0.95, 0, -0.004], [1.548, 0.094, 0.096, 0.100, BN.neck, 0.8, 0, -0.010], [1.566, 0.088, 0.092, 0.100, [BN.neck, BN.head, 0.6], 1, 0, -0.014],
    [1.592, 0.080, 0.088, 0.092, BN.head, 0.85, 0, -0.016], [1.620, 0.079, 0.092, 0.092, BN.head, 1, 0, -0.016], [1.645, 0.080, 0.096, 0.096, BN.head, 1, 0, -0.014], [1.654, 0.072, 0.090, 0.082, BN.head, 0.5, 0, -0.014]
  ], k || 1), mat, hex, { seg: 16, girth: 0.5, uv: 3 });
}
function aHood(S, hex, mat) {
  var z = [[0.03, 0.088, 0.105, 0.120, 0.22], [-0.080, 0.092, 0.110, 0.122, 0.35], [-0.098, 0.104, 0.124, 0.136, 0.8], [-0.092, 0.116, 0.138, 0.146, 1], [-0.050, 0.123, 0.146, 0.156, 1], [0.020, 0.127, 0.148, 0.166, 1], [0.085, 0.114, 0.130, 0.160, 1], [0.130, 0.080, 0.092, 0.135, 0.95], [0.150, 0.030, 0.040, 0.070, 0.9], [0.154, 0.001, 0.001, 0.001, 0.9]];
  S.tube(z.map(function (q, i) { return { c: [0, 1.672 - (i > 5 ? (i - 5) * 0.012 : 0), q[0]], r: [q[1], q[2], q[3]], w: BN.head, ao: q[4] }; }), mat, hex, { seg: 22, u: [1, 0, 0], v: [0, 1, 0], girth: 0.8 });
}

function aVest(S, hex, dark, k) {
  var sc = [BN.spine, BN.chest, 0.5];
  S.tube(scaledRings([
    [1.075, 0.170, 0.128, 0.132, BN.spine, 0.6], [1.085, 0.186, 0.142, 0.146, BN.spine, 0.85], [1.16, 0.188, 0.144, 0.150, sc], [1.24, 0.196, 0.150, 0.154, BN.chest],
    [1.30, 0.200, 0.150, 0.150, BN.chest], [1.315, 0.186, 0.138, 0.138, BN.chest, 0.6]], k), GE, dark, { seg: 18, e: 2.5, girth: 1.1 });
  S.box(0, 1.285, -0.142 * k, 0.275 * k, 0.315, 0.058, GE, hex, BN.chest, { b: 0.022, taper: 0.88 });
  S.box(0, 1.285, 0.146 * k, 0.290 * k, 0.330, 0.060, GE, hex, BN.chest, { b: 0.022, taper: 0.90 });
  aStraps(S, hex, k);
}
function aStraps(S, hex, k) {
  for (var s = -1; s <= 1; s += 2) strand(S, curve([[s * 0.088, 1.400, -0.158 * k], [s * 0.098, 1.470, -0.104 * k], [s * 0.106, 1.512, -0.030], [s * 0.106, 1.513, 0.040], [s * 0.098, 1.470, 0.114 * k], [s * 0.088, 1.400, 0.160 * k]], 12), 0.030, 0.012, GE, hex, BN.chest, function (p) { return [0, p[1] - 1.36, p[2]]; });
}
function aMags(S, pouch, mag, strap, k) {
  for (var m = -1; m <= 1; m++) {
    S.box(m * 0.084, 1.175, -0.186 * k, 0.074, 0.120, 0.042, GE, pouch, [BN.spine, BN.chest, 0.5], { b: 0.010 });
    S.box(m * 0.084, 1.245, -0.186 * k, 0.052, 0.045, 0.026, SM, mag, [BN.spine, BN.chest, 0.6], { b: 0.006 });
    S.box(m * 0.084, 1.212, -0.186 * k - 0.023, 0.030, 0.052, 0.006, GE, strap, [BN.spine, BN.chest, 0.5], { b: 0.002 });
  }
}
function aBelt(S, hex, buckle, k) {
  var hs = [BN.hips, BN.spine, 0.5];
  S.tube(scaledRings([[0.980, 0.176, 0.128, 0.120, BN.hips, 0.6], [0.985, 0.185, 0.137, 0.131, BN.hips], [1.030, 0.183, 0.135, 0.131, hs], [1.035, 0.172, 0.124, 0.120, hs, 0.6]], k || 1), GE, hex, { seg: 18, girth: 1 });
  S.box(0, 1.007, -0.134 * (k || 1), 0.060, 0.046, 0.014, SM, buckle, BN.hips, { b: 0.005 });
}
function aHolster(S, hex, strap, k) {
  S.box(0.196, 0.800, -0.005, 0.034, 0.175, 0.085, SM, hex, BN.thighR, { b: 0.012, rx: 0.06 });
  S.box(0.200, 0.900, 0.018, 0.026, 0.060, 0.045, SM, 0x17181a, BN.thighR, { b: 0.008, rx: 0.25 });
  S.tube(scaledRings([[0.752, 0.096, 0.103, 0.101, BN.thighR, 1, 0.10], [0.778, 0.097, 0.104, 0.102, BN.thighR, 1, 0.10]], k || 1), GE, strap, { seg: 12, girth: 0.6 });
}
/* bacak ve bot. o: hex, mat, k (bolluk), cargo, knee (renk), boot, shaft (konç yüksekliği), lace */
function aLegs(S, o) {
  var m = o.mat || CL, k = o.k || 1, i;
  for (var s = -1; s <= 1; s += 2) {
    var TH = s < 0 ? BN.thighL : BN.thighR, SH = TH + 1, FT = TH + 2, X = s * 0.10, sh = o.shaft || 0.235;
    S.tube(scaledRings([
      [0.985, 0.030, 0.035, 0.035, [BN.hips, TH, 0.5], 0.8, X], [0.965, 0.072, 0.082, 0.076, [BN.hips, TH, 0.6], 0.85, X], [0.91, 0.091, 0.103, 0.092, [BN.hips, TH, 0.8], 0.9, X],
      [0.82, 0.090, 0.099, 0.095, TH, 1, X], [0.72, 0.082, 0.089, 0.089, TH, 1, X], [0.62, 0.073, 0.079, 0.081, TH, 1, X], [0.555, 0.067, 0.071, 0.077, [TH, SH, 0.2], 0.92, X],
      [0.505, 0.066, 0.068, 0.075, [TH, SH, 0.5], 0.85, X], [0.455, 0.064, 0.072, 0.069, [TH, SH, 0.85], 0.92, X], [0.375, 0.064, 0.080, 0.062, SH, 1, X, 0.004], [0.295, 0.060, 0.073, 0.058, SH, 1, X, 0.004],
      [0.215, 0.060, 0.066, 0.060, SH, 0.95, X], [0.175, 0.066, 0.071, 0.066, SH, 0.9, X], [0.155, 0.056, 0.060, 0.056, SH, 0.5, X]].filter(function (r) { return sh < 0.25 || r[0] > sh - 0.04; }), k), m, o.hex, { seg: 14, girth: 0.55 });
    if (o.cargo) {
      S.box(X + s * 0.092 * k, 0.715, 0.008, 0.030, 0.150, 0.115, m, o.hex, TH, { b: 0.012, ao: 0.93 });
      S.box(X + s * 0.097 * k, 0.782, 0.008, 0.032, 0.034, 0.122, m, o.hex, TH, { b: 0.008, ao: 0.8 });
    }
    if (o.knee) {
      S.blob(X, 0.500, -0.066, 0.112, 0.155, 0.058, 0.55, SM, o.knee, SH, { su: 12, sv: 6 });
      S.tube(yRings([[0.440, 0.068 * k, 0.078 * k, 0.071, SH, 1, X], [0.458, 0.068 * k, 0.077 * k, 0.072, SH, 1, X]]), GE, o.strap || 0x23272d, { seg: 12, girth: 0.5 });
    }
    // konç
    if (sh > 0.25) S.tube(yRings([[sh, 0.060, 0.072, 0.058, SH, 0.5, X, 0.004], [sh - 0.006, 0.074, 0.089, 0.073, SH, 0.9, X, 0.004], [sh - 0.05, 0.073, 0.088, 0.072, SH, 1, X, 0.004], [0.24, 0.066, 0.074, 0.066, SH, 1, X], [0.15, 0.056, 0.062, 0.058, [SH, FT, 0.3], 1, X], [0.095, 0.052, 0.062, 0.062, [SH, FT, 0.8], 1, X], [0.05, 0.050, 0.064, 0.072, FT, 0.9, X]]), SM, o.boot, { seg: 14, girth: 0.4 });
    else S.tube(yRings([[0.235, 0.040, 0.044, 0.040, SH, 0.5, X], [0.225, 0.051, 0.057, 0.050, SH, 0.8, X], [0.15, 0.050, 0.056, 0.052, [SH, FT, 0.3], 1, X], [0.095, 0.050, 0.060, 0.060, [SH, FT, 0.8], 1, X], [0.05, 0.048, 0.062, 0.070, FT, 0.9, X]]), SM, o.boot, { seg: 12, girth: 0.4 });
    S.tube([
      { c: [X, 0.050, 0.074], r: [0.0005, 0.0005, 0.0005] }, { c: [X, 0.050, 0.072], r: [0.020, 0.022, 0.030] }, { c: [X, 0.052, 0.062], r: [0.038, 0.036, 0.040] }, { c: [X, 0.056, 0.020], r: [0.045, 0.044, 0.045] }, { c: [X, 0.056, -0.050], r: [0.047, 0.042, 0.045] },
      { c: [X, 0.050, -0.110], r: [0.050, 0.030, 0.040] }, { c: [X, 0.046, -0.160], r: [0.046, 0.024, 0.036] }, { c: [X, 0.042, -0.188], r: [0.030, 0.015, 0.028] }, { c: [X, 0.040, -0.196], r: [0.008, 0.005, 0.010] }, { c: [X, 0.039, -0.1975], r: [0.0005, 0.0005, 0.0005] }
    ], SM, o.toe || o.boot, { seg: 12, u: [1, 0, 0], v: [0, 1, 0], w: FT, e: 2.4, girth: 0.3 });
    S.tube([
      { c: [X, 0.013, 0.080], r: [0.0005, 0.0005] }, { c: [X, 0.013, 0.078], r: [0.028, 0.012] }, { c: [X, 0.013, 0.066], r: [0.043, 0.013] }, { c: [X, 0.013, -0.020], r: [0.046, 0.013] }, { c: [X, 0.013, -0.100], r: [0.055, 0.013] },
      { c: [X, 0.013, -0.165], r: [0.050, 0.013] }, { c: [X, 0.015, -0.200], r: [0.026, 0.011] }, { c: [X, 0.015, -0.203], r: [0.0005, 0.0005] }], SM, 0x121212, { seg: 10, u: [1, 0, 0], v: [0, 1, 0], w: FT, e: 5, girth: 0.3 });
    if (o.lace) for (i = 0; i < 4; i++) S.box(X, 0.098 + i * 0.032, -0.055 + i * 0.002 - (i === 0 ? 0.012 : 0) - (sh > 0.25 ? i * 0.0045 : 0), 0.044, 0.006, 0.014, SM, o.lace, i ? SH : FT, { b: 0.002 });
  }
}
var ARM_RINGS = [[1.512, 0.018, 0.020, 0.020], [1.500, 0.045, 0.050, 0.048], [1.465, 0.068, 0.072, 0.070], [1.405, 0.073, 0.075, 0.074], [1.33, 0.066, 0.068, 0.070], [1.25, 0.059, 0.060, 0.062], [1.195, 0.055, 0.056, 0.057], [1.155, 0.054, 0.056, 0.054],
  [1.115, 0.054, 0.054, 0.055], [1.05, 0.053, 0.053, 0.053], [0.98, 0.046, 0.046, 0.046], [0.925, 0.041, 0.041, 0.041], [0.905, 0.043, 0.043, 0.043], [0.898, 0.030, 0.030, 0.030]];
/* kol. o: hex, mat, k; skin + bare: çıplak kısmın başladığı yükseklik; band: takım kol bandı; elbow: dirseklik */
function aArms(S, o) {
  for (var s = -1; s <= 1; s += 2) {
    var UA = s < 0 ? BN.armL : BN.armR, FA = UA + 1, AX = s * 0.19, k = o.k || 1;
    var W = [[BN.chest, UA, 0.6], [BN.chest, UA, 0.6], [BN.chest, UA, 0.75], UA, UA, UA, [UA, FA, 0.2], [UA, FA, 0.5], [UA, FA, 0.8], FA, FA, FA, FA, FA];
    var rows = ARM_RINGS.map(function (q, i) { return [q[0], q[1] * k, q[2] * k, q[3] * k, W[i], i > 5 && i < 9 ? 0.92 : 1, AX - s * (i < 3 ? 0.014 - i * 0.005 : 0), 0.01]; });
    var cap = rows[0].slice(); cap[0] += 0.001; cap[1] = cap[2] = cap[3] = 0.0005; rows.unshift(cap);      // omuzun üstü açık kalmasın
    if (o.bare === undefined) S.tube(yRings(rows), o.mat || CL, o.hex, { seg: 14, girth: 0.42 });
    else {
      S.tube(yRings(rows.map(function (q) { var c = q.slice(); if (q[0] > o.bare) { c[1] *= 0.94; c[2] *= 0.94; c[3] *= 0.94; } return c; })), SM, o.skin, { seg: 14, girth: 0.42 });
      if (o.hex !== undefined) {
        var top = rows.filter(function (q) { return q[0] > o.bare; }), L = top[top.length - 1];
        top.push([o.bare + 0.012, L[1] * 1.10, L[2] * 1.10, L[3] * 1.10, L[4], 1, AX, 0.01], [o.bare, L[1] * 1.10, L[2] * 1.10, L[3] * 1.10, L[4], 0.9, AX, 0.01], [o.bare - 0.002, L[1] * 0.92, L[2] * 0.92, L[3] * 0.92, L[4], 0.5, AX, 0.01]);
        S.tube(yRings(top), o.mat || CL, o.hex, { seg: 14, girth: 0.42 });
      }
    }
    if (o.band) S.tube(scaledRings([[1.306, 0.066, 0.068, 0.070, UA, 0.6, AX, 0.01], [1.310, 0.072, 0.074, 0.076, UA, 1, AX, 0.01], [1.362, 0.075, 0.077, 0.079, UA, 1, AX, 0.01], [1.366, 0.069, 0.071, 0.073, UA, 0.6, AX, 0.01]], k), GE, o.band, { seg: 14, girth: 0.45 });
    elbowJoint(S, AX, FA, o.hex === undefined ? SM : o.mat || CL, o.hex === undefined ? o.skin : o.hex, k, o.elbow);
  }
}
// bileğe / baldıra sarılan bez: üst üste binen halkalar
function wrapRings(S, X, Z, y0, y1, r0, r1, n, mat, hex, bone) {
  for (var i = 0; i < n; i++) {
    var u = (i + 0.5) / n, y = y0 + (y1 - y0) * u, r = r0 + (r1 - r0) * u, h = Math.abs(y1 - y0) / n * 0.60, tilt = i % 2 ? 0.10 : -0.08, pts = [];
    for (var j = 0; j < 14; j++) { var a = j / 14 * Math.PI * 2; pts.push([X + Math.cos(a) * r, y + Math.cos(a) * r * tilt, Z + Math.sin(a) * r * 1.06]); }
    strand(S, pts, h, 0.006, mat, hex, bone, function (p) { return [p[0] - X, 0, p[2] - Z]; }, { closed: true, seg: 6, ao: i % 2 ? 0.86 : 1 });
  }
}
/* etek: palto ya da tunik eteği. İki yarım, her biri kendi bacağıyla hareket eder */
function aSkirt(S, hex, mat, yb, flare, k) {
  k = k || 1;
  for (var s = -1; s <= 1; s += 2) {
    var TH = s < 0 ? BN.thighL : BN.thighR, n = 6, R = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n, y = 1.015 + (yb - 1.015) * u;
      R.push([y, (0.100 + 0.018 * Math.min(1, u * 3) + flare * u) * k, (0.118 + 0.012 * Math.min(1, u * 3) + flare * u) * k, (0.112 + 0.012 * Math.min(1, u * 3) + flare * u) * k, [BN.hips, TH, Math.min(0.62, u * 1.1)], i ? 1 : 0.7, s * (0.074 + 0.012 * u), 0.002]);
    }
    var e = R[n];
    R.push([yb + 0.004, e[1] * 0.95, e[2] * 0.95, e[3] * 0.95, e[4], 0.5, e[6], e[7]], [yb + 0.08, e[1] * 0.86, e[2] * 0.86, e[3] * 0.86, e[4], 0.25, e[6], e[7]]);
    S.tube(yRings(R), mat, hex, { seg: 18, girth: 0.8 });
  }
  for (s = -1; s <= 1; s += 2) {                    // ön ve arka orta parça
    var P = [];
    for (i = 0; i <= 8; i++) { u = i / 8; P.push([0.010 * u, 1.005 + (yb + 0.006 - 1.005) * u, s * ((s > 0 ? 0.130 : 0.124) + flare * u) * k * 0.985]); }
    strand(S, P, function (q) { return 0.050 + 0.075 * q; }, 0.010, mat, hex, BN.hips, function () { return [0, 0.05, s]; }, { seg: 10 });
  }
}
// omuzdan kalçaya çapraz kayış. side: -1 sol omuzdan sağ kalçaya
function crossBelt(S, side, hex, mat, w, grow, k, shells, top) {
  var pts = [], n = 40, i;
  for (i = 0; i < n; i++) {
    var th = i / n * Math.PI * 2, a = Math.PI - th, y = 1.268 + 0.245 * Math.cos(th), p = bodyPoint(-a, y, grow, k);
    var lim = 0.118; if (y > 1.44 && Math.abs(p[0]) > lim) p[0] = lim * Math.sign(p[0]);
    pts.push([p[0] * -side, p[1], p[2]]);
  }
  var bones = pts.map(function (p) { return p[1] < 1.10 ? BN.spine : BN.chest; });
  var F = strand(S, pts, w, 0.006, mat, hex, bones, function (p) { return [p[0], p[1] > 1.46 ? 0.25 : 0, p[2]]; }, { closed: true });
  if (shells) for (i = 0; i < n; i++) {
    var f = F[i]; if (f.p[2] > 0.02 || f.p[1] > (top || 1.46)) continue;
    for (var h = 0; h < 2; h++) {
      var q = h ? v3mad(v3mad(F[i].p, v3sub(F[(i + 1) % n].p, F[i].p), 0.5), f.N, 0.013) : v3mad(f.p, f.N, 0.013), up = f.B[1] > 0 ? 1 : -1;
      var dir = [f.B[0] * up, f.B[1] * up, f.B[2] * up];
      spike(S, q, dir, [[-0.036, 0.0008], [-0.036, 0.0072], [0.014, 0.0068], [0.019, 0.0046]], shells, bones[i], 6);
      spike(S, q, dir, [[0.018, 0.0048], [0.028, 0.0040], [0.038, 0.0006]], 0x9c5a35, bones[i], 6);
    }
  }
}
function flatBadge(S, y, zf, zb, w, hex) {       // göğüste ve sırtta takım rengi
  if (zf) S.box(0, y, zf, w, 0.050, 0.012, GE, hex, BN.chest, { b: 0.004 });
  if (zb) S.box(0, y, zb, w * 1.2, 0.058, 0.012, GE, hex, BN.chest, { b: 0.004 });
}

/* C4'ün sırttaki yeri (game/match/bomb.js): askı levhası gövdede z = 0.244'e oturur, x ±0.13, y 1.137 - 1.319.
   Bombayı kırmızı taşır; kırmızı ajanların sırtı bu alanda düz kalır ve 0.244'ü geçmez, süsler alanın dışındadır.
   Mavi ajanlarda aynı yer kendi teçhizatlarının pedidir. */
var BOMB_Y = 1.228;
function bombPad(S, z, hex, strap) {       // düz ped ve boşta duran iki kayış; z: arkasındaki yüzey
  S.box(0, BOMB_Y, (z + 0.243) / 2, 0.262, 0.190, 0.243 - z, GE, hex, BN.chest, { b: 0.006 });
  for (var s = -1; s <= 1; s += 2) S.box(s * 0.0555, BOMB_Y, 0.2430, 0.018, 0.194, 0.006, GE, strap, BN.chest, { b: 0.001 });
}

// ------------------------------------------------------------------ ajanlar
var AGENTS = {};

// ---- MAVİ 1 · KALKAN: ağır zırhlı öncü
AGENTS.kalkan = {
  team: 'blue', name: 'KALKAN', role: txt('Ağır zırhlı öncü'),
  look: { cloth: 0xffffff, camo: ['#2f3a4b', '#232c3a', '#3d4a5e', '#1a212c'], strap: 0x1c2027, pad: 0x20252c, glove: 0x2b3038, bright: 0x4f9be8, vest: 0x27508a, vestDark: 0x182c4a, helmet: 0x2a558f, boot: 0x17181a, lens: 0x16283c },
  build: function (S, L) {
    aTorso(S, 0xffffff, {}, 1.08); aLegs(S, { hex: 0xffffff, k: 1.08, boot: L.boot, lace: 0x0e0e0e, knee: L.helmet, strap: L.strap });
    aArms(S, { hex: 0xffffff, k: 1.08, elbow: L.pad });
    aNeck(S, L.pad, GE); aHead(S, L.pad, GE);
    aVest(S, L.vest, L.vestDark, 1.10); aMags(S, L.vestDark, L.pad, L.strap, 1.12); aBelt(S, L.strap, L.pad, 1.08); aHolster(S, L.pad, L.strap, 1.08);
    // boyunluk
    S.tube(yRings([[1.455, 0.130, 0.120, 0.112, BN.chest, 0.6], [1.462, 0.146, 0.136, 0.130, BN.chest], [1.570, 0.124, 0.122, 0.132, BN.chest], [1.582, 0.116, 0.114, 0.124, BN.chest, 0.8], [1.574, 0.102, 0.100, 0.110, BN.chest, 0.35], [1.500, 0.096, 0.094, 0.098, BN.chest, 0.25]]), GE, L.vest, { seg: 20, girth: 0.8 });
    flatBadge(S, 1.385, -0.190, 0, 0.140, L.bright);
    for (var s = -1; s <= 1; s += 2) {
      var UA = s < 0 ? BN.armL : BN.armR, TH = s < 0 ? BN.thighL : BN.thighR, X = s * 0.10;
      S.blob(s * 0.215, 1.430, 0.010, 0.150, 0.150, 0.190, 0.62, SM, L.helmet, UA, { su: 14, sv: 8, rz: s * -0.30 });      // omuz plakası
      S.blob(s * 0.246, 1.335, 0.010, 0.060, 0.120, 0.150, 0.55, SM, L.vest, UA, { su: 12, sv: 7, rz: s * -0.05 });
      S.box(s * 0.288, 1.430, 0.010, 0.010, 0.030, 0.110, GE, L.bright, UA, { b: 0.003, rz: s * -0.35 });
      S.blob(s * 0.218, 1.030, 0.010, 0.074, 0.200, 0.112, 0.6, SM, L.helmet, UA + 1, { su: 14, sv: 8, rz: s * 0.05 });                   // kolluk
      S.box(X + s * 0.030, 0.755, -0.096, 0.130, 0.220, 0.030, GE, L.vest, TH, { b: 0.014, rx: 0.05, taper: 1.12 });          // uyluk plakası
      S.box(X + s * 0.030, 0.840, -0.114, 0.100, 0.016, 0.008, GE, L.bright, TH, { b: 0.003 });
      S.box(X, 0.300, -0.070, 0.096, 0.230, 0.034, SM, L.vest, TH + 1, { b: 0.015, taper: 1.12 });                            // baldır plakası
    }
    S.box(0, 0.900, -0.130, 0.130, 0.170, 0.028, GE, L.vest, BN.hips, { b: 0.014, taper: 1.3 });                               // kasık plakası
    // kask ve vizör
    dome(S, { y: 1.700, rx: 0.120, ry: 0.128, rb: 0.142, rf: 0.128, mat: SM, hex: L.helmet, rim: function (b, sd) { return 0.18 - Math.max(0, b) * 0.62 - sd * 0.30 * (b > -0.5 ? 1 : 0.4); } });
    S.tube(yRings([[1.570, 0.060, 0.050, 0.080, BN.head, 0.6, 0, -0.012], [1.585, 0.096, 0.080, 0.118, BN.head, 0.9, 0, -0.012], [1.628, 0.108, 0.090, 0.130, BN.head, 1, 0, -0.012], [1.634, 0.098, 0.080, 0.120, BN.head, 0.6, 0, -0.012]]), SM, L.vestDark, { seg: 20, girth: 0.5 });     // çene
    S.tube(yRings([[1.628, 0.103, 0.060, 0.126, BN.head, 0.7, 0, -0.012], [1.640, 0.108, 0.060, 0.132, BN.head, 1, 0, -0.012], [1.700, 0.112, 0.060, 0.136, BN.head, 1, 0, -0.012], [1.750, 0.110, 0.060, 0.130, BN.head, 1, 0, -0.012], [1.768, 0.100, 0.050, 0.116, BN.head, 0.6, 0, -0.012]]), GL, L.lens, { seg: 26, girth: 0.5 });
    strand(S, curve([[-0.112, 1.735, -0.040], [-0.082, 1.762, -0.112], [0, 1.772, -0.146], [0.082, 1.762, -0.112], [0.112, 1.735, -0.040]], 16), 0.011, 0.007, SM, L.pad, BN.head, fromAxis);
    S.box(0, 1.812, -0.060, 0.030, 0.010, 0.100, GE, L.bright, BN.head, { b: 0.003, rx: -0.50 });
    for (s = -1; s <= 1; s += 2) cyl(S, [s * 0.104, 1.722, -0.018], [s * 0.128, 1.722, -0.018], 0.024, SM, L.pad, BN.head);
    // sırt zırhı: üst plaka, omurga, bel plakası
    S.box(0, 1.250, 0.196, 0.335, 0.350, 0.050, SM, L.helmet, BN.chest, { b: 0.020, taper: 0.94 });
    S.box(0, 1.402, 0.216, 0.250, 0.092, 0.032, SM, L.vest, BN.chest, { b: 0.012, taper: 0.90 });
    S.box(0, 1.412, 0.234, 0.180, 0.026, 0.006, GE, 0xdfe8f2, BN.chest, { b: 0.002 });
    S.box(0, 1.382, 0.234, 0.180, 0.016, 0.006, GE, L.bright, BN.chest, { b: 0.002 });
    bombPad(S, 0.218, L.vestDark, L.strap);
    S.box(0, 1.068, 0.176, 0.250, 0.070, 0.036, SM, L.vest, BN.spine, { b: 0.012 });
    for (s = -1; s <= 1; s += 2) {
      S.box(s * 0.166, 1.225, 0.170, 0.040, 0.200, 0.070, GE, L.vestDark, BN.chest, { b: 0.012 });
      cyl(S, [s * 0.140, 1.395, 0.214], [s * 0.140, 1.395, 0.226], 0.010, SM, 0x8f9aa6, BN.chest, 8);
    }
  }
};

// ince uçlu küçük parça (kürk tutamı, fişek): list [[uzaklık, yarıçap]]
function spike(S, p, d, list, hex, bone, seg) {
  var u = v3norm(v3cross(Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d)), v = v3cross(d, u);
  S.tube(list.map(function (q) { return { c: v3mad(p, d, q[0]), r: [q[1], q[1]] }; }), SM, hex, { seg: seg, u: u, v: v, w: bone, girth: 0.08 });
}
// kürk: halka boyunca dışa ve öne dağılan ince uçlu tutamlar
function furRing(S, n, at, out, front, len, bone) {
  var seed = 7; function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < n; i++) {
    var a = (i + r() * 0.8) / n * Math.PI * 2, p = at(a), o = out(a), t = (i % 5) / 4 * 1.9 - 0.55, l = len * (0.75 + r() * 0.5);
    var d = v3norm([o[0] * Math.cos(t) + front[0] * Math.sin(t) + (r() - 0.5) * 0.5, o[1] * Math.cos(t) + front[1] * Math.sin(t) + (r() - 0.5) * 0.5, o[2] * Math.cos(t) + front[2] * Math.sin(t) + (r() - 0.5) * 0.3]);
    spike(S, v3mad(p, d, -0.004), d, [[0, 0.0100], [l * 0.55, 0.0095], [l + 0.007, 0.0008]], [0xd8cbb4, 0xefe8da, 0xbfae92, 0xe6dccb][i % 4], bone, 4);
  }
}
function bootFur(S, s) {
  furRing(S, 90, function (b) { return [s * 0.10 + Math.cos(b) * 0.068, 0.328, 0.006 + Math.sin(b) * 0.078]; }, function (b) { return [Math.cos(b), 0, Math.sin(b)]; }, [0, 1, 0], 0.021, s < 0 ? BN.shinL : BN.shinR);
}

// ---- MAVİ 2 · POYRAZ: kar nişancısı
AGENTS.poyraz = {
  team: 'blue', name: 'POYRAZ', role: txt('Kar nişancısı'),
  look: { cloth: 0xffffff, camo: ['#d3dce5', '#b4c2d0', '#e9eff4', '#8d9fb3'], strap: 0x2a3d57, pad: 0x2b333d, glove: 0x3a4d66, bright: 0x3f8fe0, vest: 0x2f66a8, vestDark: 0x24456f, boot: 0x5d6671, lens: 0x58b7e6 },
  build: function (S, L) {
    var i, s, a;
    aTorso(S, 0xffffff, {}, 1.12); aLegs(S, { hex: 0xe4ebf2, k: 1.06, boot: L.boot, toe: 0x474f59, shaft: 0.33, knee: 0x8496a9, strap: L.strap });
    aArms(S, { hex: 0xffffff, k: 1.16, band: L.bright });
    aSkirt(S, 0xffffff, CL, 0.700, 0.016, 1.10);
    aNeck(S, L.vestDark, CL); aHead(S, L.vestDark, GE); aWrap(S, L.vest, CL, 1.02);
    aGoggles(S, 0xdfe6ec, L.lens, L.strap, 1.06, -0.002);
    aHood(S, 0xf2f6fa, CL);
    furRing(S, 260, function (b) { return [Math.cos(b) * 0.111, 1.672 + Math.sin(b) * (Math.sin(b) > 0 ? 0.131 : 0.140), -0.094]; }, function (b) { return [Math.cos(b), Math.sin(b), 0]; }, [0, 0, -1], 0.031, BN.head);
    // parkanın ağzı: fermuar ve kapaklar
    S.box(0, 1.250, -0.143, 0.050, 0.400, 0.012, GE, 0xb7c4d1, BN.chest, { b: 0.005 });
    // göğüs askısı
    aStraps(S, L.vest, 1.02);
    S.tube(scaledRings([[1.150, 0.160, 0.114, 0.122, BN.spine, 0.6], [1.156, 0.170, 0.124, 0.132, BN.spine], [1.200, 0.172, 0.126, 0.136, [BN.spine, BN.chest, 0.5]], [1.206, 0.162, 0.116, 0.126, BN.chest, 0.6]], 1.12), GE, L.vest, { seg: 18, girth: 1 });
    for (s = -1; s <= 1; s += 2) {
      S.box(s * 0.092, 1.205, -0.172, 0.095, 0.125, 0.044, GE, L.vestDark, BN.chest, { b: 0.012 });
      S.box(s * 0.092, 1.250, -0.190, 0.099, 0.040, 0.016, GE, L.vest, BN.chest, { b: 0.006 });
      S.box(s * 0.105, 1.345, -0.164, 0.056, 0.095, 0.020, GE, L.vest, BN.chest, { b: 0.006, rx: -0.12 });
      bootFur(S, s);
    }
    for (i = 0; i < 5; i++) cyl(S, [-0.060 + i * 0.030, 1.055, -0.150], [-0.060 + i * 0.030, 1.108, -0.156], 0.0095, SM, 0xb9924a, BN.spine, 8);      // AWP mermileri
    aBelt(S, L.strap, 0xb8c2cc, 1.12);
    // sırt: çanta, halat, buz kazması
    S.blob(0, 1.262, 0.176, 0.300, 0.330, 0.120, 0.36, GE, L.vestDark, BN.chest, { su: 16, sv: 8 });
    bombPad(S, 0.225, L.vest, L.strap);
    S.blob(0, 1.415, 0.184, 0.300, 0.085, 0.130, 0.5, GE, L.vest, BN.chest, { su: 14, sv: 7 });
    for (i = 0; i < 5; i++) {
      var pts = [], R = 0.078 + i * 0.006;
      for (var j = 0; j < 20; j++) { a = j / 20 * Math.PI * 2; pts.push([-0.166 - (i % 2) * 0.011 + Math.cos(a * 2) * 0.003, 1.200 + Math.sin(a) * R, 0.172 + Math.cos(a) * R * 0.62]); }
      strand(S, pts, 0.0068, 0.0068, SM, i % 2 ? 0xd9843a : 0xc26f2a, BN.chest, function () { return [1, 0, 0]; }, { closed: true, seg: 6 });
    }
    S.capsule([0.176, 1.020, 0.226], [0.150, 1.560, 0.226], 0.0105, 0.0105, SM, 0x394654, BN.chest, { seg: 8 });
    strand(S, curve([[0.245, 1.525, 0.226], [0.195, 1.572, 0.226], [0.147, 1.578, 0.226], [0.080, 1.556, 0.226], [0.024, 1.505, 0.226]], 14), function (u) { return 0.007 + 0.011 * Math.sin(Math.PI * Math.min(1, u * 1.1)); }, 0.006, SM, 0xb6c2cd, BN.chest, function () { return [0, 0, 1]; });
    S.capsule([0.176, 1.018, 0.226], [0.179, 0.970, 0.226], 0.006, 0.001, SM, 0xb6c2cd, BN.chest, { seg: 6 });
  }
};

// ---- MAVİ 3 · DERİN: savaş dalgıcı
AGENTS.derin = {
  team: 'blue', name: 'DERİN', role: txt('Savaş dalgıcı'),
  look: { cloth: 0xffffff, camo: ['#1d242c', '#1d242c', '#222a33', '#181e25'], strap: 0x15191e, pad: 0x14181d, glove: 0x1b2128, sleeve: 0x232b35, sleeveMat: SM, bright: 0x2fa3e6, vest: 0x1f5f9e, vestDark: 0x173d63, boot: 0x14181c, lens: 0x4fc3e8, suit: 0x232b35 },
  build: function (S, L) {
    var s, i;
    aTorso(S, L.suit, { top: SM, legs: SM, legHex: L.suit }, 1.0);
    aLegs(S, { hex: L.suit, mat: SM, k: 0.95, boot: L.boot, toe: L.vestDark, knee: 0x2b3540, strap: L.strap });
    aArms(S, { hex: L.suit, mat: SM, k: 0.95 });
    for (s = -1; s <= 1; s += 2) {                           // mavi neopren şeritleri
      var UA = s < 0 ? BN.armL : BN.armR, TH = s < 0 ? BN.thighL : BN.thighR;
      strand(S, [[s * 0.225, 1.495, 0.01], [s * 0.259, 1.440, 0.01], [s * 0.262, 1.390, 0.01], [s * 0.256, 1.320, 0.01], [s * 0.249, 1.240, 0.01], [s * 0.244, 1.185, 0.01]], 0.026, 0.006, SM, L.vest, UA, function () { return [s, 0.1, 0]; });
      strand(S, [[s * 0.242, 1.115, 0.01], [s * 0.242, 1.050, 0.01], [s * 0.236, 0.990, 0.01], [s * 0.231, 0.930, 0.01]], 0.022, 0.006, SM, L.vest, UA + 1, function () { return [s, 0, 0]; });
      strand(S, [[s * 0.176, 0.955, 0], [s * 0.189, 0.890, 0], [s * 0.188, 0.800, 0], [s * 0.180, 0.700, 0], [s * 0.171, 0.610, 0], [s * 0.165, 0.560, 0]], 0.034, 0.006, SM, L.vest, TH, function () { return [s, 0, 0]; });
      strand(S, [[s * 0.162, 0.450, 0], [s * 0.163, 0.370, 0.004], [s * 0.159, 0.290, 0.004], [s * 0.157, 0.225, 0]], 0.030, 0.006, SM, L.vest, TH + 1, function () { return [s, 0, 0]; });
      S.tube(yRings([[0.905, 0.040, 0.040, 0.040, UA + 1, 0.6, s * 0.19, 0.01], [0.910, 0.047, 0.047, 0.047, UA + 1, 1, s * 0.19, 0.01], [0.940, 0.047, 0.047, 0.047, UA + 1, 1, s * 0.19, 0.01], [0.944, 0.040, 0.040, 0.040, UA + 1, 0.6, s * 0.19, 0.01]]), SM, L.bright, { seg: 12 });
    }
    // göğüs: mavi panel, koşum, fermuar
    S.box(0, 1.330, -0.118, 0.230, 0.170, 0.034, SM, L.vest, BN.chest, { b: 0.015, taper: 0.86, rx: -0.04 });
    S.box(0, 1.330, -0.137, 0.130, 0.036, 0.008, GE, L.bright, BN.chest, { b: 0.003 });
    aStraps(S, L.strap, 0.92);
    S.tube(yRings([[1.170, 0.160, 0.114, 0.122, BN.spine, 0.6], [1.174, 0.170, 0.122, 0.131, BN.spine], [1.210, 0.174, 0.126, 0.135, BN.chest], [1.214, 0.164, 0.116, 0.126, BN.chest, 0.6]]), GE, L.strap, { seg: 18, girth: 1 });
    S.box(0, 1.192, -0.138, 0.060, 0.050, 0.016, SM, 0x8f9aa5, BN.chest, { b: 0.005 });
    // şişme yelek kesesi (iki yanda)
    for (s = -1; s <= 1; s += 2) S.blob(s * 0.118, 1.275, -0.130, 0.085, 0.230, 0.070, 0.65, GE, L.vestDark, BN.chest, { su: 12, sv: 8, rz: s * 0.10 });
    // ağırlık kemeri
    aBelt(S, L.strap, 0x9aa5b0, 1.0);
    for (i = 0; i < 8; i++) { var a = -Math.PI * 0.86 + i * Math.PI * 0.72 / 3.5 + (i > 3 ? 0.42 : 0); if (i > 3) a = 0.28 + (i - 4) * 0.86; else a = [-2.75, -2.15, -1.0, -0.40][i]; var p = bodyPoint(a, 1.0, 0.020); S.box(p[0], 1.007, p[2], 0.060, 0.056, 0.030, SM, 0x4a545f, BN.hips, { b: 0.008, ry: -a - Math.PI / 2 }); }
    // başlık ve maske
    aNeck(S, L.suit, SM); aHead(S, L.suit, SM, 1.10);
    S.tube(yRings([[1.485, 0.092, 0.092, 0.084, BN.chest, 0.7, 0, 0.006], [1.500, 0.088, 0.090, 0.082, BN.chest, 1, 0, 0.006], [1.540, 0.074, 0.078, 0.072, BN.neck, 1, 0, 0.008], [1.590, 0.072, 0.080, 0.068, BN.head, 1, 0, 0]]), SM, L.suit, { seg: 14 });
    S.tube([{ c: [0, 1.700, -0.060], r: [0.092, 0.056, 0.060], w: BN.head, ao: 0.7 }, { c: [0, 1.698, -0.100], r: [0.090, 0.054, 0.060], w: BN.head }, { c: [0, 1.697, -0.122], r: [0.078, 0.046, 0.050], w: BN.head }, { c: [0, 1.697, -0.124], r: [0.066, 0.036, 0.040], w: BN.head, ao: 0.6 }], SM, L.vest, { seg: 22, e: 2.8, u: [1, 0, 0], v: [0, 1, 0] });
    S.blob(0, 1.696, -0.110, 0.150, 0.088, 0.040, 0.55, GL, L.lens, BN.head, { su: 16, sv: 7 });
    S.blob(0, 1.655, -0.126, 0.038, 0.046, 0.034, 0.8, SM, L.pad, BN.head, { su: 10, sv: 6 });
    S.tube(scaledRings([[1.682, 0.078, 0.101, 0.070, BN.head, 1, 0, -0.008], [1.712, 0.079, 0.102, 0.070, BN.head, 1, 0, -0.008]], 1.12), SM, L.pad, { seg: 16 });
    // regülatör ve hortumlar
    cyl(S, [0, 1.602, -0.092], [0, 1.598, -0.146], 0.034, SM, L.pad, BN.head, 16);
    cyl(S, [0, 1.598, -0.146], [0, 1.597, -0.152], 0.022, SM, L.bright, BN.head, 14);
    for (s = -1; s <= 1; s += 2) {
      hose(S, [[s * 0.030, 1.598, -0.122], [s * 0.085, 1.590, -0.130], [s * 0.138, 1.565, -0.060], [s * 0.135, 1.545, 0.050], [s * 0.095, 1.500, 0.160], [s * 0.066, 1.480, 0.180]], 0.0135, SM, 0x2b333c, headToChest(31), { n: 30 });
      // tüp
      S.tube(yRings([[0.985, 0.020, 0.020, 0.020, BN.chest, 0.6, s * 0.070, 0.180], [0.995, 0.050, 0.050, 0.050, BN.chest, 0.8, s * 0.070, 0.180], [1.020, 0.062, 0.062, 0.062, BN.chest, 1, s * 0.070, 0.180], [1.370, 0.062, 0.062, 0.062, BN.chest, 1, s * 0.070, 0.180], [1.415, 0.048, 0.048, 0.048, BN.chest, 1, s * 0.070, 0.180], [1.435, 0.018, 0.018, 0.018, BN.chest, 1, s * 0.070, 0.180], [1.470, 0.016, 0.016, 0.016, BN.chest, 1, s * 0.070, 0.180], [1.474, 0.002, 0.002, 0.002, BN.chest, 1, s * 0.070, 0.180]]), SM, 0x2f7fc4, { seg: 16 });
      for (i = 0; i < 2; i++) S.tube(yRings([[1.090 + i * 0.200, 0.060, 0.060, 0.060, BN.chest, 0.6, s * 0.070, 0.180], [1.092 + i * 0.200, 0.066, 0.066, 0.066, BN.chest, 1, s * 0.070, 0.180], [1.122 + i * 0.200, 0.066, 0.066, 0.066, BN.chest, 1, s * 0.070, 0.180], [1.124 + i * 0.200, 0.060, 0.060, 0.060, BN.chest, 0.6, s * 0.070, 0.180]]), SM, 0xd8e2ea, { seg: 16 });
      cyl(S, [s * 0.086, 1.458, 0.180], [s * 0.122, 1.458, 0.180], 0.016, SM, 0x14181d, BN.chest, 10);
    }
    S.capsule([-0.070, 1.458, 0.180], [0.070, 1.458, 0.180], 0.010, 0.010, SM, 0x9aa5b0, BN.chest);
    S.box(0, 1.230, 0.150, 0.180, 0.330, 0.040, SM, L.pad, BN.chest, { b: 0.012 });
    // baldırdaki dalış bıçağı, derinlik saati
    S.box(0.178, 0.330, 0.004, 0.022, 0.175, 0.040, SM, L.pad, BN.shinR, { b: 0.007 });
    S.box(0.180, 0.440, 0.004, 0.024, 0.075, 0.030, SM, L.bright, BN.shinR, { b: 0.009 });
    for (i = 0; i < 2; i++) S.tube(yRings([[0.285 + i * 0.085, 0.066, 0.078, 0.064, BN.shinR, 1, 0.10, 0.004], [0.301 + i * 0.085, 0.067, 0.079, 0.065, BN.shinR, 1, 0.10, 0.004]]), GE, L.strap, { seg: 12 });
    cyl(S, [-0.228, 0.965, 0.01], [-0.252, 0.965, 0.01], 0.028, SM, L.pad, BN.foreL, 14); cyl(S, [-0.250, 0.965, 0.01], [-0.255, 0.965, 0.01], 0.021, GL, 0x8fe3c8, BN.foreL, 14);
  }
};

// ---- MAVİ 4 · DEVRE: teknik uzman
AGENTS.devre = {
  team: 'blue', name: 'DEVRE', role: txt('Teknik uzman'),
  look: { cloth: 0xffffff, camo: ['#8996a5', '#76828f', '#9aa7b5', '#66717e'], strap: 0x272c33, pad: 0x1d2126, glove: 0x30353c, bright: 0x35c2f0, vest: 0x2d67a6, vestDark: 0x1f3f66, boot: 0x4d443a, lens: 0x2fd0ff, skin: 0xc79673, sleeve: 0xc79673, sleeveMat: SM, cuff: 0x272c33 },
  build: function (S, L) {
    var s, i;
    aTorso(S, L.vest, { top: GE, legs: CL, legHex: 0xffffff }, 1.02);
    aLegs(S, { hex: 0xffffff, cargo: true, boot: L.boot, lace: 0xd9dfe5, knee: 0 });
    aArms(S, { hex: L.vest, mat: GE, skin: L.skin, bare: 1.080, k: 1.02 });
    for (s = -1; s <= 1; s += 2) S.tube(scaledRings([[1.290, 0.062, 0.064, 0.066, s < 0 ? BN.armL : BN.armR, 0.6, s * 0.19, 0.01], [1.294, 0.066, 0.068, 0.070, s < 0 ? BN.armL : BN.armR, 1, s * 0.19, 0.01], [1.326, 0.070, 0.072, 0.074, s < 0 ? BN.armL : BN.armR, 1, s * 0.19, 0.01], [1.330, 0.064, 0.066, 0.068, s < 0 ? BN.armL : BN.armR, 0.6, s * 0.19, 0.01]], 1.03), GE, 0xe3ebf2, { seg: 14 });
    // hafif yelek
    S.box(0, 1.300, -0.132, 0.245, 0.255, 0.034, GE, L.vestDark, BN.chest, { b: 0.014, taper: 0.88 });
    aStraps(S, L.strap, 0.96); flatBadge(S, 1.392, -0.154, 0, 0.110, L.bright);
    for (i = -1; i <= 1; i++) S.box(i * 0.078, 1.225, -0.162, 0.066, 0.090, 0.034, GE, i ? 0x3a4450 : L.vest, BN.chest, { b: 0.010 });
    for (i = 0; i < 3; i++) S.capsule([0.060 + i * 0.016, 1.250, -0.182], [0.060 + i * 0.016, 1.310, -0.180], 0.005, 0.005, SM, [0xe0c04a, 0xd4543f, 0x4bb36a][i], BN.chest, { seg: 6 });       // tornavidalar
    // yaka
    S.tube(yRings([[1.452, 0.150, 0.112, 0.104, BN.chest, 0.7, 0, 0.002], [1.480, 0.134, 0.106, 0.100, BN.chest, 1, 0, 0.004], [1.512, 0.100, 0.096, 0.088, BN.chest, 1, 0, 0.006], [1.545, 0.084, 0.088, 0.078, [BN.chest, BN.neck, 0.5], 1, 0, 0.008], [1.546, 0.074, 0.078, 0.068, [BN.chest, BN.neck, 0.5], 0.4, 0, 0.008], [1.510, 0.070, 0.074, 0.064, BN.neck, 0.3, 0, 0.008]]), GE, L.vestDark, { seg: 16 });
    aBelt(S, L.strap, 0x8d98a4, 1.02);
    for (s = -1; s <= 1; s += 2) { S.box(s * 0.176, 0.955, -0.030, 0.050, 0.115, 0.090, GE, 0x3a4450, BN.hips, { b: 0.014 }); S.box(s * 0.180, 0.995, -0.030, 0.054, 0.034, 0.096, GE, L.vestDark, BN.hips, { b: 0.008 }); }
    aHolster(S, L.pad, L.strap);
    // baş: yüz, saç, şapka, gözlük, kulaklık
    aNeck(S, L.skin, SM); aHead(S, L.skin, SM); aFace(S, L.skin);
    S.tube(yRings([[1.640, 0.066, 0.092, 0.010, BN.head, 0.8, 0, 0.000], [1.660, 0.078, 0.100, 0.020, BN.head, 1, 0, 0.000], [1.735, 0.081, 0.104, 0.050, BN.head, 1, 0, -0.004]]), SM, 0x2c211a, { seg: 16 });
    S.tube(yRings([[1.553, 0.030, 0.012, 0.040, BN.head, 0.9, 0, -0.046], [1.575, 0.056, 0.020, 0.056, BN.head, 1, 0, -0.034], [1.592, 0.062, 0.016, 0.064, BN.head, 1, 0, -0.027], [1.598, 0.060, 0.010, 0.058, BN.head, 1, 0, -0.026]]), SM, 0x3a2b21, { seg: 14 });      // kısa sakal
    dome(S, { y: 1.722, rx: 0.094, ry: 0.100, rb: 0.112, rf: 0.100, mat: GE, hex: L.vestDark, rim: function () { return 0.10; } });
    S.tube([{ c: [0, 1.742, -0.070], r: [0.082, 0.010] }, { c: [0, 1.744, -0.110], r: [0.086, 0.010] }, { c: [0, 1.737, -0.150], r: [0.074, 0.009] }, { c: [0, 1.729, -0.176], r: [0.046, 0.007] }, { c: [0, 1.727, -0.184], r: [0.010, 0.003] }, { c: [0, 1.727, -0.185], r: [0.0005, 0.0005] }], GE, L.vest, { seg: 16, e: 2.6, u: [1, 0, 0], v: [0, 1, 0], w: BN.head });
    S.box(0, 1.782, -0.092, 0.056, 0.034, 0.010, GE, L.bright, BN.head, { b: 0.004, rx: 0.42 });
    S.blob(0, 1.690, -0.092, 0.148, 0.040, 0.040, 0.45, GL, L.lens, BN.head, { su: 16, sv: 6 });
    S.box(0, 1.709, -0.098, 0.142, 0.007, 0.030, SM, L.pad, BN.head, { b: 0.003 });
    strand(S, curve([[-0.098, 1.690, 0.004], [-0.094, 1.770, 0.006], [-0.056, 1.828, 0.008], [0, 1.840, 0.008], [0.056, 1.828, 0.008], [0.094, 1.770, 0.006], [0.098, 1.690, 0.004]], 24), 0.014, 0.007, SM, L.pad, BN.head, function (p) { return [p[0], p[1] - 1.70, 0]; });
    for (s = -1; s <= 1; s += 2) {
      S.blob(s * 0.092, 1.672, 0.004, 0.044, 0.094, 0.080, 0.65, SM, L.pad, BN.head, { su: 14, sv: 8 });
      cyl(S, [s * 0.108, 1.672, 0.004], [s * 0.118, 1.672, 0.004], 0.025, SM, L.bright, BN.head, 14);
      S.capsule([s * 0.066, 1.692, -0.070], [s * 0.080, 1.690, 0.000], 0.004, 0.004, SM, L.pad, BN.head, { seg: 5 });
    }
    S.capsule([-0.096, 1.645, -0.014], [-0.050, 1.600, -0.098], 0.0042, 0.0042, SM, L.pad, BN.head, { seg: 6 }); S.blob(-0.040, 1.598, -0.106, 0.030, 0.020, 0.020, 0.8, SM, 0x101010, BN.head, { su: 8, sv: 5 });
    // sırt çantası, antenler, dron
    S.box(0, 1.280, 0.174, 0.310, 0.370, 0.110, GE, 0x3a4450, BN.chest, { b: 0.024 });
    bombPad(S, 0.224, L.vestDark, L.strap);
    S.box(0, 1.400, 0.231, 0.200, 0.040, 0.010, GE, L.bright, BN.chest, { b: 0.003 });
    for (s = -1; s <= 1; s += 2) S.box(s * 0.164, 1.225, 0.174, 0.036, 0.200, 0.085, GE, L.vestDark, BN.chest, { b: 0.012 });
    S.capsule([0.168, 1.320, 0.180], [0.186, 1.930, 0.196], 0.0075, 0.0035, SM, L.pad, BN.chest, { seg: 7 }); S.blob(0.186, 1.936, 0.196, 0.018, 0.026, 0.018, 1, SM, L.bright, BN.chest, { su: 8, sv: 6 });
    S.capsule([-0.168, 1.320, 0.180], [-0.174, 1.620, 0.188], 0.011, 0.011, SM, L.pad, BN.chest, { seg: 8 });
    // dron: çantanın üstünde yatık, bombanın yolunda değil
    S.blob(0, 1.494, 0.186, 0.118, 0.050, 0.096, 0.55, SM, 0xdfe6ec, BN.chest, { su: 14, sv: 7 }); S.blob(0, 1.494, 0.236, 0.034, 0.032, 0.022, 0.9, GL, 0x18222c, BN.chest, { su: 10, sv: 6 });
    for (s = -1; s <= 1; s += 2) for (i = -1; i <= 1; i += 2) {
      var rx = s * 0.106, rz = 0.186 + i * 0.044;
      S.capsule([s * 0.045, 1.498, 0.186 + i * 0.024], [rx, 1.505, rz], 0.007, 0.006, SM, L.pad, BN.chest, { seg: 6 });
      cyl(S, [rx, 1.496, rz], [rx, 1.520, rz], 0.012, SM, L.bright, BN.chest, 10);
      S.box(rx, 1.523, rz, 0.092, 0.003, 0.012, SM, 0x2a3036, BN.chest, { b: 0.001, ry: s * i * 0.5 });
    }
    // koldaki tablet ve kablosu
    S.box(-0.246, 1.020, 0.005, 0.018, 0.150, 0.096, SM, L.pad, BN.foreL, { b: 0.006 }); S.box(-0.256, 1.020, 0.005, 0.006, 0.126, 0.076, GL, L.lens, BN.foreL, { b: 0.002, ao: 1.3 });
    for (i = 0; i < 2; i++) S.tube(yRings([[0.972 + i * 0.080, 0.053, 0.053, 0.053, BN.foreL, 1, -0.19, 0.01], [0.988 + i * 0.080, 0.056, 0.056, 0.056, BN.foreL, 1, -0.19, 0.01]]), GE, L.strap, { seg: 12 });
  }
};

// ---- KIRMIZI 1 · AKREP: çöl akıncısı
AGENTS.akrep = {
  team: 'red', name: 'AKREP', role: txt('Çöl akıncısı'),
  look: { cloth: 0xffffff, camo: ['#b99a68', '#a58757', '#c9ad7d', '#947748'], strap: 0x54391f, pad: 0x33261a, glove: 0x5c4026, bright: 0xd8452f, vest: 0xb0392a, vestDark: 0x7c281e, boot: 0x5a3d24, lens: 0x2a1a12, skin: 0xa8744f, sleeve: 0xb0392a },
  build: function (S, L) {
    var i, s, a, pts;
    aTorso(S, 0xffffff, {}, 1.05); aLegs(S, { hex: 0x9c8b74, k: 1.10, boot: L.boot, lace: 0x2a1d12 });
    aArms(S, { hex: 0xffffff, skin: L.skin, bare: 1.080, k: 1.05 });
    aSkirt(S, 0xffffff, CL, 0.610, 0.026, 1.05);
    for (s = -1; s <= 1; s += 2) {
      wrapRings(S, s * 0.10, 0.003, 0.205, 0.430, 0.066, 0.076, 6, CL, 0xc9b591, s < 0 ? BN.shinL : BN.shinR);
      wrapRings(S, s * 0.19, 0.010, 0.915, 1.030, 0.046, 0.054, 5, CL, L.vest, s < 0 ? BN.foreL : BN.foreR);
    }
    aNeck(S, L.skin, SM); aHead(S, L.skin, SM); aFace(S, L.skin, true);
    aWrap(S, L.vest, CL, 1.10);
    // omuzlara dökülen atkı
    S.tube(yRings([[1.395, 0.212, 0.150, 0.146, BN.chest, 0.6], [1.405, 0.220, 0.158, 0.156, BN.chest, 0.9], [1.455, 0.188, 0.142, 0.146, BN.chest], [1.500, 0.152, 0.130, 0.136, BN.chest], [1.540, 0.126, 0.118, 0.126, BN.chest], [1.562, 0.108, 0.106, 0.114, BN.chest, 0.85], [1.566, 0.090, 0.092, 0.098, BN.chest, 0.5]]), CL, L.vest, { seg: 22, girth: 0.9 });
    // sarık: gövde + çapraz sargılar
    S.tube(yRings([[1.708, 0.084, 0.104, 0.086, BN.head, 0.6, 0, -0.006], [1.722, 0.104, 0.122, 0.106, BN.head, 0.9, 0, -0.006], [1.760, 0.116, 0.132, 0.118, BN.head, 1, 0, -0.004], [1.805, 0.108, 0.124, 0.108, BN.head, 1, 0, 0], [1.842, 0.078, 0.092, 0.078, BN.head, 1, 0, 0.004], [1.858, 0.036, 0.044, 0.036, BN.head, 1, 0, 0.006], [1.862, 0.004, 0.004, 0.004, BN.head, 1, 0, 0.006]]), CL, L.vestDark, { seg: 20, girth: 0.7 });
    for (i = 0; i < 6; i++) {
      pts = []; var tl = [0.30, -0.30, 0.16, -0.18, 0.42, -0.40][i], yy = [1.742, 1.746, 1.774, 1.780, 1.806, 1.808][i], rx = [0.112, 0.113, 0.117, 0.116, 0.104, 0.103][i];
      for (var j = 0; j < 26; j++) { a = j / 26 * Math.PI * 2; pts.push([Math.cos(a) * rx, yy + Math.cos(a) * rx * tl + Math.sin(a) * 0.016, Math.sin(a) * (rx + 0.012) - 0.002]); }
      strand(S, pts, 0.021, 0.012, CL, [L.vest, L.bright, 0xa53425][i % 3], BN.head, function (p) { return [p[0], (p[1] - 1.75) * 0.8, p[2]]; }, { closed: true, seg: 8 });
    }
    strand(S, curve([[0.050, 1.745, 0.110], [0.070, 1.660, 0.150], [0.082, 1.560, 0.166], [0.080, 1.460, 0.174], [0.088, 1.352, 0.176]], 16), function (u) { return 0.020 + 0.018 * u; }, 0.006, CL, L.vest, BN.chest, function () { return [0, 0.1, 1]; });
    // yuvarlak kum gözlüğü
    for (s = -1; s <= 1; s += 2) {
      cyl(S, [s * 0.034, 1.690, -0.074], [s * 0.037, 1.690, -0.108], 0.031, SM, 0x8a6a3a, BN.head, 18); cyl(S, [s * 0.037, 1.690, -0.106], [s * 0.037, 1.690, -0.111], 0.024, GL, L.lens, BN.head, 18);
    }
    S.capsule([-0.010, 1.692, -0.100], [0.010, 1.692, -0.100], 0.006, 0.006, SM, 0x8a6a3a, BN.head);
    S.tube(yRings([[1.682, 0.079, 0.100, 0.060, BN.head, 1, 0, -0.008], [1.700, 0.080, 0.101, 0.060, BN.head, 1, 0, -0.008]]), SM, L.strap, { seg: 14 });
    // fişeklik, kuşak, hançer
    crossBelt(S, -1, L.strap, SM, 0.028, 0.014, 1.05, 0xc79a45, 1.385); crossBelt(S, 1, L.strap, SM, 0.028, 0.010, 1.05, 0xc79a45, 1.385);
    for (i = 0; i < 3; i++) S.tube(scaledRings([[0.978 + i * 0.030, 0.178, 0.130, 0.124, BN.hips, 0.6], [0.984 + i * 0.030, 0.190, 0.142, 0.138, BN.hips, 1], [1.004 + i * 0.030, 0.190, 0.142, 0.138, BN.hips, 1], [1.010 + i * 0.030, 0.178, 0.130, 0.124, BN.hips, 0.6]], 1.05), CL, [L.vest, L.bright, L.vest][i], { seg: 20, girth: 1 });
    strand(S, curve([[0.120, 1.000, -0.128], [0.130, 0.930, -0.146], [0.136, 0.840, -0.150], [0.146, 0.730, -0.150]], 10), function (u) { return 0.022 + 0.014 * u; }, 0.006, CL, L.bright, BN.thighR, function () { return [0.2, 0, -1]; });
    strand(S, curve([[-0.030, 1.085, -0.160], [-0.052, 1.030, -0.166], [-0.082, 0.965, -0.162], [-0.128, 0.915, -0.146], [-0.176, 0.905, -0.118]], 14), function (u) { return 0.019 - 0.009 * u; }, 0.010, SM, 0x3c2616, BN.hips, function (p) { return [p[0], 0, p[2]]; });
    S.capsule([-0.022, 1.092, -0.160], [-0.006, 1.150, -0.158], 0.011, 0.013, SM, 0xd9cdb0, BN.spine, { seg: 8 }); S.blob(-0.024, 1.088, -0.160, 0.046, 0.016, 0.026, 0.7, SM, 0xc79a45, BN.spine, { su: 10, sv: 5, rz: -0.3 });
    // sırtta küçük heybe, altında rulo battaniye
    S.box(0, BOMB_Y, 0.180, 0.276, 0.208, 0.080, CL, 0x9a7446, BN.chest, { b: 0.022 });
    bombPad(S, 0.212, 0x7a4a2c, L.strap);
    for (s = -1; s <= 1; s += 2) S.box(s * 0.146, BOMB_Y - 0.006, 0.172, 0.030, 0.140, 0.060, CL, 0x86633b, BN.chest, { b: 0.010 });
    cyl(S, [-0.172, 1.060, 0.186], [0.172, 1.060, 0.186], 0.056, CL, 0x8d5a3c, BN.spine, 16);
    for (s = -1; s <= 1; s += 2) { pts = []; for (i = 0; i < 14; i++) { a = i / 14 * Math.PI * 2; pts.push([s * 0.095, 1.060 + Math.cos(a) * 0.058, 0.186 + Math.sin(a) * 0.058]); } strand(S, pts, 0.012, 0.005, SM, L.strap, BN.spine, function (p) { return [0, p[1] - 1.06, p[2] - 0.186]; }, { closed: true }); }
  }
};

// ---- KIRMIZI 2 · KOR: kaynakçı
AGENTS.kor = {
  team: 'red', name: 'KOR', role: txt('Kaynakçı'),
  look: { cloth: 0xffffff, camo: ['#4a4038', '#3c332c', '#574b41', '#2f2822'], strap: 0x2d2119, pad: 0x211c18, glove: 0xa05a28, bright: 0xff6a2c, vest: 0x9e3322, vestDark: 0x6a2318, boot: 0x2b221b, lens: 0x0f1a14, leather: 0x7a4a2a, steel: 0x6c7075, sleeve: 0xa05a28, sleeveMat: SM, cuff: 0x7a4a2a },
  build: function (S, L) {
    var s, i;
    aTorso(S, L.vest, { top: GE, legs: CL, legHex: 0xffffff }, 1.06);
    aLegs(S, { hex: 0xffffff, k: 1.05, boot: L.boot, toe: L.steel, lace: 0x0e0e0e, knee: L.leather, strap: L.strap });
    aArms(S, { hex: L.vest, mat: GE, k: 1.07 });
    for (s = -1; s <= 1; s += 2) {                           // uzun kaynakçı eldiveni
      var FA = s < 0 ? BN.foreL : BN.foreR, UA = FA - 1, AX = s * 0.19;
      S.tube(yRings([[0.892, 0.036, 0.036, 0.036, FA, 0.6, AX, 0.01], [0.905, 0.048, 0.048, 0.048, FA, 1, AX, 0.01], [1.000, 0.058, 0.058, 0.058, FA, 1, AX, 0.01], [1.085, 0.074, 0.074, 0.074, FA, 1, AX, 0.01], [1.090, 0.070, 0.070, 0.070, FA, 0.5, AX, 0.01], [1.070, 0.055, 0.055, 0.055, FA, 0.3, AX, 0.01]]), SM, L.glove, { seg: 14 });
      S.tube(yRings([[1.064, 0.0725, 0.0725, 0.0725, FA, 1, AX, 0.01], [1.078, 0.0755, 0.0755, 0.0755, FA, 1, AX, 0.01]]), SM, L.leather, { seg: 14 });
      S.blob(s * 0.212, 1.435, 0.010, 0.135, 0.130, 0.170, 0.75, SM, L.leather, UA, { su: 14, sv: 8, rz: s * -0.25 });      // deri omuzluk
      for (i = -1; i <= 1; i++) S.blob(s * 0.276, 1.432, 0.010 + i * 0.045, 0.012, 0.014, 0.014, 1, SM, 0xb9a06a, UA, { su: 6, sv: 4 });
    }
    // deri önlük: göğüs + etek
    S.box(0, 1.260, -0.134, 0.250, 0.400, 0.024, SM, L.leather, [BN.spine, BN.chest, 0.7], { b: 0.010, taper: 0.80 });
    for (s = -1; s <= 1; s += 2) S.box(s * 0.100, 0.825, -0.136, 0.150, 0.390, 0.016, SM, L.leather, [BN.hips, s < 0 ? BN.thighL : BN.thighR, 0.55], { b: 0.007, rx: 0.04, ao: 0.86 });
    S.box(0, 0.815, -0.152, 0.200, 0.430, 0.016, SM, L.leather, BN.hips, { b: 0.007, rx: 0.05 });
    S.box(0, 0.625, -0.163, 0.186, 0.012, 0.006, SM, 0x5f3920, BN.hips, { b: 0.002, rx: 0.05 });
    S.box(0, 1.195, -0.150, 0.170, 0.100, 0.014, SM, 0x5f3920, BN.spine, { b: 0.005 });
    for (i = 0; i < 3; i++) S.capsule([-0.050 + i * 0.030, 1.210, -0.160], [-0.052 + i * 0.030, 1.292, -0.158], 0.006, 0.0045, SM, i === 1 ? L.bright : 0x9ea4aa, BN.spine, { seg: 6 });
    strand(S, curve([[-0.092, 1.440, -0.128], [-0.104, 1.500, -0.055], [-0.070, 1.530, 0.045], [0, 1.528, 0.092], [0.070, 1.530, 0.045], [0.104, 1.500, -0.055], [0.092, 1.440, -0.128]], 24), 0.016, 0.007, SM, 0x5f3920, BN.chest, function (p) { return [p[0], 0.4, p[2]]; });
    aBelt(S, 0x4a2d1a, 0xb9a06a, 1.10);
    // kemerde hamlaç
    S.capsule([0.200, 1.010, -0.050], [0.206, 0.850, -0.060], 0.015, 0.013, SM, 0xb9862f, BN.hips, { seg: 8 }); hose(S, [[0.206, 0.850, -0.060], [0.210, 0.800, -0.075], [0.206, 0.775, -0.105]], 0.008, SM, 0xb9862f, BN.hips, { n: 8 });
    // başlık + kaynak maskesi
    aNeck(S, 0x2c2622, CL); aHead(S, 0x2c2622, CL);
    dome(S, { y: 1.700, rx: 0.096, ry: 0.112, rb: 0.112, rf: 0.092, mat: SM, hex: L.leather, rim: function (b) { return 0.10 - 0.62 * Math.min(1, Math.max(0, b) * 2.2); } });
    S.tube(yRings([[1.480, 0.108, 0.104, 0.096, BN.chest, 0.7], [1.515, 0.102, 0.102, 0.098, BN.chest, 1], [1.550, 0.088, 0.092, 0.086, BN.neck, 0.9], [1.572, 0.076, 0.082, 0.070, BN.neck, 0.6]]), CL, L.vestDark, { seg: 16 });
    S.tube(yRings([[1.528, 0.030, 0.020, 0.060, BN.head, 0.7, 0, -0.020], [1.540, 0.062, 0.030, 0.098, BN.head, 0.9, 0, -0.020], [1.575, 0.084, 0.040, 0.116, BN.head, 1, 0, -0.018], [1.640, 0.099, 0.050, 0.126, BN.head, 1, 0, -0.016], [1.730, 0.104, 0.055, 0.128, BN.head, 1, 0, -0.014], [1.790, 0.098, 0.052, 0.118, BN.head, 1, 0, -0.012], [1.818, 0.078, 0.040, 0.094, BN.head, 0.95, 0, -0.010], [1.826, 0.040, 0.020, 0.050, BN.head, 0.8, 0, -0.008]]), SM, L.steel, { seg: 26, e: 2.5 });
    S.box(0, 1.712, -0.143, 0.138, 0.076, 0.022, SM, 0x35383c, BN.head, { b: 0.007 }); S.box(0, 1.712, -0.153, 0.108, 0.046, 0.010, GL, L.lens, BN.head, { b: 0.003 });
    [[-0.066, 0.052, 0.45], [-0.034, 0.085, 0.16], [0, 0.066, 0], [0.034, 0.085, -0.16], [0.066, 0.052, -0.45]].forEach(function (f, n) {     // çeneden yükselen alevler
      function zAt(x, y) { var u = Math.max(0, Math.min(1, (y - 1.540) / 0.100)), rx = 0.062 + 0.037 * Math.sqrt(u), rz = 0.098 + 0.028 * u; return -0.0225 - rz * Math.pow(Math.max(0.02, 1 - Math.pow(Math.abs(x) / rx, 2.5)), 0.4); }
      strand(S, [0, 0.2, 0.4, 0.6, 0.8, 1].map(function (v) { var yy = 1.566 + (f[1] + 0.012) * v, xx = f[0] * (0.92 + 0.14 * v); return [xx, yy, zAt(xx, yy)]; }), function (u) { return 0.017 * Math.sin(Math.PI * (0.22 + 0.78 * u)) + 0.0012; }, 0.003, SM, n % 2 ? 0xffa23a : L.bright, BN.head, function () { return [f[0] * 6, 0, -1]; });
    });
    for (s = -1; s <= 1; s += 2) cyl(S, [s * 0.098, 1.722, -0.010], [s * 0.124, 1.722, -0.010], 0.022, SM, 0x35383c, BN.head, 12);
    // sırt levhası; gaz tüpleri iki yanında: uzun kırmızı, kısa sarı
    S.box(0, 1.225, 0.176, 0.270, 0.400, 0.070, SM, 0x35383c, BN.chest, { b: 0.014 });
    bombPad(S, 0.208, L.leather, L.strap);
    [[-0.172, 0.040, 1.420, L.vest, 0xd8d2c4], [0.172, 0.043, 1.310, 0xc98a2b, 0x3a2c1c]].forEach(function (t) {
      var X = t[0], R = t[1], Y = t[2], Z = 0.186;
      S.tube(yRings([[0.990, R * 0.4, R * 0.4, R * 0.4, BN.chest, 0.6, X, Z], [0.998, R * 0.92, R * 0.92, R * 0.92, BN.chest, 0.8, X, Z], [1.012, R, R, R, BN.chest, 1, X, Z], [Y, R, R, R, BN.chest, 1, X, Z], [Y + 0.036, R * 0.72, R * 0.72, R * 0.72, BN.chest, 1, X, Z], [Y + 0.050, 0.014, 0.014, 0.014, BN.chest, 1, X, Z], [Y + 0.086, 0.012, 0.012, 0.012, BN.chest, 1, X, Z], [Y + 0.088, 0.002, 0.002, 0.002, BN.chest, 1, X, Z]]), SM, t[3], { seg: 16 });
      S.tube(yRings([[Y - 0.080, R + 0.0015, R + 0.0015, R + 0.0015, BN.chest, 1, X, Z], [Y - 0.045, R + 0.0015, R + 0.0015, R + 0.0015, BN.chest, 1, X, Z]]), SM, t[4], { seg: 16 });
      cyl(S, [X, Y + 0.074, Z + 0.008], [X, Y + 0.074, Z + 0.034], 0.018, SM, 0xb9a06a, BN.chest, 12);
      [1.060, 1.270].forEach(function (y) {        // tüpü levhaya bağlayan kelepçeler
        S.tube(yRings([[y - 0.010, R + 0.004, R + 0.004, R + 0.004, BN.chest, 1, X, Z], [y + 0.010, R + 0.004, R + 0.004, R + 0.004, BN.chest, 1, X, Z]]), SM, L.steel, { seg: 16 });
      });
    });
    S.box(0, 1.385, 0.216, 0.150, 0.040, 0.012, GE, L.bright, BN.chest, { b: 0.004 });
    hose(S, [[-0.172, 1.494, 0.200], [-0.216, 1.480, 0.160], [-0.238, 1.340, 0.110], [-0.215, 1.100, 0.050], [-0.150, 1.000, -0.090]], 0.0085, SM, 0xb8301f, BN.chest, { n: 26 });
    hose(S, [[0.172, 1.384, 0.200], [0.220, 1.360, 0.165], [0.240, 1.240, 0.110], [0.220, 1.090, 0.040], [0.202, 1.010, -0.045]], 0.0085, SM, 0x2a2a2a, BN.chest, { n: 26 });
  }
};

// ---- KIRMIZI 3 · ZEHİR: gaz maskeli
AGENTS.zehir = {
  team: 'red', name: 'ZEHİR', role: txt('Sis ve gaz ustası'),
  look: { cloth: 0xffffff, camo: ['#3a2a2a', '#2f2222', '#453232', '#271c1c'], strap: 0x211a18, pad: 0x1c1b1b, glove: 0x231f1e, bright: 0xd03a2c, vest: 0x8c2b22, vestDark: 0x571d18, boot: 0x1b1817, lens: 0xb9e24a },
  build: function (S, L) {
    var s, i;
    aTorso(S, 0xffffff, {}, 1.06); aLegs(S, { hex: 0x8d8482, boot: L.boot, shaft: 0.385, knee: 0 });
    aArms(S, { hex: 0xffffff, k: 1.07, band: L.vest });
    aSkirt(S, 0xffffff, CL, 0.420, 0.040, 1.06);
    // paltonun önü: kırmızı astarlı yakalar, düğmeler
    S.box(0, 1.200, -0.137, 0.030, 0.360, 0.010, GE, L.vest, BN.chest, { b: 0.004 });
    for (s = -1; s <= 1; s += 2) {
      strand(S, curve([[s * 0.026, 1.180, -0.146], [s * 0.062, 1.300, -0.152], [s * 0.092, 1.400, -0.140], [s * 0.112, 1.480, -0.070]], 12), function (u) { return 0.014 + 0.024 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.1)); }, 0.006, CL, L.bright, BN.chest, function (p) { return [p[0] * 0.6, 0.1, p[2]]; });
      for (i = 0; i < 3; i++) S.blob(s * 0.066, 1.100 + i * 0.055, -0.138, 0.017, 0.017, 0.010, 1, SM, 0xa98a4e, BN.spine, { su: 8, sv: 5 });
      // etek kenarında kırmızı şerit
      var TH = s < 0 ? BN.thighL : BN.thighR, pts = [];
      for (i = 0; i < 22; i++) { var a = i / 22 * Math.PI * 2; pts.push([s * 0.086 + Math.cos(a) * 0.1690, 0.436, 0.002 + Math.sin(a) * (Math.sin(a) > 0 ? 0.1815 : 0.1750)]); }
      strand(S, pts, 0.014, 0.004, CL, L.vest, [BN.hips, TH, 0.62], function (p) { return [p[0] - s * 0.086, 0, p[2]]; }, { closed: true });
    }
    // dik yaka
    S.tube(yRings([[1.460, 0.142, 0.124, 0.112, BN.chest, 0.7], [1.500, 0.126, 0.118, 0.104, BN.chest, 1], [1.572, 0.128, 0.126, 0.104, BN.chest, 1], [1.576, 0.118, 0.116, 0.094, BN.chest, 0.6], [1.500, 0.100, 0.096, 0.084, BN.chest, 0.3]]), CL, 0xffffff, { seg: 20, girth: 0.8 });
    crossBelt(S, -1, L.strap, SM, 0.018, 0.012, 1.06); crossBelt(S, 1, L.strap, SM, 0.018, 0.009, 1.06);
    S.box(0, 1.268, -0.152, 0.052, 0.052, 0.014, SM, 0xa98a4e, BN.chest, { b: 0.006, rz: 0.785 }); S.box(0, 1.268, -0.160, 0.030, 0.030, 0.008, SM, L.bright, BN.chest, { b: 0.003, rz: 0.785 });
    aBelt(S, L.strap, 0xa98a4e, 1.14);
    // kemerde sis tüpleri
    [-0.150, -0.098, 0.098, 0.150].forEach(function (x, n) {
      var z = -0.150 + Math.abs(x) * 0.28;
      cyl(S, [x, 0.905, z], [x, 1.010, z], 0.0225, SM, n % 3 ? 0x5e6b3a : 0x7a2a20, BN.hips, 12); cyl(S, [x, 1.010, z], [x, 1.030, z], 0.012, SM, 0x9ea4aa, BN.hips, 8);
      S.tube(yRings([[0.938, 0.0232, 0.0232, 0.0232, BN.hips, 1, x, z], [0.952, 0.0232, 0.0232, 0.0232, BN.hips, 1, x, z]]), SM, 0xe0c04a, { seg: 12 });
    });
    // gaz maskesi
    aNeck(S, L.pad, SM); aHead(S, L.pad, SM, 1.04);
    S.tube(yRings([[1.545, 0.040, 0.020, 0.060, BN.head, 0.7, 0, -0.030], [1.570, 0.070, 0.040, 0.084, BN.head, 1, 0, -0.026], [1.640, 0.083, 0.050, 0.094, BN.head, 1, 0, -0.020], [1.720, 0.086, 0.050, 0.094, BN.head, 1, 0, -0.016], [1.765, 0.076, 0.050, 0.080, BN.head, 0.9, 0, -0.012]]), SM, 0x2b2827, { seg: 20 });
    for (s = -1; s <= 1; s += 2) {
      cyl(S, [s * 0.036, 1.694, -0.090], [s * 0.043, 1.694, -0.132], 0.0335, SM, 0x15110f, BN.head, 20); cyl(S, [s * 0.0425, 1.694, -0.130], [s * 0.0435, 1.694, -0.135], 0.0265, GL, L.lens, BN.head, 20);
      cyl(S, [s * 0.036, 1.592, -0.096], [s * 0.088, 1.572, -0.142], 0.031, SM, 0x4a4643, BN.head, 16); cyl(S, [s * 0.088, 1.572, -0.142], [s * 0.099, 1.568, -0.152], 0.026, SM, L.vest, BN.head, 16);
    }
    S.blob(0, 1.618, -0.118, 0.070, 0.088, 0.060, 0.8, SM, 0x2b2827, BN.head, { su: 14, sv: 8 }); cyl(S, [0, 1.602, -0.138], [0, 1.598, -0.158], 0.023, SM, 0x15110f, BN.head, 14);
    for (i = -1; i <= 1; i++) S.box(i * 0.012, 1.598, -0.1595, 0.004, 0.026, 0.003, SM, 0x6d6662, BN.head, { b: 0.001 });
    aHood(S, 0xffffff, CL);
    var lip = []; for (i = 0; i < 28; i++) { var q = i / 28 * Math.PI * 2; lip.push([Math.cos(q) * 0.111, 1.672 + Math.sin(q) * (Math.sin(q) > 0 ? 0.132 : 0.141), -0.097]); }
    strand(S, lip, 0.009, 0.009, CL, L.vest, BN.head, function (p) { return [p[0], p[1] - 1.672, 0]; }, { closed: true });
    // sırtta düz ped, üstünde yatay gaz haznesi
    S.box(0, 1.262, 0.170, 0.270, 0.330, 0.060, GE, L.strap, BN.chest, { b: 0.018 });
    bombPad(S, 0.198, L.vestDark, 0x15110f);
    cyl(S, [-0.150, 1.392, 0.206], [0.150, 1.392, 0.206], 0.056, SM, 0x5e6b3a, BN.chest, 20);
    for (s = -1; s <= 1; s += 2) {
      cyl(S, [s * 0.150, 1.392, 0.206], [s * 0.176, 1.392, 0.206], 0.026, SM, 0x9ea4aa, BN.chest, 14);
      cyl(S, [s * 0.070, 1.392, 0.206], [s * 0.098, 1.392, 0.206], 0.0578, SM, 0xe0c04a, BN.chest, 20);
    }
    hose(S, [[0.170, 1.398, 0.206], [0.205, 1.440, 0.180], [0.222, 1.410, 0.090], [0.196, 1.320, -0.080], [0.130, 1.200, -0.150]], 0.011, SM, 0x15110f, BN.chest, { n: 28 });
  }
};

// ---- KIRMIZI 4 · BALYOZ: iri yarı ağır silahçı
AGENTS.balyoz = {
  team: 'red', name: 'BALYOZ', role: txt('Ağır silahçı'),
  look: { cloth: 0xffffff, camo: ['#5e5a45', '#49463a', '#747057', '#33312a'], strap: 0x2b211a, pad: 0x1f1b18, glove: 0x2a2320, bright: 0xe2442f, vest: 0x3a2620, vestDark: 0x271a16, boot: 0x2a211a, lens: 0x120f0e, skin: 0xb77f5c, sleeve: 0xb77f5c, sleeveMat: SM, cuff: 0xd9cbb0 },
  build: function (S, L) {
    var s, i, a, pts;
    aTorso(S, L.bright, { top: GE, legs: CL, legHex: 0xffffff }, 1.13);
    aLegs(S, { hex: 0xffffff, k: 1.12, cargo: true, boot: L.boot, lace: 0xb98a5a, shaft: 0.29 });
    aArms(S, { skin: L.skin, bare: 2, k: 1.24 });
    // pazı, ön kol dolgunluğu, dövmeler, bileklikler
    for (s = -1; s <= 1; s += 2) {
      var UA = s < 0 ? BN.armL : BN.armR, FA = UA + 1, AX = s * 0.19;
      S.blob(AX + s * 0.012, 1.405, 0.010, 0.196, 0.250, 0.200, 1, SM, L.skin, UA, { su: 20, sv: 14, rz: s * -0.10 });
      S.blob(AX, 1.295, -0.030, 0.118, 0.170, 0.110, 1, SM, L.skin, UA, { su: 12, sv: 8 });
      S.blob(AX + s * 0.008, 1.070, 0.010, 0.140, 0.180, 0.136, 1, SM, L.skin, FA, { su: 12, sv: 8 });
      for (i = 0; i < 2; i++) { pts = []; for (var j = 0; j < 20; j++) { a = j / 20 * Math.PI * 2; pts.push([AX + Math.cos(a) * 0.0775, 1.236 + i * 0.026 + Math.sin(a * 5) * 0.006, 0.007 + Math.sin(a) * 0.080]); } strand(S, pts, 0.006, 0.002, SM, 0x3a3438, UA, function (p) { return [p[0] - AX, 0, p[2]]; }, { closed: true, seg: 6 }); }
      wrapRings(S, AX, 0.010, 0.905, 0.985, 0.052, 0.062, 4, GE, 0xd9cbb0, FA);
    }
    // kolsuz deri yelek: önü açık
    for (s = -1; s <= 1; s += 2) {
      var P = [];
      for (i = 0; i <= 10; i++) { var u = i / 10, y = 1.015 + 0.470 * u, aa = -Math.PI / 2 + s * (0.60 - 0.12 * u), pp = bodyPoint(aa, y, 0.012, 1.13); P.push(pp); }
      strand(S, P, function (q) { return 0.064 - 0.034 * q; }, 0.012, SM, L.vest, [BN.spine, BN.chest, 0.7], fromAxis, { seg: 10 });
    }
    S.tube(yRings([[1.000, 0.190, 0.146, 0.020, BN.hips, 0.6], [1.006, 0.202, 0.156, 0.030, BN.hips, 1], [1.160, 0.190, 0.146, 0.030, BN.spine, 1], [1.300, 0.204, 0.158, 0.030, BN.chest, 1], [1.420, 0.196, 0.150, 0.030, BN.chest, 1], [1.480, 0.150, 0.124, 0.040, BN.chest, 1], [1.505, 0.112, 0.100, 0.040, BN.chest, 0.8]]), SM, L.vest, { seg: 22 });
    S.box(0, 1.400, 0.160, 0.170, 0.060, 0.012, GE, L.bright, BN.chest, { b: 0.004 });
    bombPad(S, 0.160, 0x4a3026, L.strap);
    // omuzdan sarkan mermi şeridi
    crossBelt(S, -1, 0x2a2520, SM, 0.026, 0.026, 1.13, 0xd0a24a);
    aBelt(S, L.strap, 0xc9a04a, 1.16); S.blob(0, 1.007, -0.168, 0.082, 0.056, 0.016, 0.7, SM, 0xc9a04a, BN.hips, { su: 14, sv: 6 });
    aHolster(S, L.pad, L.strap, 1.12);
    // zincir kolye
    pts = []; for (i = 0; i <= 18; i++) { a = Math.PI * (1 + i / 18); pts.push([Math.cos(a) * 0.088, 1.482 + Math.sin(a) * 0.100, -0.078 - Math.sin(-a) * 0.062]); }
    for (i = 0; i < 18; i++) S.blob(pts[i][0], pts[i][1], pts[i][2] - 0.006, 0.017, 0.012, 0.009, 0.9, SM, i % 2 ? 0xd8b358 : 0xb38f3f, BN.chest, { su: 7, sv: 4, rz: (i - 9) * 0.16 });
    // baş: kalın boyun, bandana, gözlük, sakal
    S.tube(yRings([[1.455, 0.112, 0.104, 0.090, BN.chest, 0.8, 0, 0.012], [1.500, 0.088, 0.088, 0.074, BN.neck, 0.9, 0, 0.014], [1.560, 0.074, 0.080, 0.064, [BN.neck, BN.head, 0.5], 0.9, 0, 0.010], [1.620, 0.072, 0.082, 0.060, BN.head, 1, 0, 0]]), SM, L.skin, { seg: 16 });
    aHead(S, L.skin, SM, 1.04); aFace(S, L.skin);
    dome(S, { y: 1.722, rx: 0.086, ry: 0.092, rb: 0.108, rf: 0.095, z: -0.006, mat: GE, hex: L.bright, rim: function (b) { return 0.06 - Math.max(0, b) * 0.35; } });
    S.tube(yRings([[1.716, 0.082, 0.102, 0.088, BN.head, 0.7, 0, -0.008], [1.720, 0.089, 0.110, 0.097, BN.head, 1, 0, -0.008], [1.744, 0.089, 0.109, 0.097, BN.head, 1, 0, -0.008], [1.748, 0.082, 0.102, 0.088, BN.head, 0.7, 0, -0.008]]), GE, 0xb93423, { seg: 20 });
    S.blob(0, 1.712, 0.106, 0.040, 0.036, 0.032, 0.9, CL, L.bright, BN.head, { su: 8, sv: 6 });
    for (s = -1; s <= 1; s += 2) strand(S, curve([[s * 0.008, 1.708, 0.112], [s * 0.030, 1.650, 0.146], [s * 0.046, 1.580, 0.150]], 8), function (u) { return 0.010 + 0.014 * u; }, 0.004, CL, L.bright, BN.head, function () { return [0, 0.2, 1]; });
    for (s = -1; s <= 1; s += 2) { S.blob(s * 0.034, 1.688, -0.094, 0.058, 0.040, 0.022, 0.65, GL, L.lens, BN.head, { su: 12, sv: 6, ry: s * -0.28 }); S.capsule([s * 0.062, 1.698, -0.082], [s * 0.082, 1.690, 0.000], 0.0032, 0.0032, SM, 0xc9a04a, BN.head, { seg: 5 }); }
    S.capsule([-0.030, 1.703, -0.104], [0.030, 1.703, -0.104], 0.0034, 0.0034, SM, 0xc9a04a, BN.head, { seg: 5 });
    var hair = 0x2a1a12;
    S.blob(0, 1.572, -0.076, 0.124, 0.100, 0.088, 0.85, SM, hair, BN.head, { su: 14, sv: 8 }); S.blob(0, 1.520, -0.092, 0.092, 0.110, 0.062, 0.9, SM, hair, BN.head, { su: 12, sv: 8, rx: 0.15 });
    for (s = -1; s <= 1; s += 2) { S.blob(s * 0.060, 1.612, -0.040, 0.036, 0.090, 0.070, 0.9, SM, hair, BN.head, { su: 9, sv: 6 }); S.blob(s * 0.022, 1.618, -0.104, 0.050, 0.020, 0.026, 0.9, SM, hair, BN.head, { su: 9, sv: 5, rz: s * -0.30 }); }
    // balyoz: sapı sırtın sağ yanında, başı omzun arkasında
    S.capsule([0.196, 0.800, 0.196], [0.158, 1.500, 0.206], 0.0155, 0.0155, SM, 0x7a5230, BN.chest, { seg: 10 });
    S.capsule([0.196, 0.800, 0.196], [0.190, 0.910, 0.198], 0.018, 0.018, SM, L.strap, BN.chest, { seg: 10 });
    S.box(0.156, 1.540, 0.207, 0.250, 0.105, 0.105, SM, 0x7b8188, BN.chest, { b: 0.018, rz: -0.05 });
    [-1, 1].forEach(function (d) { S.box(0.156 + d * 0.110, 1.540 - d * 0.0055, 0.207, 0.026, 0.112, 0.112, SM, L.bright, BN.chest, { b: 0.010, rz: -0.05 }); });
    [1.070, 1.370].forEach(function (y) { var x = 0.158 + (1.5 - y) * 0.054; strand(S, curve([[x - 0.050, y, 0.160], [x - 0.020, y, 0.222], [x + 0.014, y, 0.222], [x + 0.034, y, 0.160]], 10), 0.014, 0.005, SM, L.strap, BN.chest, function () { return [0, 0, 1]; }); });
  }
};

return AGENTS;
})();
var AGENT_IDS = { blue: ['kalkan', 'poyraz', 'derin', 'devre'], red: ['akrep', 'kor', 'zehir', 'balyoz'] };   // envanterdeki sıra

// eller, kollar ve kumaş da ajanın renklerini kullansın
Object.keys(AGENTS).forEach(function (id) { SOLDIER_LOOK[id] = AGENTS[id].look; });

function buildAgentGeometry(id) {
  var S = new ShapeBuilder();
  AGENTS[id].build(S, AGENTS[id].look);
  return S.build(true);
}
