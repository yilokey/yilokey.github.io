/* BASIC-STRIKE · Silah: MAC-10 (koddaki kimliği: smg2), kırmızı takımın hafif taramalısı
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var plateX = K.plateX, plateZ = K.plateZ, cylX = K.cylX, cylY = K.cylY, cylZ = K.cylZ, loft = K.loft, slabX = K.slabX;
    var steel = K.blueMat, dark = K.matteMat, bright = K.steelDarkMat, hole = K.holeMat, soft = K.rubberMat;
    var g = new THREE.Group(), i, s;
    function tube(p, z0, r0, z1, r1, y, mat, seg) { return loft(p, [{ c: [y, z0], r: [r0, r0] }, { c: [y, z1], r: [r1, r1] }], mat, { seg: seg || 16 }); }
    function box(p, w, y0, y1, z0, z1, x, mat, b) { return slabX(p, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, x, mat, b === undefined ? 0.002 : b); }

    // ---------- gövde: bükülmüş sac kutu, üstü ve altı ayrı ----------
    box(g, 0.054, 0.004, 0.054, -0.152, 0.118, 0, steel, 0.004);
    box(g, 0.050, -0.036, 0.007, -0.146, 0.114, 0, steel, 0.003);
    box(g, 0.046, -0.030, 0.046, 0.114, 0.122, 0, dark, 0.002);                                   // arka kapak
    for (s = -1; s < 2; s += 2) {
      if (s < 0) box(g, 0.003, 0.024, 0.030, -0.140, 0.104, -0.0272, steel, 0.001);                // yan kaburga; sağda kovan boşluğunda kesilir
    else { box(g, 0.003, 0.024, 0.030, -0.140, -0.070, 0.0272, steel, 0.001); box(g, 0.003, 0.024, 0.030, 0.028, 0.104, 0.0272, steel, 0.001); }
      cylX(g, 0.0046, 0.003, s * 0.0262, -0.016, -0.128, bright, 12);
      cylX(g, 0.0036, 0.003, s * 0.0262, -0.020, 0.094, bright, 10);
      cylX(g, 0.0036, 0.003, s * 0.0262, -0.020, -0.034, bright, 10);
    }
    cylX(g, 0.0074, 0.006, -0.0270, -0.016, -0.070, dark, 14);                                    // emniyet
    box(g, 0.005, -0.019, -0.013, -0.092, -0.070, -0.0282, dark, 0.001);
    // sağ yan: kovan atma boşluğu ve sürgü; üstte kurma topuzunun yolu
    box(g, 0.003, 0.012, 0.042, -0.064, 0.022, 0.0266, hole, 0.001);
    slabX(g, [[-0.060, 0.014], [0.012, 0.014], [0.006, 0.039], [-0.056, 0.039]], 0.004, 0.0264, bright, 0.001);
    box(g, 0.011, 0.0520, 0.0546, -0.118, -0.006, 0, hole, 0.0004);

    // ---------- namlu: vidalı uç ----------
    tube(g, -0.148, 0.0210, -0.166, 0.0200, 0.020, steel, 20);
    tube(g, -0.164, 0.0142, -0.222, 0.0142, 0.020, steel, 18);
    for (i = 0; i < 6; i++) tube(g, -0.180 - i * 0.0068, 0.0158, -0.1835 - i * 0.0068, 0.0158, 0.020, steel, 18);
    tube(g, -0.216, 0.0088, -0.2226, 0.0088, 0.020, hole, 12);

    // ---------- gez ve arpacık ----------
    for (s = -1; s < 2; s += 2) plateX(g, [[-0.150, 0.052], [-0.146, 0.076], [-0.134, 0.076], [-0.128, 0.052]], 0.004, s * 0.0095, dark);
    cylY(g, 0.0024, 0.0032, 0.018, 0, 0.063, -0.140, dark, 8);
    plateZ(g, [[-0.014, 0.050], [0.014, 0.050], [0.014, 0.074], [0.010, 0.078], [-0.010, 0.078], [-0.014, 0.074]], 0.006, 0, 0, 0.108, dark, [[0, 0.067, 0.0038]]);

    // ---------- öndeki kayış: sol el buradan çeker ----------
    slabX(g, [[-0.150, -0.030], [-0.100, -0.030], [-0.098, -0.116], [-0.106, -0.136], [-0.136, -0.136], [-0.146, -0.120]], 0.026, 0, soft, 0.003, [[[-0.140, -0.040], [-0.110, -0.040], [-0.109, -0.114], [-0.114, -0.124], [-0.130, -0.124], [-0.137, -0.116]]]);
    cylX(g, 0.0040, 0.034, 0, -0.033, -0.144, bright, 10);

    // ---------- kabza ve tetik ----------
    box(g, 0.036, -0.164, -0.030, -0.020, 0.046, 0, steel, 0.003);
    for (s = -1; s < 2; s += 2) {
      box(g, 0.005, -0.150, -0.050, -0.012, 0.040, s * 0.0190, soft, 0.0015);
      for (i = 0; i < 7; i++) box(g, 0.003, -0.144 + i * 0.013, -0.138 + i * 0.013, -0.008, 0.036, s * 0.0218, dark, 0.0008);
    }
    box(g, 0.030, -0.134, -0.046, 0.044, 0.052, 0, dark, 0.002);                                  // kabza emniyeti
    slabX(g, [[-0.092, -0.034], [-0.088, -0.070], [-0.076, -0.082], [-0.018, -0.082], [-0.018, -0.0755], [-0.073, -0.0755], [-0.0815, -0.067], [-0.085, -0.034]], 0.016, 0, steel, 0.0015);
    slabX(g, [[-0.050, -0.034], [-0.052, -0.048], [-0.059, -0.062], [-0.054, -0.064], [-0.044, -0.052], [-0.038, -0.034]], 0.010, 0, bright, 0.0015);

    // ---------- tel dipçik ----------
    for (s = -1; s < 2; s += 2) {
      cylZ(g, 0.0042, 0.0042, 0.190, s * 0.0215, -0.012, 0.212, bright, 10);
      cylY(g, 0.0042, 0.0042, 0.070, s * 0.0215, -0.045, 0.306, bright, 10);
      box(g, 0.010, -0.021, -0.003, 0.100, 0.120, s * 0.0215, dark, 0.002);
    }
    cylX(g, 0.0042, 0.050, 0, -0.012, 0.306, bright, 10);
    box(g, 0.052, -0.088, -0.072, 0.300, 0.312, 0, soft, 0.003);

    // ---------- şarjör: kabzanın içinden geçen uzun düz kutu ----------
    var mag = new THREE.Group(); mag.position.set(0, -0.120, 0.013); g.add(mag);
    loft(mag, [{ c: [0.060, 0], r: [0.0132, 0.0225], a: 90, e: 7 }, { c: [-0.136, 0], r: [0.0132, 0.0225], a: 90, e: 7 }], steel, { seg: 26 });
    for (s = -1; s < 2; s += 2) { loft(mag, [{ c: [-0.046, 0], r: [0.0142, 0.0030], a: 90, e: 3 }, { c: [-0.130, 0], r: [0.0142, 0.0030], a: 90, e: 3 }], steel, { seg: 10 }); }
    loft(mag, [{ c: [-0.134, 0], r: [0.0156, 0.0250], a: 90, e: 6 }, { c: [-0.144, 0], r: [0.0156, 0.0250], a: 90, e: 6 }], dark, { seg: 26 });
    K.fuse(mag);
    g.userData.mag = mag;

    // ---------- kurma topuzu: üstte, sol el geri çeker ----------
    var charge = new THREE.Group(); charge.position.set(0, 0.054, -0.104);
    cylY(charge, 0.0050, 0.0050, 0.010, 0, 0.003, 0, bright, 12);
    cylY(charge, 0.0120, 0.0105, 0.013, 0, 0.0135, 0, bright, 18);
    box(charge, 0.005, 0.0185, 0.0205, -0.010, 0.010, 0, hole, 0.0005);
    K.fuse(charge);
    charge.userData.baseZ = -0.104; charge.userData.travel = 0.080; charge.userData.live = true;
    g.add(charge); g.userData.charge = charge;

    K.fuse(g);
    var mz = new THREE.Object3D(); mz.position.set(0, 0.020, -0.236); g.add(mz); g.userData.muzzle = mz;
    return g;
  }

  W.smg2 = {
    // dmg zırhlı gövdeye 15, helmDmg kasklı kafaya 40, kasksız kafaya 15 x 1.5 x headMul = 80
    def: { id: 'smg2', name: 'MAC-10', cls: 'rifle', light: true, speedMul: 1.1, auto: true, dmg: 15, headMul: 80 / 22.5, helmDmg: 40, rpm: 800, magSize: 30, reserveMax: 90,
      spread: 0.012, bloom: 0.0045, bloomMax: 0.037, kickUp: 0.44, kickSide: 0.24, reloadTime: 2.3, reloadFast: 1.75, moveSpread: 0.010,
      pos: { x: 0.31, y: -0.215, z: -0.50 }, muzzle: { x: 0.24, y: -0.16, z: -0.68 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.92, butt: [0, -0.040, 0.312],
      right: { at: [0, -0.096, 0.012], f: [-0.20, -0.05, -0.98], p: [-1, 0, 0.18], pose: 'trigger' },
      left: { at: [0, -0.085, -0.124], f: [0.06, 0.20, -0.98], p: [1, 0, 0.06], pose: 'post', elbow: [-0.54, -0.54, 0.20] }, mag: [0, -0.220, 0.013] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.22, out: 0.38, fresh: 0.70, seat: 1.26, cock: 1.64, slam: 1.83 }, pull: [0, -0.170, 0], pullRx: 0,
      mag: { at: [0, -0.222, 0.014], f: [0.42, 0.34, -0.84], p: [0.90, 0.30, 0.42], pose: 'can' },
      cock: { at: [0, 0.066, -0.100], f: [0.80, -0.10, -0.60], p: [0.15, -0.95, 0.28], pose: 'hook', handle: true, a: [0, 0, 0], b: [0, 0, 0.080], arc: [-0.120, 0.070, 0.010] },
      draw: { t: { go: 0.09, grab: 0.27, slam: 0.45, end: 0.72 }, at: [0, 0.066, -0.100], f: [0.80, -0.10, -0.60], p: [0.15, -0.95, 0.28], pose: 'hook', pull: [0, 0, 0.080], elbow: [-0.28, 0.12, 0.08], arc: [-0.120, 0.070, 0.010] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği
    casing: { len: 23, dia: 12, port: [0.032, 0.027, -0.024], throw: [1.6, 1.7, 0.4], rate: 1.14 },
    build: build
  };
})();
