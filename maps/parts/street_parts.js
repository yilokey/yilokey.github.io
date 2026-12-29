/* BASIC-STRIKE · Harita parçaları: Sokak cepheleri
   Duvarları pencere, kapı, balkon ve çatılarla kaplar. Köy ve Banana kullanır. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  function helpers(K) {
    var GD = K.GD, GW = K.GW, GX = K.GX, GZ = K.GZ, WALL_H = K.WALL_H, WALL_T = K.WALL_T, bloom = K.bloom, boxGeo = K.boxGeo, mergeGeos = K.mergeGeos, pi = K.pi, texAshlar = K.texAshlar, texDoorWood = K.texDoorWood, texPlaster = K.texPlaster, texPlasterGrey = K.texPlasterGrey, texPlasterOchre = K.texPlasterOchre, texPlasterRust = K.texPlasterRust, texPlasterYellow = K.texPlasterYellow, texRoofTile = K.texRoofTile, walkable = K.walkable, worldRoot = K.worldRoot;

  function bananaHash(a, b, c) {
    var h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function bananaStreetScene() {
    var mats = {
      stone: new THREE.MeshLambertMaterial({ map: texAshlar }),
      quoin: new THREE.MeshLambertMaterial({ map: texAshlar, color: 0xb4ae9f }),
      trim: new THREE.MeshLambertMaterial({ map: texAshlar, color: 0xd8d2c3 }),
      yellow: new THREE.MeshLambertMaterial({ map: texPlasterYellow }),
      ochre: new THREE.MeshLambertMaterial({ map: texPlasterOchre }),
      rust: new THREE.MeshLambertMaterial({ map: texPlasterRust }),
      grey: new THREE.MeshLambertMaterial({ map: texPlasterGrey }),
      cream: new THREE.MeshLambertMaterial({ map: texPlaster }),
      roof: new THREE.MeshLambertMaterial({ map: texRoofTile }),
      wood: new THREE.MeshLambertMaterial({ map: texDoorWood }),
      woodDark: new THREE.MeshLambertMaterial({ color: 0x150c04 }),
      iron: new THREE.MeshLambertMaterial({ color: 0x2b2f30 }),
      glass: new THREE.MeshBasicMaterial({ color: 0x04080b }),
      shutterG: new THREE.MeshLambertMaterial({ color: 0x2b4232 }),
      shutterB: new THREE.MeshLambertMaterial({ color: 0x452c17 }),
      leaf: new THREE.MeshLambertMaterial({ color: 0x1b3a12 }),
      bloom: new THREE.MeshLambertMaterial({ color: 0x4d100a }),
      glow: new THREE.MeshBasicMaterial({ color: 0xffd58a }),
      zinc: new THREE.MeshLambertMaterial({ color: 0x6d7274 })
    };
    var FB = {}, up = new THREE.Vector3(0, 1, 0), tmpG;
    function fb(key, w, h, d, lx, ly, lz, uv, rx, F) {
      tmpG = boxGeo(w, h, d, uv || 0.3);
      if (rx) tmpG.rotateX(rx);
      tmpG.translate(lx, ly, lz);
      tmpG.applyMatrix4(F);
      (FB[key] || (FB[key] = [])).push(tmpG);
    }
    function fcyl(key, r, h, lx, ly, lz, F) {
      tmpG = new THREE.CylinderGeometry(r, r, h, 7);
      tmpG.translate(lx, ly, lz);
      tmpG.applyMatrix4(F);
      (FB[key] || (FB[key] = [])).push(tmpG);
    }
    function ftorus(key, rad, tube, lx, ly, lz, F) {
      tmpG = new THREE.TorusGeometry(rad, tube, 6, 14, Math.PI);
      tmpG.translate(lx, ly, lz);
      tmpG.applyMatrix4(F);
      (FB[key] || (FB[key] = [])).push(tmpG);
    }
    var manualDoors = [[-7.0, 21.5], [7.0, -21.5], [-19.7, 11.6]];
    function nearManualDoor(wx, wz) {
      for (var mi = 0; mi < manualDoors.length; mi++) {
        var ddx = wx - manualDoors[mi][0], ddz = wz - manualDoors[mi][1];
        if (ddx * ddx + ddz * ddz < 5.5) return true;
      }
      return false;
    }
    var segs = [], i2, j2, j0, i0, len, wl, wr, wn, ws;
    for (i2 = GX; i2 <= GX + GW; i2++) {
      j2 = GZ;
      while (j2 < GZ + GD) {
        wl = walkable(i2 - 1, j2); wr = walkable(i2, j2);
        if (wl !== wr) {
          j0 = j2;
          while (j2 < GZ + GD && (walkable(i2 - 1, j2) !== walkable(i2, j2))) j2++;
          len = j2 - j0;
          if (wl) segs.push({ ox: i2 - WALL_T / 2, oz: j0, dx: 0, dz: 1, nx: -1, nz: 0, len: len });
          else segs.push({ ox: i2 + WALL_T / 2, oz: j2, dx: 0, dz: -1, nx: 1, nz: 0, len: len });
        } else j2++;
      }
    }
    for (j2 = GZ; j2 <= GZ + GD; j2++) {
      i2 = GX;
      while (i2 < GX + GW) {
        wn = walkable(i2, j2 - 1); ws = walkable(i2, j2);
        if (wn !== ws) {
          i0 = i2;
          while (i2 < GX + GW && (walkable(i2, j2 - 1) !== walkable(i2, j2))) i2++;
          len = i2 - i0;
          if (wn) segs.push({ ox: i2, oz: j2 - WALL_T / 2, dx: -1, dz: 0, nx: 0, nz: -1, len: len });
          else segs.push({ ox: i0, oz: j2 + WALL_T / 2, dx: 1, dz: 0, nx: 0, nz: 1, len: len });
        } else i2++;
      }
    }
    var si, ci, t, chW, seg, F, lC, rA, rB, rC, pk, stoneBuild;
    var plasterKeys = ['yellow', 'ochre', 'cream', 'grey', 'rust'];
    for (si = 0; si < segs.length; si++) {
      seg = segs[si];
      F = new THREE.Matrix4();
      F.makeBasis(new THREE.Vector3(seg.dx, 0, seg.dz), up, new THREE.Vector3(seg.nx, 0, seg.nz));
      F.setPosition(seg.ox, 0, seg.oz);
      t = 0; ci = 0;
      while (t < seg.len - 0.05) {
        chW = 3.6 + bananaHash(si * 17 + seg.ox, seg.oz * 3 + ci, 7) * 3.2;
        if (chW > seg.len - t) chW = seg.len - t;
        if (seg.len - t - chW < 2.0) chW = seg.len - t;
        rA = bananaHash(si * 13 + ci * 7, ci, si);
        rB = bananaHash(ci * 31 + 5, si * 17, 3);
        rC = bananaHash(si + 101, ci + 7, 11);
        lC = t + chW / 2;
        stoneBuild = rA > 0.8;
        pk = stoneBuild ? 'stone' : plasterKeys[Math.floor(rB * plasterKeys.length)];
        var wx0 = seg.ox + seg.dx * lC, wz0 = seg.oz + seg.dz * lC;
        var shutKey = rC < 0.55 ? 'shutterG' : 'shutterB';
        var winY = 4.85;
        // taş taban + sıva gövde
        fb('stone', chW - 0.03, 1.05, 0.1, lC, 0.525, 0.05, 0.3, 0, F);
        if (stoneBuild) fb('stone', chW - 0.03, WALL_H - 1.02, 0.075, lC, 1.02 + (WALL_H - 1.02) / 2, 0.038, 0.2, 0, F);
        else {
          fb(pk, chW - 0.08, WALL_H - 1.37, 0.06, lC, 1.02 + (WALL_H - 1.37) / 2, 0.03, 0.42, 0, F);
          fb('trim', chW - 0.06, 0.12, 0.1, lC, 3.62, 0.05, 0.5, 0, F);
        }
        // köşe taşları (yalnızca parsel uçlarında)
        var segEnd = t + chW >= seg.len - 0.08;
        if (stoneBuild) {
          var endsX = [];
          if (ci === 0) endsX.push(t + 0.3);
          if (segEnd) endsX.push(t + chW - 0.3);
          for (var ei = 0; ei < endsX.length; ei++) {
            for (var qy = 0.36; qy < WALL_H - 0.55; qy += 0.62) {
              var qw = (Math.round(qy / 0.62) % 2) ? 0.56 : 0.38;
              fb('quoin', qw, 0.28, 0.07, endsX[ei], qy, 0.055, 0.9, 0, F);
            }
          }
        }
        // pencere
        var winAt = function (wxw, wyw, wide) {
          var ww = wide ? 1.02 : 0.86, wh = wide ? 1.32 : 1.14;
          fb('trim', 0.14, wh + 0.26, 0.1, wxw - ww / 2 - 0.07, wyw, 0.05, 1, 0, F);
          fb('trim', 0.14, wh + 0.26, 0.1, wxw + ww / 2 + 0.07, wyw, 0.05, 1, 0, F);
          fb('trim', ww + 0.28, 0.14, 0.1, wxw, wyw + wh / 2 + 0.07, 0.05, 1, 0, F);
          fb('trim', ww + 0.28, 0.14, 0.1, wxw, wyw - wh / 2 - 0.07, 0.05, 1, 0, F);
          fb('glass', ww, wh, 0.03, wxw, wyw, 0.075, 1, 0, F);
          fb('woodDark', 0.045, wh, 0.02, wxw, wyw, 0.085, 1, 0, F);
          fb('woodDark', ww, 0.045, 0.02, wxw, wyw, 0.085, 1, 0, F);
          fb(shutKey, 0.4, wh + 0.08, 0.05, wxw - ww / 2 - 0.28, wyw, 0.09, 1, 0, F);
          fb(shutKey, 0.4, wh + 0.08, 0.05, wxw + ww / 2 + 0.28, wyw, 0.09, 1, 0, F);
          fb('trim', ww + 0.42, 0.1, 0.24, wxw, wyw - wh / 2 - 0.2, 0.1, 1, 0, F);
          if (bananaHash(si, ci, Math.round(wxw * 7)) < 0.68) {
            fb('woodDark', ww + 0.2, 0.22, 0.24, wxw, wyw - wh / 2 - 0.36, 0.16, 1, 0, F);
            for (var fi = -1; fi <= 1; fi++) {
              fb('leaf', 0.16, 0.16, 0.16, wxw + fi * 0.24, wyw - wh / 2 - 0.22, 0.24, 1, 0, F);
              if (fi === 0) fb('bloom', 0.13, 0.13, 0.13, wxw, wyw - wh / 2 - 0.14, 0.26, 1, 0, F);
            }
          }
        };
        // kapı (bazı parsellerde)
        if (rA < 0.24 && chW >= 3.2 && !nearManualDoor(wx0, wz0)) {
          var dwx = lC + (rC - 0.5) * Math.max(0, chW - 3.0) * 0.3;
          var dbl = rC > 0.62, darc = rC > 0.84;
          var dw2 = dbl ? 1.72 : 1.06, dh2 = dbl ? 2.45 : 2.24, pi;
          fb('wood', dw2, dh2, 0.08, dwx, dh2 / 2, 0.1, 0.6, 0, F);
          for (pi = 1; pi < (dbl ? 6 : 4); pi++)
            fb('woodDark', 0.035, dh2 - 0.1, 0.02, dwx - dw2 / 2 + dw2 * pi / (dbl ? 6 : 4), dh2 / 2, 0.15, 1, 0, F);
          fb('trim', 0.16, dh2 + 0.16, 0.12, dwx - dw2 / 2 - 0.09, dh2 / 2, 0.12, 1, 0, F);
          fb('trim', 0.16, dh2 + 0.16, 0.12, dwx + dw2 / 2 + 0.09, dh2 / 2, 0.12, 1, 0, F);
          fb('trim', dw2 + 0.42, 0.18, 0.16, dwx, dh2 + 0.08, 0.12, 1, 0, F);
          fb('trim', dw2 + 0.5, 0.09, 0.4, dwx, 0.045, 0.2, 0.8, 0, F);
          if (darc) ftorus('trim', dw2 / 2 + 0.08, 0.1, dwx, dh2 + 0.18, 0.11, F);
          fb('iron', 0.07, 0.1, 0.26, dwx + dw2 / 2 + 0.45, 2.86, 0.1, 1, 0, F);
          fb('glow', 0.16, 0.22, 0.16, dwx + dw2 / 2 + 0.45, 2.72, 0.2, 1, 0, F);
        } else if (rB > 0.42 && chW >= 3.4) {
          winAt(lC, 2.35, false);
          if (chW >= 5.4) winAt(lC + chW * 0.26, 2.35, false);
        }
        // üst kat pencereleri
        if (chW >= 5.4) {
          winAt(lC - chW * 0.23, winY, true);
          winAt(lC + chW * 0.23, winY, true);
        } else if (chW >= 3.2) winAt(lC, winY, false);
        // balkon
        if (rC > 0.78 && chW >= 4.4) {
          var balX = chW >= 5.4 ? lC - chW * 0.23 : lC;
          fb('trim', 2.0, 0.13, 0.85, balX, winY - 0.8, 0.4, 1, 0, F);
          fb('trim', 2.0, 0.1, 0.1, balX, winY - 0.82, 0.78, 1, 0, F);
          for (var bi = 0; bi < 7; bi++)
            fb('iron', 0.045, 1.0, 0.045, balX - 0.88 + bi * 0.293, winY - 0.24, 0.74, 1, 0, F);
          fb('iron', 1.9, 0.06, 0.06, balX, winY + 0.26, 0.74, 1, 0, F);
          fb('iron', 1.9, 0.05, 0.05, balX, winY + 0.02, 0.74, 1, 0, F);
          fb('leaf', 0.42, 0.2, 0.2, balX - 0.55, winY - 0.68, 0.8, 1, 0, F);
          fb('bloom', 0.16, 0.14, 0.16, balX + 0.5, winY - 0.64, 0.8, 1, 0, F);
        }
        // saçak + kiremit çatı
        fb('trim', chW, 0.24, 0.18, lC, WALL_H - 0.31, 0.07, 0.7, 0, F);
        fb('roof', chW + 0.1, 0.12, 2.6, lC, WALL_H + 0.2, -0.55, 0.55, 0.3, F);
        // çatı katı + anten
        if (rB > 0.55) {
          var ah = 0.9 + rC * 1.5;
          fb(pk, chW - 0.3, ah, 2.3, lC, WALL_H + ah / 2, -1.28, 0.4, 0, F);
          fb('roof', chW - 0.1, 0.12, 2.6, lC, WALL_H + ah + 0.14, -1.35, 0.55, 0.28, F);
          if (rA > 0.5) {
            fcyl('zinc', 0.035, 2.0, lC + chW * 0.18, WALL_H + ah + 1.05, -1.3, F);
            for (var ai = 0; ai < 4; ai++)
              fb('zinc', 0.9 - ai * 0.12, 0.03, 0.03, lC + chW * 0.18, WALL_H + ah + 1.5 + ai * 0.22, -1.3, 1, 0, F);
          }
        }
        // yağmur borusu
        if (rC < 0.35) fcyl('zinc', 0.055, WALL_H - 0.5, t + 0.24, (WALL_H - 0.5) / 2, 0.1, F);
        // duvar feneri
        if (rA > 0.86) {
          fb('iron', 0.07, 0.08, 0.24, lC, 3.9, 0.1, 1, 0, F);
          fb('glow', 0.15, 0.2, 0.15, lC, 3.76, 0.2, 1, 0, F);
          fb('iron', 0.2, 0.05, 0.2, lC, 3.88, 0.2, 1, 0, F);
        }
        t += chW; ci++;
      }
    }
    for (var mk in FB) {
      if (!FB[mk].length) continue;
      var mesh = new THREE.Mesh(mergeGeos(FB[mk]), mats[mk]);
      mesh.userData.noHit = true;
      mesh.receiveShadow = true;
      worldRoot.add(mesh);
    }
  }
    return { bananaStreetScene: bananaStreetScene };
  }

  P.street = helpers;
})();
