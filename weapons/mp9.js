/* BASIC-STRIKE · Silah: MP9 (koddaki kimliği: smg), mavi takımın hafif taramalısı
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var plateX = K.plateX, plateZ = K.plateZ, cylX = K.cylX, cylY = K.cylY, loft = K.loft, slabX = K.slabX;
    var poly = K.kMat, steel = K.blueMat, dark = K.matteMat, bright = K.steelDarkMat, hole = K.holeMat, soft = K.rubberMat;
    var g = new THREE.Group(), i, s;
    function tube(p, z0, r0, z1, r1, y, mat, seg) { return loft(p, [{ c: [y, z0], r: [r0, r0] }, { c: [y, z1], r: [r1, r1] }], mat, { seg: seg || 16 }); }
    function box(p, w, y0, y1, z0, z1, x, mat, b) { return slabX(p, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, x, mat, b === undefined ? 0.002 : b); }

    // ---------- gövde: polimer üst ve alt ----------
    slabX(g, [[-0.196, -0.030], [0.118, -0.030], [0.132, -0.014], [0.132, 0.042], [0.120, 0.054], [-0.178, 0.054], [-0.196, 0.036]], 0.054, 0, poly, 0.005);
    slabX(g, [[-0.196, -0.050], [-0.100, -0.050], [-0.086, -0.040], [0.016, -0.040], [0.064, -0.052], [0.100, -0.046], [0.112, -0.024], [-0.196, -0.024]], 0.046, 0, poly, 0.004);
    for (s = -1; s < 2; s += 2) {
      for (i = 0; i < 5; i++) slabX(g, [[-0.182 + i * 0.016, -0.018], [-0.175 + i * 0.016, -0.018], [-0.169 + i * 0.016, 0.030], [-0.176 + i * 0.016, 0.030]], 0.003, s * 0.0272, dark, 0.001);      // ön tarafın tutma dişleri
      cylX(g, 0.0042, 0.003, s * 0.0274, -0.016, 0.104, bright, 10);
      cylX(g, 0.0034, 0.003, s * 0.0274, -0.018, 0.022, bright, 10);
    }
    cylX(g, 0.0070, 0.006, -0.0285, -0.016, 0.070, dark, 14);                                     // emniyet düğmesi
    box(g, 0.006, -0.0185, -0.0135, 0.050, 0.070, -0.0290, dark, 0.001);
    // sağ yan: kovan atma boşluğu, içinde parlak sürgü
    box(g, 0.003, 0.010, 0.040, -0.072, 0.014, 0.0264, hole, 0.001);
    slabX(g, [[-0.070, 0.013], [0.004, 0.013], [-0.002, 0.036], [-0.066, 0.036]], 0.004, 0.0262, bright, 0.001);
    // üst ray
    box(g, 0.024, 0.052, 0.061, -0.172, 0.104, 0, dark, 0.0015);
    for (i = 0; i < 13; i++) box(g, 0.029, 0.060, 0.066, -0.170 + i * 0.0212, -0.158 + i * 0.0212, 0, dark, 0.001);

    // ---------- namlu ----------
    tube(g, -0.190, 0.0200, -0.212, 0.0190, 0.014, steel, 20);
    tube(g, -0.210, 0.0118, -0.268, 0.0112, 0.014, steel, 18);
    for (i = 0; i < 3; i++) tube(g, -0.238 - i * 0.008, 0.0134, -0.242 - i * 0.008, 0.0134, 0.014, steel, 18);
    tube(g, -0.262, 0.0072, -0.2686, 0.0072, 0.014, hole, 12);

    // ---------- gez ve arpacık ----------
    for (s = -1; s < 2; s += 2) plateX(g, [[-0.172, 0.062], [-0.168, 0.084], [-0.152, 0.084], [-0.146, 0.062]], 0.004, s * 0.0100, dark);
    cylY(g, 0.0022, 0.0030, 0.018, 0, 0.074, -0.160, dark, 8);
    plateZ(g, K.notchPts(0.026, 0.062, 0.084, 0.008, 0.009, 0.003), 0.010, 0, 0, 0.092, dark);

    // ---------- ön kabza, kabza, tetik ----------
    loft(g, [{ c: [-0.044, -0.150], r: [0.0180, 0.0270], a: 90, e: 3.4 }, { c: [-0.084, -0.148], r: [0.0168, 0.0235], a: 90, e: 3 }, { c: [-0.134, -0.146], r: [0.0172, 0.0230], a: 90, e: 3 }, { c: [-0.145, -0.146], r: [0.0135, 0.0185], a: 90, e: 2.8 }], poly, { seg: 22 });
    for (i = 0; i < 5; i++) loft(g, [{ c: [-0.066 - i * 0.013, -0.1485], r: [0.0188, 0.0254], a: 90, e: 3 }, { c: [-0.071 - i * 0.013, -0.1480], r: [0.0186, 0.0250], a: 90, e: 3 }], soft, { seg: 20 });
    loft(g, [{ c: [-0.036, 0.040], r: [0.0205, 0.0315], a: 77, e: 3.4 }, { c: [-0.070, 0.047], r: [0.0205, 0.0275], a: 77, e: 3 }, { c: [-0.110, 0.056], r: [0.0210, 0.0270], a: 77, e: 3 }, { c: [-0.146, 0.065], r: [0.0215, 0.0290], a: 77, e: 3.2 }, { c: [-0.154, 0.067], r: [0.0195, 0.0270], a: 77, e: 3.2 }], soft, { seg: 24 });
    slabX(g, [[-0.086, -0.038], [-0.082, -0.074], [-0.070, -0.088], [0.004, -0.088], [0.020, -0.078], [0.026, -0.060], [0.020, -0.058], [0.014, -0.072], [0.002, -0.0815], [-0.067, -0.0815], [-0.0755, -0.071], [-0.079, -0.038]], 0.015, 0, poly, 0.0015);
    slabX(g, [[-0.020, -0.038], [-0.022, -0.052], [-0.029, -0.066], [-0.024, -0.068], [-0.014, -0.056], [-0.008, -0.038]], 0.010, 0, bright, 0.0015);

    // ---------- katlanır dipçik ----------
    slabX(g, [[0.124, 0.034], [0.318, 0.028], [0.332, 0.028], [0.332, -0.064], [0.318, -0.064], [0.296, -0.012], [0.124, -0.012]], 0.018, 0, poly, 0.003, [[[0.152, 0.020], [0.300, 0.016], [0.300, 0.004], [0.288, 0.001], [0.152, 0.001]]]);
    cylX(g, 0.0125, 0.030, 0, 0.010, 0.134, dark, 16);                                            // menteşe
    box(g, 0.036, -0.070, 0.034, 0.328, 0.342, 0, soft, 0.004);

    // ---------- şarjör: kabzanın içinden geçer, altı dışarıda ----------
    var mag = new THREE.Group(); mag.position.set(0, -0.110, 0.056); g.add(mag);
    loft(mag, [{ c: [0.048, -0.011], r: [0.0132, 0.0205], a: 77, e: 7 }, { c: [-0.118, 0.027], r: [0.0132, 0.0205], a: 77, e: 7 }], dark, { seg: 26 });
    for (s = -1; s < 2; s += 2) for (i = 0; i < 4; i++) cylX(mag, 0.0022, 0.0006, s * 0.0133, -0.058 - i * 0.016, 0.0165 + i * 0.0037, bright, 8);      // mermi gözleri
    loft(mag, [{ c: [-0.114, 0.026], r: [0.0158, 0.0240], a: 77, e: 6 }, { c: [-0.126, 0.029], r: [0.0158, 0.0240], a: 77, e: 6 }], poly, { seg: 26 });
    K.fuse(mag);
    g.userData.mag = mag;

    // ---------- kurma kolu: arkada T biçimli, sol el geri çeker ----------
    var charge = new THREE.Group(); charge.position.set(0, 0.046, 0.136);
    box(charge, 0.014, -0.004, 0.004, -0.050, 0.004, 0, bright, 0.001);
    slabX(charge, [[-0.006, -0.006], [0.010, -0.006], [0.010, 0.006], [-0.006, 0.006]], 0.056, 0, dark, 0.002);
    K.fuse(charge);
    charge.userData.baseZ = 0.136; charge.userData.travel = 0.055; charge.userData.live = true;
    g.add(charge); g.userData.charge = charge;

    K.fuse(g);
    var mz = new THREE.Object3D(); mz.position.set(0, 0.014, -0.280); g.add(mz); g.userData.muzzle = mz;
    return g;
  }

  W.smg = {
    // dmg zırhlı gövdeye 15, helmDmg kasklı kafaya 40, kasksız kafaya 15 x 1.5 x headMul = 80
    def: { id: 'smg', name: 'MP9', cls: 'rifle', light: true, speedMul: 1.1, auto: true, dmg: 15, headMul: 80 / 22.5, helmDmg: 40, rpm: 857, magSize: 30, reserveMax: 90,
      spread: 0.011, bloom: 0.0042, bloomMax: 0.034, kickUp: 0.40, kickSide: 0.20, reloadTime: 2.25, reloadFast: 1.75, moveSpread: 0.010,
      pos: { x: 0.31, y: -0.215, z: -0.50 }, muzzle: { x: 0.24, y: -0.16, z: -0.70 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.86, butt: [0, -0.016, 0.342],
      right: { at: [0, -0.089, 0.053], f: [-0.20, -0.20, -0.96], p: [-1, 0, 0.18], pose: 'trigger' },
      left: { at: [0, -0.093, -0.148], f: [0.06, 0.20, -0.98], p: [1, 0, 0.06], pose: 'post', elbow: [-0.54, -0.54, 0.20] }, mag: [0, -0.200, 0.077] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.22, out: 0.38, fresh: 0.70, seat: 1.26, cock: 1.62, slam: 1.79 }, pull: [0, -0.165, 0.038], pullRx: 0,
      mag: { at: [0, -0.208, 0.079], f: [0.42, 0.34, -0.84], p: [0.90, 0.30, 0.42], pose: 'can' },
      cock: { at: [-0.008, 0.050, 0.142], f: [0.82, 0.34, -0.46], p: [0.05, -0.80, 0.60], pose: 'hook', handle: true, a: [0, 0, 0], b: [0, 0, 0.055], arc: [-0.110, 0.050, 0.030] },
      draw: { t: { go: 0.09, grab: 0.27, slam: 0.43, end: 0.70 }, at: [-0.008, 0.050, 0.142], f: [0.82, 0.34, -0.46], p: [0.05, -0.80, 0.60], pose: 'hook', pull: [0, 0, 0.055], elbow: [-0.28, 0.12, 0.08], arc: [-0.110, 0.050, 0.030] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği
    casing: { len: 19, dia: 9.9, port: [0.032, 0.025, -0.034], throw: [1.6, 1.7, 0.5], rate: 1.14 },
    build: build
  };
})();
