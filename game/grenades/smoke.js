/* BASIC-STRIKE · Sis bombası
   Kutudan fışkırıp yayılan duman bulutu ve görüş kesme. */
'use strict';

var smokeTex = smokeTexture();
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
// can: yerde kalan kutu
function startSmoke(x, y, z, can) {
  var grp = new THREE.Group(), parts = [], dim = THEMES[currentMap.theme] && THEMES[currentMap.theme].snow ? 0.95 : 1;      // karda açık duman seçilmez, biraz daha koyu olur
  for (var i = 0; i < SMOKE_PUFFS; i++) {
    var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }));
    // bulutun içinde eşit dağılım: altta geniş, üste doğru daralan kubbe
    var h = Math.pow((i + 0.5) / SMOKE_PUFFS, 0.9), a = i * 2.39996, r = Math.sqrt((i * 0.618) % 1) * 3.45 * Math.sqrt(1 - h * h * 0.72);
    var tone = 0.46 + h * 0.19 + Math.random() * 0.06; tone *= dim;                  // hafif gri; altı gölgede, üstü aydınlık
    m.material.color.setRGB(tone * 0.985, tone, tone * 1.02);
    m.material.rotation = Math.random() * 6.28;
    m.userData = { noHit: true, tx: Math.cos(a) * r, ty: 0.35 + h * 2.75, tz: Math.sin(a) * r, late: Math.random() * 0.45,
      size: 2.7 + Math.random() * 1.5, turn: (Math.random() - 0.5) * 0.22, wave: Math.random() * 6.28 };
    grp.add(m); parts.push(m);
  }
  grp.position.set(x, y, z);
  scene.add(grp);
  smokes.push({ x: x, y: y + 1.4, z: z, group: grp, parts: parts, age: 0, dur: SMOKE_TIME, can: can || null });
  soundFrom(x, z, function () { playSmokePop(nadeVolume(x, z, 34)); });
  while (smokes.length > 3) removeSmoke(0);
}
function removeSmoke(i) {
  var s = smokes[i];
  scene.remove(s.group);
  if (s.can) scene.remove(s.can);
  for (var k = 0; k < s.parts.length; k++) s.parts[k].material.dispose();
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
    if (sm.age >= sm.dur) removeSmoke(s);
  }
}
