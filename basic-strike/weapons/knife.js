/* BASIC-STRIKE · Silah: Bıçak (koddaki kimliği: knife)
   En alttaki "def": hasar, atış hızı, menzil. "build": bıçağın 3B modeli (ucu -Z'ye, ağzı -Y'ye bakar).
   Elde duruşu ve vuruş hareketleri: game/weapons/knife-motion.js */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};

  /* namlu gövdesi: uzunluk boyunca kesitler. s: sırt, d: ağız, g: bileme çizgisi (y), h: yarı kalınlık, f: kan oluğunun derinliği */
  var BLADE = [
    { z: 0.004, s: 0.0205, d: -0.0195, g: -0.0190, h: 0.0044, f: 0 },
    { z: -0.026, s: 0.0205, d: -0.0195, g: -0.0190, h: 0.0044, f: 0 },
    { z: -0.034, s: 0.0205, d: -0.0215, g: -0.0050, h: 0.0044, f: 0 },
    { z: -0.044, s: 0.0205, d: -0.0218, g: -0.0045, h: 0.0044, f: 0.0016 },
    { z: -0.100, s: 0.0208, d: -0.0222, g: -0.0040, h: 0.0043, f: 0.0016 },
    { z: -0.156, s: 0.0208, d: -0.0222, g: -0.0036, h: 0.0042, f: 0.0016 },
    { z: -0.166, s: 0.0205, d: -0.0218, g: -0.0034, h: 0.0041, f: 0 },
    { z: -0.196, s: 0.0150, d: -0.0196, g: -0.0030, h: 0.0036, f: 0 },
    { z: -0.218, s: 0.0085, d: -0.0150, g: -0.0026, h: 0.0028, f: 0 },
    { z: -0.234, s: 0.0020, d: -0.0092, g: -0.0030, h: 0.0016, f: 0 },
    { z: -0.243, s: -0.0036, d: -0.0044, g: -0.0040, h: 0.0002, f: 0 }
  ];
  // kesitin sağ yarısı: sırttan ağza inen noktalar
  function section(k) {
    var a = k.g + (k.s - k.g) * 0.72, b = k.g + (k.s - k.g) * 0.40, e = (k.s - k.g) * 0.06;
    return [[k.h * 0.5, k.s], [k.h, k.s - e * 2], [k.h, a + e], [k.h - k.f, a], [k.h - k.f, b], [k.h, b - e], [k.h, k.g], [0, k.d]];
  }
  // from..to: kesit üzerindeki şerit aralığı (gövde ve parlak ağız ayrı malzeme)
  function bladeGeometry(from, to, spine) {
    var pos = [], uv = [], i, j, side;
    function tri(a, b, c) {
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      uv.push(a[2] * 4, a[1] * 8, b[2] * 4, b[1] * 8, c[2] * 4, c[1] * 8);
    }
    function pt(i2, j2, sx) { var p = section(BLADE[i2])[j2]; return [p[0] * sx, p[1], BLADE[i2].z]; }
    for (i = 0; i < BLADE.length - 1; i++) {
      for (side = -1; side <= 1; side += 2) for (j = from; j < to; j++) {
        var A = pt(i, j, side), B = pt(i, j + 1, side), C = pt(i + 1, j + 1, side), D = pt(i + 1, j, side);
        if (side > 0) { tri(A, B, C); tri(A, C, D); } else { tri(A, C, B); tri(A, D, C); }
      }
      if (spine) {
        var R0 = pt(i, 0, 1), L0 = pt(i, 0, -1), R1 = pt(i + 1, 0, 1), L1 = pt(i + 1, 0, -1);
        tri(R0, R1, L1); tri(R0, L1, L0);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  // yan görünüşü (z, y) verilen, kenarları yuvarlatılmış parça
  function slab(root, pts, width, round, mat) {
    var sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    sh.splineThru(pts.slice(1).concat([pts[0]]).map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
    var d = width - round * 2;
    var geo = new THREE.ExtrudeGeometry(sh, { depth: d, steps: 1, curveSegments: 26, bevelEnabled: true, bevelThickness: round, bevelSize: round * 0.8, bevelOffset: -round * 0.8, bevelSegments: 3 });
    var m = new THREE.Mesh(geo, mat);
    m.rotation.y = -Math.PI / 2;
    m.position.x = d / 2;
    root.add(m);
    return m;
  }
  // ucu -Z'ye bakan yassı silindir
  function oval(root, rx, ry, len, y, z, mat, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, len, seg || 18), mat);
    m.rotation.x = Math.PI / 2;
    m.scale.set(rx, 1, ry);
    m.position.set(0, y, z);
    root.add(m);
    return m;
  }

  function build(K) {
    var root = new THREE.Group(), i;

    /* ---- namlu ---- */
    var blade = new THREE.Mesh(bladeGeometry(0, 6, true), K.bladeMat);
    var edge = new THREE.Mesh(bladeGeometry(6, 7, false), K.bladeEdgeMat);
    blade.castShadow = true;
    root.add(blade); root.add(edge);
    // sırttaki başparmak tırtıkları
    for (i = 0; i < 6; i++) K.wp(root, 0.0052, 0.0026, 0.0030, 0, 0.0212, -0.004 - i * 0.0058, K.steelDarkMat);

    /* ---- balçak: üstte kısa, altta parmak koruyan uzun kol ---- */
    slab(root, [[0.002, 0.030], [0.013, 0.031], [0.017, 0.022], [0.016, -0.020], [0.010, -0.038], [0.001, -0.040], [0.004, -0.022], [0.003, 0.020]], 0.026, 0.0035, K.steelDarkMat);

    /* ---- kabza: avuca oturan kavisli gövde, parmak yivleri ---- */
    slab(root, [[0.014, 0.0190], [0.050, 0.0205], [0.090, 0.0215], [0.136, 0.0200], [0.138, -0.0225], [0.118, -0.0250], [0.103, -0.0205], [0.088, -0.0240], [0.073, -0.0195], [0.058, -0.0232], [0.043, -0.0190], [0.028, -0.0225], [0.014, -0.0200]], 0.036, 0.0110, K.kMat);
    for (i = 0; i < 7; i++) oval(root, 0.0186, 0.0212, 0.0034, -0.0004, 0.036 + i * 0.0142, K.bMat);
    // iki yüzde perçin
    for (i = 0; i < 2; i++) {
      var rv = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0375, 12), K.steelMat);
      rv.rotation.z = Math.PI / 2; rv.position.set(0, 0.004, 0.029 + i * 0.099); root.add(rv);
    }

    /* ---- topuz ve bağ halkası ---- */
    oval(root, 0.0185, 0.0235, 0.012, -0.001, 0.142, K.steelDarkMat);
    oval(root, 0.0150, 0.0195, 0.008, -0.001, 0.151, K.steelMat);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(0.0080, 0.0021, 7, 16), K.steelMat);
    ring.position.set(0, -0.012, 0.160); ring.rotation.y = Math.PI / 2;
    root.add(ring);

    var tip = new THREE.Object3D(), mid = new THREE.Object3D();
    tip.position.set(0, -0.004, BLADE[BLADE.length - 1].z);
    mid.position.set(0, -0.004, -0.085);
    root.add(tip); root.add(mid);
    root.traverse(function (o) { if (o.isMesh) o.userData.noHit = true; });
    root.userData.muzzle = tip;
    root.userData.trail = [mid, tip];        // savururken havada kalan iz
    return root;
  }

  W.knife = {
    def: { id: 'knife', name: 'BIÇAK', cls: 'knife', speedMul: 1.2, melee: true, auto: false, dmg: 35, headMul: 1, rpm: 130,
      heavyDmg: 75, heavyRpm: 65, backstabDmg: 50, heavyBackstab: 9999,
      magSize: 0, reserveMax: 0, spread: 0.02, bloom: 0, bloomMax: 0, kickUp: 0.35, kickSide: 0.15, reloadTime: 0.5, moveSpread: 0,
      pos: { x: 0.28, y: -0.20, z: -0.55 }, muzzle: { x: 0.16, y: -0.2, z: -0.62 } },
    // tutuş: k askerdeki ölçek, right elin yeri: at kabzanın tutulan yeri, f parmakların, p avucun yönü (game/character/hands.js)
    hold: { k: 0.80, right: { at: [0, -0.001, 0.072], f: [-0.10, -0.96, -0.24], p: [-1, 0.10, 0], pose: 'fist' }, left: null },
    reloadSfx: null,
    build: build
  };
})();
