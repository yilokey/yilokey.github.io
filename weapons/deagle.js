/* BASIC-STRIKE · Silah: Deagle (koddaki kimliği: pistol2)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var plateX = K.plateX, plateZ = K.plateZ, cylZ = K.cylZ, cylX = K.cylX, wp = K.wp, arcPts = K.arcPts, notchPts = K.notchPts, loft = K.loft, slabX = K.slabX, slabZ = K.slabZ, turn = K.turn;
    var satin = K.satinMat, dark = K.matteMat, gray = K.steelDarkMat, steel = K.blueMat, rubber = K.rubberMat, hole = K.holeMat;
    var g = new THREE.Group(), i, s;
    function box(p, w, y0, y1, z0, z1, x, mat, b) { return slabX(p, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, x, mat, b === undefined ? 0.002 : b); }
    var BORE = 0.042;                  // namlunun yüksekliği

    // ---------- namlu: çerçeveye sabit, yanları dik, üstü çatı gibi daralır ----------
    slabZ(g, [[-0.0245, 0.013], [0.0245, 0.013], [0.0275, 0.017], [0.0275, 0.058], [0.0255, 0.063], [0.0150, 0.0905], [-0.0150, 0.0905], [-0.0255, 0.063], [-0.0275, 0.058], [-0.0275, 0.017]], -0.405, -0.1185, satin, 0.004,
      [arcPts(0, BORE, 0.0165, 0, 345, 23)]);
    turn(g, [[0.0215, -0.398], [0.0215, -0.4075], [0.0195, -0.4095], [0.0150, -0.4095], [0.0138, -0.4080]], BORE, satin, { seg: 28 });    // namlu ağzının halkası
    turn(g, [[0.0138, -0.4080], [0.0130, -0.380]], BORE, dark, { seg: 28 });
    cylZ(g, 0.0135, 0.0135, 0.004, 0, BORE, -0.382, hole, 20);
    for (s = -1; s < 2; s += 2) box(g, 0.0012, 0.0265, 0.0285, -0.385, -0.140, s * 0.0277, dark, 0.0003);                 // yanlardaki ince oluk
    // üst kızak: enine yuvalı, ucunda arpacık
    var top = [[-0.398, 0.089], [-0.398, 0.0935], [-0.392, 0.0975], [-0.318, 0.0975]];
    for (i = 0; i < 9; i++) { var z = -0.312 + i * 0.020; top.push([z, 0.0975], [z + 0.0015, 0.0930], [z + 0.0075, 0.0930], [z + 0.009, 0.0975]); }
    top.push([-0.1185, 0.0975], [-0.1185, 0.089]);
    slabX(g, top, 0.0245, 0, satin, 0.0012);
    plateX(g, [[-0.386, 0.097], [-0.360, 0.114], [-0.350, 0.114], [-0.347, 0.097]], 0.0080, 0, dark);
    cylZ(g, 0.0026, 0.0026, 0.001, 0, 0.1080, -0.3478, K.sightMat, 12);
    // namlunun sürgüye giren arka ucu: sürgü geri gidince görünür
    slabZ(g, [[-0.020, 0.018], [0.020, 0.018], [0.021, 0.060], [0.012, 0.086], [-0.012, 0.086], [-0.021, 0.060]], -0.121, -0.050, gray, 0.002);

    // ---------- çerçeve ----------
    slabX(g, [[-0.338, -0.004], [-0.338, -0.018], [-0.326, -0.029], [-0.100, -0.035], [0.010, -0.040], [0.064, -0.040], [0.082, -0.031], [0.101, -0.021], [0.100, -0.013], [0.080, -0.004]], 0.050, 0, satin, 0.0035);
    slabX(g, [[-0.108, -0.028], [-0.114, -0.052], [-0.111, -0.072], [-0.099, -0.081], [-0.010, -0.079], [0.006, -0.070], [0.002, -0.063], [-0.013, -0.0695], [-0.096, -0.0715], [-0.1015, -0.067], [-0.1035, -0.052], [-0.097, -0.028]], 0.024, 0, satin, 0.002);      // köşeli tetik korkuluğu
    slabX(g, [[-0.046, -0.034], [-0.047, -0.046], [-0.054, -0.062], [-0.049, -0.065], [-0.038, -0.051], [-0.032, -0.034]], 0.012, 0, dark, 0.0015);
    cylX(g, 0.0062, 0.0525, 0, -0.016, -0.128, gray, 16);                                    // sökme pimi
    cylX(g, 0.0036, 0.0515, 0, -0.024, -0.030, dark, 12); cylX(g, 0.0036, 0.0515, 0, -0.022, 0.052, dark, 12);
    slabX(g, [[-0.050, -0.018], [-0.050, -0.010], [-0.012, -0.006], [0.012, -0.007], [0.012, -0.016], [-0.010, -0.018]], 0.005, -0.0268, dark, 0.0015);     // sürgü tutucu (sol)
    // horoz: tırtıllı mahmuz
    slabX(g, [[0.066, -0.006], [0.090, -0.006], [0.093, 0.030], [0.106, 0.050], [0.103, 0.058], [0.090, 0.056], [0.079, 0.036]], 0.015, 0, dark, 0.002);

    // ---------- kabza: baklava desenli kauçuk ----------
    loft(g, [{ c: [-0.030, 0.038], r: [0.0250, 0.0420], a: 78, e: 3.4 }, { c: [-0.050, 0.041], r: [0.0275, 0.0410], a: 78, e: 3 }, { c: [-0.090, 0.048], r: [0.0300, 0.0425], a: 78, e: 2.8 }, { c: [-0.135, 0.0580], r: [0.0295, 0.0440], a: 78, e: 2.9 }, { c: [-0.173, 0.0665], r: [0.0280, 0.0455], a: 78, e: 3.2 }], rubber, { seg: 26, su: 30, sv: 6 });
    for (s = -1; s < 2; s += 2) { cylX(g, 0.0090, 0.004, s * 0.0292, -0.105, 0.0515, satin, 20); cylX(g, 0.0060, 0.002, s * 0.0317, -0.105, 0.0515, dark, 16); }      // kabza vidası
    cylX(g, 0.0060, 0.008, -0.0250, -0.049, 0.018, gray, 14);                                // şarjör düğmesi

    // ---------- sürgü: ateşte ve şarjör değiştirirken geri gider ----------
    var slide = new THREE.Group(); g.add(slide);
    slabZ(slide, [[-0.0265, -0.002], [0.0265, -0.002], [0.0290, 0.002], [0.0290, 0.060], [0.0270, 0.065], [0.0165, 0.0925], [0.0130, 0.0950], [-0.0130, 0.0950], [-0.0165, 0.0925], [-0.0270, 0.065], [-0.0290, 0.060], [-0.0290, 0.002]], -0.1165, 0.074, satin, 0.004);
    box(slide, 0.0560, -0.0025, 0.0115, -0.335, -0.110, 0, satin, 0.0025);                    // namlunun altından öne uzanan kollar
    slabX(slide, [[-0.114, 0.0935], [-0.114, 0.0975], [0.030, 0.0975], [0.036, 0.0935]], 0.0245, 0, satin, 0.0012);
    for (s = -1; s < 2; s += 2) for (i = 0; i < 7; i++) slabX(slide, [[0.022 + i * 0.0068, 0.030], [0.0255 + i * 0.0068, 0.030], [0.0275 + i * 0.0068, 0.058], [0.024 + i * 0.0068, 0.058]], 0.0024, s * 0.0291, satin, 0.0010);    // parmak tırtılları
    // boş kovan yuvası (sağ üst), içinde fişek yatağı
    slabZ(slide, [[0.0100, 0.046], [0.0294, 0.046], [0.0294, 0.0605], [0.0274, 0.0655], [0.0168, 0.0932], [0.0100, 0.0932]], -0.104, -0.034, hole, 0.0004);
    slabZ(slide, [[0.0100, 0.049], [0.0298, 0.049], [0.0298, 0.0605], [0.0278, 0.0655], [0.0180, 0.0915], [0.0100, 0.0915]], -0.101, -0.062, gray, 0.0008);
    // emniyet: iki yanda yuvarlak mil ve öne uzanan kol
    for (s = -1; s < 2; s += 2) {
      cylX(slide, 0.0090, 0.005, s * 0.0305, 0.016, 0.052, dark, 18);
      slabX(slide, [[0.056, 0.0215], [0.054, 0.0105], [0.026, 0.0065], [0.022, 0.0105], [0.026, 0.0145]], 0.004, s * 0.0312, dark, 0.0012);
      cylX(slide, 0.0017, 0.0012, s * 0.0293, 0.026, 0.038, K.sightMat, 10);
    }
    // gez: çentikli levha ve yuvası (üstü arpacıkla aynı hizada: y 0.114)
    wp(slide, 0.040, 0.010, 0.026, 0, 0.0955, 0.056, dark);
    plateX(slide, [[0.034, 0.096], [0.050, 0.105], [0.052, 0.096]], 0.034, 0, dark);
    plateZ(slide, notchPts(0.038, 0.097, 0.114, 0.0105, 0.0100, 0.004), 0.016, 0, 0, 0.058, dark);
    for (s = -1; s < 2; s += 2) cylZ(slide, 0.0024, 0.0024, 0.001, s * 0.0115, 0.1075, 0.0663, K.sightMat, 12);
    K.fuse(slide);
    slide.userData.baseZ = 0;
    slide.userData.travel = 0.052;
    g.userData.slide = slide;

    // ---------- şarjör: kabzanın içindeki çelik kutu ve dışarıda kalan tabanı ----------
    var mag = new THREE.Group(); mag.position.set(0, -0.080, 0.042); g.add(mag);
    loft(mag, [{ c: [0.046, -0.003], r: [0.0175, 0.0290], a: 78, e: 7 }, { c: [-0.094, 0.0245], r: [0.0175, 0.0290], a: 78, e: 7 }], steel, { seg: 24 });
    loft(mag, [{ c: [-0.0935, 0.0246], r: [0.0285, 0.0460], a: 78, e: 3.4 }, { c: [-0.1030, 0.0266], r: [0.0292, 0.0468], a: 78, e: 3.4 }, { c: [-0.1090, 0.0279], r: [0.0265, 0.0440], a: 78, e: 3.2 }], dark, { seg: 26 });
    K.fuse(mag);
    g.userData.mag = mag;

    K.fuse(g);
    var mzP2 = new THREE.Object3D(); mzP2.position.set(0, BORE, -0.43); g.add(mzP2); g.userData.muzzle = mzP2;
    return g;
  }

  W.pistol2 = {
    def: { id: 'pistol2', name: 'Deagle', cls: 'pistol', speedMul: 1.1, auto: false, dmg: 35, headMul: 4, helmDmg: 159, rpm: 267, magSize: 7, reserveMax: 35,
      spread: 0.008, bloom: 0.011, bloomMax: 0.055, kickUp: 1.6, kickSide: 0.26, reloadTime: 2.3, reloadFast: 1.8, moveSpread: 0.03,
      pos: { x: 0.3, y: -0.23, z: -0.54 }, muzzle: { x: 0.16, y: -0.16, z: -0.68 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    // rise: ateş edince silahın elde şahlanması (radyan, game/weapons/recoil.js)
    hold: { k: 0.78, rise: 0.40,
      right: { at: [-0.006, -0.085, 0.046], f: [0.46, -0.20, -0.86], p: [-0.88, 0, -0.47], pose: 'pistol' },
      left: { at: [0.004, -0.092, 0.030], f: [-0.10, -0.46, -0.88], p: [1, 0.05, -0.10], pose: 'support' }, mag: [0, -0.172, 0.056] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.22, out: 0.38, fresh: 0.72, seat: 1.32, cock: 1.74, slam: 1.76 }, pull: [0, -0.160, 0.032], pullRx: 0, back: 0.32,
      mag: { at: [0.002, -0.172, 0.064], f: [0.42, 0.34, -0.84], p: [0.90, 0.36, 0.42], pose: 'can' },
      draw: { t: { go: 0.08, grab: 0.27, slam: 0.42, end: 0.70 }, at: [0, 0.070, 0.045], f: [0.84, 0.26, -0.48], p: [0.20, -0.96, 0.10], pose: 'can', elbow: [-0.46, 0.10, -0.08], pull: [0, 0, 0.052], arc: [-0.050, 0.030, 0.020] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği
    casing: { len: 33, dia: 13.8, port: [0.026, 0.080, -0.068], throw: [1.4, 2.3, 0.2], rate: 0.9 },
    build: build
  };
})();
