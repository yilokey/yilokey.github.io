/* BASIC-STRIKE · Silah: Deagle (koddaki kimliği: pistol2)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ, plateX = K.plateX, plateZ = K.plateZ, notchPts = K.notchPts;
    var mMat = K.mMat, wMat = K.wMat, bMat = K.bMat, oMat = K.oMat, kMat = K.kMat;
    var steelMat = K.steelMat, steelDarkMat = K.steelDarkMat, lensMat = K.lensMat;
    var bladeMat = K.bladeMat, bladeEdgeMat = K.bladeEdgeMat, sightMat = K.sightMat, matteMat = K.matteMat, holeMat = K.holeMat;
    var g = new THREE.Group();
    // çerçeve + kabza
    wp(g, 0.048, 0.046, 0.290, 0, -0.002, -0.080, kMat);
    wpr(g, 0.050, 0.132, 0.068, 0, -0.090, 0.044, -0.20, 0, 0, bMat);
    wpr(g, 0.054, 0.012, 0.072, 0, -0.156, 0.057, -0.20, 0, 0, kMat);
    wp(g, 0.022, 0.012, 0.105, 0, -0.048, -0.020, bMat);     // korkuluk
    wp(g, 0.022, 0.030, 0.012, 0, -0.036, -0.068, bMat);     // korkuluğun önü
    wp(g, 0.012, 0.030, 0.012, 0, -0.032, -0.025, bMat);     // tetik
    wpr(g, 0.016, 0.038, 0.020, 0, 0.048, 0.090, -0.35, 0, 0, bMat); // horoz
    // sürgü (ateş/reload'da hareket eder)
    var slide = new THREE.Group(); g.add(slide);
    wp(slide, 0.056, 0.080, 0.425, 0, 0.045, -0.1225, steelMat);
    wp(slide, 0.026, 0.014, 0.385, 0, 0.090, -0.1225, steelDarkMat);
    wp(slide, 0.044, 0.066, 0.050, 0, 0.038, -0.3575, steelDarkMat);
    cylZ(slide, 0.023, 0.023, 0.030, 0, 0.038, -0.3960, steelDarkMat, 14);
    cylZ(slide, 0.0145, 0.0145, 0.003, 0, 0.038, -0.4105, holeMat, 14);  // namlu deliği
    wp(slide, 0.0575, 0.080, 0.004, 0, 0.045, -0.118, steelDarkMat);     // sürgü ile namlunun birleştiği çizgi
    wp(slide, 0.004, 0.024, 0.066, 0.0275, 0.066, -0.070, bMat);         // boş kovan yuvası
    // gez ve arpacık: üst kızağın üzerinde, üstleri aynı hizada (y 0.114)
    for (var gr = 0; gr < 11; gr++) wp(slide, 0.0265, 0.005, 0.006, 0, 0.0955, -0.266 + gr * 0.022, matteMat);   // kızak olukları
    wp(slide, 0.016, 0.004, 0.044, 0, 0.0985, -0.291, matteMat);
    plateX(slide, [[-0.313, 0.098], [-0.287, 0.114], [-0.277, 0.114], [-0.274, 0.098]], 0.0080, 0, matteMat);
    cylZ(slide, 0.0026, 0.0026, 0.001, 0, 0.1080, -0.2748, sightMat, 12);
    wp(slide, 0.044, 0.012, 0.026, 0, 0.0920, 0.062, matteMat);  // gez yuvası
    plateX(slide, [[0.040, 0.096], [0.056, 0.105], [0.058, 0.096]], 0.036, 0, matteMat);
    plateZ(slide, notchPts(0.038, 0.097, 0.114, 0.0105, 0.0100, 0.004), 0.016, 0, 0, 0.064, matteMat);
    wp(g, 0.012, 0.012, 0.030, 0.032, 0.008, 0.020, steelDarkMat); // emniyet
    wp(g, 0.010, 0.010, 0.010, -0.030, -0.008, -0.040, steelDarkMat); // sökme pimi
    for (var p3 = 0; p3 < 3; p3++) wp(slide, 0.058, 0.046, 0.008, 0, 0.042, 0.055 + p3 * 0.015, steelDarkMat);
    wp(slide, 0.058, 0.024, 0.024, 0, 0.030, 0.075, bMat);
    slide.userData.baseZ = 0;
    slide.userData.travel = 0.052;
    g.userData.slide = slide;
    var mag = wp(g, 0.046, 0.120, 0.050, 0, -0.080, 0.042, kMat);
    g.userData.mag = mag;
    var mzP2 = new THREE.Object3D(); mzP2.position.set(0, 0.038, -0.43); g.add(mzP2); g.userData.muzzle = mzP2;
    return g;
  }

  W.pistol2 = {
    def: { id: 'pistol2', name: 'Deagle', cls: 'pistol', speedMul: 1.1, auto: false, dmg: 35, headMul: 4, helmDmg: 159, rpm: 267, magSize: 7, reserveMax: 35,
      spread: 0.008, bloom: 0.011, bloomMax: 0.055, kickUp: 1.6, kickSide: 0.26, reloadTime: 2.3, reloadFast: 1.8, moveSpread: 0.03,
      pos: { x: 0.3, y: -0.23, z: -0.54 }, muzzle: { x: 0.16, y: -0.16, z: -0.68 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    // rise: ateş edince silahın elde şahlanması (radyan, game/weapons/recoil.js)
    hold: { k: 0.78, rise: 0.40,
      right: { at: [0, -0.080, 0.042], f: [-0.10, -0.20, -0.97], p: [-1, 0, 0.10], pose: 'grip' },
      left: { at: [0.004, -0.094, 0.024], f: [0.34, -0.30, -0.90], p: [1, 0.05, 0.36], pose: 'support' }, mag: [0, -0.155, 0.048] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.22, out: 0.38, fresh: 0.72, seat: 1.32, cock: 1.74, slam: 1.76 }, pull: [0, -0.160, 0.032], pullRx: 0, back: 0.32,
      mag: { at: [0.002, -0.156, 0.056], f: [0.42, 0.34, -0.84], p: [0.90, 0.36, 0.42], pose: 'can' } },
    build: build
  };
})();
