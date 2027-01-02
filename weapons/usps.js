/* BASIC-STRIKE · Silah: USP-S, susturuculu tabanca (koddaki kimliği: pistol)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli.
   silenced: true olan silah kısık ses çıkarır, namlu alevi göstermez. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var plateX = K.plateX, plateZ = K.plateZ, cylZ = K.cylZ, cylX = K.cylX, wp = K.wp, arcPts = K.arcPts, notchPts = K.notchPts, loft = K.loft, slabX = K.slabX, slabZ = K.slabZ, turn = K.turn;
    var steel = K.blueMat, poly = K.polyMat, dark = K.matteMat, gray = K.steelDarkMat, black = K.scopeMat, rubber = K.rubberMat, hole = K.holeMat;
    var g = new THREE.Group(), BORE = 0.044, i, s;
    function grain(m, k) { var U = m.geometry.attributes.uv; for (var q = 0; q < U.count; q++) U.setXY(q, U.getX(q) * k, U.getY(q) * k); return m; }      // dokuyu k kat sıklaştırır

    // ---------- çerçeve: mat polimer, önünde ray oluğu, arkada başparmak kuyruğu ----------
    slabX(g, [[-0.142, 0.0165], [-0.142, -0.011], [-0.133, -0.0235], [-0.064, -0.0255], [-0.050, -0.030], [0.012, -0.034], [0.058, -0.032], [0.076, -0.0225], [0.093, -0.0040], [0.0905, 0.0050], [0.079, 0.0165]], 0.0465, 0, poly, 0.0030);
    for (s = -1; s < 2; s += 2) {
      slabX(g, [[-0.137, -0.0125], [-0.076, -0.0125], [-0.076, -0.0090], [-0.137, -0.0090]], 0.0016, s * 0.0230, hole, 0.0002);                 // ray oluğu
      cylX(g, 0.0030, 0.0016, s * 0.0232, -0.020, -0.004, dark, 12); cylX(g, 0.0030, 0.0016, s * 0.0232, -0.014, 0.060, dark, 12);          // pimler
      slabX(g, [[-0.006, -0.0450], [0.010, -0.0430], [0.013, -0.0490], [-0.002, -0.0530]], 0.0050, s * 0.0160, dark, 0.0012);                 // şarjör mandalı
    }
    slabX(g, [[-0.058, -0.0235], [-0.0665, -0.0440], [-0.0660, -0.0590], [-0.0600, -0.0665], [-0.0040, -0.0665], [0.0110, -0.0580], [0.0070, -0.0520], [-0.0070, -0.0595], [-0.0550, -0.0595], [-0.0590, -0.0550], [-0.0595, -0.0440], [-0.0500, -0.0235]], 0.0200, 0, poly, 0.0020);      // köşeli tetik korkuluğu
    slabX(g, [[-0.0240, -0.0290], [-0.0255, -0.0400], [-0.0325, -0.0550], [-0.0280, -0.0575], [-0.0190, -0.0460], [-0.0130, -0.0290]], 0.0100, 0, dark, 0.0015);                // tetik
    slabX(g, [[-0.0480, 0.0035], [-0.0480, 0.0100], [-0.0060, 0.0135], [0.0120, 0.0125], [0.0140, 0.0050], [-0.0100, 0.0030]], 0.0042, -0.0246, dark, 0.0012);                // sürgü tutucu (sol)
    cylX(g, 0.0068, 0.0052, -0.0248, 0.0035, 0.0520, dark, 18);                                                                     // emniyet: mil ve kol
    slabX(g, [[0.0545, 0.0085], [0.0535, -0.0015], [0.0290, 0.0000], [0.0255, 0.0035], [0.0290, 0.0070]], 0.0040, -0.0256, dark, 0.0012);
    slabX(g, [[0.076, 0.0160], [0.0925, 0.0160], [0.0950, 0.0380], [0.1070, 0.0530], [0.1045, 0.0600], [0.0940, 0.0585], [0.0830, 0.0400]], 0.0120, 0, steel, 0.0016);      // horoz

    // ---------- kabza: yanlarında baklava desenli yüzey ----------
    loft(g, [{ c: [-0.022, 0.0265], r: [0.0228, 0.0330], a: 77.5, e: 4 }, { c: [-0.046, 0.0315], r: [0.0242, 0.0300], a: 77.5, e: 3.8 }, { c: [-0.086, 0.0400], r: [0.0250, 0.0300], a: 77.5, e: 3.6 }, { c: [-0.125, 0.0487], r: [0.0247, 0.0310], a: 77.5, e: 3.8 }, { c: [-0.1470, 0.0536], r: [0.0243, 0.0318], a: 77.5, e: 4 }], poly, { seg: 30 });
    for (s = -1; s < 2; s += 2) grain(slabX(g, [[0.0150, -0.0520], [0.0480, -0.0520], [0.0670, -0.1360], [0.0330, -0.1360]], 0.0030, s * 0.0246, rubber, 0.0008), 15);
    for (i = 0; i < 9; i++) grain(slabX(g, [[0.0020 + i * 0.0019, -0.0600 - i * 0.0085], [0.0060 + i * 0.0019, -0.0600 - i * 0.0085], [0.0067 + i * 0.0019, -0.0640 - i * 0.0085], [0.0027 + i * 0.0019, -0.0640 - i * 0.0085]], 0.0340, 0, poly, 0.0008), 1);      // ön yüzdeki oluklar

    // ---------- sürgü: ateşte ve şarjör değiştirirken geri gider ----------
    var slide = new THREE.Group(); g.add(slide);
    slabZ(slide, [[-0.0236, 0.0175], [0.0236, 0.0175], [0.0246, 0.0190], [0.0246, 0.0555], [0.0192, 0.0735], [0.0160, 0.0768], [-0.0160, 0.0768], [-0.0192, 0.0735], [-0.0246, 0.0555], [-0.0246, 0.0190]], -0.1765, 0.0865, steel, 0.0024, [arcPts(0, BORE, 0.0145, 0, 345, 23)]);
    cylZ(slide, 0.0146, 0.0146, 0.004, 0, BORE, -0.166, hole, 24);
    cylZ(slide, 0.0149, 0.0149, 0.006, 0, BORE, 0.0830, dark, 24);           // arka kapak
    for (s = -1; s < 2; s += 2) slabX(slide, [[0.0256, 0.0230], [0.0786, 0.0230], [0.0810, 0.0552], [0.0280, 0.0552]], 0.0016, s * 0.0243, hole, 0.0003);      // tırtılların koyu zemini
    for (s = -1; s < 2; s += 2) for (i = 0; i < 8; i++) slabX(slide, [[0.0270 + i * 0.0068, 0.0240], [0.0300 + i * 0.0068, 0.0240], [0.0322 + i * 0.0068, 0.0545], [0.0292 + i * 0.0068, 0.0545]], 0.0036, s * 0.0250, steel, 0.0009);      // parmak tırtılları
    // boş kovan yuvası (sağ üst), içinde fişek yatağı, arkasında tırnak
    slabZ(slide, [[0.0080, 0.0480], [0.0250, 0.0480], [0.0250, 0.0558], [0.0195, 0.0740], [0.0163, 0.0773], [0.0080, 0.0773]], -0.0680, -0.0120, hole, 0.0003);
    slabZ(slide, [[0.0080, 0.0505], [0.0253, 0.0505], [0.0253, 0.0560], [0.0199, 0.0730], [0.0165, 0.0762], [0.0080, 0.0762]], -0.0655, -0.0330, gray, 0.0008);
    slabX(slide, [[-0.0110, 0.0455], [0.0190, 0.0455], [0.0190, 0.0500], [-0.0110, 0.0500]], 0.0016, 0.0246, dark, 0.0006);
    // gez ve arpacık: üstleri aynı hizada (y 0.095), üç beyaz nokta. Susturucunun üstünden bakacak kadar yüksek
    plateX(slide, [[-0.176, 0.075], [-0.160, 0.095], [-0.149, 0.095], [-0.147, 0.075]], 0.0070, 0, dark);
    cylZ(slide, 0.0023, 0.0023, 0.001, 0, 0.0890, -0.1478, K.sightMat, 12);
    wp(slide, 0.034, 0.007, 0.024, 0, 0.0785, 0.066, dark);                  // gez yuvası
    plateX(slide, [[0.044, 0.080], [0.058, 0.0865], [0.060, 0.080]], 0.032, 0, dark);
    plateZ(slide, notchPts(0.034, 0.080, 0.095, 0.0092, 0.0095, 0.003), 0.015, 0, 0, 0.067, dark);
    for (s = -1; s < 2; s += 2) cylZ(slide, 0.0023, 0.0023, 0.001, s * 0.0108, 0.0885, 0.0749, K.sightMat, 12);
    K.fuse(slide);
    slide.userData.baseZ = 0;
    slide.userData.travel = 0.045;
    g.userData.slide = slide;

    // ---------- namlu ve susturucu: sürgüyle birlikte gitmez, namluya takılıdır ----------
    cylZ(g, 0.0130, 0.0130, 0.150, 0, BORE, -0.130, gray, 24);
    turn(g, [[0.0135, -0.1940], [0.0222, -0.1940], [0.0240, -0.1960], [0.0240, -0.2085], [0.0225, -0.2105], [0.0135, -0.2105]], BORE, black, { seg: 44, knurl: 0.0011 });      // tırtıllı bilezik
    var can = [[0.0135, -0.2105], [0.0240, -0.2105], [0.0260, -0.2135], [0.0260, -0.2250]];
    for (i = 0; i < 3; i++) can.push([0.0246, -0.2262 - i * 0.0110], [0.0246, -0.2302 - i * 0.0110], [0.0260, -0.2314 - i * 0.0110], [0.0260, -0.2360 - i * 0.0110]);
    can.push([0.0260, -0.3740], [0.0246, -0.3752], [0.0246, -0.3785], [0.0260, -0.3797], [0.0260, -0.3920], [0.0238, -0.3975], [0.0130, -0.3975], [0.0112, -0.3955], [0.0104, -0.3830]);
    turn(g, can, BORE, black, { seg: 36 });
    cylZ(g, 0.0106, 0.0106, 0.003, 0, BORE, -0.3850, hole, 20);              // namlu deliği

    // ---------- şarjör: kabzanın içindeki çelik kutu ve dışarıda kalan tabanı ----------
    var mag = new THREE.Group(); mag.position.set(0, -0.080, 0.038); g.add(mag);
    loft(mag, [{ c: [0.046, -0.0095], r: [0.0160, 0.0245], a: 77.5, e: 7 }, { c: [-0.068, 0.0158], r: [0.0160, 0.0245], a: 77.5, e: 7 }], steel, { seg: 24 });
    loft(mag, [{ c: [-0.0672, 0.0156], r: [0.0242, 0.0325], a: 77.5, e: 4 }, { c: [-0.0750, 0.0174], r: [0.0250, 0.0335], a: 77.5, e: 4 }, { c: [-0.0800, 0.0185], r: [0.0228, 0.0312], a: 77.5, e: 3.6 }], poly, { seg: 28 });
    K.fuse(mag);
    g.userData.mag = mag;

    K.fuse(g);
    var mz = new THREE.Object3D(); mz.position.set(0, BORE, -0.41); g.add(mz); g.userData.muzzle = mz;
    return g;
  }

  W.pistol = {
    def: { id: 'pistol', name: 'USP-S', cls: 'pistol', silenced: true, speedMul: 1.1, auto: false, dmg: 18, headMul: 4, helmDmg: 75, rpm: 380, magSize: 12, reserveMax: 60,
      spread: 0.007, bloom: 0.006, bloomMax: 0.03, kickUp: 0.45, kickSide: 0.16, reloadTime: 2.1, reloadFast: 1.65, moveSpread: 0.024,
      pos: { x: 0.30, y: -0.23, z: -0.52 }, muzzle: { x: 0.16, y: -0.17, z: -0.62 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.80,
      right: { at: [-0.006, -0.074, 0.038], f: [0.46, -0.21, -0.86], p: [-0.88, 0, -0.47], pose: 'pistol' },
      left: { at: [0.004, -0.082, 0.024], f: [-0.10, -0.46, -0.88], p: [1, 0.05, -0.10], pose: 'support' }, mag: [0, -0.150, 0.045] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.20, out: 0.34, fresh: 0.66, seat: 1.20, cock: 1.60, slam: 1.62 }, pull: [0, -0.150, 0.034], pullRx: 0, back: 0.32,
      mag: { at: [0.002, -0.150, 0.052], f: [0.42, 0.34, -0.84], p: [0.90, 0.36, 0.42], pose: 'can' },
      draw: { t: { go: 0.08, grab: 0.27, slam: 0.42, end: 0.70 }, at: [0, 0.052, 0.055], f: [0.84, 0.26, -0.48], p: [0.20, -0.96, 0.10], pose: 'can', elbow: [-0.46, 0.10, -0.08], pull: [0, 0, 0.045], arc: [-0.050, 0.030, 0.020] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği
    casing: { len: 23, dia: 12, port: [0.024, 0.066, -0.040], throw: [1.3, 2.0, 0.3], rate: 1.14 },
    build: build
  };
})();
