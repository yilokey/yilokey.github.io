/* BASIC-STRIKE · Silah: Glock-18 (koddaki kimliği: glock)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ, plateX = K.plateX, plateZ = K.plateZ, notchPts = K.notchPts;
    var mMat = K.mMat, bMat = K.bMat, kMat = K.kMat, steelDarkMat = K.steelDarkMat, sightMat = K.sightMat, matteMat = K.matteMat, holeMat = K.holeMat;
    var g = new THREE.Group();
    // polimer çerçeve + dik eğimli kabza
    wp(g, 0.042, 0.036, 0.200, 0, -0.004, -0.050, kMat);
    wp(g, 0.034, 0.012, 0.074, 0, -0.026, -0.108, kMat);     // alt ray
    wpr(g, 0.046, 0.128, 0.060, 0, -0.082, 0.044, -0.34, 0, 0, kMat);
    for (var r = 0; r < 3; r++) wpr(g, 0.042, 0.010, 0.010, 0, -0.064 - r * 0.026, 0.0065 + r * 0.0092, -0.34, 0, 0, kMat);   // parmak yerleri
    wpr(g, 0.048, 0.070, 0.036, 0, -0.080, 0.050, -0.34, 0, 0, bMat);    // kabza dokusu
    wp(g, 0.040, 0.024, 0.040, 0, 0.002, 0.064, kMat);       // başparmak çıkıntısı
    wp(g, 0.018, 0.010, 0.080, 0, -0.062, -0.030, kMat);     // köşeli tetik korkuluğu: alt
    wp(g, 0.018, 0.042, 0.010, 0, -0.044, -0.068, kMat);     // köşeli tetik korkuluğu: ön
    wpr(g, 0.010, 0.030, 0.008, 0, -0.036, -0.024, 0.20, 0, 0, bMat);    // tetik
    wp(g, 0.006, 0.008, 0.030, 0.023, 0.002, 0.004, steelDarkMat);       // sürgü tutucusu
    // köşeli sürgü (ateşte geri gider)
    var slide = new THREE.Group(); g.add(slide);
    wp(slide, 0.050, 0.052, 0.272, 0, 0.040, -0.052, mMat);
    wp(slide, 0.042, 0.008, 0.272, 0, 0.069, -0.052, mMat);              // üst kenar pahı
    wp(slide, 0.004, 0.020, 0.054, 0.025, 0.052, -0.040, bMat);          // boş kovan yuvası
    for (var i = 0; i < 6; i++) wp(slide, 0.052, 0.044, 0.0045, 0, 0.040, 0.026 + i * 0.010, bMat);    // arka tırtıklar
    wp(slide, 0.030, 0.034, 0.004, 0, 0.040, 0.085, kMat);               // arka kapak
    // gez ve arpacık: üstleri aynı hizada (y 0.088). Glock'a özgü: gezde beyaz U çerçeve, arpacıkta beyaz nokta
    plateX(slide, [[-0.186, 0.072], [-0.174, 0.088], [-0.164, 0.088], [-0.162, 0.072]], 0.0072, 0, matteMat);
    cylZ(slide, 0.0026, 0.0026, 0.001, 0, 0.0820, -0.1628, sightMat, 12);
    plateX(slide, [[0.050, 0.072], [0.062, 0.080], [0.064, 0.072]], 0.036, 0, matteMat);
    plateZ(slide, notchPts(0.038, 0.072, 0.088, 0.0092, 0.0085, 0.004), 0.014, 0, 0, 0.070, matteMat);
    plateZ(slide, [[-0.0072, 0.0765], [0.0072, 0.0765], [0.0072, 0.0875], [0.0050, 0.0875], [0.0050, 0.0787], [-0.0050, 0.0787], [-0.0050, 0.0875], [-0.0072, 0.0875]], 0.001, 0, 0, 0.0774, sightMat);
    slide.userData.baseZ = 0;
    slide.userData.travel = 0.050;
    g.userData.slide = slide;
    cylZ(g, 0.0150, 0.0150, 0.060, 0, 0.044, -0.168, steelDarkMat, 14);  // namlu
    cylZ(g, 0.0085, 0.0085, 0.030, 0, 0.022, -0.176, steelDarkMat, 10);  // yay mili
    cylZ(g, 0.0095, 0.0095, 0.003, 0, 0.044, -0.1985, holeMat, 12);   // namlu deliği
    // 20'lik şarjör: tabanı kabzadan taşar
    var mag = wpr(g, 0.034, 0.128, 0.040, 0, -0.086, 0.045, -0.34, 0, 0, bMat);
    wp(mag, 0.048, 0.024, 0.062, 0, -0.070, 0.001, bMat);
    g.userData.mag = mag;
    var mz = new THREE.Object3D(); mz.position.set(0, 0.044, -0.21); g.add(mz); g.userData.muzzle = mz;
    return g;
  }

  W.glock = {
    def: { id: 'glock', name: 'Glock-18', cls: 'pistol', speedMul: 1.1, auto: false, dmg: 15, headMul: 4, helmDmg: 66, rpm: 420, magSize: 20, reserveMax: 80,
      spread: 0.009, bloom: 0.0065, bloomMax: 0.034, kickUp: 0.38, kickSide: 0.18, reloadTime: 2.0, reloadFast: 1.55, moveSpread: 0.018,
      pos: { x: 0.30, y: -0.23, z: -0.52 }, muzzle: { x: 0.16, y: -0.17, z: -0.62 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.80,
      right: { at: [-0.006, -0.070, 0.042], f: [0.46, -0.30, -0.83], p: [-0.88, 0, -0.48], pose: 'pistol' },
      left: { at: [0.004, -0.080, 0.028], f: [-0.10, -0.50, -0.86], p: [1, 0.05, -0.10], pose: 'support' }, mag: [0, -0.155, 0.062] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.20, out: 0.34, fresh: 0.62, seat: 1.12, cock: 1.50, slam: 1.52 }, pull: [0, -0.155, 0.055], pullRx: 0, back: 0.32,
      mag: { at: [0.002, -0.156, 0.070], f: [0.42, 0.34, -0.84], p: [0.90, 0.36, 0.42], pose: 'can' },
      draw: { t: { go: 0.08, grab: 0.27, slam: 0.42, end: 0.70 }, at: [0, 0.050, 0.050], f: [0.84, 0.26, -0.48], p: [0.20, -0.96, 0.10], pose: 'can', elbow: [-0.46, 0.10, -0.08], pull: [0, 0, 0.050], arc: [-0.050, 0.030, 0.020] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği
    casing: { len: 19, dia: 9.9, port: [0.026, 0.060, -0.040], throw: [1.3, 2.0, 0.3], rate: 1.14 },
    build: build
  };
})();
