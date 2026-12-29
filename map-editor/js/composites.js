/* HARİTA EDİTÖRÜ · Hazır yapılar
   Oyunun kitinde tek komutla bulunmayan parçalar: rampa, basamak, merdiven, boşluklu duvar, platform, sütun, süs kutusu, ışık.
   Buradaki fonksiyonların METNİ, kullanıldığında üretilen harita dosyasının içine kopyalanır; harita böylece editör olmadan da çalışır.
   Bu yüzden her fonksiyon yalnız K, o ve THREE kullanmalı, dışarıdaki hiçbir şeye bakmamalıdır. o.mat hazır malzemedir. */
'use strict';

MapEd.composites = {
  // z ekseninde eğimli yüzey. dir 1: güneye (+z) doğru yükselir, -1: kuzeye doğru
  ramp: function (K, o) {
    var rise = o.y1 - o.y0, L = Math.sqrt(o.d * o.d + rise * rise), a = Math.atan2(rise, o.d) * -o.dir;
    var cx = o.x + o.w / 2, cy = (o.y0 + o.y1) / 2, cz = o.z + o.d / 2, s, m, r;
    var zA = o.dir > 0 ? o.z : o.z + o.d, zB = o.dir > 0 ? o.z + o.d : o.z;
    m = new THREE.Mesh(K.boxGeo(o.w, 0.3, L, 0.5), o.mat || K.worldMats.crate);
    m.position.set(cx, cy - 0.15 * Math.cos(a), cz - 0.15 * Math.sin(a));
    m.rotation.x = a; m.castShadow = m.receiveShadow = true;
    K.worldRoot.add(m);
    K.ramps.push({ x0: o.x, x1: o.x + o.w, zA: zA, zB: zB, yA: o.y0, yB: o.y1 });
    if (!o.rails) return;
    for (s = -1; s <= 1; s += 2) {
      r = cx + s * (o.w / 2 + 0.18);
      m = new THREE.Mesh(K.boxGeo(0.36, 1, L, 0.5), o.mat || K.worldMats.crate);
      m.position.set(r, cy + 0.2 * Math.cos(a), cz + 0.2 * Math.sin(a));
      m.rotation.x = a; m.castShadow = m.receiveShadow = true;
      K.worldRoot.add(m);
      K.rails.push({ x0: r - 0.18, x1: r + 0.18, zA: zA, zB: zB, yA: o.y0 - 0.31, yB: o.y1 - 0.31, h: 1.03 });
      K.ledgeRamps.push({ x0: r - 0.18, x1: r + 0.18, zA: zA, zB: zB, yA: o.y0 + 0.72, yB: o.y1 + 0.72 });
    }
  },
  // dolu basamaklar. dir: yükseldiği yön (n kuzey, s güney, e doğu, w batı)
  stairs: function (K, o) {
    var i, k, along = o.dir === 'n' || o.dir === 's', step = (along ? o.d : o.w) / o.n;
    for (i = 0; i < o.n; i++) {
      k = o.dir === 's' || o.dir === 'e' ? i : o.n - 1 - i;
      if (along) K.addCrate(o.x, o.z + k * step, o.w, step, o.h * (i + 1) / o.n, o.y0, o.mat);
      else K.addCrate(o.x + k * step, o.z, step, o.d, o.h * (i + 1) / o.n, o.y0, o.mat);
    }
  },
  // tırmanılan merdiven. dir: baktığı yön, x ekseninde (oyun yalnız bunu destekler)
  ladder: function (K, o) {
    var mat = o.mat || K.bmIron, i, y;
    function bar(w, h, d, py, pz) { var m = K.part(w, h, d, o.x, py, pz, mat); m.userData.noHit = true; m.castShadow = false; }
    for (i = -1; i <= 1; i += 2) bar(0.07, o.y1 - o.y0, 0.07, (o.y0 + o.y1) / 2, o.z + i * 0.45);
    for (y = o.y0 + 0.2; y < o.y1 - 0.06; y += 0.3) bar(0.06, 0.06, 0.96, y, o.z);
    K.rails.push({ x0: o.x - 0.04, x1: o.x + 0.04, zA: o.z - 0.49, zB: o.z + 0.49, yA: o.y0, yB: o.y0, h: o.y1 - o.y0 });
    K.climbZones.push({ x: o.x, z: o.z, y0: o.y0, y1: o.y1, hx: 0.7, hz: 0.75, n: o.dir });
  },
  // içinde kapı ya da pencere boşluğu olan duvar. at: boşluğun başladığı yer, open: genişliği, sill: alt kenarı, top: üst kenarı
  opening: function (K, o) {
    var along = o.w >= o.d, len = along ? o.w : o.d;
    function slab(p, q, y0, y1, roof) {
      if (q - p < 0.01 || y1 - y0 < 0.01) return;
      if (along) K.addCrate(o.x + p, o.z, q - p, o.d, y1 - y0, y0, o.mat || K.worldMats.wall);
      else K.addCrate(o.x, o.z + p, o.w, q - p, y1 - y0, y0, o.mat || K.worldMats.wall);
      if (roof) K.props[K.props.length - 1].roof = true;
    }
    slab(0, o.at, 0, o.h);
    slab(o.at + o.open, len, 0, o.h);
    slab(o.at, o.at + o.open, 0, o.sill);
    slab(o.at, o.at + o.open, o.top, o.h, true);
  },
  // havada duran platform; legs ile dört ayak
  deck: function (K, o) {
    var t = 0.4, i, j;
    K.addCrate(o.x, o.z, o.w, o.d, o.th, o.y - o.th, o.mat);
    if (o.roof) K.props[K.props.length - 1].roof = true;
    if (o.legs) for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) K.addCrate(o.x + i * (o.w - t), o.z + j * (o.d - t), t, t, o.y - o.th, 0, o.mat);
  },
  // yuvarlak sütun (çarpışması kare)
  column: function (K, o) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, o.h, 18), o.mat || K.worldMats.wall);
    m.position.set(o.x, o.y0 + o.h / 2, o.z); m.castShadow = m.receiveShadow = true;
    K.worldRoot.add(m);
    K.props.push({ x0: o.x - o.r, x1: o.x + o.r, z0: o.z - o.r, z1: o.z + o.r, y0: o.y0, y1: o.y0 + o.h });
  },
  // çarpışmasız kutu; x,y,z ortası. noHit: mermi içinden geçer
  deco: function (K, o) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), o.mat);
    m.position.set(o.x, o.y, o.z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    m.castShadow = !o.flat; m.receiveShadow = true;
    if (o.noHit) m.userData.noHit = true;
    K.worldRoot.add(m);
  },
  // nokta ışık; çoğu bilgisayarda 8'den fazlası yavaşlatır
  light: function (K, o) {
    var l = new THREE.PointLight(o.color, o.power, o.dist, 2);
    l.position.set(o.x, o.y, o.z);
    K.worldRoot.add(l);
  },
  // başka dosyadan alınmış serbest parça. geo: three.js geometri adı ya da 'buffer'
  mesh: function (K, o) {
    var g, m, p = o.p, A = THREE.BufferAttribute;
    if (o.geo === 'buffer') {
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new A(new Float32Array(p.pos), 3));
      g.setAttribute('normal', new A(new Float32Array(p.nor), 3));
      g.setAttribute('uv', new A(new Float32Array(p.uv), 2));
      if (p.idx) g.setIndex(p.idx);
    } else if (o.uv) g = K.boxGeo(p[0], p[1], p[2], o.uv);
    else g = new (Function.prototype.bind.apply(THREE[o.geo], [null].concat(p)))();
    if (o.off) g.translate(o.off[0], o.off[1], o.off[2]);
    m = new THREE.Mesh(g, o.mat);
    m.position.set(o.x, o.y, o.z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
    if (o.scale) m.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    m.castShadow = !!o.cast; m.receiveShadow = !!o.recv;
    if (o.noHit) m.userData.noHit = true;
    K.worldRoot.add(m);
  }
};
