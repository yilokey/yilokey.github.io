/* BASIC-STRIKE · Silah: M4A4 (koddaki kimliği: rifle2)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ, cylX = K.cylX, cylY = K.cylY, plateX = K.plateX, plateZ = K.plateZ, arcPts = K.arcPts;
    var mMat = K.mMat, wMat = K.wMat, bMat = K.bMat, oMat = K.oMat, kMat = K.kMat;
    var steelMat = K.steelMat, steelDarkMat = K.steelDarkMat;
    var bladeMat = K.bladeMat, bladeEdgeMat = K.bladeEdgeMat, sightMat = K.sightMat, matteMat = K.matteMat;
    var g = new THREE.Group();
    // alıcı + üst ray
    wp(g, 0.082, 0.098, 0.320, 0, 0.008, -0.02, bMat);
    wp(g, 0.074, 0.022, 0.300, 0, 0.068, -0.02, mMat);
    // taşıma kolu: altı boş, üstünde nişan hattı için oluk
    plateX(g, [[0.106, 0.076], [0.106, 0.122], [-0.112, 0.122], [-0.142, 0.110], [-0.164, 0.076]], 0.026, 0, matteMat,
      [[[0.030, 0.086], [0.022, 0.107], [-0.106, 0.107], [-0.128, 0.086]]]);
    for (var cr = -1; cr < 2; cr += 2) wp(g, 0.006, 0.008, 0.144, cr * 0.010, 0.1255, -0.040, matteMat);
    cylX(g, 0.010, 0.012, -0.018, 0.088, -0.146, matteMat, 12);  // sıkma vidaları
    cylX(g, 0.010, 0.012, -0.018, 0.088, 0.066, matteMat, 12);
    // gez: koruyucu yan duvarlar, ortada delikli halka, yükseklik ve yan ayar düğmeleri (nişan hattı y 0.142)
    for (var gw = -1; gw < 2; gw += 2) plateX(g, [[0.030, 0.120], [0.040, 0.143], [0.054, 0.153], [0.078, 0.153], [0.094, 0.140], [0.100, 0.120]], 0.007, gw * 0.0165, matteMat);
    plateZ(g, [[-0.0055, 0.118], [0.0055, 0.118], [0.0055, 0.133]].concat(arcPts(0, 0.142, 0.0105, -58, 238, 18), [[-0.0055, 0.133]]), 0.006, 0, 0, 0.068, matteMat, [[0, 0.142, 0.0048]]);
    cylY(g, 0.0155, 0.0155, 0.007, 0, 0.1155, 0.062, matteMat, 18);
    cylX(g, 0.0100, 0.014, 0.027, 0.139, 0.068, matteMat, 14);
    cylX(g, 0.0062, 0.006, 0.036, 0.139, 0.068, matteMat, 10);
    // arpacık: namluya iki bilezikle oturan üçgen kule, kulaklar ve iğne
    cylZ(g, 0.0235, 0.0235, 0.018, 0, 0.022, -0.486, matteMat, 14);
    cylZ(g, 0.0235, 0.0235, 0.018, 0, 0.022, -0.445, matteMat, 14);
    plateX(g, [[-0.496, 0.034], [-0.483, 0.118], [-0.457, 0.118], [-0.434, 0.034]], 0.016, 0, matteMat,
      [[[-0.480, 0.050], [-0.4725, 0.098], [-0.465, 0.098], [-0.451, 0.050]]]);
    for (var fe = -1; fe < 2; fe += 2) plateX(g, [[-0.485, 0.106], [-0.484, 0.140], [-0.478, 0.152], [-0.464, 0.152], [-0.456, 0.140], [-0.453, 0.106]], 0.0055, fe * 0.0118, matteMat);
    cylY(g, 0.0060, 0.0060, 0.006, 0, 0.120, -0.470, matteMat, 10);
    cylY(g, 0.0024, 0.0032, 0.024, 0, 0.130, -0.470, matteMat, 8);
    wp(g, 0.012, 0.018, 0.034, 0, -0.008, -0.466, matteMat);     // süngü yuvası
    wp(g, 0.066, 0.066, 0.010, 0, 0.000, -0.428, mMat);      // el kundağı kapağı
    // namlu
    cylZ(g, 0.017, 0.016, 0.26, 0, 0.022, -0.46, mMat, 10);
    cylZ(g, 0.024, 0.022, 0.06, 0, 0.022, -0.60, bMat, 10);  // alev gizleyici
    // el kundağı + ray
    wp(g, 0.060, 0.058, 0.250, 0, 0.000, -0.305, bMat);
    for (var p2 = 0; p2 < 3; p2++) wp(g, 0.062, 0.010, 0.014, 0, 0.028 - p2 * 0.014, -0.305, mMat);
    wp(g, 0.052, 0.016, 0.120, 0, -0.035, -0.305, bMat);
    // dipçik
    cylZ(g, 0.020, 0.020, 0.11, 0, 0.012, 0.19, mMat, 8);    // tampon borusu
    wp(g, 0.056, 0.082, 0.140, 0, -0.010, 0.300, bMat);
    wp(g, 0.062, 0.096, 0.022, 0, -0.010, 0.375, kMat);
    // kabza + tetik
    wpr(g, 0.048, 0.120, 0.058, 0, -0.108, 0.070, -0.30, 0, 0, bMat);
    K.slabX(g, [[-0.072, -0.034], [-0.070, -0.072], [-0.058, -0.088], [0.030, -0.088], [0.046, -0.076], [0.050, -0.034], [0.044, -0.034], [0.041, -0.073], [0.028, -0.0820], [-0.055, -0.0820], [-0.0645, -0.069], [-0.066, -0.034]], 0.018, 0, mMat, 0.0015);      // tetik korkuluğu
    K.slabX(g, [[-0.006, -0.034], [-0.007, -0.056], [-0.014, -0.070], [-0.010, -0.072], [0.000, -0.060], [0.006, -0.034]], 0.010, 0, K.steelDarkMat, 0.0015);
    wp(g, 0.012, 0.010, 0.030, 0.052, 0.045, -0.02, mMat);   // kovan deflektörü
    wp(g, 0.020, 0.030, 0.020, 0.045, 0.012, -0.01, mMat);   // forward assist
    // şarjör
    var mag = wp(g, 0.048, 0.165, 0.082, 0, -0.125, -0.115, kMat);
    g.userData.mag = mag;
    var handle = wp(g, 0.046, 0.018, 0.026, 0, 0.060, 0.095, mMat);       // kurma kolu: silah ele alınınca çekilir
    handle.userData.baseZ = 0.095; handle.userData.travel = 0.075;
    g.userData.handle = handle;
    // sürgü mandalı: silah boşken şarjörden sonra sol el buna vurur
    var bcatch = wp(g, 0.008, 0.034, 0.020, -0.044, 0.004, -0.052, mMat);
    wp(bcatch, 0.006, 0.016, 0.026, -0.002, 0.012, 0, mMat);
    bcatch.userData.baseX = -0.044;
    g.userData.catch = bcatch;
    // ince detaylar: kovan kapağı, şarjör boğazı, askı halkası, ray kapağı
    wp(g, 0.006, 0.048, 0.110, 0.043, 0.010, -0.02, bMat);
    wp(g, 0.058, 0.026, 0.030, 0, -0.062, -0.115, bMat);
    wp(g, 0.014, 0.026, 0.012, 0, -0.052, 0.330, bMat);
    wp(g, 0.064, 0.008, 0.120, 0, 0.030, -0.305, kMat);
    var mzR2 = new THREE.Object3D(); mzR2.position.set(0, 0.022, -0.64); g.add(mzR2); g.userData.muzzle = mzR2;
    return g;
  }

  W.rifle2 = {
    def: { id: 'rifle2', name: 'M4A4', cls: 'rifle', speedMul: 1, auto: true, dmg: 24, headMul: 4, helmDmg: 99, rpm: 666, magSize: 30, reserveMax: 90,
      spread: 0.009, bloom: 0.0055, bloomMax: 0.047, kickUp: 0.7, kickSide: 0.28, reloadTime: 2.6, reloadFast: 2.1, moveSpread: 0.03,
      pos: { x: 0.33, y: -0.24, z: -0.6 }, muzzle: { x: 0.24, y: -0.16, z: -0.88 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.86, butt: [0, -0.01, 0.386],
      right: { at: [0, -0.090, 0.068], f: [-0.20, -0.22, -0.95], p: [-1, 0, 0.18], pose: 'trigger' },
      left: { at: [0, -0.0155, -0.265], f: [0.80, 0, -0.60], p: [0, 1, 0], pose: 'rail' }, mag: [0, -0.150, -0.115] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.26, out: 0.44, fresh: 0.80, seat: 1.44, cock: 1.84, slam: 1.98 }, pull: [0, -0.180, 0], pullRx: 0,
      mag: { at: [-0.004, -0.165, -0.115], f: [0.36, 0.40, -0.84], p: [1, -0.08, 0.36], pose: 'can' },
      cock: { at: [-0.050, -0.004, 0.012], f: [0.16, 0.34, -0.93], p: [1, 0.02, 0.10], pose: 'open', a: [-0.085, -0.010, 0.020], b: [0, 0, 0] },
      draw: { t: { go: 0.10, grab: 0.30, slam: 0.47, end: 0.78 }, at: [0, 0.062, 0.100], f: [0.82, 0.34, -0.46], p: [0.05, -0.80, 0.60], pose: 'hook', pull: [0, 0, 0.075], elbow: [-0.46, 0.16, 0.04], arc: [-0.090, 0.030, 0.040] } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği. neck: ağzı dar tüfek kovanı
    casing: { len: 45, dia: 9.6, neck: true, port: [0.050, 0.014, -0.035], throw: [1.8, 1.7, 0.4], rate: 1 },
    build: build
  };
})();
