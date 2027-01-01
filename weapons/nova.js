/* BASIC-STRIKE · Silah: Nova (koddaki kimliği: shotgun), iki takımın da pompalısı
   En alttaki "def": hasar, misket sayısı, atış hızı, fişek, saçılma, geri tepme. "build": silahın 3B modeli.
   Şarjörü yoktur: fişekler alttan tek tek dolar (game/weapons/shell-reload.js), her atıştan sonra pompa çekilir. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};
  var hullMat = null, brassMat = null;      // fişeğin kırmızı plastiği ve pirinç dibi

  function build(K) {
    var cylX = K.cylX, cylY = K.cylY, loft = K.loft, slabX = K.slabX, turn = K.turn;
    var poly = K.kMat, steel = K.blueMat, dark = K.matteMat, bright = K.steelDarkMat, hole = K.holeMat, soft = K.rubberMat;
    var g = new THREE.Group(), i, s;
    if (!hullMat) {
      hullMat = new THREE.MeshPhongMaterial({ color: new THREE.Color(0xb3231c).convertSRGBToLinear(), specular: 0x3a2020, shininess: 34 });
      brassMat = new THREE.MeshPhongMaterial({ color: new THREE.Color(0xc79a45).convertSRGBToLinear(), specular: 0xffe2a0, shininess: 80 });
    }
    function tube(p, z0, r0, z1, r1, y, mat, seg) { return loft(p, [{ c: [y, z0], r: [r0, r0] }, { c: [y, z1], r: [r1, r1] }], mat, { seg: seg || 18 }); }
    function box(p, w, y0, y1, z0, z1, x, mat, b) { return slabX(p, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], w, x, mat, b === undefined ? 0.002 : b); }

    // ---------- gövde ----------
    slabX(g, [[-0.108, -0.030], [0.100, -0.030], [0.124, -0.014], [0.130, 0.020], [0.112, 0.044], [0.090, 0.052], [-0.108, 0.052]], 0.052, 0, steel, 0.005);
    slabX(g, [[-0.108, -0.032], [-0.108, 0.054], [-0.092, 0.054], [-0.092, -0.032]], 0.0535, 0, dark, 0.003);      // namlunun oturduğu ön halka
    box(g, 0.003, 0.008, 0.040, -0.064, 0.030, 0.0254, hole, 0.001);                              // sağda kovan atma boşluğu
    slabX(g, [[-0.060, 0.011], [0.020, 0.011], [0.020, 0.037], [-0.060, 0.037]], 0.004, 0.0252, bright, 0.001);
    box(g, 0.030, -0.0322, -0.0296, -0.086, 0.016, 0, hole, 0.0004);                              // altta fişek ağzı
    for (s = -1; s < 2; s += 2) { cylX(g, 0.0042, 0.003, s * 0.0258, -0.014, 0.046, bright, 10); cylX(g, 0.0042, 0.003, s * 0.0258, -0.014, 0.088, bright, 10); }
    for (i = 0; i < 8; i++) box(g, 0.012, 0.051, 0.0555, -0.080 + i * 0.021, -0.068 + i * 0.021, 0, dark, 0.001);      // üstteki ray dişleri

    // ---------- namlu, fişek borusu ----------
    tube(g, -0.100, 0.0168, -0.170, 0.0150, 0.030, steel, 22);
    tube(g, -0.168, 0.0150, -0.742, 0.0138, 0.030, steel, 22);
    tube(g, -0.730, 0.0158, -0.748, 0.0158, 0.030, steel, 22);
    tube(g, -0.740, 0.0112, -0.7488, 0.0112, 0.030, hole, 16);
    tube(g, -0.100, 0.0150, -0.566, 0.0150, -0.006, steel, 20);
    turn(g, [[0.0000, -0.560], [0.0178, -0.560], [0.0186, -0.563], [0.0186, -0.590], [0.0165, -0.597], [0.0000, -0.599]], -0.006, dark, { seg: 30 });      // borunun kapağı
    slabX(g, [[-0.540, -0.022], [-0.556, -0.022], [-0.556, 0.046], [-0.540, 0.046]], 0.022, 0, steel, 0.003);      // iki boruyu bağlayan kelepçe
    box(g, 0.0075, 0.0445, 0.0500, -0.734, -0.110, 0, dark, 0.001);                               // namlu sırtı
    cylY(g, 0.0030, 0.0034, 0.006, 0, 0.0525, -0.726, K.sightMat, 12);                            // boncuk arpacık

    // ---------- kabza, tetik, dipçik ----------
    loft(g, [{ c: [-0.022, 0.116], r: [0.0215, 0.0300], a: 68, e: 3 }, { c: [-0.052, 0.126], r: [0.0220, 0.0270], a: 68, e: 2.7 }, { c: [-0.094, 0.141], r: [0.0230, 0.0265], a: 68, e: 2.6 }, { c: [-0.136, 0.158], r: [0.0235, 0.0290], a: 68, e: 2.7 }, { c: [-0.146, 0.162], r: [0.0190, 0.0250], a: 68, e: 2.7 }], soft, { seg: 24 });
    loft(g, [{ c: [0.014, 0.112], r: [0.0225, 0.0330], e: 3.2 }, { c: [0.008, 0.160], r: [0.0210, 0.0300], e: 3 }, { c: [-0.002, 0.220], r: [0.0220, 0.0400], e: 3 }, { c: [-0.016, 0.300], r: [0.0235, 0.0540], e: 3 }, { c: [-0.024, 0.386], r: [0.0240, 0.0620], e: 3.2 }], poly, { seg: 26 });
    loft(g, [{ c: [-0.024, 0.384], r: [0.0250, 0.0635], e: 3.4 }, { c: [-0.025, 0.402], r: [0.0250, 0.0635], e: 3.4 }, { c: [-0.025, 0.408], r: [0.0215, 0.0590], e: 3.2 }], soft, { seg: 26 });      // omuz lastiği
    slabX(g, [[0.018, -0.028], [0.022, -0.062], [0.034, -0.076], [0.092, -0.076], [0.104, -0.066], [0.110, -0.050], [0.103, -0.048], [0.098, -0.060], [0.090, -0.0695], [0.037, -0.0695], [0.0285, -0.059], [0.025, -0.028]], 0.017, 0, poly, 0.0015);
    slabX(g, [[0.066, -0.028], [0.064, -0.042], [0.057, -0.056], [0.062, -0.058], [0.072, -0.046], [0.078, -0.028]], 0.010, 0, bright, 0.0015);

    // ---------- pompa: sol el geri çekip öne iter ----------
    var pump = new THREE.Group(); pump.position.set(0, -0.006, -0.300);
    loft(pump, [{ c: [0, 0.104], r: [0.0200, 0.0200], e: 2.4 }, { c: [0, 0.096], r: [0.0255, 0.0245], e: 2.5 }, { c: [-0.001, 0.060], r: [0.0285, 0.0275], e: 2.7 }, { c: [-0.002, 0.000], r: [0.0300, 0.0290], e: 2.7 }, { c: [-0.001, -0.070], r: [0.0285, 0.0275], e: 2.7 }, { c: [0, -0.098], r: [0.0250, 0.0240], e: 2.5 }, { c: [0, -0.106], r: [0.0200, 0.0200], e: 2.4 }], poly, { seg: 26 });
    for (i = 0; i < 9; i++) loft(pump, [{ c: [-0.0015, 0.066 - i * 0.0165], r: [0.0302, 0.0292], e: 2.7 }, { c: [-0.0015, 0.058 - i * 0.0165], r: [0.0302, 0.0292], e: 2.7 }], soft, { seg: 24 });
    for (s = -1; s < 2; s += 2) slabX(pump, [[0.090, -0.004], [0.232, -0.004], [0.232, 0.004], [0.090, 0.004]], 0.003, s * 0.0180, bright, 0.0008);      // gövdeye giren çubuklar
    K.fuse(pump);
    pump.userData.baseZ = -0.300; pump.userData.travel = 0.088; pump.userData.live = true;
    g.add(pump); g.userData.pump = pump;

    // ---------- elle sürülen fişek: dururken gövdenin içindedir, görünmez ----------
    var shell = new THREE.Group(); shell.position.set(0, -0.006, -0.032); g.add(shell);
    turn(shell, [[0.0118, 0.020], [0.0118, -0.040], [0.0100, -0.0425], [0.0030, -0.0415], [0.0000, -0.0410]], 0, hullMat, { seg: 20 });
    turn(shell, [[0.0000, 0.0335], [0.0036, 0.0340], [0.0134, 0.0340], [0.0134, 0.0310], [0.0122, 0.0300], [0.0122, 0.0160], [0.0118, 0.0155]], 0, brassMat, { seg: 20 });
    K.fuse(shell);
    g.userData.mag = shell;

    K.fuse(g);
    var mz = new THREE.Object3D(); mz.position.set(0, 0.030, -0.762); g.add(mz); g.userData.muzzle = mz;
    return g;
  }

  W.shotgun = {
    /* pellets: bir fişekten çıkan misket, dmg: bir misketin zırhlı gövdeye hasarı (8 x 5 = 40), helmDmg: kasklı kafaya (8 x 12.5 = 100, hepsi değerse öldürür),
       cone: misketlerin dağıldığı açı (radyan), bolt: pompanın çekilme süresi (sn). rpm bu süreye uyar: 60 / 0.8 */
    def: { id: 'shotgun', name: 'Nova', cls: 'rifle', light: true, speedMul: 1.05, auto: false, pellets: 8, cone: 0.034, dmg: 5, headMul: 25 / 7.5, helmDmg: 12.5, rpm: 75, bolt: 0.8, magSize: 7, reserveMax: 30,
      spread: 0.006, bloom: 0.006, bloomMax: 0.020, kickUp: 2.2, kickSide: 0.5, reloadTime: 1.5, reloadFast: 1.0, moveSpread: 0.006,
      pos: { x: 0.33, y: -0.235, z: -0.54 }, muzzle: { x: 0.24, y: -0.16, z: -0.98 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js). rise: ateşte elde şahlanma
    hold: { k: 0.86, rise: 0.10, butt: [0, -0.024, 0.408],
      right: { at: [0, -0.077, 0.139], f: [-0.20, -0.25, -0.95], p: [-1, 0, 0.18], pose: 'trigger' },
      left: { at: [0, -0.0075, -0.285], f: [0.80, 0, -0.60], p: [0, 1, 0], pose: 'pump' }, mag: [0, -0.060, -0.010] },
    /* fişek doldurma (game/weapons/shell-reload.js). lead: el ilk fişeği alana kadar, each: her fişeğin süresi, back: elin dönüşü,
       pump: boşken sonda pompanın çekilmesi [başlar, öne çarpar] (sn) · mag fişeği tutan el · pull fişeğin ağızdaki yeri */
    reload: { shell: { lead: 0.34, each: 0.50, back: 0.30, pump: [0.26, 0.58] }, pull: [0, -0.052, 0.034], pullRx: 0.34,
      mag: { at: [0, -0.006, 0.000], f: [0.42, 0.34, -0.84], p: [0.20, 0.96, 0.18], pose: 'can' },
      draw: { t: { go: 0.10, grab: 0.24, slam: 0.50, end: 0.72 }, at: [0, -0.0075, -0.285], f: [0.80, 0, -0.60], p: [0, 1, 0], pose: 'pump', pull: [0, 0, 0.088] } },
    build: build
  };
})();
