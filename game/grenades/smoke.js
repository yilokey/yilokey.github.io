/* BASIC-STRIKE · Sis bombası
   Kutudan fışkırıp yayılan duman bulutu, yere yayılan tabanı, görüş kesme ve içindeyken göz önünü kapatan perde. */
'use strict';

var smokeTex = smokeTexture(), smokeBaseTex = smokeBaseTexture(), smokeBaseGeo = new THREE.PlaneGeometry(1, 1);
var SMOKE_PUFFS = 40, SMOKE_TIME = 16;            // bulut sayısı, süresi (sn)
var SMOKE_R = 3.74, SMOKE_H = 3.4;                 // görüşü kestiği yarıçap: yana ve yukarı (m)

function smokeBlocks(ax, ay, az, bx, by, bz) {
  for (var i = 0; i < smokes.length; i++) {
    var s = smokes[i];
    if (s.age < 1.4 || s.age > s.dur - 2) continue;
    var dx = bx - ax, dy = by - ay, dz = bz - az;
    var len2 = dx * dx + dy * dy + dz * dz;
    var t = len2 > 0 ? ((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    var cx2 = (ax + dx * t - s.x) / SMOKE_R, cy2 = (ay + dy * t - s.y) / SMOKE_H, cz2 = (az + dz * t - s.z) / SMOKE_R;
    if (cx2 * cx2 + cy2 * cy2 + cz2 * cz2 < 1) return true;
  }
  return false;
}
/* Bulut toplarının yerle kesiştiği yer düz bir çizgi gibi görünmesin diye tabana yatık bir duman serilir ve kenara alçak toplar
   dizilir. Sis kasanın üstünde patladıysa taşan alçak toplar yanındaki zemine iner. */
var SMOKE_LOW = 14, SMOKE_FILL = 12, SMOKE_BASE_R = 4.9;      // kenardaki alçak toplar; kasadan taşınca altını dolduranlar; yatık dumanın yarıçapı (m), dış kısmı saydamlaşır
// çevredeki zemin bombanın durduğu yerden ne kadar aşağıda (0 ile -1,6 m)
function smokeDrop(x, y, z) { return openAt(x, z) ? Math.max(-1.6, Math.min(0, nadeFloor(x, y + 0.1, z) - y)) : 0; }
function smokeSink(x, y, z) {
  if (y < 0.3) return 0;
  var L = [];
  for (var i = 0; i < 8; i++) L.push(smokeDrop(x + Math.cos(i * 0.785) * 2.6, y, z + Math.sin(i * 0.785) * 2.6));
  return L.sort(function (a, b) { return a - b; })[3];
}
// can: yerde kalan kutu
function startSmoke(x, y, z, can) {
  var grp = new THREE.Group(), parts = [], sink = smokeSink(x, y, z), dim = THEMES[currentMap.theme] && THEMES[currentMap.theme].snow ? 0.95 : 1;      // karda açık duman seçilmez, biraz daha koyu olur
  for (var i = 0; i < SMOKE_PUFFS; i++) {
    var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    // bulutun içinde eşit dağılım: altta geniş, üste doğru daralan kubbe
    var h = Math.pow((i + 0.5) / SMOKE_PUFFS, 0.9), a = i * 2.39996, r = Math.sqrt((i * 0.618) % 1) * 3.45 * Math.sqrt(1 - h * h * 0.72);
    var tone = 0.46 + h * 0.19 + Math.random() * 0.06; tone *= dim;                  // hafif gri; altı gölgede, üstü aydınlık
    m.material.color.setRGB(tone * 0.985, tone, tone * 1.02);
    m.material.rotation = Math.random() * 6.28;
    m.userData = { noHit: true, tx: Math.cos(a) * r, ty: 0.35 + h * 2.75 + sink * Math.max(0, 1 - h / 0.4), tz: Math.sin(a) * r, late: Math.random() * 0.45,
      size: 2.7 + Math.random() * 1.5, turn: (Math.random() - 0.5) * 0.22, wave: Math.random() * 6.28 };
    grp.add(m); parts.push(m);
  }
  for (i = 0; i < SMOKE_LOW + (sink < -0.3 ? SMOKE_FILL : 0); i++) {
    var fill = i >= SMOKE_LOW, la = fill ? i * 2.39996 : i / SMOKE_LOW * 6.2832 + 0.2, lr = fill ? 1.3 + (i % 4) * 0.5 : 2.7 + (i % 3) * 0.28, lx = Math.cos(la) * lr, lz = Math.sin(la) * lr;
    var low = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false })), lt = (0.47 + Math.random() * 0.04) * dim;
    var down = smokeDrop(x + lx, y, z + lz) * (fill ? 0.35 + (i % 3) * 0.3 : 1);
    low.material.color.setRGB(lt * 0.985, lt, lt * 1.02);
    low.material.rotation = Math.random() * 6.28;
    low.userData = { noHit: true, tx: lx, ty: 0.42 + down, tz: lz, late: 0.2 + Math.random() * 0.3, size: 1.5 + Math.random() * 0.5 - down * 0.7, turn: (Math.random() - 0.5) * 0.22, wave: Math.random() * 6.28 };
    grp.add(low); parts.push(low);
  }
  var base = new THREE.Mesh(smokeBaseGeo, new THREE.MeshBasicMaterial({ map: smokeBaseTex, transparent: true, opacity: 0, depthWrite: false }));
  base.material.color.setRGB(0.53 * dim * 0.985, 0.53 * dim, 0.53 * dim * 1.01);
  base.userData.noHit = true;
  base.rotation.set(-Math.PI / 2, 0, Math.random() * 6.28);
  base.position.y = sink + floorLift() + 0.035;
  grp.add(base);
  grp.position.set(x, y, z);
  scene.add(grp);
  smokes.push({ x: x, y: y + 1.4, z: z, group: grp, parts: parts, base: base, dim: dim, age: 0, dur: SMOKE_TIME, can: can || null });
  soundFrom(x, z, function () { playSmokePop(nadeVolume(x, z, 34)); });
  while (smokes.length > 3) removeSmoke(0);
}
function removeSmoke(i) {
  var s = smokes[i];
  scene.remove(s.group);
  if (s.can) scene.remove(s.can);
  for (var k = 0; k < s.parts.length; k++) s.parts[k].material.dispose();
  s.base.material.dispose();
  smokes.splice(i, 1);
}
function clearSmokes() { while (smokes.length) removeSmoke(0); }
function updateSmokes(dt) {
  for (var s = smokes.length - 1; s >= 0; s--) {
    var sm = smokes[s];
    sm.age += dt;
    var end = smooth01((sm.age - sm.dur + 3) / 3);                      // son 3 saniyede dağılır
    for (var p = 0; p < sm.parts.length; p++) {
      var pt = sm.parts[p], u = pt.userData, k = clamp01((sm.age - u.late) / 1.5), g = 1 - Math.pow(1 - k, 3);
      var w = Math.sin(sm.age * 0.5 + u.wave) * 0.16 * g, out = 1 + end * 0.35;
      pt.position.set((u.tx * g + w) * out, 0.1 + u.ty * g + end * 0.7, (u.tz * g + w * 0.7) * out);
      pt.scale.setScalar(0.5 + u.size * g * (1 + end * 0.4));
      pt.material.opacity = Math.min(1, k * 4) * (1 - end) * 0.60;
      pt.material.rotation += u.turn * dt;
    }
    var bk = clamp01(sm.age / 1.5), bg = 1 - Math.pow(1 - bk, 3);
    sm.base.scale.setScalar(0.4 + SMOKE_BASE_R * 2 * bg * (1 + end * 0.2));
    sm.base.material.opacity = Math.min(1, bk * 3) * (1 - end);
    if (sm.age >= sm.dur) removeSmoke(s);
  }
}

// ---------- sisin içi ----------
/* Kamera sisin içindeyse göz önüne kat kat duman gelir: silahın ve dibindekiler seçilir, 2,7 m'den ötesi görünmez.
   Kenara gelince açılır; görüşü kestiği yer smokeBlocks ile aynı hacimdir. */
var SMOKE_VEIL = [[0.9, 0.25], [1.2, 0.3], [1.5, 0.35], [1.8, 0.45], [2.1, 0.55], [2.4, 0.7], [2.7, 1]];      // [göze uzaklığı (m), en çok ne kadar kapatır]
var smokeVeil = null;
function smokeInside(p) {
  var best = 0;
  for (var i = 0; i < smokes.length; i++) {
    var s = smokes[i], g = 1 - Math.pow(1 - clamp01((s.age - 0.2) / 1.5), 3);
    if (g <= 0) continue;
    var dx = (p.x - s.x) / SMOKE_R, dy = (p.y - s.y) / SMOKE_H, dz = (p.z - s.z) / SMOKE_R, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / g;
    best = Math.max(best, smooth01((1.02 - d) / 0.2) * (1 - smooth01((s.age - s.dur + 3) / 3)));
  }
  return best;
}
// her çizimden önce (loop.js)
function stepSmokeVeil() {
  var a = smokes.length ? smokeInside(camera.position) : 0, i;
  if (!smokeVeil) {
    if (!a) return;
    smokeVeil = new THREE.Group();
    for (i = 0; i < SMOKE_VEIL.length; i++) {
      var m = new THREE.Mesh(smokeBaseGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
      m.userData.noHit = true;
      m.position.z = -SMOKE_VEIL[i][0];
      m.scale.set(SMOKE_VEIL[i][0] * 9, SMOKE_VEIL[i][0] * 4, 1);
      smokeVeil.add(m);
    }
    camera.add(smokeVeil);
  }
  smokeVeil.visible = a > 0.002;
  if (!smokeVeil.visible) return;
  var t = 0.52 * smokes[smokes.length - 1].dim;
  for (i = 0; i < SMOKE_VEIL.length; i++) {
    smokeVeil.children[i].material.opacity = a * SMOKE_VEIL[i][1];
    smokeVeil.children[i].material.color.setRGB(t * 0.985, t, t * 1.02);
  }
}
