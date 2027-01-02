/* BASIC-STRIKE · Silah: AWP (koddaki kimliği: sniper)
   En alttaki "def": hasar, atış hızı, şarjör, saçılma, geri tepme. "build": silahın 3B modeli. */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  function build(K) {
    var wp = K.wp, wpr = K.wpr, cylZ = K.cylZ;
    var mMat = K.mMat, wMat = K.wMat, bMat = K.bMat, oMat = K.oMat, kMat = K.kMat;
    var steelMat = K.steelMat, steelDarkMat = K.steelDarkMat;
    var bladeMat = K.bladeMat, bladeEdgeMat = K.bladeEdgeMat, sightMat = K.sightMat;
    var g = new THREE.Group();
    // dipçik + şasi
    wp(g, 0.062, 0.105, 0.34, 0, -0.012, 0.200, oMat);
    wp(g, 0.056, 0.045, 0.18, 0, 0.055, 0.170, oMat);        // yanak dayama
    wp(g, 0.064, 0.035, 0.05, 0, 0.078, 0.170, kMat);
    wp(g, 0.066, 0.125, 0.028, 0, -0.025, 0.375, bMat);      // dipçik pedi
    wp(g, 0.070, 0.070, 0.18, 0, -0.002, 0.060, oMat);
    wpr(g, 0.052, 0.125, 0.062, 0, -0.115, 0.060, -0.28, 0, 0, kMat);
    // alıcı
    wp(g, 0.066, 0.075, 0.30, 0, 0.010, -0.06, mMat);
    wp(g, 0.010, 0.055, 0.22, 0, 0.058, -0.06, bMat);
    // el kundağı
    wp(g, 0.062, 0.058, 0.30, 0, -0.010, -0.290, oMat);
    wp(g, 0.054, 0.018, 0.22, 0, -0.044, -0.270, kMat);
    // namlu
    cylZ(g, 0.026, 0.024, 0.16, 0, 0.018, -0.26, mMat, 12);
    cylZ(g, 0.018, 0.018, 0.62, 0, 0.018, -0.56, bMat, 10);
    cylZ(g, 0.024, 0.022, 0.065, 0, 0.018, -0.895, bMat, 10);
    wp(g, 0.030, 0.030, 0.050, 0, 0.047, -0.76, mMat);       // namlu bandı
    // ---------- dürbün: içi oyuk boru, iki ucunda bombeli cam (ekseni y 0.115) ----------
    var Y = 0.115, sc = K.scopeMat, turn = K.turn, lens = K.lens, slabX = K.slabX, cylX = K.cylX, i, s;
    // arkadan öne tek gövde: göz merceği, boru, objektif. İki uçta içeri dönen ağız camı çevreler
    turn(g, [[0.0295, 0.103], [0.0310, 0.105], [0.0345, 0.105], [0.0360, 0.103], [0.0360, 0.088], [0.0340, 0.085], [0.0340, 0.048], [0.0270, 0.022], [0.0260, 0.018],
      [0.0260, -0.186], [0.0275, -0.194], [0.0425, -0.238], [0.0440, -0.246], [0.0440, -0.330], [0.0450, -0.333], [0.0450, -0.344], [0.0435, -0.346], [0.0405, -0.346], [0.0392, -0.344]], Y, sc, { seg: 36 });
    turn(g, [[0.0392, -0.344], [0.0388, -0.318]], Y, K.matteMat, { seg: 36 }); turn(g, [[0.0290, 0.084], [0.0295, 0.1030]], Y, K.matteMat, { seg: 36 });      // ağızların mat içi
    lens(g, 0.0295, 0.0065, Y, 0.092, 1, K.glassMat);
    lens(g, 0.0390, 0.0080, Y, -0.326, -1, K.glassMat);
    // büyütme halkası (tırtıllı) ve netlik halkası
    turn(g, [[0.0325, 0.047], [0.0362, 0.046], [0.0362, 0.028], [0.0290, 0.027]], Y, sc, { seg: 56, knurl: 0.0011 });
    turn(g, [[0.0340, 0.076], [0.0349, 0.075], [0.0349, 0.070], [0.0340, 0.069]], Y, sc, { seg: 32 });
    for (i = 0; i < 5; i++) {                                    // büyütme halkasının beyaz çizgileri
      var an = (62 + i * 14) * Math.PI / 180, tick = wp(g, 0.0012, 0.0008, i === 2 ? 0.0075 : 0.0045, Math.cos(an) * 0.0344, Y + Math.sin(an) * 0.0344, 0.0525, K.sightMat);
      tick.rotation.z = an - Math.PI / 2;
    }
    // ayar kuleleri: üstte yükseklik, sağda yan, solda netlik
    turn(g, [[0.0265, -0.056], [0.0295, -0.058], [0.0295, -0.106], [0.0265, -0.108]], Y, sc, { seg: 32 });      // kulelerin oturduğu kalın bölüm
    function turret(rx, ry, x, y, h) {
      var t = new THREE.Group(), r = 0.0135;
      turn(t, [[0.0000, h], [r - 0.002, h], [r, h - 0.002], [r, h - 0.004]], 0, sc, { seg: 26 });
      turn(t, [[r - 0.0004, h - 0.004], [r + 0.0004, h - 0.005], [r + 0.0004, 0.0100], [r - 0.0004, 0.0090]], 0, sc, { seg: 40, knurl: 0.0009 });
      turn(t, [[r - 0.001, 0.0092], [r - 0.001, 0.0070], [r + 0.0015, 0.0060], [r + 0.0015, -0.004]], 0, sc, { seg: 26 });
      wp(t, 0.0009, 0.0006, 0.0040, 0, r - 0.0008, 0.0072, K.sightMat);
      t.rotation.set(rx, ry, 0); t.position.set(x, y, -0.082); t.updateMatrix();
      t.children.slice().forEach(function (o) { o.updateMatrix(); o.applyMatrix4(t.matrix); g.add(o); });
    }
    turret(-Math.PI / 2, 0, 0, Y + 0.0275, 0.027);
    turret(0, Math.PI / 2, 0.0275, Y, 0.022);
    turret(0, -Math.PI / 2, -0.0275, Y, 0.017);
    // iki kelepçe: boruyu saran halka, raya basan ayak, yanlarda vidalar
    for (i = 0; i < 2; i++) {
      var rz = i ? -0.006 : -0.158;
      turn(g, [[0.0262, rz + 0.0120], [0.0315, rz + 0.0110], [0.0325, rz + 0.0098], [0.0325, rz - 0.0098], [0.0315, rz - 0.0110], [0.0262, rz - 0.0120]], Y, sc, { seg: 32 });
      slabX(g, [[rz - 0.0105, 0.068], [rz + 0.0105, 0.068], [rz + 0.0105, 0.094], [rz - 0.0105, 0.094]], 0.034, 0, sc, 0.002);
      for (s = -1; s < 2; s += 2) {
        slabX(g, [[rz - 0.0095, Y - 0.0065], [rz + 0.0095, Y - 0.0065], [rz + 0.0095, Y + 0.0065], [rz - 0.0095, Y + 0.0065]], 0.008, s * 0.0335, sc, 0.0015);
        cylX(g, 0.0030, 0.0095, s * 0.0335, Y, rz - 0.0050, steelDarkMat, 10); cylX(g, 0.0030, 0.0095, s * 0.0335, Y, rz + 0.0050, steelDarkMat, 10);
        cylX(g, 0.0048, 0.0050, s * 0.0180, 0.0770, rz, steelDarkMat, 12);
      }
    }
    wp(g, 0.012, 0.024, 0.012, 0, -0.062, 0.330, bMat);          // askı halkası
    // cıvata kolu
    var bolt = wp(g, 0.050, 0.050, 0.085, 0.042, 0.045, 0.05, mMat);
    bolt.userData.baseZ = 0.05;
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), bMat);
    knob.position.set(0.055, 0, 0.045); knob.userData.noHit = true; bolt.add(knob);
    g.userData.bolt = bolt;
    // şarjör + tetik. Şarjörün üstü yuvadan geçip alıcının içine girer, arada boşluk kalmaz
    wp(g, 0.060, 0.026, 0.095, 0, -0.036, -0.075, mMat);      // şarjör yuvası
    var mag = wp(g, 0.052, 0.130, 0.085, 0, -0.0825, -0.075, kMat);
    g.userData.mag = mag;
    K.slabX(g, [[-0.046, -0.030], [-0.046, -0.072], [-0.034, -0.086], [0.030, -0.086], [0.040, -0.078], [0.040, -0.030], [0.034, -0.030], [0.034, -0.074], [0.028, -0.0800], [-0.031, -0.0800], [-0.040, -0.069], [-0.040, -0.030]], 0.020, 0, mMat, 0.0015);      // tetik korkuluğu
    K.slabX(g, [[-0.012, -0.030], [-0.013, -0.054], [-0.020, -0.068], [-0.016, -0.070], [-0.006, -0.058], [0.000, -0.030]], 0.010, 0, steelDarkMat, 0.0015);
    bolt.userData.live = mag.userData.live = true;               // bunlar hareket eder, ayrı kalır
    K.fuse(g);
    var mzS = new THREE.Object3D(); mzS.position.set(0, 0.018, -0.945); g.add(mzS); g.userData.muzzle = mzS;
    return g;
  }

  W.sniper = {
    // rpm sürgünün süresine uyar: 60 / 1.2 sn (game/weapons/scope.js → AWP_BOLT_TIME). Sürgü bitip dürbün açılınca hemen ateş edilir
    def: { id: 'sniper', name: 'AWP', cls: 'rifle', speedMul: 1, auto: false, dmg: 115, headMul: 4, legDmg: 85, rpm: 50, magSize: 10, reserveMax: 30,
      spread: 0.002, bloom: 0.03, bloomMax: 0.09, kickUp: 2.6, kickSide: 0.5, reloadTime: 3.0, reloadFast: 2.4, zoom: true, moveSpread: 0.09,
      pos: { x: 0.34, y: -0.25, z: -0.66 }, muzzle: { x: 0.2, y: -0.16, z: -1.0 } },
    // tutuş: k askerdeki ölçek, butt omuza dayanan nokta, right / left ellerin yeri (game/character/hands.js)
    hold: { k: 0.88, butt: [0, -0.02, 0.389],
      right: { at: [0, -0.090, 0.060], f: [-0.20, -0.22, -0.95], p: [-1, 0, 0.18], pose: 'trigger' },
      left: { at: [0, -0.0255, -0.250], f: [0.80, 0, -0.60], p: [0, 1, 0], pose: 'rail' }, mag: [0, -0.130, -0.075] },
    // şarjör değiştirme: süreler (sn) ve sol / sağ elin yeri (game/weapons/reload.js). reloadFast: mermi varken, reloadTime: silah boşken
    reload: { t: { grab: 0.30, out: 0.50, fresh: 0.92, seat: 1.62, cock: 2.02, slam: 2.64 }, pull: [0, -0.140, 0], pullRx: 0,
      mag: { at: [-0.004, -0.142, -0.080], f: [0.36, 0.40, -0.84], p: [1, -0.08, 0.36], pose: 'can' },
      bolt: { at: [0.099, 0.045, 0.095], f: [-0.42, 0.34, -0.84], p: [-0.70, 0.10, 0.70], pose: 'hook' },
      draw: { t: { go: 0.14, len: 0.82 } } },
    // boş kovan (game/effects/casings.js): boyu ve çapı (mm), silahta çıktığı yer, fırlama hızı [sağa, yukarı, öne] (m/sn), yere düşme sesinin inceliği. big: ağır kovan, sürgü çekilince çıkar
    casing: { len: 69, dia: 14.9, neck: true, big: true, port: [0.042, 0.036, -0.015], throw: [1.3, 1.5, 0.2] },
    build: build
  };
})();
