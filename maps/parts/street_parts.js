/* BASIC-STRIKE · Harita parçaları: Sokak cepheleri
   Bütün duvarları yan yana köy evlerine böler: taş ya da sıvalı zemin kat, pencere, kapı, dükkân, cumba ve kiremit çatı. Zemini taşla döşer.
   Köy ve Banana kullanır. Görüntü K.brush() ve cephe takımıyla (facade_parts.js) çizilir; mermiyi motorun düz duvarı tutar. */
(function () {
  var P = window.BS_MAP_PARTS = window.BS_MAP_PARTS || {};

  P.street = function (K) {
    var OV = 0.55, SL = 0.42;                       // saçak payı ve çatı eğimi

    function bananaStreetScene() {
      var B = K.brush(), F = P.facade(K), PAL = F.PAL, T = B.T, H = K.WALL_H, manual = [[-7.0, 21.5], [7.0, -21.5], [-19.7, 11.6]];      // elle konmuş kapıların önü boş kalır
      B.hideEngine();
      B.ground('setts', function (x, z) { return B.mix(0xe2dacb, 0xb7a588, Math.max(0, B.smooth(x + 40, z + 90, 8) - 0.4) * 0.9); }, ['grass', 0xc9c3a2]);

      function pick(list, r) { return list[Math.floor(r * list.length * 0.9999)]; }
      function style(p) {
        var r = function (n) { return B.hash(p[0] * 1.7 + n * 31, p[1] * 2.3 - n * 17); }, w = pick(PAL.wall, r(1));
        return { wall: w, base: r(2), shutter: pick(PAL.shutter, r(3)), door: r(4) < 0.5 ? PAL.wood : B.mul(pick(PAL.shutter, r(3)), 0.9), trim: r(5) < 0.6 ? PAL.trim : PAL.stone, r: r };
      }
      function depth(e, u0, u1) { var d = 8, u, i; for (u = Math.max(0, Math.floor(u0)); u < u1; u++) for (i = 1; i <= d; i++) if (B.walk(e, u, -i)) { d = i - 1; break; } return Math.max(0.6, d - T / 2); }

      B.edges().forEach(function (e) {
        var c0 = B.corner(e, -1), c1 = B.corner(e, e.len), n = Math.max(1, Math.round(e.len / 5.8)), cuts = [0], lastBay = false, i;
        for (i = 1; i < n; i++) cuts.push(Math.round((i * e.len / n + (B.hash(e.x + i * 3, e.z - i) - 0.5) * 1.8) * 2) / 2); cuts.push(e.len);
        function dark(u, y) { var d = 1; if (c0 < 0) d *= 1 - 0.3 * Math.max(0, 1 - Math.max(0, u - T / 2) / 1.1); if (c1 < 0) d *= 1 - 0.3 * Math.max(0, 1 - Math.max(0, e.len - T / 2 - u) / 1.1); return d * (y < 0.05 ? 0.72 : 1) * (0.94 + B.smooth(B.eu(e, u) + e.x * 3 + 700, y * 1.5 + e.z + 700, 4) * 0.12); }
        for (i = 0; i < n; i++) lot(i);

        function lot(i) {
          var u0 = cuts[i], u1 = cuts[i + 1], w = u1 - u0, first = i === 0, last = i === n - 1, a = first && c0 > 0 ? -T / 2 : u0, b = last && c1 > 0 ? e.len + T / 2 : u1;
          // köşe evin iki cephesi aynı renkte olsun diye biçim köşe noktasından seçilir
          var key = first ? B.pt(e, 0, 0, 0) : last ? B.pt(e, e.len, 0, 0) : B.pt(e, (u0 + u1) / 2, 0.5, 0), s = style([key[0], key[2]]), r = function (q) { return B.hash(key[0] * 3.1 + q * 13 + e.nx * 5, key[2] * 1.9 + q * 7 + e.nz * 5); };
          var top = H + (first || last ? 0 : [0, 0, 0.45, 0.9][Math.floor(r(1) * 4)]), base = s.base < 0.34 ? 2.95 : 0.75, stone = s.base < 0.34;
          function wall(y0, y1, mat, col, out) {
            var us = [a], q, j; if (first && c0 < 0) us.push(0.9); for (q = Math.ceil(u0 / 2) * 2; q < u1 - 0.3; q += 2) if (q > us[us.length - 1] + 0.4) us.push(q); if (last && c1 < 0) { while (us.length > 1 && us[us.length - 1] > e.len - 1.3) us.pop(); us.push(e.len - 0.9); } us.push(b);
            if (out && first && c0 > 0) us[0] -= out; if (out && last && c1 > 0) us[us.length - 1] += out;      // köşede iki taş yüz birleşsin
            for (j = 0; j + 1 < us.length; j++) { var p = us[j], t = us[j + 1], O = T / 2 + (out || 0); B.quad('u', mat, [B.pt(e, p, O, y0), B.pt(e, t, O, y0), B.pt(e, t, O, y1), B.pt(e, p, O, y1)], [e.nx, 0, e.nz], [[B.eu(e, p), y0], [B.eu(e, t), y0], [B.eu(e, t), y1], [B.eu(e, p), y1]], [B.mul(col, dark(p, y0)), B.mul(col, dark(t, y0)), B.mul(col, dark(t, y1)), B.mul(col, dark(p, y1))]); }
          }
          wall(0, Math.min(base, 0.75), 'stone', PAL.stone, 0.03); if (stone) wall(0.75, base, 'stone', PAL.stone, 0.03); wall(base, top + 0.1, 'plaster', s.wall);
          B.on('d', 'flat', e, (a + b) / 2, b - a, base + 0.02, stone ? 0.14 : 0.07, 0.05, 0, stone ? PAL.wood : s.trim); if (!stone && s.base > 0.6) B.on('d', 'flat', e, (a + b) / 2, b - a, 3.32, 0.1, 0.06, 0, s.trim);
          // köşe taşları
          if ((first && c0 > 0) || (last && c1 > 0)) [first && c0 > 0 ? a : null, last && c1 > 0 ? b : null].forEach(function (q, k) { if (q === null) return; for (var y = base + 0.2, j = 0; y < top - 0.5; y += 0.42, j++) { var l = j % 2 ? 0.5 : 0.3; B.on('d', 'stone', e, q + (k ? -1 : 1) * (l / 2 - 0.02), l, y, 0.36, 0.05, 0, PAL.stone); } });

          var mid = (u0 + u1) / 2, p = B.pt(e, mid, T / 2, 0), dep = depth(e, u0, u1);
          B.at(p[0], p[2], Math.atan2(e.nx, e.nz), function () { front(w - (first && c0 < 0 ? 0.6 : 0) - (last && c1 < 0 ? 0.6 : 0), s, r, top, stone, manual.some(function (m) { var x = p[0] - m[0], z = p[2] - m[1]; return x * x + z * z < 7; })); });
          roof(u0, u1, first ? c0 : 0, last ? c1 : 0, top, dep, s, r);
        }

        function front(w, s, r, top, stone, keep) {
          var up = 4.85, wide = w > 5, k = r(3), pots = r(9) < 0.4, off;
          if (w < 1.6) return;
          // zemin kat
          if (!keep) {
            if (w >= 4.6 && k < 0.16) F.shop(0, Math.min(3.4, w - 1.3), s, pick([0xa65a42, 0x55705f, 0x5f7f8b, 0xb98f4a], r(4)));
            else if (w >= 3 && k < 0.62) {
              off = wide ? (r(5) < 0.5 ? -1 : 1) * w * 0.22 : 0; F.door(off, r(6) < 0.35 ? 1.6 : 1.05, 2.2, s, { top: r(7) < 0.5, canopy: r(8) < 0.32 });
              if (wide) F.win(-off * 1.15, 1.75, 0.8, 1.1, s, { bars: stone || r(10) < 0.4, shut: r(11) < 0.2 }); if (r(12) < 0.42) F.lantern(off + (off > 0 ? -1.15 : 1.15), 2.45);
            } else if (w >= 2.4) [wide ? -0.24 : 0, wide ? 0.24 : null].forEach(function (q, j) { if (q !== null) F.win(q * w, 1.75, 0.8, 1.1, s, { bars: stone, shut: r(13 + j) < 0.3, pot: pots && !stone }); });
          }
          // üst kat
          if (w >= 4.4 && !lastBay && r(15) < 0.3 && (lastBay = true)) { F.bay(0, Math.min(2.9, w - 1.6), 3.75, top - 0.32, 0.5, s); if (w > 6.4) [-1, 1].forEach(function (q) { F.win(q * (w / 2 - 0.85), up, 0.6, 1.2, { shutter: null, trim: s.trim }); }); }
          else {
            lastBay = false; var n = w < 3.4 ? 1 : w < 6.6 ? 2 : 3, j; for (j = 0; j < n; j++) F.win((j - (n - 1) / 2) * w / n, up, 0.85, 1.3, s, { shut: r(20 + j) < 0.16, pot: pots && r(30 + j) < 0.8 });
          }
          if (!keep && r(16) < 0.1 && w > 3.6) F.vine((r(17) < 0.5 ? -1 : 1) * (w / 2 - 0.5), 1.9, 4.3, 1.7, r(18) < 0.7 ? PAL.bloom[0] : null, Math.floor(r(19) * 900));
          if (r(21) < 0.4) { var x = w / 2 - 0.12; B.box('d', 'steel', 0.09, top - 0.7, 0.09, x, (top - 0.7) / 2 + 0.3, 0.09, 0x8b8272); [1.2, 3.1, 5.2].forEach(function (y) { B.box('d', 'steel', 0.15, 0.05, 0.13, x, y, 0.07, 0x6f675a); }); }
        }

        // iki yüzlü kiremit çatı; köşede komşu cepheyle 45 derece birleşir
        function roof(u0, u1, k0, k1, top, dep, s, r) {
          var w = u1 - u0, D = Math.min(3.4, dep / 2 + T / 4), deep = dep > 6.7;
          if (k0 > 0 && k1 > 0) D = Math.min(D, (w + T) / 2); else if (k0 > 0 || k1 > 0) D = Math.min(D, w + T / 2);
          function A(o) { return k0 > 0 ? -T / 2 - o : k0 < 0 ? T / 2 + o : u0; } function Q(o) { return k1 > 0 ? e.len + T / 2 + o : k1 < 0 ? e.len - T / 2 - o : u1; }
          function Y(o) { return top + 0.14 - o * SL; } function V(u, o, y) { return B.pt(e, u, T / 2 + o, y === undefined ? Y(o) : y); }
          var c = B.mix(PAL.tile, 0xd9b8a2, r(40)), ye = Y(OV), y;
          F.slope('u', [V(A(OV), OV), V(Q(OV), OV), V(Q(-D), -D), V(A(-D), -D)], c);
          if (deep) F.slope('u', [V(Q(-2 * D), -2 * D, top + 0.14), V(A(-2 * D), -2 * D, top + 0.14), V(A(-D), -D), V(Q(-D), -D)], c);
          B.rod('d', 'flat', V(A(-D), -D), V(Q(-D), -D), 0.1, 0xa8674e, 6);
          // saçak altı, alın tahtası ve mertek uçları
          B.quad('d', 'flat', [V(A(0), 0, ye - 0.03), V(Q(0), 0, ye - 0.03), V(Q(OV), OV, ye - 0.03), V(A(OV), OV, ye - 0.03)], [0, -1, 0], null, B.mul(PAL.wood, 0.9));
          B.quad('d', 'flat', [V(A(OV), OV, ye - 0.07), V(Q(OV), OV, ye - 0.07), V(Q(OV), OV, ye + 0.03), V(A(OV), OV, ye + 0.03)], [e.nx, 0, e.nz], null, 0x9a6048);
          var f = k0 < 0 ? u0 + 0.9 : u0 + 0.25, g = k1 < 0 ? u1 - 0.9 : u1 - 0.25, m = Math.max(1, Math.round((g - f) / 0.75)); for (y = 0; y <= m; y++) B.on('d', 'flat', e, f + (g - f) * y / m, 0.09, ye - 0.09, 0.12, OV - 0.08, 0, PAL.wood);
          // evler arasındaki yan duvar
          [[k0, u0, -1], [k1, u1, 1]].forEach(function (q) { if (q[0]) return; var no = [e.dx * q[2], 0, e.dz * q[2]], lo = H - 0.4; B.quad('u', 'plaster', [V(q[1], 0, lo), V(q[1], -D, lo), V(q[1], -D), V(q[1], 0)], no, null, s.wall); if (deep) B.quad('u', 'plaster', [V(q[1], -D, lo), V(q[1], -2 * D, lo), V(q[1], -2 * D, top + 0.14), V(q[1], -D)], no, null, s.wall); });
          if (D > 1.8 && w > 3 && r(41) < 0.4) { var h = V((u0 + u1) / 2 + (r(42) - 0.5) * w * 0.4, -D * 0.72); F.chimney('u', h[0], h[1] - 0.25, h[2], 1.25); }
        }
      });
      B.contact();
    }
    return { bananaStreetScene: bananaStreetScene };
  };
})();
