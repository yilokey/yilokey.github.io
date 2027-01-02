/* BASIC-STRIKE · Silah: AK-47 (koddaki kimliği: rifle)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var plateX = K.plateX, plateZ = K.plateZ, arcPts = K.arcPts, cylX = K.cylX, cylY = K.cylY, wpr = K.wpr, loft = K.loft, slabX = K.slabX;
    var wood = K.wMat, steel = K.blueMat, dark = K.matteMat, bright = K.steelDarkMat, hole = K.holeMat;
    var g = new THREE.Group(), i, s;
    // kısaltmalar. tube: namlu boyunca boru · box: kenarı pahlı kutu · pin: iki yandan görünen perçin
    function tube(p, z0, r0, z1, r1, y, mat, seg) { return loft(p, [{ c: [y, z0], r: [r0, r0] }, { c: [y, z1], r: [r1, r1] }], mat, { seg: seg || 14 }); }
    function box(p, w, y0, y1, z0, z1, x, mat, b) { return slabX(p, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, x, mat, b === undefined ? 0.003 : b); }
    function pin(y, z, r) { cylX(g, r || 0.0042, 0.0672, 0, y, z, dark, 10); }

    // ---------- alıcı ----------
    slabX(g, [[-0.206, -0.046], [0.098, -0.046], [0.106, -0.034], [0.106, 0.052], [0.098, 0.062], [-0.206, 0.062]], 0.064, 0, steel, 0.004);
    slabX(g, [[-0.206, -0.046], [-0.206, 0.040], [-0.176, 0.040], [-0.166, 0.020], [-0.166, -0.046]], 0.0655, 0, steel, 0.002);      // ön yatak
    for (s = -1; s < 2; s += 2) slabX(g, arcPts(-0.150, -0.016, 0.0085, 90, 270, 6).concat(arcPts(-0.118, -0.016, 0.0085, -90, 90, 6)), 0.0030, s * 0.0322, steel, 0.0012);   // şarjör yuvasının üstündeki kabartma
    pin(0.030, -0.192); pin(-0.014, -0.196); pin(-0.032, -0.178);
    pin(0.030, 0.090); pin(-0.022, 0.092); pin(-0.034, 0.030, 0.0034); pin(-0.034, -0.090, 0.0034);
    pin(-0.010, -0.020, 0.0050); pin(-0.010, 0.022, 0.0050);                                     // tetik ve horoz milleri
    // üst kapak: yuvarlak sırtlı, arkası aşağı kıvrık, üstünde enine kaburgalar
    loft(g, [{ c: [0.058, -0.174], r: [0.0282, 0.0345], e: 2.5 }, { c: [0.058, 0.088], r: [0.0282, 0.0345], e: 2.5 }, { c: [0.055, 0.100], r: [0.0272, 0.0315], e: 2.5 }, { c: [0.050, 0.106], r: [0.0245, 0.0245], e: 2.4 }], steel, { seg: 24 });
    for (i = 0; i < 4; i++) loft(g, [{ c: [0.058, -0.052 + i * 0.036], r: [0.0278, 0.0342], e: 2.5 }, { c: [0.058, -0.049 + i * 0.036], r: [0.0292, 0.0356], e: 2.5 }, { c: [0.058, -0.042 + i * 0.036], r: [0.0292, 0.0356], e: 2.5 }, { c: [0.058, -0.039 + i * 0.036], r: [0.0278, 0.0342], e: 2.5 }], steel, { seg: 24 });
    box(g, 0.014, 0.060, 0.072, 0.100, 0.111, 0, bright, 0.002);                                 // yay mandalının ucu
    // sağ yan: kovan atma boşluğu, içinde parlak sürgü, kurma kolunun yolu
    box(g, 0.004, 0.036, 0.074, -0.168, -0.052, 0.0306, hole, 0.001);
    box(g, 0.004, 0.039, 0.049, -0.054, 0.070, 0.0304, hole, 0.001);
    slabX(g, [[-0.166, 0.040], [-0.066, 0.040], [-0.074, 0.070], [-0.160, 0.070]], 0.005, 0.0308, bright, 0.0012);
    // emniyet kolu: arkadaki mile bağlı, öne uzanan sac; ucunda tırnak
    slabX(g, [[0.062, 0.030], [0.066, 0.014], [0.048, 0.004], [-0.062, -0.016], [-0.080, -0.014], [-0.080, 0.000], [-0.062, 0.002], [0.026, 0.026], [0.044, 0.034]], 0.0040, 0.0342, steel, 0.0012);
    box(g, 0.010, -0.0135, -0.003, -0.080, -0.075, 0.0390, steel, 0.0015);
    cylX(g, 0.0085, 0.006, 0.0350, 0.018, 0.048, dark, 14);

    // ---------- namlu, gaz borusu ----------
    tube(g, -0.200, 0.0165, -0.640, 0.0150, 0.022, steel, 16);
    tube(g, -0.270, 0.0150, -0.530, 0.0150, 0.056, steel, 16);
    for (i = 0; i < 3; i++) cylX(g, 0.0036, 0.0304, 0, 0.0585, -0.442 - i * 0.017, hole, 8);     // gaz borusunun delikleri
    tube(g, -0.425, 0.0042, -0.634, 0.0042, -0.0005, bright, 8);                                 // harbi
    // gaz bloğu: namludan gaz borusuna eğik çıkar
    slabX(g, [[-0.566, 0.004], [-0.566, 0.040], [-0.556, 0.068], [-0.546, 0.0745], [-0.524, 0.0745], [-0.514, 0.044], [-0.498, 0.040], [-0.498, 0.004]], 0.033, 0, steel, 0.004);
    tube(g, -0.500, 0.0200, -0.566, 0.0200, 0.022, steel, 16);
    // arpacık: namluya geçen kule, iki yanı koruyan yuvarlak kulaklar, ortada iğne (ucu nişan hattında: y 0.116)
    tube(g, -0.577, 0.0225, -0.638, 0.0225, 0.022, dark, 16);
    plateX(g, [[-0.637, 0.036], [-0.630, 0.086], [-0.600, 0.086], [-0.578, 0.036]], 0.018, 0, dark, [[-0.610, 0.061, 0.0095]]);
    cylX(g, 0.0095, 0.030, 0, 0.088, -0.615, dark, 12);
    plateZ(g, arcPts(0, 0.110, 0.0245, 58, -238, 20).concat(arcPts(0, 0.110, 0.0185, -238, 58, 20)), 0.018, 0, 0, -0.615, dark);
    cylY(g, 0.0026, 0.0040, 0.030, 0, 0.101, -0.615, dark, 8);
    // namlu ağzı: ucu eğik kesilmiş fren
    loft(g, [{ c: [0.022, -0.638], r: [0.0190, 0.0190] }, { c: [0.022, -0.642], r: [0.0205, 0.0205] }, { c: [0.022, -0.682], r: [0.0205, 0.0245], a: -34 }], steel, { seg: 18 });
    loft(g, [{ c: [0.022, -0.660], r: [0.0125, 0.0125] }, { c: [0.022, -0.6828], r: [0.0125, 0.0150], a: -34 }], hole, { seg: 14 });

    // gez: alıcı ile kundağı bağlayan yatak, üstünde eğimli cetvel, mesafe sürgüsü ve U çentikli levha
    slabX(g, [[-0.284, 0.000], [-0.284, 0.064], [-0.268, 0.080], [-0.172, 0.086], [-0.172, 0.000]], 0.056, 0, steel, 0.003);
    for (s = -1; s < 2; s += 2) plateX(g, [[-0.274, 0.070], [-0.262, 0.092], [-0.236, 0.099], [-0.204, 0.0995], [-0.178, 0.094], [-0.176, 0.070]], 0.008, s * 0.0215, dark);
    plateX(g, [[-0.268, 0.078], [-0.268, 0.096], [-0.180, 0.107], [-0.180, 0.084]], 0.026, 0, dark);
    wpr(g, 0.038, 0.013, 0.015, 0, 0.1005, -0.226, 0.12, 0, 0, dark);
    cylX(g, 0.0058, 0.052, 0, 0.1000, -0.226, dark, 10);
    plateZ(g, [[-0.015, 0.098], [0.015, 0.098], [0.015, 0.115], [0.012, 0.118], [0.0042, 0.118], [0.0042, 0.1125]].concat(arcPts(0, 0.1125, 0.0042, 0, -180, 6), [[-0.0042, 0.118], [-0.012, 0.118], [-0.015, 0.115]]), 0.008, 0, 0, -0.183, dark);

    // ---------- ahşap ----------
    // alt kundak: ortası avuca göre şişkin, öne doğru incelir
    loft(g, [{ c: [-0.014, -0.210], r: [0.0275, 0.0310], e: 3.2 }, { c: [-0.015, -0.228], r: [0.0300, 0.0335], e: 3 }, { c: [-0.016, -0.270], r: [0.0325, 0.0355], e: 2.7 }, { c: [-0.015, -0.330], r: [0.0320, 0.0345], e: 2.7 }, { c: [-0.011, -0.390], r: [0.0280, 0.0300], e: 2.8 }, { c: [-0.009, -0.418], r: [0.0260, 0.0275], e: 3 }], wood, { seg: 24 });
    // üst kundak: gaz borusunu saran kapak
    loft(g, [{ c: [0.057, -0.292], r: [0.0235, 0.0205], e: 2.6 }, { c: [0.058, -0.330], r: [0.0245, 0.0225], e: 2.4 }, { c: [0.058, -0.380], r: [0.0240, 0.0220], e: 2.4 }, { c: [0.057, -0.412], r: [0.0215, 0.0195], e: 2.5 }], wood, { seg: 22 });
    // kundağı tutan çelik bilezikler
    loft(g, [{ c: [-0.008, -0.414], r: [0.0278, 0.0292], e: 3 }, { c: [-0.007, -0.432], r: [0.0268, 0.0282], e: 3 }], steel, { seg: 22 });
    loft(g, [{ c: [0.057, -0.284], r: [0.0245, 0.0215], e: 2.6 }, { c: [0.057, -0.296], r: [0.0245, 0.0215], e: 2.6 }], steel, { seg: 20 });
    loft(g, [{ c: [0.056, -0.408], r: [0.0225, 0.0205], e: 2.5 }, { c: [0.056, -0.422], r: [0.0215, 0.0195], e: 2.5 }], steel, { seg: 20 });
    // dipçik: bilekten omuza genişler, altı aşağı eğimli
    loft(g, [{ c: [0.007, 0.100], r: [0.0220, 0.0380], e: 3 }, { c: [0.003, 0.130], r: [0.0225, 0.0400], e: 2.8 }, { c: [-0.004, 0.170], r: [0.0240, 0.0460], e: 2.7 }, { c: [-0.014, 0.220], r: [0.0260, 0.0545], e: 2.7 }, { c: [-0.025, 0.280], r: [0.0275, 0.0625], e: 2.8 }, { c: [-0.033, 0.336], r: [0.0280, 0.0670], e: 3 }], wood, { seg: 26 });
    loft(g, [{ c: [-0.033, 0.335], r: [0.0284, 0.0675], e: 3 }, { c: [-0.0335, 0.344], r: [0.0282, 0.0672], e: 3 }, { c: [-0.034, 0.349], r: [0.0240, 0.0610], e: 2.8 }], dark, { seg: 26 });   // çelik taban
    box(g, 0.026, 0.040, 0.0465, 0.100, 0.152, 0, steel, 0.002);                                 // üst kuyruk
    cylX(g, 0.0040, 0.0490, 0, 0.012, 0.128, dark, 10);                                          // dipçik vidası
    slabX(g, [[0.250, -0.082], [0.254, -0.098], [0.282, -0.104], [0.286, -0.088]], 0.010, 0, dark, 0.002, [[[0.258, -0.086], [0.261, -0.094], [0.277, -0.098], [0.279, -0.089]]]);   // askı halkası
    // kabza: öne kavisli, altı genişleyen
    loft(g, [{ c: [-0.040, 0.050], r: [0.0215, 0.0300], a: 72, e: 3 }, { c: [-0.062, 0.055], r: [0.0235, 0.0270], a: 71, e: 2.7 }, { c: [-0.092, 0.064], r: [0.0255, 0.0265], a: 70, e: 2.6 }, { c: [-0.128, 0.077], r: [0.0262, 0.0280], a: 69, e: 2.6 }, { c: [-0.158, 0.088], r: [0.0252, 0.0300], a: 69, e: 2.7 }, { c: [-0.166, 0.091], r: [0.0195, 0.0265], a: 69, e: 2.7 }], wood, { seg: 22 });

    // ---------- tetik ----------
    slabX(g, [[-0.094, -0.044], [-0.090, -0.072], [-0.078, -0.088], [0.014, -0.088], [0.030, -0.076], [0.034, -0.044], [0.028, -0.044], [0.025, -0.073], [0.012, -0.0825], [-0.075, -0.0825], [-0.0845, -0.069], [-0.088, -0.044]], 0.017, 0, dark, 0.0015);
    slabX(g, [[-0.026, -0.044], [-0.027, -0.058], [-0.034, -0.071], [-0.030, -0.073], [-0.020, -0.062], [-0.014, -0.044]], 0.010, 0, steel, 0.0015);
    slabX(g, [[-0.106, -0.046], [-0.102, -0.066], [-0.095, -0.078], [-0.090, -0.074], [-0.092, -0.046]], 0.016, 0, steel, 0.0015);      // şarjör mandalı

    // ---------- şarjör: öne kıvrılan sac kutu, yanlarında uzunlamasına kaburgalar ----------
    var mag = new THREE.Group(); mag.position.set(0, -0.046, -0.146); g.add(mag);
    var path = [], my = 0.010, mz = 0.002, ma = 0.05, step = 0.0245;
    for (i = 0; i <= 10; i++) {
      path.push([my, mz, 90 + ma * 180 / Math.PI, ma]);
      my -= Math.cos(ma) * step; mz -= Math.sin(ma) * step; ma += 0.058;
    }
    function along(from, to, off, rx, rv, e) {            // off: yolun önüne (-) ya da arkasına (+) kayma
      return path.slice(from, to + 1).map(function (p) { return { c: [p[0] - Math.sin(p[3]) * off, p[1] + Math.cos(p[3]) * off], r: [rx, rv], a: p[2], e: e }; });
    }
    loft(mag, along(0, 10, 0, 0.0195, 0.0390, 7), steel, { seg: 28 });
    for (s = -1; s < 2; s++) loft(mag, along(2, 9, s * 0.0195, 0.0217, 0.0044, 2.6), steel, { seg: 12 });
    loft(mag, along(1, 10, 0.0385, 0.0085, 0.0036, 3), steel, { seg: 10 });                      // sırt dikişi
    loft(mag, along(1, 10, -0.0385, 0.0110, 0.0030, 3), steel, { seg: 10 });
    var end = path[10], la = [Math.cos(end[3]), Math.sin(end[3])];
    loft(mag, [{ c: [end[0] + la[0] * 0.004, end[1] + la[1] * 0.004], r: [0.0220, 0.0425], a: end[2], e: 7 }, { c: [end[0] - la[0] * 0.006, end[1] - la[1] * 0.006], r: [0.0220, 0.0425], a: end[2], e: 7 }], dark, { seg: 28 });   // taban kapağı
    K.fuse(mag);
    g.userData.mag = mag;

    // ---------- kurma kolu: silah boşken şarjörden sonra sol el çeker ----------
    var charge = new THREE.Group(); charge.position.set(0, 0, -0.120);
    box(charge, 0.026, 0.040, 0.050, -0.010, 0.010, 0.0400, bright, 0.002);
    cylX(charge, 0.0062, 0.026, 0.0560, 0.046, 0.002, bright, 12);
    cylX(charge, 0.0072, 0.006, 0.0700, 0.046, 0.002, bright, 12);
    K.fuse(charge);
    charge.userData.baseZ = -0.120; charge.userData.travel = 0.095; charge.userData.live = true;
    g.add(charge); g.userData.charge = charge;

    K.fuse(g);
    var mzR = new THREE.Object3D(); mzR.position.set(0, 0.022, -0.70); g.add(mzR); g.userData.muzzle = mzR;
    return g;
  }

  W.rifle = {
    def: { id: 'rifle', name: 'AK-47', cls: 'rifle', speedMul: 1, auto: true, dmg: 25, headMul: 4, helmDmg: 108, rpm: 600, magSize: 30, reserveMax: 90,
      spread: 0.010, bloom: 0.006, bloomMax: 0.05, kickUp: 0.75, kickSide: 0.3, reloadTime: 2.4, reloadFast: 1.9, moveSpread: 0.032,
      pos: { x: 0.33, y: -0.24, z: -0.62 }, muzzle: { x: 0.24, y: -0.17, z: -0.86 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.86, butt: [0, -0.024, 0.349],
      right: { at: [0.004, -0.089, 0.064], f: [-0.20, -0.23, -0.95], p: [-1, 0, 0.18], pose: 'reach' },
      left: { at: [0, -0.023, -0.305], f: [0.80, 0, -0.60], p: [0, 1, 0], pose: 'wood' }, mag: [0, -0.150, -0.160] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.26, out: 0.46, fresh: 0.80, seat: 1.36, cock: 1.72, slam: 1.90 }, pull: [0, -0.150, -0.045], pullRx: 0.42,
      mag: { at: [-0.002, -0.200, -0.182], f: [0.36, 0.40, -0.84], p: [1, -0.08, 0.36], pose: 'can' },
      cock: { at: [0.074, 0.050, -0.128], f: [0.84, -0.48, -0.25], p: [-0.28, -0.30, 0.91], pose: 'hook', handle: true, a: [0, 0, 0], b: [0.006, 0, 0.095], arc: [-0.120, 0.100, 0.020] },
      draw: { t: { go: 0.10, grab: 0.30, slam: 0.49, end: 0.80 }, at: [0.074, 0.050, -0.128], f: [0.84, -0.48, -0.25], p: [-0.28, -0.30, 0.91], pose: 'hook', pull: [0.006, 0, 0.095], arc: [-0.120, 0.100, 0.020] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği. neck: ağzı dar tüfek kovanı
    casing: { len: 39, dia: 11.3, neck: true, port: [0.038, 0.055, -0.115], throw: [1.9, 1.7, 0.9], rate: 1 },
    build: build
  };
})();
