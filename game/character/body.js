/* BASIC-STRIKE · Karakter: iskelet ve gövde
   Kemiklerin yeri, üniforma, yelek, kask, bot ve isabet kutuları. Ölçüler metredir;
   asker -Z yönüne bakar, sağ tarafı +X'tir. */
'use strict';

// --- iskelet: [ad, bağlı olduğu kemik, eklemin yeri x, y, z] ---
var SOLDIER_BONES = [
  ['hips', -1, 0, 0.97, 0], ['spine', 0, 0, 1.10, 0], ['chest', 1, 0, 1.26, 0.01], ['neck', 2, 0, 1.50, 0.015], ['head', 3, 0, 1.585, 0],
  ['armL', 2, -0.19, 1.445, 0.01], ['foreL', 5, -0.19, 1.155, 0.01], ['handL', 6, -0.19, 0.895, 0.01],
  ['armR', 2, 0.19, 1.445, 0.01], ['foreR', 8, 0.19, 1.155, 0.01], ['handR', 9, 0.19, 0.895, 0.01],
  ['thighL', 0, -0.10, 0.93, 0], ['shinL', 11, -0.10, 0.505, 0], ['footL', 12, -0.10, 0.09, 0],
  ['thighR', 0, 0.10, 0.93, 0], ['shinR', 14, 0.10, 0.505, 0], ['footR', 15, 0.10, 0.09, 0]
];
var BN = {};      // kemik adı -> sırası
(function () { for (var i = 0; i < SOLDIER_BONES.length; i++) BN[SOLDIER_BONES[i][0]] = i; })();
var ARM_UPPER = 0.29, ARM_FORE = 0.26, LEG_THIGH = 0.425, LEG_SHIN = 0.415, ANKLE_H = 0.09;

// mermi bu kutulara çarpar (görünmezler). [kemik, bölge, genişlik, yükseklik, derinlik, merkez x, y, z]
var SOLDIER_HITBOXES = [
  ['head', 'head', 0.235, 0.29, 0.27, 0, 1.685, -0.005], ['neck', 'body', 0.13, 0.10, 0.13, 0, 1.52, 0.01],
  ['chest', 'body', 0.42, 0.30, 0.34, 0, 1.33, 0.005], ['spine', 'body', 0.38, 0.20, 0.31, 0, 1.12, 0], ['hips', 'body', 0.36, 0.17, 0.27, 0, 0.95, 0],
  ['armL', 'body', 0.14, 0.33, 0.14, -0.19, 1.32, 0.01], ['foreL', 'body', 0.11, 0.27, 0.11, -0.19, 1.02, 0.01],
  ['armR', 'body', 0.14, 0.33, 0.14, 0.19, 1.32, 0.01], ['foreR', 'body', 0.11, 0.27, 0.11, 0.19, 1.02, 0.01],
  ['thighL', 'leg', 0.18, 0.42, 0.19, -0.10, 0.70, 0], ['shinL', 'leg', 0.14, 0.42, 0.15, -0.10, 0.30, 0], ['footL', 'leg', 0.11, 0.10, 0.28, -0.10, 0.05, -0.055],
  ['thighR', 'leg', 0.18, 0.42, 0.19, 0.10, 0.70, 0], ['shinR', 'leg', 0.14, 0.42, 0.15, 0.10, 0.30, 0], ['footR', 'leg', 0.11, 0.10, 0.28, 0.10, 0.05, -0.055]
];
var soldierHitGeos = null, soldierHitMat = new THREE.MeshBasicMaterial();

function yRings(list) {          // [y, yan, arka, ön, kemik, ao, x, z]
  var out = [];
  for (var i = 0; i < list.length; i++) {
    var q = list[i];
    out.push({ c: [q[6] || 0, q[0], q[7] || 0], r: [q[1], q[2], q[3]], w: q[4], ao: q[5] || 1 });
  }
  return out;
}

/* dirsek: kol bükülünce kumaş içe çöker; eklemdeki küre o boşluğu doldurur. pad verilirse dirseklik de bu küreye
   oturan bir kaptır, kol ne kadar bükülürse bükülsün koldan ayrılmaz. k: kolun kalınlığı */
function elbowJoint(S, x, bone, mat, hex, k, pad) {
  S.blob(x, 1.155, 0.010, 0.108 * k, 0.108 * k, 0.108 * k, 1, mat, hex, bone, { su: 12, sv: 8 });
  if (!pad) return;
  S.blob(x, 1.150, 0.010 + 0.026 * k, 0.092 * k, 0.110 * k, 0.078 * k, 0.72, 2, pad, bone, { su: 12, sv: 7 });
  S.blob(x, 1.150, 0.010 + 0.046 * k, 0.056 * k, 0.066 * k, 0.050 * k, 0.6, 2, pad, bone, { su: 10, sv: 5, ao: 1.5 });
}

function buildSoldierGeometry(team) {
  var L = SOLDIER_LOOK[team], S = new ShapeBuilder(), red = team === 'red';
  var CL = 0, GE = 1, SM = 2, GL = 3, W = L.cloth;
  var hs = [BN.hips, BN.spine, 0.5], sc = [BN.spine, BN.chest, 0.5];

  // --- gövde: pantolon üstü ve gömlek ---
  S.tube(yRings([
    [0.835, 0.03, 0.04, 0.04, BN.hips, 0.6], [0.865, 0.115, 0.095, 0.085, BN.hips, 0.7], [0.92, 0.168, 0.122, 0.108, BN.hips, 0.9],
    [0.98, 0.170, 0.122, 0.114, BN.hips], [1.04, 0.160, 0.112, 0.110, hs, 0.85]
  ]), CL, W, { seg: 16, girth: 0.9 });
  S.tube(yRings([
    [1.01, 0.166, 0.118, 0.118, hs, 0.7], [1.08, 0.158, 0.110, 0.116, BN.spine, 0.85], [1.16, 0.158, 0.112, 0.120, sc], [1.26, 0.172, 0.122, 0.128, BN.chest],
    [1.35, 0.186, 0.128, 0.126, BN.chest], [1.42, 0.182, 0.118, 0.110, BN.chest], [1.465, 0.145, 0.098, 0.088, BN.chest], [1.50, 0.092, 0.076, 0.070, BN.chest, 0.85], [1.52, 0.070, 0.068, 0.062, [BN.chest, BN.neck, 0.5], 0.7]
  ]), CL, W, { seg: 16, girth: 0.9 });

  // --- plaka taşıyıcı yelek ---
  S.tube(yRings([
    [1.075, 0.170, 0.128, 0.132, BN.spine, 0.6], [1.085, 0.186, 0.142, 0.146, BN.spine, 0.85], [1.16, 0.188, 0.144, 0.150, sc], [1.24, 0.196, 0.150, 0.154, BN.chest],
    [1.30, 0.200, 0.150, 0.150, BN.chest], [1.315, 0.186, 0.138, 0.138, BN.chest, 0.6]
  ]), GE, L.vestDark, { seg: 16, e: 2.5, girth: 1.1 });
  S.box(0, 1.285, -0.142, 0.275, 0.315, 0.058, GE, L.vest, BN.chest, { b: 0.022, taper: 0.88 });
  S.box(0, 1.285, 0.146, 0.290, 0.330, 0.060, GE, L.vest, BN.chest, { b: 0.022, taper: 0.90 });
  for (var s = -1; s <= 1; s += 2) {        // omuz askıları
    S.tube([
      { c: [s * 0.088, 1.405, -0.150], r: [0.030, 0.010] }, { c: [s * 0.098, 1.468, -0.098], r: [0.032, 0.012] }, { c: [s * 0.106, 1.502, -0.030], r: [0.034, 0.013] },
      { c: [s * 0.106, 1.503, 0.040], r: [0.034, 0.013] }, { c: [s * 0.098, 1.466, 0.110], r: [0.032, 0.012] }, { c: [s * 0.088, 1.405, 0.156], r: [0.030, 0.010] }
    ], GE, L.vest, { seg: 8, e: 3, u: [1, 0, 0], v: [0, 0.8, -0.6], w: BN.chest, girth: 0.15 });
  }
  // şarjör cepleri, üstlerinden görünen şarjörler
  for (var m = -1; m <= 1; m++) {
    S.box(m * 0.084, 1.175, -0.186, 0.074, 0.120, 0.042, GE, L.vestDark, [BN.spine, BN.chest, 0.5], { b: 0.010 });
    S.box(m * 0.084, 1.245, -0.186, 0.052, 0.045, 0.026, SM, L.pad, [BN.spine, BN.chest, 0.6], { b: 0.006 });
    S.box(m * 0.084, 1.212, -0.209, 0.030, 0.052, 0.006, GE, L.strap, [BN.spine, BN.chest, 0.5], { b: 0.002 });
  }
  S.box(0, 1.372, -0.173, 0.120, 0.052, 0.012, GE, L.bright, BN.chest, { b: 0.004 });           // takım arması (göğüs)
  S.box(0, 1.372, 0.179, 0.150, 0.060, 0.010, GE, L.bright, BN.chest, { b: 0.004 });            // takım arması (sırt)
  S.box(-0.152, 1.345, -0.128, 0.050, 0.115, 0.036, SM, L.pad, BN.chest, { b: 0.008, ry: 0.35 });   // telsiz
  S.capsule([-0.165, 1.40, -0.120], [-0.172, 1.545, -0.085], 0.0055, 0.004, SM, L.pad, BN.chest, { seg: 5 });
  S.box(0.182, 1.150, -0.050, 0.038, 0.115, 0.080, GE, L.vestDark, BN.spine, { b: 0.012 });     // yan cep
  S.blob(0, 1.250, 0.196, 0.225, 0.270, 0.075, 0.45, GE, L.strap, BN.chest, { su: 12, sv: 6 });  // sırt çantası (ince)
  S.box(0, 1.215, 0.238, 0.150, 0.105, 0.022, GE, L.strap, BN.chest, { b: 0.010, ao: 0.85 });

  // --- kemer ve kılıf ---
  S.tube(yRings([[0.982, 0.176, 0.128, 0.120, BN.hips, 0.6], [0.986, 0.184, 0.136, 0.130, BN.hips], [1.028, 0.182, 0.134, 0.130, hs], [1.032, 0.172, 0.124, 0.120, hs, 0.6]]), GE, L.strap, { seg: 16, girth: 1 });
  S.box(0, 1.006, -0.134, 0.056, 0.042, 0.014, SM, L.pad, BN.hips, { b: 0.005 });
  S.box(-0.168, 0.945, 0.060, 0.055, 0.125, 0.110, GE, L.vestDark, BN.hips, { b: 0.018 });
  S.box(0.196, 0.800, -0.005, 0.034, 0.175, 0.085, SM, L.pad, BN.thighR, { b: 0.012, rx: 0.06 });
  S.box(0.200, 0.900, 0.018, 0.026, 0.060, 0.045, SM, L.boot, BN.thighR, { b: 0.008, rx: 0.25 });
  S.tube(yRings([[0.752, 0.094, 0.101, 0.099, BN.thighR, 1, 0.10], [0.778, 0.095, 0.102, 0.100, BN.thighR, 1, 0.10]]), GE, L.strap, { seg: 12, girth: 0.6 });

  // --- bacaklar, botlar, dizlikler ---
  for (s = -1; s <= 1; s += 2) {
    var TH = s < 0 ? BN.thighL : BN.thighR, SH = s < 0 ? BN.shinL : BN.shinR, FT = s < 0 ? BN.footL : BN.footR, X = s * 0.10;
    S.tube(yRings([
      [0.985, 0.030, 0.035, 0.035, [BN.hips, TH, 0.5], 0.8, X], [0.965, 0.072, 0.082, 0.076, [BN.hips, TH, 0.6], 0.85, X], [0.91, 0.091, 0.103, 0.092, [BN.hips, TH, 0.8], 0.9, X],
      [0.82, 0.090, 0.099, 0.095, TH, 1, X], [0.72, 0.082, 0.089, 0.089, TH, 1, X], [0.62, 0.073, 0.079, 0.081, TH, 1, X], [0.555, 0.067, 0.071, 0.077, [TH, SH, 0.2], 0.92, X],
      [0.505, 0.066, 0.068, 0.075, [TH, SH, 0.5], 0.85, X], [0.455, 0.064, 0.072, 0.069, [TH, SH, 0.85], 0.92, X], [0.375, 0.064, 0.080, 0.062, SH, 1, X, 0.004], [0.295, 0.060, 0.073, 0.058, SH, 1, X, 0.004],
      [0.215, 0.060, 0.066, 0.060, SH, 0.95, X], [0.175, 0.066, 0.071, 0.066, SH, 0.9, X], [0.155, 0.056, 0.060, 0.056, SH, 0.5, X]
    ]), CL, W, { seg: 12, girth: 0.55 });
    S.box(X + s * 0.092, 0.715, 0.008, 0.030, 0.150, 0.115, CL, W, TH, { b: 0.012, ao: 0.93 });       // kargo cebi
    S.box(X + s * 0.097, 0.782, 0.008, 0.032, 0.034, 0.122, CL, W, TH, { b: 0.008, ao: 0.8 });
    S.blob(X, 0.500, -0.066, 0.108, 0.150, 0.054, 0.55, SM, L.pad, SH, { su: 10, sv: 6 });               // dizlik
    S.blob(X, 0.505, -0.088, 0.072, 0.080, 0.026, 0.5, SM, L.strap, SH, { su: 8, sv: 4 });
    S.tube(yRings([[0.440, 0.067, 0.077, 0.070, SH, 1, X], [0.458, 0.067, 0.076, 0.071, SH, 1, X]]), GE, L.strap, { seg: 12, girth: 0.5 });
    // bot: konç + ayak + taban
    S.tube(yRings([[0.235, 0.040, 0.044, 0.040, SH, 0.5, X], [0.225, 0.051, 0.057, 0.050, SH, 0.8, X], [0.15, 0.050, 0.056, 0.052, [SH, FT, 0.3], 1, X], [0.095, 0.050, 0.060, 0.060, [SH, FT, 0.8], 1, X], [0.05, 0.048, 0.062, 0.070, FT, 0.9, X]]), SM, L.boot, { seg: 12, girth: 0.4 });
    S.tube([
      { c: [X, 0.050, 0.0735], r: [0.0005, 0.0005, 0.0005] }, { c: [X, 0.050, 0.072], r: [0.020, 0.022, 0.030] }, { c: [X, 0.052, 0.062], r: [0.038, 0.036, 0.040] }, { c: [X, 0.056, 0.020], r: [0.045, 0.044, 0.045] }, { c: [X, 0.056, -0.050], r: [0.047, 0.042, 0.045] },
      { c: [X, 0.050, -0.110], r: [0.050, 0.030, 0.040] }, { c: [X, 0.046, -0.160], r: [0.046, 0.024, 0.036] }, { c: [X, 0.042, -0.188], r: [0.030, 0.015, 0.028] }, { c: [X, 0.040, -0.196], r: [0.008, 0.005, 0.010] }, { c: [X, 0.039, -0.1975], r: [0.0005, 0.0005, 0.0005] }
    ], SM, L.boot, { seg: 12, u: [1, 0, 0], v: [0, 1, 0], w: FT, e: 2.4, girth: 0.3 });
    S.tube([
      { c: [X, 0.013, 0.080], r: [0.0005, 0.0005] }, { c: [X, 0.013, 0.078], r: [0.028, 0.012] }, { c: [X, 0.013, 0.066], r: [0.043, 0.013] }, { c: [X, 0.013, -0.020], r: [0.046, 0.013] }, { c: [X, 0.013, -0.100], r: [0.055, 0.013] },
      { c: [X, 0.013, -0.165], r: [0.050, 0.013] }, { c: [X, 0.015, -0.200], r: [0.026, 0.011] }, { c: [X, 0.015, -0.203], r: [0.0005, 0.0005] }
    ], SM, 0x121212, { seg: 10, u: [1, 0, 0], v: [0, 1, 0], w: FT, e: 5, girth: 0.3 });
    for (m = 0; m < 4; m++) S.box(X, 0.098 + m * 0.032, -0.055 + m * 0.002 - (m === 0 ? 0.012 : 0), 0.044, 0.006, 0.014, SM, 0x0e0e0e, m ? SH : FT, { b: 0.002 });   // bağcıklar
  }

  // --- kollar ---
  for (s = -1; s <= 1; s += 2) {
    var UA = s < 0 ? BN.armL : BN.armR, FA = s < 0 ? BN.foreL : BN.foreR, AX = s * 0.19, Z = 0.01;
    S.tube(yRings([
      [1.513, 0.0005, 0.0005, 0.0005, [BN.chest, UA, 0.6], 1, AX - s * 0.014, Z], [1.512, 0.018, 0.020, 0.020, [BN.chest, UA, 0.6], 1, AX - s * 0.014, Z], [1.500, 0.045, 0.050, 0.048, [BN.chest, UA, 0.6], 1, AX - s * 0.010, Z], [1.465, 0.068, 0.072, 0.070, [BN.chest, UA, 0.75], 1, AX - s * 0.004, Z], [1.405, 0.073, 0.075, 0.074, UA, 1, AX, Z],
      [1.33, 0.066, 0.068, 0.070, UA, 1, AX, Z], [1.25, 0.059, 0.060, 0.062, UA, 1, AX, Z], [1.195, 0.055, 0.056, 0.057, [UA, FA, 0.2], 0.92, AX, Z], [1.155, 0.054, 0.056, 0.054, [UA, FA, 0.5], 0.85, AX, Z],
      [1.115, 0.054, 0.054, 0.055, [UA, FA, 0.8], 0.92, AX, Z], [1.05, 0.053, 0.053, 0.053, FA, 1, AX, Z], [0.98, 0.046, 0.046, 0.046, FA, 1, AX, Z], [0.925, 0.041, 0.041, 0.041, FA, 0.95, AX, Z], [0.905, 0.043, 0.043, 0.043, FA, 0.85, AX, Z], [0.898, 0.030, 0.030, 0.030, FA, 0.5, AX, Z]
    ]), CL, W, { seg: 12, girth: 0.42 });
    S.tube(yRings([[1.312, 0.066, 0.068, 0.070, UA, 0.6, AX, Z], [1.316, 0.071, 0.073, 0.075, UA, 1, AX, Z], [1.362, 0.074, 0.076, 0.078, UA, 1, AX, Z], [1.366, 0.069, 0.071, 0.073, UA, 0.6, AX, Z]]), GE, L.bright, { seg: 12, girth: 0.45 });   // takım kol bandı
    elbowJoint(S, AX, FA, CL, W, 1, L.pad);
  }

  // --- boyun ve baş: ense omuza doğru genişler, mavide boyunluk çeneye kadar çıkar (kırmızıda atkı) ---
  S.tube(yRings([[1.452, 0.168, 0.104, 0.094, BN.chest, 0.8, 0, 0.010], [1.474, 0.148, 0.100, 0.088, BN.chest, 1, 0, 0.012], [1.500, 0.110, 0.092, 0.080, BN.chest, 1, 0, 0.012], [1.526, 0.086, 0.084, 0.072, [BN.chest, BN.neck, 0.5], 0.9, 0, 0.010], [1.550, 0.072, 0.074, 0.064, BN.neck, 0.75, 0, 0.008]]), CL, W, { seg: 16, girth: 0.8 });
  if (!red) S.tube(yRings([
    [1.506, 0.090, 0.088, 0.082, [BN.chest, BN.neck, 0.4], 0.6, 0, 0.004], [1.518, 0.101, 0.099, 0.097, [BN.chest, BN.neck, 0.5], 0.95, 0, 0.002], [1.534, 0.095, 0.094, 0.094, BN.neck, 0.8, 0, 0], [1.548, 0.095, 0.096, 0.097, BN.neck, 1, 0, -0.004],
    [1.563, 0.084, 0.088, 0.090, [BN.neck, BN.head, 0.5], 0.8, 0, -0.008], [1.580, 0.082, 0.089, 0.091, [BN.neck, BN.head, 0.8], 1, 0, -0.012], [1.598, 0.077, 0.088, 0.087, BN.head, 1, 0, -0.016], [1.603, 0.066, 0.078, 0.074, BN.head, 0.5, 0, -0.016]
  ]), GE, L.strap, { seg: 16, girth: 0.6, uv: 5 });
  S.tube(yRings([[1.465, 0.078, 0.078, 0.072, BN.chest, 0.6, 0, 0.01], [1.51, 0.066, 0.068, 0.062, BN.neck, 0.7, 0, 0.012], [1.56, 0.060, 0.064, 0.058, [BN.neck, BN.head, 0.5], 0.75, 0, 0.008], [1.61, 0.062, 0.070, 0.060, BN.head, 0.8, 0, 0]]), red ? CL : GE, L.hood, { seg: 12, girth: 0.4 });
  S.tube(yRings([
    [1.553, 0.012, 0.020, 0.030, BN.head, 0.8, 0, -0.045], [1.560, 0.038, 0.040, 0.044, BN.head, 0.85, 0, -0.040], [1.585, 0.056, 0.062, 0.058, BN.head, 0.95, 0, -0.030], [1.615, 0.066, 0.080, 0.070, BN.head, 1, 0, -0.022],
    [1.650, 0.072, 0.092, 0.080, BN.head, 1, 0, -0.016], [1.690, 0.076, 0.098, 0.082, BN.head, 1, 0, -0.012], [1.730, 0.076, 0.098, 0.080, BN.head, 1, 0, -0.010], [1.770, 0.062, 0.080, 0.066, BN.head, 1, 0, -0.008], [1.795, 0.030, 0.040, 0.032, BN.head, 1, 0, -0.006]
  ]), red ? SM : GE, red ? L.skin : L.hood, { seg: 14, girth: 0.5 });
  if (!red) S.blob(0, 1.640, -0.103, 0.034, 0.050, 0.036, 0.9, GE, L.hood, BN.head, { su: 8, sv: 5, rx: -0.25 });   // burun
  if (red) {                                 // yüzü saran atkı
    S.tube(yRings([
      [1.500, 0.095, 0.095, 0.090, BN.chest, 0.7, 0, 0], [1.520, 0.106, 0.104, 0.104, [BN.chest, BN.neck, 0.5], 0.95, 0, -0.004], [1.548, 0.094, 0.096, 0.100, BN.neck, 0.8, 0, -0.010], [1.566, 0.088, 0.092, 0.100, [BN.neck, BN.head, 0.6], 1, 0, -0.014],
      [1.592, 0.080, 0.088, 0.092, BN.head, 0.85, 0, -0.016], [1.620, 0.079, 0.092, 0.092, BN.head, 1, 0, -0.016], [1.645, 0.080, 0.096, 0.100, BN.head, 1, 0, -0.016], [1.662, 0.079, 0.095, 0.102, BN.head, 1, 0, -0.016], [1.669, 0.070, 0.088, 0.080, BN.head, 0.5, 0, -0.016]
    ]), CL, L.hood, { seg: 14, girth: 0.5, uv: 3 });
  }
  // gözlük: çerçeve + cam + kayış
  S.tube([
    { c: [0, 1.692, -0.072], r: [0.086, 0.036], w: BN.head, ao: 0.7 }, { c: [0, 1.692, -0.096], r: [0.080, 0.036], w: BN.head }, { c: [0, 1.691, -0.112], r: [0.068, 0.031], w: BN.head }, { c: [0, 1.691, -0.114], r: [0.058, 0.024], w: BN.head, ao: 0.6 }
  ], SM, L.pad, { seg: 16, e: 3, u: [1, 0, 0], v: [0, 1, 0], girth: 0.4 });
  S.blob(0, 1.691, -0.106, 0.128, 0.052, 0.030, 0.55, GL, L.lens, BN.head, { su: 12, sv: 5 });
  S.tube(yRings([[1.682, 0.083, 0.100, 0.070, BN.head, 1, 0, -0.006], [1.704, 0.084, 0.101, 0.070, BN.head, 1, 0, -0.006]]), GE, L.strap, { seg: 14, girth: 0.5 });

  // --- kask: kulak hizası yüksek kesim, ray, ön takoz ---
  var rows = 7, cols = 20, base = S.pos.length / 3, hc = shapeColor(L.helmet), i, j;
  for (i = -1; i <= rows; i++) for (j = 0; j <= cols; j++) {
    var a = j / cols * Math.PI * 2, back = Math.sin(a), side = Math.abs(Math.cos(a));
    var rim = 0.10 + side * side * 0.14 - Math.max(0, back) * 0.42 * (1 - side * 0.6);      // kenarın yüksekliği (açı)
    var al = rim + (Math.PI / 2 - rim) * (Math.max(0, i) / rows), k = i < 0 ? 0.93 : 1;
    var ca = Math.pow(Math.cos(al), 0.86), px = 0.106 * k * ca * Math.cos(a), pz = (back > 0 ? 0.128 : 0.116) * k * ca * back, py = 0.112 * Math.sin(al);
    var nn = new THREE.Vector3(px / (0.106 * 0.106), py / (0.112 * 0.112), pz / (0.125 * 0.125)).normalize();
    S.vert(px, 1.712 + py, pz - 0.004, nn.x, nn.y, nn.z, j / cols * 1.4, i / rows * 0.4, hc, i < 0 ? 0.35 : (i === 0 ? 0.8 : 1), BN.head);
  }
  for (i = 0; i <= rows; i++) for (j = 0; j < cols; j++) {
    var v0 = base + i * (cols + 1) + j, v2 = v0 + cols + 1;
    S.tri(GE, v0, v2, v0 + 1); S.tri(GE, v0 + 1, v2, v2 + 1);
  }
  for (s = -1; s <= 1; s += 2) {
    S.box(s * 0.108, 1.752, 0.004, 0.012, 0.022, 0.105, SM, L.pad, BN.head, { b: 0.004, rz: s * 0.18 });         // yan ray
    S.box(s * 0.085, 1.790, 0.030, 0.008, 0.036, 0.056, GE, L.bright, BN.head, { b: 0.003, rz: s * 0.78 });      // takım arması
    S.blob(s * 0.094, 1.672, 0.010, 0.040, 0.080, 0.066, 0.6, SM, L.pad, BN.head, { su: 10, sv: 6 });             // kulaklık
    S.capsule([s * 0.084, 1.690, -0.030], [s * 0.058, 1.590, -0.058], 0.0052, 0.0052, GE, L.strap, BN.head, { seg: 5 });   // çene kayışı
    S.capsule([s * 0.058, 1.590, -0.058], [0, 1.560, -0.086], 0.0055, 0.0055, GE, L.strap, BN.head, { seg: 5 });
  }
  S.box(0, 1.772, -0.114, 0.042, 0.040, 0.018, SM, L.pad, BN.head, { b: 0.005, rx: 0.38 });       // gece görüş takozu
  S.capsule([-0.092, 1.650, -0.010], [-0.066, 1.608, -0.080], 0.004, 0.004, SM, L.pad, BN.head, { seg: 5 });   // mikrofon kolu
  S.blob(-0.052, 1.602, -0.094, 0.026, 0.018, 0.018, 0.8, SM, 0x101010, BN.head, { su: 6, sv: 4 });

  return S.build(true);
}

var SOLDIER_GEO = {};
// look: 'blue', 'red' klasik asker ya da bir ajan (agents.js)
function soldierGeometry(look) {
  var g = SOLDIER_GEO[look];
  if (!g) {
    g = SOLDIER_GEO[look] = AGENTS[look] && look !== 'blue' && look !== 'red' ? buildAgentGeometry(look) : buildSoldierGeometry(look);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.6);      // yere düşen gövde de görünür kalsın
    g.boundingBox = new THREE.Box3(new THREE.Vector3(-2, -1, -2), new THREE.Vector3(2, 3, 2));
  }
  return g;
}

// iskelet + gövde + isabet kutuları. t: bot ya da uzak oyuncu kaydı
function buildSoldierBody(t, look) {
  var bones = [], i, b;
  for (i = 0; i < SOLDIER_BONES.length; i++) {
    var d = SOLDIER_BONES[i], p = d[1] < 0 ? [0, 0, 0, 0, 0] : SOLDIER_BONES[d[1]];
    b = new THREE.Bone();
    b.position.set(d[2] - p[2], d[3] - p[3], d[4] - p[4]);
    if (d[1] >= 0) bones[d[1]].add(b);
    bones.push(b);
  }
  var geo = soldierGeometry(look), mesh = new THREE.SkinnedMesh(geo, soldierMats(geo, look, 'skin'));
  mesh.userData.noHit = true;
  mesh.castShadow = true;
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
  t.group.add(mesh);
  t.bones = bones; t.body = mesh;
  if (!soldierHitGeos) {
    soldierHitGeos = SOLDIER_HITBOXES.map(function (h) {
      var J = SOLDIER_BONES[BN[h[0]]], g = new THREE.BoxGeometry(h[2], h[3], h[4]);
      g.translate(h[5] - J[2], h[6] - J[3], h[7] - J[4]);
      g.userData.shared = true;
      return g;
    });
  }
  for (i = 0; i < SOLDIER_HITBOXES.length; i++) {
    var hb = new THREE.Mesh(soldierHitGeos[i], soldierHitMat);
    hb.visible = false;                      // çizilmez ama mermi ışını çarpar
    hb.userData.part = SOLDIER_HITBOXES[i][1];
    hb.__tgt = t;
    bones[BN[SOLDIER_HITBOXES[i][0]]].add(hb);
  }
}
