/* BASIC-STRIKE · Yere düşen şarjörler
   Değiştirilen şarjör elden düşer, bir kez seker, yan yatar ve bir süre yerde kalır. */
'use strict';

var DROP_MAX = 24, DROP_LIFE = 14;         // aynı anda en çok kaç şarjör, yerde kalma süresi (sn)
var droppedMags = [];
var _dmP = new THREE.Vector3(), _dmQ = new THREE.Quaternion(), _dmS = new THREE.Vector3(), _dmX = new THREE.Vector3(), _dmY = new THREE.Vector3(), _dmZ = new THREE.Vector3(), _dmM = new THREE.Matrix4();

// ortası sıfır noktasında olan şarjör; half: yarım en, boy, derinlik
function magDropModel(id) {
  var M = heldModel(id).mag;
  if (M.drop) return M.drop;
  M.geo.computeBoundingBox();
  var c = M.geo.boundingBox.getCenter(new THREE.Vector3()), h = M.geo.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  return M.drop = { geo: M.geo.clone().translate(-c.x, -c.y, -c.z), mats: M.mats, center: c, half: h };
}
// şarjörün o anki dönüşünde yarı yüksekliği
function magHeight(d) {
  var q = d.mesh.quaternion;
  return Math.abs(_dmX.set(1, 0, 0).applyQuaternion(q).y) * d.half.x + Math.abs(_dmX.set(0, 1, 0).applyQuaternion(q).y) * d.half.y + Math.abs(_dmX.set(0, 0, 1).applyQuaternion(q).y) * d.half.z;
}
// src: o an elde duran şarjör, scale: modelin gerçek boya göre büyüklüğü, baseQ: modelin kendi eğimi (varsa çıkarılır)
function dropMag(id, src, scale, baseQ, vx, vy, vz) {
  var M = magDropModel(id), mesh = new THREE.Mesh(M.geo, M.mats);
  mesh.userData.noHit = true;
  src.matrixWorld.decompose(_dmP, _dmQ, _dmS);
  mesh.position.copy(_dmP); mesh.quaternion.copy(_dmQ);
  if (baseQ) mesh.quaternion.multiply(baseQ.clone().invert());
  mesh.position.add(_dmX.copy(M.center).multiplyScalar(scale).applyQuaternion(mesh.quaternion));
  mesh.scale.setScalar(scale);
  scene.add(mesh);
  if (droppedMags.length >= DROP_MAX) scene.remove(droppedMags.shift().mesh);
  droppedMags.push({ id: id, mesh: mesh, half: M.half, t: 0, scale: scale, vx: vx, vy: vy, vz: vz, spin: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3), hits: 0, lie: null });
}
function clearDroppedMags() {
  for (var i = 0; i < droppedMags.length; i++) scene.remove(droppedMags[i].mesh);
  droppedMags.length = 0;
}
// yan yatmış hâli: uzun kenarı yere paralel, dar yüzü yukarı
function magLieQuat(q) {
  _dmY.set(0, 1, 0).applyQuaternion(q); _dmX.set(1, 0, 0).applyQuaternion(q);
  var up = _dmX.y < 0 ? -1 : 1;
  _dmY.y = 0;
  if (_dmY.lengthSq() < 0.02) _dmY.set(0, 0, 1).applyQuaternion(q).setY(0);
  _dmY.normalize(); _dmX.set(0, up, 0); _dmZ.crossVectors(_dmX, _dmY);
  return new THREE.Quaternion().setFromRotationMatrix(_dmM.makeBasis(_dmX, _dmY, _dmZ));
}
function updateDroppedMags(dt) {
  for (var i = droppedMags.length - 1; i >= 0; i--) {
    var d = droppedMags[i], p = d.mesh.position;
    d.t += dt;
    if (d.t > DROP_LIFE) { scene.remove(d.mesh); droppedMags.splice(i, 1); continue; }
    if (d.scale !== 1) { d.scale = Math.min(1, d.scale + dt * 1.6); d.mesh.scale.setScalar(d.scale); }
    if (d.hits < 3) {
      d.vy -= 11 * dt;
      var nx = p.x + d.vx * dt, nz = p.z + d.vz * dt;
      if (nadeSolid(nx, p.y, nz)) { d.vx *= -0.2; d.vz *= -0.2; } else { p.x = nx; p.z = nz; }
      p.y += d.vy * dt;
      var fl = (nadeFloor(p.x, p.y, p.z) || floorLift()) + magHeight(d);
      if (p.y <= fl) {
        p.y = fl;
        if (!d.hits) {
          var pd = Math.sqrt((p.x - player.x) * (p.x - player.x) + (p.z - player.z) * (p.z - player.z));
          soundFrom(p.x, p.z, function () { playMagDrop(1 - pd / 12, d.id); });
          d.lie = magLieQuat(d.mesh.quaternion);
        }
        d.hits++;
        d.vy = Math.abs(d.vy) * 0.26; d.vx *= 0.45; d.vz *= 0.45;
        if (d.vy < 0.35) d.hits = 3;
      }
      if (!d.lie) d.mesh.quaternion.premultiply(_dmQ.setFromAxisAngle(_dmX.set(d.vz, 0, -d.vx).normalize(), d.spin * dt));
    } else {
      fl = (nadeFloor(p.x, p.y, p.z) || floorLift()) + magHeight(d);
      p.y += (fl - p.y) * Math.min(1, dt * 14);
    }
    if (d.lie) d.mesh.quaternion.slerp(d.lie, Math.min(1, dt * 13));
  }
}
