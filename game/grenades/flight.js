/* BASIC-STRIKE · Bombanın uçuşu
   Yay, duvardan ve kasadan sekme, kasanın üstünde kalma, yuvarlanma ve fırlayan maşa.
   Hesap sabit adımla yürür: aynı atış bütün oyuncuların ekranında aynı yere düşer. */
'use strict';

var NADE_STEP = 1 / 120, NADE_GRAV = 20, NADE_R = 0.05;      // adım (sn), yerçekimi, çarpışma yarıçapı
var NADE_FUSE = { he: 1.55, flash: 1.35, smoke: 1.35 };      // patlama süresi; sis ayrıca durmayı bekler
var NADE_SHOW = 1.45;                                         // havada iyi görünsün diye modelin büyütülmesi
var nadeBits = [];                                            // fırlayan maşalar

function nadeSolid(x, y, z) {
  if (!walkable(Math.floor(x), Math.floor(z))) return true;
  for (var k = 0; k < props.length; k++) {
    var p = props[k];
    if (x > p.x0 - NADE_R && x < p.x1 + NADE_R && z > p.z0 - NADE_R && z < p.z1 + NADE_R && y + NADE_R > p.y0 && y - NADE_R < p.y1 - 0.02) return true;
  }
  for (k = 0; k < rails.length; k++) {
    if (!nearRail(rails[k], x, z, NADE_R)) continue;
    var b = railBottom(rails[k], z);
    if (y + NADE_R > b && y - NADE_R < b + rails[k].h - 0.02) return true;
  }
  return false;
}
// bombanın altındaki zemin: yer, kasa üstü, rampa
function nadeFloor(x, y, z) {
  var g = 0, k, r, h;
  for (k = 0; k < props.length; k++) {
    var p = props[k];
    if (x > p.x0 - NADE_R && x < p.x1 + NADE_R && z > p.z0 - NADE_R && z < p.z1 + NADE_R && p.y1 <= y + 0.03 && p.y1 > g) g = p.y1;
  }
  var lists = [ramps, ledgeRamps];
  for (var l = 0; l < 2; l++) for (k = 0; k < lists[l].length; k++) {
    r = lists[l][k];
    if (x <= r.x0 || x >= r.x1 || z <= Math.min(r.zA, r.zB) || z >= Math.max(r.zA, r.zB)) continue;
    h = rampYAt(r, z);
    if (h <= y + 0.25 && h > g) g = h;
  }
  return g;
}

// own: atan oyuncunun kimliği (boşsa sen attın)
function launchNade(type, team, own, pos, vel) {
  var M = nadeFlyModel(type), mesh = new THREE.Mesh(M.body.geo, M.body.mats);
  mesh.userData.noHit = true; mesh.castShadow = true;
  mesh.scale.setScalar(NADE_SHOW);
  mesh.position.copy(pos);
  mesh.quaternion.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3));
  scene.add(mesh);
  var gr = { mesh: mesh, type: type, team: team, own: own, vel: vel.clone(), fuse: NADE_FUSE[type], age: 0, acc: 0, ground: false, hitAt: -1,
    spin: new THREE.Vector3(-vel.z, (Math.random() - 0.5) * 6, vel.x).multiplyScalar(0.9) };
  grenades.push(gr);
  // maşa yaydan kurtulup yana fırlar
  var bit = new THREE.Mesh(M.lever.geo, M.lever.mats);
  bit.userData.noHit = true; bit.scale.setScalar(NADE_SHOW);
  bit.position.copy(pos);
  scene.add(bit);
  nadeBits.push({ mesh: bit, vel: new THREE.Vector3(vel.x * 0.35 - vel.z * 0.10, 2.6, vel.z * 0.35 + vel.x * 0.10), life: 1.6, hit: false });
  soundFrom(pos.x, pos.z, function () { playSpoon(nadeVolume(pos.x, pos.z, 16)); });
  return gr;
}
function nadeVolume(x, z, range) {
  var dx = x - player.x, dz = z - player.z;
  return Math.max(0, 1 - Math.sqrt(dx * dx + dz * dz) / range);
}

var _nfA = new THREE.Vector3(), _nfB = new THREE.Vector3(), _nfQ = new THREE.Quaternion(), _nfUp = new THREE.Vector3(0, 1, 0);
function nadeHitSound(gr, speed) {
  if (speed < 1.1 || gr.age - gr.hitAt < 0.05) return;
  gr.hitAt = gr.age;
  var p = gr.mesh.position;
  soundFrom(p.x, p.z, function () { playNadeBounce(gr.type, Math.min(1, speed / 7) * nadeVolume(p.x, p.z, 26)); });
}
function stepNade(gr) {
  var p = gr.mesh.position, v = gr.vel, h = NADE_STEP, n;
  gr.age += h; gr.fuse -= h;
  v.y -= NADE_GRAV * h;
  n = p.x + v.x * h;
  if (nadeSolid(n, p.y, p.z)) { nadeHitSound(gr, Math.abs(v.x)); v.x *= -0.42; v.z *= 0.85; gr.spin.multiplyScalar(-0.6); } else p.x = n;
  n = p.z + v.z * h;
  if (nadeSolid(p.x, p.y, n)) { nadeHitSound(gr, Math.abs(v.z)); v.z *= -0.42; v.x *= 0.85; gr.spin.multiplyScalar(-0.6); } else p.z = n;
  n = p.y + v.y * h;
  var f = nadeFloor(p.x, p.y, p.z) + NADE_R;
  gr.ground = false;
  if (n <= f) {
    if (v.y < -1.3) { nadeHitSound(gr, -v.y); v.y *= -0.38; v.x *= 0.70; v.z *= 0.70; gr.spin.multiplyScalar(0.6); }
    else { v.y = 0; gr.ground = true; var dr = Math.exp(-2.6 * h); v.x *= dr; v.z *= dr; }
    p.y = f;
  } else if (v.y > 0 && nadeSolid(p.x, n, p.z)) { nadeHitSound(gr, v.y); v.y *= -0.4; }
  else p.y = n;
}
function turnNade(gr, dt) {
  var q = gr.mesh.quaternion, v = gr.vel, sp = Math.sqrt(v.x * v.x + v.z * v.z);
  if (!gr.ground) {
    var w = gr.spin.length();
    if (w > 0.01) q.premultiply(_nfQ.setFromAxisAngle(_nfA.copy(gr.spin).multiplyScalar(1 / w), w * dt));
    return;
  }
  if (gr.type !== 'he') {                    // silindir yan yatar
    _nfA.set(0, 1, 0).applyQuaternion(q); _nfB.set(_nfA.x, 0, _nfA.z);
    if (_nfB.lengthSq() < 1e-4) _nfB.set(1, 0, 0);
    _nfQ.setFromUnitVectors(_nfA, _nfB.normalize());
    q.premultiply(new THREE.Quaternion().slerp(_nfQ, Math.min(1, dt * 14)));
  }
  if (sp > 0.02) q.premultiply(_nfQ.setFromAxisAngle(_nfA.set(v.z / sp, 0, -v.x / sp), sp * dt / NADE_R));
}
function updateGrenades(dt) {
  var i;
  for (i = grenades.length - 1; i >= 0; i--) {
    var gr = grenades[i], done = false;
    gr.acc += dt;
    while (gr.acc >= NADE_STEP && !done) {
      gr.acc -= NADE_STEP;
      stepNade(gr);
      // sis, yere oturup yavaşlayınca açılır
      done = gr.fuse <= 0 && (gr.type !== 'smoke' || gr.age > 3.4 || (gr.ground && gr.vel.x * gr.vel.x + gr.vel.z * gr.vel.z < 0.5));
    }
    turnNade(gr, dt);
    if (!done) continue;
    grenades.splice(i, 1);
    if (gr.type !== 'smoke') scene.remove(gr.mesh);
    detonateGrenade(gr, gr.mesh.position.x, gr.mesh.position.y - NADE_R, gr.mesh.position.z);
  }
  for (i = nadeBits.length - 1; i >= 0; i--) {
    var b = nadeBits[i], m = b.mesh;
    b.life -= dt;
    b.vel.y -= 14 * dt;
    m.position.addScaledVector(b.vel, dt);
    if (m.position.y < 0.02) { m.position.y = 0.02; b.vel.multiplyScalar(0.4); b.vel.y *= -1; b.hit = true; }
    if (!b.hit) { m.rotation.x += dt * 17; m.rotation.z += dt * 11; }
    if (b.life <= 0) { scene.remove(m); nadeBits.splice(i, 1); }
  }
}
function clearNadeFlight() {
  var i;
  for (i = 0; i < grenades.length; i++) scene.remove(grenades[i].mesh);
  for (i = 0; i < nadeBits.length; i++) scene.remove(nadeBits[i].mesh);
  grenades.length = 0; nadeBits.length = 0;
}
