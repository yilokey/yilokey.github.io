/* BASIC-STRIKE · Harita: Banana 1v1
   Inferno'nun Banana yolu (CS:GO'daki am_banana düellosunun yeri). Dış hat ve siperlerin yeri Inferno radar planından alındı:
   plandaki 1 piksel 4,9 birim, yani 12,4 cm. Koordinatlar bu yüzden plan pikseliyle yazılır, Z() metreye çevirir.
   Görüntü oyunun kendi dokularıyla çizilir (parts/lane_parts.js). Zemin düzdür. */
(function () {
  var M = window.BS_MAPS = window.BS_MAPS || {};
  var PX = 0.124;
  function Q(p) { return [Math.round((p[0] - 520) * PX * 100) / 100, Math.round((p[1] - 470) * PX * 100) / 100]; }

  // dış hat: B tarafındaki kapıdan başlar, saat yönünde. [plan x, plan y, ev, cephe]
  var LINE = [
    [561.5, 296, 'gate', 'gateB'], [607.5, 296, 'east', 'long'], [607.5, 336, 'east', 'plain'], [621.5, 336, 'east', 'shop'],
    [621.5, 392.5, 'nook', 'plain'], [640, 397, 'nook', 'door'], [640, 413.5, 'nook', 'arch'], [606, 413.5, 'nook', ''],
    [606, 410, 'south', 'row'], [531, 410, 'south', 'one'], [520, 423, 'south', ''], [518.5, 429, 'south', 'balcony'],
    [507, 458, 'low', ''], [501, 456, 'low', 'one'], [491, 470, 'low', 'doorwin'], [478.5, 499.5, 'yard', 'plain'],
    [487, 503.5, 'yard', 'brick'], [487, 540, 'yard', 'one'], [467.5, 540, 'ramp', 'street'], [467.5, 597, 'ramp', ''],
    [463, 597, 'ramp', 'doorwin'], [463, 640, 'gate2', 'gateT'], [430, 640, 'west', 'brick'], [430, 601, 'west', 'plain'],
    [437, 597, 'west', 'street2'], [437, 521, 'broom', 'row'], [405.5, 521, 'broom', 'door'], [405.5, 496, 'broom', 'one'],
    [430, 496, 'garden', 'garden'], [503.5, 353, 'site', 'row'], [561.5, 353, 'site', 'long']
  ];
  var GARDEN = 3.3, HOUSE = 6.6;

  function build(K) {
    var pts = LINE.map(Q);
    K.setMapLine(pts, LINE.map(function (p) { return p[2] === 'garden' ? GARDEN : HOUSE; }));
    // bölge adları (duvarı bunlar değil dış hat belirler)
    function room(x0, y0, x1, y1, name) { var a = Q([x0, y0]), b = Q([x1, y1]); K.addRoom(a[0], a[1], b[0] - a[0], b[1] - a[1], name); }
    room(556, 294, 625, 353, txt('B Girişi'));
    room(600, 353, 642, 416, txt('Doğu Niş'));
    room(500, 351, 600, 392, txt('Fıçılar'));
    room(500, 392, 600, 432, txt('Kum Torbaları'));
    room(402, 494, 432, 523, txt('Batı Niş'));
    room(430, 540, 470, 642, txt('Alt Banana'));
    room(425, 466, 490, 540, txt('Odunluk'));
    room(425, 350, 530, 500, txt('Banana'));
  }

  function postBuild(K) {
    var B = K.brush(), L = window.BS_MAP_PARTS.lane(K), V = window.BS_MAP_PARTS.village(K), F = L.F, PAL = L.PAL, sh = PAL.shutter;
    B.hideEngine();
    B.ground('setts', function (x, z) { return B.mix(0xe2dacb, 0xb7a588, Math.max(0, B.smooth(x + 40, z + 90, 8) - 0.4) * 0.9); }, ['grass', 0xc9c3a2]);

    var style = {
      gate: { wall: 0xe3d2bb, stone: true, door: 0x3f6483 }, gate2: { wall: 0xe3d2bb, stone: true, door: 0x8c4634 },
      east: { wall: 0xe9e2d6, shutter: sh[0] }, nook: { wall: 0xe6d3c9, stone: true, shutter: sh[1] }, south: { wall: 0xe3d2bb, shutter: sh[2] },
      low: { wall: 0xe9e2d6, stone: true, shutter: sh[0] }, yard: { wall: 0xe6d3c9, shutter: sh[1] }, ramp: { wall: 0xe9eaea, shutter: sh[2] },
      west: { wall: 0xe3d2bb, stone: true, shutter: sh[0] }, broom: { wall: 0xe9e2d6, shutter: sh[1] }, garden: { wall: 0xd9cdb6 }, site: { wall: 0xe9e2d6, stone: true, shutter: sh[2] }
    }, k;
    for (k in style) { style[k].trim = PAL.trim; style[k].door = style[k].door || PAL.wood; }
    function up(list) { return L.windows(list, 4.85); } function low(list, o) { return L.windows(list, 1.75, o || { bars: true }); }
    var look = {
      gateB: function (w, s) { L.archway(0, 3.2, 3.3, s); up([-0.28, 0.28])(w, s); F.lantern(-2.35, 2.5); F.lantern(2.35, 2.5); },
      gateT: function (w, s) { L.archway(0, 2.8, 3.1, s); up([0])(w, s); F.lantern(-1.8, 2.5); },
      long: function (w, s) { up([-0.27, 0.27])(w, s); low([0.27])(w, s); F.door(-0.2 * w, 1.05, 2.2, s, { top: true }); L.pipe(w / 2 - 0.3, HOUSE); },
      plain: function (w, s) { if (w > 1.5) up([0])(w, s); },
      shop: function (w, s) { up([-0.33, 0, 0.33])(w, s); F.shop(-0.12 * w, 3, s, 0x55705f); low([0.36])(w, s); },
      door: function (w, s) { F.door(0, 1.05, 2.2, s, { top: true }); },
      arch: function (w, s) { L.archway(-0.1, 2.2, 2.7, s); up([-0.25, 0.25])(w, s); },
      row: function (w, s) { up(w > 6 ? [-0.36, -0.12, 0.12, 0.36] : [-0.25, 0.25])(w, s); if (w > 6) { low([-0.36, 0.36])(w, s); F.door(0.06 * w, 1.05, 2.2, s, { canopy: true }); F.lantern(0.06 * w + 1.15, 2.45); } else low([0])(w, s); L.pipe(-w / 2 + 0.35, HOUSE); },
      one: function (w, s) { up([0])(w, s); low([0])(w, s); },
      balcony: function (w, s) { L.balcony(0.05 * w, 2.0, 3.75, s); low([-0.2])(w, s); },
      doorwin: function (w, s) { up([-0.24, 0.24])(w, s); F.door(-0.2 * w, 1.05, 2.2, s, {}); low([0.26])(w, s); },
      brick: function (w, s) { L.archway(0, 2.6, 3, s, true); up([-0.25, 0.25])(w, s); },
      street: function (w, s) { up([-0.36, -0.12, 0.12, 0.36])(w, s); F.door(-0.24 * w, 1.05, 2.2, s, { top: true }); low([-0.02, 0.36], { pot: true })(w, s); L.pipe(w / 2 - 0.4, HOUSE); },
      street2: function (w, s) { up([-0.38, -0.13, 0.13, 0.38])(w, s); F.door(0.2 * w, 1.5, 2.2, s, { canopy: true }); low([-0.36, -0.12])(w, s); F.vine(-0.24 * w, 1.9, 4.3, 1.7, PAL.bloom[0], 37); },
      garden: function (w) { L.pipe(-0.13 * w, 3.4); }
    };
    L.street(LINE.map(Q), LINE.map(function (p) { return { g: p[2], h: p[2] === 'garden' ? GARDEN : HOUSE, garden: p[2] === 'garden', look: look[p[3]] }; }), style);

    // ---------- siperler: plandaki yerlerinde ----------
    function at(px, py) { return Q([px, py]); }
    var p;
    [[501.5, 368.5], [502, 375.5], [509, 372], [516, 375]].forEach(function (b) { p = at(b[0], b[1]); L.barrel(p[0], p[1]); });
    p = at(516.3, 369.7); L.plywood(p[0], p[1], -Math.atan2(5.5, 11.5), 1.6, 2.05);
    p = at(513.5, 420.2); L.sandbags(p[0], p[1], -Math.atan2(14.5, 13), 2.35, 0.6, 1.1);
    var wall = -Math.atan2(-143, 73.5);                       // bahçe duvarının yönü
    p = at(439.8, 484.6); L.logs(p[0], p[1], wall, 2.1, 1.0, 1.35, true);
    p = at(446.2, 474.2); L.logs(p[0], p[1], wall, 0.95, 0.95, 0.75, false);
    p = at(559.8, 403.6); L.crate(p[0], p[1], 0, 1.24, 1.58, 0.85, false);
    p = at(571.4, 403.6); L.crate(p[0], p[1], 0, 1.6, 1.58, 1.55, true);
    var a = at(485.5, 390), b = at(506, 412); L.gutter(a[0], a[1], b[0], b[1]);

    // duvar dipleri
    [[455, 452, 0.9], [470, 421, 0.7], [433, 499, 0.8], [496, 371, 0.6], [482, 498, 0.7], [440, 590, 0.6], [464, 560, 0.55], [618, 389, 0.8], [409, 517, 0.8], [505, 451, 0.7]].forEach(function (q, i) { p = at(q[0], q[1]); L.bush(p[0], p[1], q[2], i); });

    B.contact();

    // bahçe duvarının arkası: ağaçlar ve uzak evler
    [[480, 370, 2.1], [462, 402, 1.9], [446, 436, 2.2], [428, 468, 1.8]].forEach(function (t) { p = at(t[0] - 12, t[1] - 6); V.tree(p[0], p[1], t[2]); });
    V.house(-16, -17, 10, 9, 6.6, '#d9ccb2', '#8a4b32'); V.house(-24, -4, 9, 10, 6.4, '#d6c6a8', '#7c3f2a'); V.house(-25, -27, 11, 9, 7, '#cfc0a2', '#8a4b32');
    V.house(22, -18, 9, 12, 7.2, '#d6c6a8', '#7c3f2a'); V.house(8, 4, 10, 9, 6.6, '#d9ccb2', '#8a4b32'); V.house(-22, 16, 9, 10, 6.8, '#cfc0a2', '#8a4b32'); V.house(5, 18, 10, 10, 6.8, '#d6c6a8', '#7c3f2a');
  }

  function routes() {
    var mid = [[446, 615], [451, 575], [452, 535], [462, 500], [474, 460], [488, 425], [512, 396], [545, 384], [582, 368], [584, 325], [584, 306]];
    var logs = [[446, 615], [447, 570], [446, 520], [456, 480], [466, 440], [486, 405], [504, 390], [534, 384], [575, 370], [584, 306]];
    var east = [[446, 615], [457, 560], [458, 534], [473, 522], [470, 495], [482, 465], [498, 440], [503, 405], [545, 388], [600, 385], [590, 340], [584, 306]];
    var red = [mid, logs, east].map(function (r) { return r.map(Q); });
    return { red: red, blue: red.map(function (r) { return r.slice().reverse(); }) };
  }

  var top = Q([584, 306]), bottom = Q([446.5, 628]);
  M.banana_1v1 = {
      name: 'Banana 1v1', desc: txt('Inferno Banana düellosu · kıvrımlı yol, fıçılar, kum torbaları, odunluk · turlu'), theme: 'village',
      buy: { blue: ['rifle', 'pistol2'], red: ['rifle', 'pistol2'] },     // düello: iki taraf eşit
      wallH: 6.6, restricted: false, build: build, duel: true, street: true, outline: true, postBuild: postBuild,
      spawns: {
        blue: { x: top[0], z: top[1], yaw: Math.PI, name: txt('Mavi Doğuş') },
        red: { x: bottom[0], z: bottom[1], yaw: 0, name: txt('Kırmızı Doğuş') }
      },
      miniLabels: [],
      routes: routes()
  };
})();
