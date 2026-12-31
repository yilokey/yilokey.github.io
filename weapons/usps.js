/* BASIC-STRIKE · Silah: USP-S, susturuculu tabanca (koddaki kimliği: pistol)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli.
   silenced: true olan silah kısık ses çıkarır, namlu alevi göstermez. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ, plateX = K.plateX, plateZ = K.plateZ, notchPts = K.notchPts;
    var mMat = K.mMat, bMat = K.bMat, kMat = K.kMat, steelDarkMat = K.steelDarkMat, sightMat = K.sightMat, matteMat = K.matteMat, holeMat = K.holeMat;
    var g = new THREE.Group();
    // çerçeve + kabza
    wp(g, 0.044, 0.044, 0.216, 0, -0.004, -0.032, kMat);
    wp(g, 0.036, 0.012, 0.070, 0, -0.030, -0.100, kMat);     // alt ray
    wpr(g, 0.048, 0.122, 0.060, 0, -0.086, 0.040, -0.22, 0, 0, kMat);
    for (var r = 0; r < 4; r++) wpr(g, 0.050, 0.006, 0.050, 0, -0.058 - r * 0.018, 0.037 + r * 0.004, -0.22, 0, 0, bMat);  // kabza tırtıkları
    wp(g, 0.018, 0.010, 0.074, 0, -0.064, -0.026, kMat);     // tetik korkuluğu: alt
    wp(g, 0.018, 0.040, 0.010, 0, -0.046, -0.060, kMat);     // tetik korkuluğu: ön
    wpr(g, 0.010, 0.030, 0.009, 0, -0.040, -0.020, 0.25, 0, 0, bMat);    // tetik
    wp(g, 0.034, 0.022, 0.020, 0, 0.026, 0.080, kMat);       // horoz yatağı
    wpr(g, 0.012, 0.034, 0.014, 0, 0.050, 0.094, -0.55, 0, 0, kMat);     // horoz
    wp(g, 0.008, 0.010, 0.034, 0.024, 0.004, 0.006, steelDarkMat);       // sürgü tutucusu
    wp(g, 0.008, 0.012, 0.020, -0.024, 0.004, 0.050, steelDarkMat);      // emniyet
    // sürgü (ateşte geri gider)
    var slide = new THREE.Group(); g.add(slide);
    wp(slide, 0.048, 0.050, 0.262, 0, 0.042, -0.044, mMat);
    wp(slide, 0.036, 0.012, 0.262, 0, 0.071, -0.044, mMat);              // üst düzlük
    wp(slide, 0.004, 0.018, 0.050, 0.024, 0.054, -0.030, bMat);          // boş kovan yuvası
    for (var i = 0; i < 5; i++) wp(slide, 0.050, 0.040, 0.005, 0, 0.042, 0.036 + i * 0.011, bMat);     // arka tırtıklar
    // gez ve arpacık: üstleri aynı hizada (y 0.095), üç beyaz nokta. Susturucunun üstünden bakacak kadar yüksek
    plateX(slide, [[-0.176, 0.075], [-0.160, 0.095], [-0.149, 0.095], [-0.147, 0.075]], 0.0070, 0, matteMat);
    cylZ(slide, 0.0023, 0.0023, 0.001, 0, 0.0890, -0.1478, sightMat, 10);
    wp(slide, 0.040, 0.007, 0.022, 0, 0.0785, 0.066, matteMat);              // gez yuvası
    plateX(slide, [[0.044, 0.080], [0.058, 0.0865], [0.060, 0.080]], 0.034, 0, matteMat);
    plateZ(slide, notchPts(0.036, 0.080, 0.095, 0.0092, 0.0095, 0.003), 0.015, 0, 0, 0.067, matteMat);
    for (var sd = -1; sd < 2; sd += 2) cylZ(slide, 0.0023, 0.0023, 0.001, sd * 0.0110, 0.0885, 0.0749, sightMat, 10);
    slide.userData.baseZ = 0;
    slide.userData.travel = 0.045;
    g.userData.slide = slide;
    // namlu + susturucu: sürgüyle birlikte gitmez, namluya takılıdır
    cylZ(g, 0.0135, 0.0135, 0.080, 0, 0.044, -0.185, steelDarkMat, 12);
    cylZ(g, 0.0225, 0.0225, 0.018, 0, 0.044, -0.206, bMat, 16);          // bağlantı bileziği
    cylZ(g, 0.0260, 0.0260, 0.176, 0, 0.044, -0.302, kMat, 20);          // gövde
    for (var h = 0; h < 3; h++) cylZ(g, 0.0268, 0.0268, 0.005, 0, 0.044, -0.232 - h * 0.013, bMat, 20);  // tutma halkaları
    cylZ(g, 0.0268, 0.0245, 0.012, 0, 0.044, -0.394, bMat, 20);          // uç kapak
    cylZ(g, 0.0105, 0.0105, 0.004, 0, 0.044, -0.4005, holeMat, 12);   // namlu deliği
    // şarjör
    var mag = wp(g, 0.036, 0.110, 0.042, 0, -0.080, 0.038, bMat);
    wpr(mag, 0.048, 0.012, 0.064, 0, -0.068, 0.015, -0.22, 0, 0, bMat);  // şarjör tabanı
    g.userData.mag = mag;
    var mz = new THREE.Object3D(); mz.position.set(0, 0.044, -0.41); g.add(mz); g.userData.muzzle = mz;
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
    build: build
  };
})();
