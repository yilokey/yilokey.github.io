/* BASIC-STRIKE · Bıçak görünüşü: Karambit
   Yalnız görünüştür: hasar, hız ve menzil weapons/knife.js içindeki bıçakla aynıdır. Envanterden seçilir.
   "build": 3B modeli. Halkadan uca -Z, ağzın kıvrıldığı yan -Y. Ters tutulur: işaret parmağı halkadan geçer.
   Elde duruşu, vuruşları ve parmakta dönüşü: game/weapons/knife-motion.js */
(function () {
  var W = window.BS_WEAPONS = window.BS_WEAPONS || {};
  var RING = { y: -0.0165, z: 0.1200, hole: 0.0190, out: 0.0285 };        // parmak halkası: ortası, deliğin ve dışın yarıçapı

  // pençe: sırt ve ağız birer Bezier eğrisi (z, y); ikisi uçta birleşir
  var SPINE = [[0.016, 0.0185], [-0.062, 0.0300], [-0.132, -0.0060], [-0.139, -0.1040]];
  var EDGE = [[0.016, -0.0175], [-0.034, -0.0100], [-0.094, -0.0260], [-0.139, -0.1040]];
  function bez(P, t) {
    var a = 1 - t, k = [a * a * a, 3 * a * a * t, 3 * a * t * t, t * t * t], z = 0, y = 0;
    for (var i = 0; i < 4; i++) { z += P[i][0] * k[i]; y += P[i][1] * k[i]; }
    return [z, y];
  }
  /* kesitin sağ yarısı, sırttan ağza: [kalınlık payı, sırttan ağza uzaklık payı].
     0-1 sırt pahı, 2-5 yan yüz ve oluk, 6 bileme çizgisi, 7 ağız */
  function section(t) {
    var S = bez(SPINE, t), E = bez(EDGE, t), end = Math.min(1, (1 - t) / 0.34), h = 0.0042 * (0.12 + 0.88 * Math.sqrt(end));
    var f = t > 0.07 && t < 0.66 ? 0.36 * Math.min(1, (t - 0.07) / 0.05, (0.66 - t) / 0.10) : 0;      // oluk uçlara doğru sığlaşır
    var g = 0.60, list = [[0.35, 0], [1, 0.10], [1, 0.17], [1 - f, 0.21], [1 - f, 0.33], [1, 0.37], [1, g], [0, 1]];
    return list.map(function (p) { return [h * p[0], S[1] + (E[1] - S[1]) * p[1], S[0] + (E[0] - S[0]) * p[1]]; });
  }
  function clawGeometry(from, to, spine) {
    var pos = [], uv = [], N = 34, i, j, side;
    function tri(a, b, c) { [a, b, c].forEach(function (p) { pos.push(p[0], p[1], p[2]); uv.push(p[2] * 4, p[1] * 8); }); }
    function pt(i2, j2, sx) { var p = section(i2 / N)[j2]; return [p[0] * sx, p[1], p[2]]; }
    for (i = 0; i < N; i++) {
      for (side = -1; side <= 1; side += 2) for (j = from; j < to; j++) {
        var A = pt(i, j, side), B = pt(i, j + 1, side), C = pt(i + 1, j + 1, side), D = pt(i + 1, j, side);
        if (side > 0) { tri(A, B, C); tri(A, C, D); } else { tri(A, C, B); tri(A, D, C); }
      }
      if (spine) { var R0 = pt(i, 0, 1), L0 = pt(i, 0, -1), R1 = pt(i + 1, 0, 1), L1 = pt(i + 1, 0, -1); tri(R0, R1, L1); tri(R0, L1, L0); }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }

  // yan görünüşü (z, y) verilen, kenarı yuvarlak levha; x: ortasının yanı, hole: [z, y, yarıçap]
  function plate(root, pts, width, round, x, mat, hole) {
    var sh = new THREE.Shape(), d = width - round * 2;
    sh.moveTo(pts[0][0], pts[0][1]);
    sh.splineThru(pts.slice(1).concat([pts[0]]).map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
    if (hole) { var c = new THREE.Path(); c.absarc(hole[0], hole[1], hole[2], 0, Math.PI * 2, true); sh.holes.push(c); }
    var m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, steps: 1, curveSegments: hole ? 18 : 5, bevelEnabled: true, bevelThickness: round, bevelSize: round * 0.8, bevelOffset: -round * 0.8, bevelSegments: 3 }), mat);
    m.rotation.y = -Math.PI / 2;
    m.position.x = x + d / 2;
    root.add(m);
    return m;
  }
  function circle(r, n) {
    var p = [];
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; p.push([RING.z + Math.cos(a) * r, RING.y + Math.sin(a) * r]); }
    return p;
  }

  function build(K) {
    var root = new THREE.Group(), knife = new THREE.Group(), i, s;
    root.add(knife);                         // parmakta dönen parça; eller root'a bağlıdır

    /* ---- pençe ---- */
    var blade = new THREE.Mesh(clawGeometry(0, 6, true), K.bladeMat);
    blade.castShadow = true;
    knife.add(blade); knife.add(new THREE.Mesh(clawGeometry(6, 7, false), K.bladeEdgeMat));
    for (i = 0; i < 6; i++) {                // sırtta başparmak tırtıkları: eğriyi izler
      var A = bez(SPINE, 0.05 + i * 0.030), B = bez(SPINE, 0.06 + i * 0.030);
      K.wpr(knife, 0.0056, 0.0024, 0.0030, 0, A[1] + 0.0003, A[0], Math.atan2(B[1] - A[1], A[0] - B[0]), 0, 0, K.steelDarkMat);
    }

    /* ---- iskelet: namludan halkaya uzanan çelik ---- */
    plate(knife, [[0.004, 0.0195], [0.040, 0.0205], [0.078, 0.0165], [0.106, 0.0060], [0.112, -0.0130], [0.098, -0.0260], [0.076, -0.0195], [0.044, -0.0150], [0.018, -0.0190], [0.004, -0.0185]], 0.0080, 0.0012, 0, K.steelDarkMat);
    // ağız dibindeki parmak durdurucu
    plate(knife, [[0.020, -0.0130], [0.010, -0.0170], [0.002, -0.0290], [-0.003, -0.0300], [0.000, -0.0160], [0.008, -0.0080]], 0.0100, 0.0020, 0, K.steelDarkMat);
    // halka: dışı ve içi yuvarlatılmış
    plate(knife, circle(RING.out, 4), 0.0150, 0.0034, 0, K.steelMat, [RING.z, RING.y, RING.hole]);

    /* ---- kabza yanakları: parmak yivli, dışa bombeli ---- */
    var grip = [[0.016, 0.0165], [0.040, 0.0185], [0.070, 0.0158], [0.0905, 0.0065], [0.0925, -0.0060], [0.0860, -0.0185], [0.0745, -0.0150], [0.0630, -0.0195], [0.0510, -0.0145], [0.0390, -0.0175], [0.0270, -0.0140], [0.0165, -0.0165]];
    for (s = -1; s <= 1; s += 2) {
      plate(knife, grip, 0.0125, 0.0052, s * 0.0094, K.rubberMat);
      for (i = 0; i < 4; i++) K.wpr(knife, 0.0016, 0.0170, 0.0022, s * 0.0153, 0.0030 - i * 0.0008, 0.0385 + i * 0.0085, 0.28, 0, 0, K.steelDarkMat);      // eğik tutunma çizgileri
      for (i = 0; i < 2; i++) {              // perçin
        var rv = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0046, 0.0022, 16), K.steelMat);
        rv.rotation.z = -s * Math.PI / 2; rv.position.set(s * 0.0158, 0.0010 - i * 0.0010, 0.0255 + i * 0.0520); knife.add(rv);
      }
    }

    var tip = new THREE.Object3D(), mid = new THREE.Object3D();
    tip.position.set(0, EDGE[3][1], EDGE[3][0]);
    mid.position.set(0, 0.002, -0.045);
    knife.add(tip); knife.add(mid);
    root.traverse(function (o) { if (o.isMesh) o.userData.noHit = true; });
    root.userData.muzzle = tip;
    root.userData.trail = [mid, tip];
    root.userData.spin = { part: knife, y: RING.y, z: RING.z, a: 0, open: 0 };       // parmakta dönüşün ekseni, açısı ve elin açıklığı
    return root;
  }

  W.karambit = {
    def: { id: 'karambit', name: txt('KARAMBİT'), cls: 'knife' },
    hold: { k: 0.80, claw: true, right: { at: [0, 0.0005, 0.0780], f: [0, -1, 0], p: [1, 0, 0], pose: 'claw' }, left: null },
    build: build
  };
})();
