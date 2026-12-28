/* BASIC-STRIKE · Harita parçaları: Çöl kasabası
   Kemerli kapı, tünel tavanı, araba, kum torbası, tabela, tente, palmiye, duvar süsleri ve arkadaki binalar. Dust II Flat kullanır.
   Oyuncunun çarptığı parçalar K.props'a eklenir; süsler yalnız görünür. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  P.dust = function (K) {
    var boxGeo = K.boxGeo, bins = {}, walkable = K.walkable;
    var M = {
      wall: K.worldMats.wall,
      plinth: new THREE.MeshLambertMaterial({ map: K.texAshlar, color: 0xe6c894 }),
      trim: new THREE.MeshLambertMaterial({ color: 0x9c7d4b }),
      wood: new THREE.MeshLambertMaterial({ map: K.texDoorWood }),
      beam: new THREE.MeshLambertMaterial({ color: 0x5d4226 }),
      iron: K.bmIron, glow: K.bmLampGlow, trunk: K.bmTrunk, leaf: new THREE.MeshLambertMaterial({ color: 0x2f4a14, side: THREE.DoubleSide }),
      dark: new THREE.MeshLambertMaterial({ color: 0x0b0a09 }),
      shutA: new THREE.MeshLambertMaterial({ color: 0x1c4347 }), shutB: new THREE.MeshLambertMaterial({ color: 0x452412 }),
      sand: new THREE.MeshLambertMaterial({ color: 0x8a6d40 }),
      clothA: new THREE.MeshLambertMaterial({ color: 0x7c2015, side: THREE.DoubleSide }), clothB: new THREE.MeshLambertMaterial({ color: 0x14464e, side: THREE.DoubleSide }),
      ochre: new THREE.MeshLambertMaterial({ map: K.texPlasterOchre }), cream: new THREE.MeshLambertMaterial({ map: K.texPlaster, color: 0xe2cda2 }), yellow: new THREE.MeshLambertMaterial({ map: K.texPlasterYellow }),
      dome: new THREE.MeshLambertMaterial({ color: 0x23625e }), glass: new THREE.MeshLambertMaterial({ color: 0x080d13 }), tyre: new THREE.MeshLambertMaterial({ color: 0x191a1c }), chrome: new THREE.MeshLambertMaterial({ color: 0xa9adb0 })
    };

    // parçalar malzemeye göre toplanır, finish() hepsini birkaç çizimde ekler. kind: s katı parça, d ince süs, f uzaktaki bina (d ve f mermi hesabına girmez, mermi arkasındaki duvara işler)
    function put(kind, mat, geo) { var k = kind + mat; (bins[k] = bins[k] || { kind: kind, mat: M[mat] || mat, list: [] }).list.push(geo); }
    function box(kind, mat, w, h, d, x, y, z, uv) { var g = boxGeo(w, h, d, uv || 0.5); g.translate(x, y, z); put(kind, mat, g); }
    function solid(x0, x1, z0, z1, y0, y1, roof) { K.props.push({ x0: x0, x1: x1, z0: z0, z1: z1, y0: y0, y1: y1, roof: !!roof }); }      // roof: mini haritada çizilmez
    function finish() {
      for (var k in bins) {
        var b = bins[k], m = new THREE.Mesh(K.mergeGeos(b.list), b.mat);
        m.castShadow = b.kind === 's'; m.receiveShadow = b.kind !== 'f';
        if (b.kind !== 's') m.userData.noHit = true;
        K.worldRoot.add(m);
      }
      bins = {};
    }

    var H = K.WALL_H, ARCH = 3.05;
    /* kapı: axis 'x' duvar x boyunca uzanır (z = at), 'z' ise z boyunca (x = at). a..b bütün genişlik, o1..o2 açıklık.
       leaf1 / leaf2: 0 yok, 'shut' kapalı kanat, 1 ya da -1 o yöne açılmış kanat. Kanat boyu 1,85 */
    function gate(axis, at, a, b, o1, o2, leaf1, leaf2) {
      var T = 0.62, L = 1.85, X = axis === 'x';
      function slab(p, q, y0, y1, mat, thick, off, roof, uv) {
        var t = thick || T, c = at + (off || 0), len = q - p;
        if (X) { box('s', mat, len, y1 - y0, t, (p + q) / 2, (y0 + y1) / 2, c, uv); if (mat !== 'trim') solid(p, q, c - t / 2, c + t / 2, y0, y1, roof); }
        else { box('s', mat, t, y1 - y0, len, c, (y0 + y1) / 2, (p + q) / 2, uv); if (mat !== 'trim') solid(c - t / 2, c + t / 2, p, q, y0, y1, roof); }
      }
      slab(a, o1, 0, H, 'wall'); slab(o2, b, 0, H, 'wall');
      [[a, o1 - 0.28], [o2 + 0.28, b]].forEach(function (q) {
        var len = q[1] - q[0], c = (q[0] + q[1]) / 2;
        if (len < 0.1) return;
        if (X) { box('d', 'plinth', len, 0.5, T + 0.1, c, 0.25, at, 0.4); box('d', 'trim', len, 0.2, T + 0.2, c, H - 0.08, at); }
        else { box('d', 'plinth', T + 0.1, 0.5, len, at, 0.25, c, 0.4); box('d', 'trim', T + 0.2, 0.2, len, at, H - 0.08, c); }
      });
      if (X) box('d', 'trim', o2 - o1 + 0.56, 0.2, T + 0.2, (o1 + o2) / 2, H - 0.08, at); else box('d', 'trim', T + 0.2, 0.2, o2 - o1 + 0.56, at, H - 0.08, (o1 + o2) / 2);
      slab(o1, o2, ARCH, H, 'wall', 0, 0, true);
      slab(o1 - 0.28, o1, 0, ARCH + 0.28, 'trim', T + 0.16); slab(o2, o2 + 0.28, 0, ARCH + 0.28, 'trim', T + 0.16);
      slab(o1, o2, ARCH, ARCH + 0.28, 'trim', T + 0.16);
      [[leaf1, o1, 1], [leaf2, o2, -1]].forEach(function (q) {
        var v = q[0], h = q[1], s = q[2], t = 0.12, x0, x1, z0, z1;
        if (!v) return;
        if (v === 'shut') { x0 = Math.min(h, h + s * L); x1 = Math.max(h, h + s * L); z0 = at - t / 2; z1 = at + t / 2; }
        else { x0 = Math.min(h, h + s * t); x1 = Math.max(h, h + s * t); z0 = Math.min(at, at + v * L); z1 = Math.max(at, at + v * L); }
        if (!X) { var e = x0, f = x1; x0 = z0; x1 = z1; z0 = e; z1 = f; }
        box('s', 'wood', x1 - x0, ARCH - 0.08, z1 - z0, (x0 + x1) / 2, (ARCH - 0.08) / 2, (z0 + z1) / 2, 0.42);
        [0.45, 2.45].forEach(function (y) { box('d', 'iron', x1 - x0 + 0.03, 0.1, z1 - z0 + 0.03, (x0 + x1) / 2, y, (z0 + z1) / 2); });
        solid(x0, x1, z0, z1, 0, ARCH - 0.08);
      });
    }
    // tünel tavanı: altında kirişler ve lambalar
    function roof(x, z, w, d, lamps) {
      var y = 3.25, t = 0.3, i, along = w >= d, n = Math.floor((along ? w : d) / 3.2);
      box('s', 'plinth', w + 0.3, t, d + 0.3, x + w / 2, y + t / 2, z + d / 2, 0.35);
      solid(x - 0.15, x + w + 0.15, z - 0.15, z + d + 0.15, y, y + t, true);
      for (i = 1; i < n; i++) {
        var p = (along ? x : z) + i * (along ? w : d) / n;
        if (along) box('d', 'beam', 0.22, 0.2, d, p, y - 0.1, z + d / 2); else box('d', 'beam', w, 0.2, 0.22, x + w / 2, y - 0.1, p);
      }
      (lamps || []).forEach(function (l) { box('d', 'iron', 0.5, 0.07, 0.2, l[0], y - 0.05, l[1]); box('d', 'glow', 0.42, 0.06, 0.13, l[0], y - 0.11, l[1]); });
    }
    // araba: x,z,w,d taban kutusu (w uzunluk). Kaput siper olur, kabin daha yüksek
    function car(x, z, w, d, color) {
      var body = new THREE.MeshLambertMaterial({ color: color }), cz = z + d / 2, key = 'car' + color;
      M[key] = body;
      box('s', key, w, 0.42, d, x + w / 2, 0.62, cz); box('s', key, w * 0.97, 0.14, d * 0.92, x + w / 2, 0.89, cz);
      box('s', key, w * 0.48, 0.1, d * 0.84, x + w * 0.55, 1.5, cz);
      box('s', 'glass', w * 0.5, 0.5, d * 0.82, x + w * 0.55, 1.2, cz);
      [0.32, 0.55, 0.79].forEach(function (p) { [-1, 1].forEach(function (s) { box('d', key, 0.09, 0.52, 0.06, x + w * p, 1.2, cz + s * d * 0.41); }); });
      [-1, 1].forEach(function (s) {
        [0.2, 0.8].forEach(function (p) {
          var g = new THREE.CylinderGeometry(0.34, 0.34, 0.22, 14); g.rotateX(Math.PI / 2); g.translate(x + w * p, 0.34, cz + s * (d / 2 - 0.1)); put('s', 'tyre', g);
          g = new THREE.CylinderGeometry(0.17, 0.17, 0.24, 10); g.rotateX(Math.PI / 2); g.translate(x + w * p, 0.34, cz + s * (d / 2 - 0.1)); put('d', 'chrome', g);
        });
        box('d', 'chrome', 0.05, 0.14, 0.26, x - 0.01, 0.68, cz + s * d * 0.33);
        box('d', 'clothA', 0.05, 0.12, 0.24, x + w + 0.01, 0.68, cz + s * d * 0.33);
        box('d', 'dark', 0.1, 0.13, d * 0.96, s < 0 ? x : x + w, 0.45, cz);
      });
      solid(x, x + w, z, z + d, 0, 0.97); solid(x + w * 0.29, x + w * 0.81, z + 0.1, z + d - 0.1, 0.97, 1.55);
    }
    function sandbags(x, z, w, d) {
      var rows = 3, h = 0.3, along = w > d, len = along ? w : d, n = Math.round(len / 0.62), r, i;
      for (r = 0; r < rows; r++) for (i = 0; i < n - (r % 2); i++) {
        var p = (i + 0.5 + (r % 2) / 2) * len / n, g = new THREE.CylinderGeometry(0.17, 0.17, len / n * 0.96, 7);
        if (along) g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
        g.scale(along ? 1 : 1.9, 0.95, along ? 1.9 : 1);
        g.translate(along ? x + p : x + w / 2, h * (r + 0.5), along ? z + d / 2 : z + p);
        put('s', 'sand', g);
      }
      solid(x, x + w, z, z + d, 0, rows * h);
    }
    // duvardaki tabela: harf ve yön oku. nx,nz duvarın baktığı yön; dir -1 sol, 1 sağ, 0 düz
    function sign(ch, x, y, z, nx, nz, dir, size) {
      var s = size || 1.5, g = new THREE.Group(), tex = K.letterTexture(ch), mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mat);
      m.userData.noHit = true; g.add(m);
      if (dir) {
        var sh = new THREE.Shape();
        sh.moveTo(0, 0.12); sh.lineTo(0.55, 0.12); sh.lineTo(0.55, 0.3); sh.lineTo(1, 0); sh.lineTo(0.55, -0.3); sh.lineTo(0.55, -0.12); sh.lineTo(0, -0.12);
        var a = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshLambertMaterial({ color: 0xc0392b, side: THREE.DoubleSide }));
        a.scale.set(dir * s * 0.62, s * 0.62, 1); a.position.set(dir * s * 0.42, 0, 0);
        a.userData.noHit = true; g.add(a);
      }
      g.position.set(x + nx * 0.03, y, z + nz * 0.03);
      g.rotation.y = Math.atan2(nx, nz);
      K.worldRoot.add(g);
    }
    // yerdeki yazı: harfler uzamasın diye dikdörtgen
    function groundText(txt, w, x, z, rot) {
      var mat = new THREE.MeshLambertMaterial({ map: K.labelTexture(txt), transparent: true, depthWrite: false });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot || 0; m.position.set(x, 0.021, z); m.userData.noHit = true;
      K.worldRoot.add(m);
    }
    // bomba bölgesi: taş döşeme ve boyalı çerçeve, tam kurulabilen yer kadar
    function site(s, ch) {
      var t = 0.16, c = 0xc0392b, x = s.x + s.w / 2, z = s.z + s.d / 2;
      var tex = K.texTileFloor.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(s.w / 4, s.d / 4);
      var mat = new THREE.MeshLambertMaterial({ map: tex, color: 0xe0b583, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
      mat.userData.ownMap = true;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.d), mat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; m.userData.noHit = true; m.renderOrder = -1;
      K.worldRoot.add(m);
      K.groundTint(s.w, t, x, s.z + t / 2, c, 0.8); K.groundTint(s.w, t, x, s.z + s.d - t / 2, c, 0.8);
      K.groundTint(t, s.d - 2 * t, s.x + t / 2, z, c, 0.8); K.groundTint(t, s.d - 2 * t, s.x + s.w - t / 2, z, c, 0.8);
      K.groundDecal(K.letterTexture(ch), 4.4, x, z, 0, true);
    }

    // ---------- duvarlar kurulduktan sonra ----------
    function hash(a, b) { var h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    // yürünen yerle duvarın birleştiği kenarlar: ox,oz başlangıç, d yönü, n içeri bakan yön
    function edges() {
      var out = [], i, j, s, j0, i0;
      function side(p, q) { return p === q ? 0 : p ? -1 : 1; }
      for (i = K.GX; i <= K.GX + K.GW; i++) for (j = K.GZ; j < K.GZ + K.GD; j++) {
        s = side(walkable(i - 1, j), walkable(i, j)); if (!s) continue;
        j0 = j; while (j + 1 < K.GZ + K.GD && side(walkable(i - 1, j + 1), walkable(i, j + 1)) === s) j++;
        out.push({ x: i, z: j0, len: j + 1 - j0, dx: 0, dz: 1, nx: s, nz: 0 });
      }
      for (j = K.GZ; j <= K.GZ + K.GD; j++) for (i = K.GX; i < K.GX + K.GW; i++) {
        s = side(walkable(i, j - 1), walkable(i, j)); if (!s) continue;
        i0 = i; while (i + 1 < K.GX + K.GW && side(walkable(i + 1, j - 1), walkable(i + 1, j)) === s) i++;
        out.push({ x: i0, z: j, len: i + 1 - i0, dx: 1, dz: 0, nx: 0, nz: s });
      }
      return out;
    }
    function trims(noWindow) {
      var T = K.WALL_T, k = 0;
      function along(e, a, w, h, t, y, kind, mat, out) {          // kenar boyunca a..a+w, duvar yüzünden out kadar dışarı
        var c = a + w / 2, off = out === undefined ? 0 : T / 2 + out;
        box(kind, mat, e.dx ? w : t, h, e.dx ? t : w, e.x + e.dx * c + e.nx * off, y, e.z + e.dz * c + e.nz * off, 0.4);
      }
      edges().forEach(function (e) {
        along(e, -0.06, e.len + 0.12, 0.5, T + 0.14, 0.25, 'd', 'plinth');
        along(e, -0.1, e.len + 0.2, 0.2, T + 0.24, H - 0.08, 'd', 'trim');
        if (e.len < 6) return;
        var n = Math.floor(e.len / 5.5), gap = e.len / n, i;
        for (i = 0; i <= n; i++) if (i && i < n) along(e, i * gap - 0.24, 0.48, H - 0.2, T + 0.12, (H - 0.2) / 2, 'd', 'wall');
        for (i = 0; i < n; i++) {
          var c = (i + 0.5) * gap, wx = e.x + e.dx * c, wz = e.z + e.dz * c, h = hash(wx * 7 + 13, wz * 11 + k);
          k++;
          if (h > 0.62 || noWindow(wx, wz)) continue;
          var sh = h < 0.3 ? 'shutA' : 'shutB';
          along(e, c - 0.62, 1.24, 1.5, 0.06, 3.0, 'd', 'trim', 0.02);
          along(e, c - 0.45, 0.9, 1.2, 0.05, 3.0, 'd', 'dark', 0.045);
          along(e, c - 0.72, 1.44, 0.1, 0.24, 2.24, 'd', 'trim', 0.08);
          along(e, c - 0.96, 0.44, 1.24, 0.06, 3.0, 'd', sh, 0.09); along(e, c + 0.52, 0.44, 1.24, 0.06, 3.0, 'd', sh, 0.09);
          if (h < 0.17) awning(wx + e.nx * T / 2, 4.02, wz + e.nz * T / 2, e, h < 0.09 ? 'clothA' : 'clothB');
        }
      });
    }
    function awning(x, y, z, e, mat) {
      var g = boxGeo(2.3, 0.04, 1.1, 1);
      g.rotateX(0.42); g.translate(0, -0.2, 0.52); g.rotateY(Math.atan2(e.nx, e.nz)); g.translate(x, y, z);
      put('d', mat, g);
    }
    function palm(x, z, h, seed) {
      var i, lean = (seed % 5 - 2) * 0.05;
      for (i = 0; i < 6; i++) { var t = new THREE.CylinderGeometry(0.15 - i * 0.008, 0.19 - i * 0.008, h / 6 + 0.05, 7); t.translate(x + lean * i * i * 0.35, h / 6 * (i + 0.5), z); put('f', 'trunk', t); }
      var tx = x + lean * 25 * 0.35;
      // yaprak: ortası kalkık, ucu sarkan ve incelen iki yüzlü şerit
      for (i = 0; i < 13; i++) {
        var a = i * 0.4833 * 1.0 + seed, up = i % 2 ? 0.75 : 0.3, L = 2.5 + (i % 3) * 0.3, g = new THREE.PlaneGeometry(L, 1, 6, 2), v = g.attributes.position, k;
        for (k = 0; k < v.count; k++) {
          var t2 = v.getX(k) / L + 0.5, w = v.getY(k) * 0.85 * Math.sin(Math.PI * Math.min(1, t2 * 0.86 + 0.12));
          v.setXYZ(k, t2 * L * 0.94, up * Math.sin(t2 * 2.1) * 1.5 - t2 * t2 * 1.9 - Math.abs(w) * 0.55, w);
        }
        g.computeVertexNormals(); g.rotateY(a); g.translate(tx, h, z);
        put('f', 'leaf', g);
      }
    }
    // duvarların arkasındaki binalar: altında yürünen yer varsa kurulmaz
    function house(x, z, w, d, h, mat, o) {
      for (var i = Math.floor(x); i < x + w; i++) for (var j = Math.floor(z); j < z + d; j++) if (walkable(i, j)) return false;
      o = o || {};
      box('f', mat, w, h, d, x + w / 2, h / 2, z + d / 2, 0.3);
      box('f', 'trim', w + 0.4, 0.3, d + 0.4, x + w / 2, h, z + d / 2);
      box('f', mat, w * 0.4, 1.5, d * 0.4, x + w * 0.35, h + 0.75, z + d * 0.4, 0.3);
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (n) {
        var len = n[0] ? d : w, c = Math.max(1, Math.floor(len / 3.4)), k;
        for (k = 0; k < c; k++) {
          var p = (k + 0.5) * len / c, wx = n[0] ? (n[0] > 0 ? x + w : x) : x + p, wz = n[0] ? z + p : n[1] > 0 ? z + d : z;
          box('f', 'dark', n[0] ? 0.08 : 0.85, 1.15, n[0] ? 0.85 : 0.08, wx + n[0] * 0.02, h - 1.55, wz + n[1] * 0.02);
        }
      });
      if (o.dome) {
        var g = new THREE.SphereGeometry(o.dome, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(x + w / 2, h + 0.8, z + d / 2); put('f', 'dome', g);
        g = new THREE.CylinderGeometry(o.dome * 1.04, o.dome * 1.04, 0.9, 18); g.translate(x + w / 2, h + 0.45, z + d / 2); put('f', 'trim', g);
      }
      return true;
    }
    function minaret(x, z, h) {
      var g = new THREE.CylinderGeometry(0.85, 1.1, h, 12); g.translate(x, h / 2, z); put('f', 'cream', g);
      g = new THREE.CylinderGeometry(1.35, 1.1, 0.5, 12); g.translate(x, h * 0.78, z); put('f', 'trim', g);
      g = new THREE.ConeGeometry(1.0, 2.6, 12); g.translate(x, h + 1.3, z); put('f', 'dome', g);
    }
    return { gate: gate, roof: roof, car: car, sandbags: sandbags, sign: sign, groundText: groundText, site: site, trims: trims, palm: palm, house: house, minaret: minaret, box: box, finish: finish };
  };
})();
