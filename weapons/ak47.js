/* BASIC-STRIKE · Silah: AK-47 (koddaki kimliği: rifle)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ, cylX = K.cylX, cylY = K.cylY, plateX = K.plateX, plateZ = K.plateZ, arcPts = K.arcPts;
    var mMat = K.mMat, wMat = K.wMat, bMat = K.bMat, oMat = K.oMat, kMat = K.kMat;
    var steelMat = K.steelMat, steelDarkMat = K.steelDarkMat, lensMat = K.lensMat;
    var bladeMat = K.bladeMat, bladeEdgeMat = K.bladeEdgeMat, sightMat = K.sightMat, matteMat = K.matteMat;
    var g = new THREE.Group();
    // alıcı + üst kapak
    wp(g, 0.086, 0.112, 0.34, 0, 0.005, -0.03, mMat);
    plateZ(g, [[-0.039, 0.056]].concat([[0.039, 0.056]], arcPts(0.017, 0.072, 0.022, 0, 90, 4), arcPts(-0.017, 0.072, 0.022, 90, 180, 4)), 0.272, 0, 0, -0.036, mMat);   // yuvarlak üst kapak
    for (var rb = 0; rb < 3; rb++) wp(g, 0.036, 0.003, 0.012, 0, 0.0945, -0.090 + rb * 0.055, kMat);   // kapak kaburgaları
    wp(g, 0.062, 0.050, 0.14, 0, -0.045, 0.06, mMat);
    // namlu + gaz sistemi
    cylZ(g, 0.021, 0.019, 0.40, 0, 0.022, -0.43, bMat, 10);
    cylZ(g, 0.013, 0.013, 0.30, 0, 0.056, -0.40, mMat, 8);
    // arpacık: namluya geçen kule, iki yanı koruyan yuvarlak kulaklar, ortada iğne (ucu nişan hattında: y 0.116)
    cylZ(g, 0.0265, 0.0265, 0.062, 0, 0.022, -0.608, matteMat, 14);
    plateX(g, [[-0.637, 0.036], [-0.630, 0.086], [-0.600, 0.086], [-0.578, 0.036]], 0.018, 0, matteMat, [[-0.610, 0.061, 0.0095]]);
    cylX(g, 0.0095, 0.030, 0, 0.088, -0.615, matteMat, 12);
    plateZ(g, arcPts(0, 0.110, 0.0245, 58, -238, 20).concat(arcPts(0, 0.110, 0.0185, -238, 58, 20)), 0.018, 0, 0, -0.615, matteMat);
    cylY(g, 0.0026, 0.0040, 0.030, 0, 0.101, -0.615, matteMat, 8);
    cylZ(g, 0.026, 0.024, 0.075, 0, 0.022, -0.665, bMat, 10); // namlu freni
    // gez: alıcı ile kundağı bağlayan yatak, üstünde eğimli cetvel, mesafe sürgüsü ve U çentikli levha
    plateX(g, [[-0.284, 0.000], [-0.284, 0.064], [-0.268, 0.080], [-0.172, 0.086], [-0.172, 0.000]], 0.058, 0, mMat);
    for (var er = -1; er < 2; er += 2) plateX(g, [[-0.274, 0.070], [-0.262, 0.092], [-0.236, 0.099], [-0.204, 0.0995], [-0.178, 0.094], [-0.176, 0.070]], 0.008, er * 0.0225, mMat);
    plateX(g, [[-0.268, 0.078], [-0.268, 0.096], [-0.180, 0.107], [-0.180, 0.084]], 0.026, 0, matteMat);
    wpr(g, 0.038, 0.013, 0.015, 0, 0.1005, -0.226, 0.12, 0, 0, matteMat);
    cylX(g, 0.0058, 0.054, 0, 0.1000, -0.226, matteMat, 10);
    plateZ(g, [[-0.015, 0.098], [0.015, 0.098], [0.015, 0.115], [0.012, 0.118], [0.0042, 0.118], [0.0042, 0.1125]].concat(arcPts(0, 0.1125, 0.0042, 0, -180, 6), [[-0.0042, 0.118], [-0.012, 0.118], [-0.015, 0.115]]), 0.008, 0, 0, -0.183, matteMat);
    // ahşap el kundağı
    wp(g, 0.066, 0.062, 0.21, 0, -0.012, -0.33, wMat);
    wp(g, 0.052, 0.030, 0.13, 0, 0.058, -0.335, wMat);
    wp(g, 0.070, 0.018, 0.060, 0, -0.055, -0.24, wMat);
    // dipçik
    wp(g, 0.066, 0.095, 0.20, 0, -0.028, 0.235, wMat);
    wp(g, 0.060, 0.040, 0.14, 0, 0.035, 0.235, wMat);
    wp(g, 0.072, 0.110, 0.028, 0, -0.028, 0.335, bMat);      // taban
    wp(g, 0.040, 0.030, 0.09, 0, -0.075, 0.16, mMat);        // bağlantı
    // kabza + tetik düzeneği
    wpr(g, 0.050, 0.132, 0.062, 0, -0.118, 0.080, -0.30, 0, 0, kMat);
    wp(g, 0.024, 0.010, 0.110, 0, -0.062, 0.005, mMat);      // korkuluk
    wp(g, 0.012, 0.030, 0.012, 0, -0.045, -0.005, bMat);     // tetik
    wp(g, 0.012, 0.032, 0.050, 0.052, 0.020, 0.030, mMat);   // emniyet kolu
    // kavisli şarjör — bitişik segmentler
    var mag = new THREE.Group(); mag.position.set(0, -0.058, -0.135); g.add(mag);
    var magStep = 0.056, magA = 0.05, magY = 0, magZ = 0, dStepY = 0, dStepZ = 0;
    for (var mi = 0; mi < 5; mi++) {
      dStepY = -Math.cos(magA); dStepZ = -Math.sin(magA);
      wpr(mag, 0.052, magStep + 0.010, 0.105, 0, magY + dStepY * magStep * 0.5, magZ + dStepZ * magStep * 0.5, magA, 0, 0, kMat);
      magY += dStepY * magStep; magZ += dStepZ * magStep;
      magA += 0.09;
    }
    wpr(mag, 0.056, 0.016, 0.112, 0, magY + dStepY * 0.007, magZ + dStepZ * 0.007, magA, 0, 0, kMat);
    g.userData.mag = mag;
    // kurma kolu: silah boşken şarjörden sonra sol el çeker
    var charge = wp(g, 0.024, 0.024, 0.055, 0.058, 0.030, 0.06, mMat);
    charge.userData.baseZ = 0.06;
    g.userData.charge = charge;
    // ince detaylar: gaz bloğu, yan kızak, askı halkası
    plateX(g, [[-0.566, 0.020], [-0.560, 0.066], [-0.548, 0.074], [-0.528, 0.074], [-0.500, 0.040], [-0.500, 0.020]], 0.034, 0, matteMat);   // gaz bloğu
    wp(g, 0.008, 0.026, 0.090, -0.047, 0.010, -0.030, bMat);
    wp(g, 0.010, 0.010, 0.030, 0.040, -0.070, -0.090, bMat);
    wp(g, 0.014, 0.026, 0.012, 0, -0.070, 0.300, bMat);
    var mzR = new THREE.Object3D(); mzR.position.set(0, 0.022, -0.71); g.add(mzR); g.userData.muzzle = mzR;
    return g;
  }

  W.rifle = {
    def: { id: 'rifle', name: 'AK-47', cls: 'rifle', speedMul: 1, auto: true, dmg: 25, headMul: 4, helmDmg: 108, rpm: 600, magSize: 30, reserveMax: 90,
      spread: 0.010, bloom: 0.006, bloomMax: 0.05, kickUp: 0.75, kickSide: 0.3, reloadTime: 2.4, reloadFast: 1.9, moveSpread: 0.032,
      pos: { x: 0.33, y: -0.24, z: -0.62 }, muzzle: { x: 0.24, y: -0.17, z: -0.86 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.86, butt: [0, -0.02, 0.349],
      right: { at: [0, -0.110, 0.078], f: [-0.20, -0.30, -0.93], p: [-1, 0, 0.18], pose: 'grip' },
      left: { at: [0, -0.012, -0.295], f: [0.72, 0.10, -0.68], p: [-0.10, 1, 0.04], pose: 'fore' }, mag: [0, -0.150, -0.150] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.26, out: 0.46, fresh: 0.80, seat: 1.36, cock: 1.72, slam: 1.90 }, pull: [0, -0.150, -0.045], pullRx: 0.42,
      mag: { at: [-0.004, -0.225, -0.164], f: [0.36, 0.40, -0.84], p: [1, -0.08, 0.36], pose: 'can' },
      cock: { at: [0.072, 0.036, 0.052], f: [0.84, -0.48, -0.25], p: [-0.28, -0.30, 0.91], pose: 'hook', handle: true, a: [0, 0, 0], b: [0.006, 0, 0.060], arc: [-0.120, 0.100, 0.020] } },
    build: build
  };
})();
