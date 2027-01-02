/* BASIC-STRIKE · Ölünce ve izleyiciyken izleme
   İzleyici (game/match/sides.js) iki takımdaki herkesi, her modda izler. Casual'da ölen, tur bitene kadar ayaktaki takım arkadaşlarını izlersin: önce onun gözünden (spectate-view.js), eğilme tuşuyla (Ctrl)
   arkasından. Gözünden bakarken görüş sabittir, dışarıdan bakarken fare etrafına baktırır. Sol tık sonraki, sağ tık önceki oyuncu. Kimse kalmadıysa
   kurulan bombaya ya da yattığın yerden etrafa bakılır. Ölür ölmez yere düşen bakış: death-view.js */
'use strict';

var SPEC_WAIT = 3.2;               // öldükten kaç saniye sonra izleme başlar; o ana kadar yattığın yerden bakarsın
var SPEC_SKIP = 1.1;               // bu kadar saniyeden sonra sol / sağ tık beklemeden izlemeye geçirir
var SPEC_BACK = 2.7, SPEC_UP = 1.72;         // kameranın arkadaki uzaklığı ve bakış yüksekliği (m)
var spec = { on: false, key: '', t: 0, home: null };
var _spV = new THREE.Vector3();

// gerçek yerin: izlerken player.x/z izlenen kişiyle gezer (sesler ve mini harita ona göre), ağa ve bombaya bu gider
function meAt() { return spec.on && spec.home ? spec.home : player; }
function specBegin() {
  spec.on = true; spec.key = ''; spec.t = 0;
  spec.home = { x: player.x, y: player.y, z: player.z, yaw: player.yaw, pitch: player.pitch };
}
function specStop() {
  if (!spec.on) return;
  spec.on = false; spec.home = null; spec.key = '';
  specViewStop();
}
function specList() {
  return targets.filter(function (t) { return (watching || t.team === player.team) && t.state === 'alive' && t.group.parent; });
}
function specKeyOf(t) { return t.isRemote ? 'p:' + t.netId : 'b:' + t.id; }
function specTarget() {
  var all = specList();
  for (var i = 0; i < all.length; i++) if (specKeyOf(all[i]) === spec.key) return all[i];
  return null;
}
function specNext(step) {
  if (!spec.on || spec.t < SPEC_SKIP) return;
  var all = specList();
  if (!all.length) return;
  var at = all.map(specKeyOf).indexOf(spec.key);
  spec.key = specKeyOf(all[((at < 0 ? 0 : at + step) + all.length) % all.length]);
  specFace(specTarget());
  spec.t = Math.max(spec.t, SPEC_WAIT);
  uiSound('tap');
}
// loop.js: kamera kurulduktan sonra
function specCamera(dt) {
  if (!spec.on && watching && matchOn() && player.hp <= 0) watchSit();
  if (!spec.on) return;
  if (player.hp > 0) { specStop(); return; }
  spec.t += dt;
  var h = spec.home, y = 1.62, back = SPEC_BACK, look = null, t = spec.t < SPEC_WAIT ? null : specTarget();
  if (!t && spec.t >= SPEC_WAIT) { specNextAuto(); t = specTarget(); }
  specHide(t && specFps ? t : null);
  if (t && specFps) { specEyeCamera(t, dt); return; }
  if (t) {
    look = t.group.position;
    y = SPEC_UP - (t.crouchAmt || 0) * 0.4;
  } else if (spec.t >= SPEC_WAIT && bomb.st === 'planted') { look = bomb; y = 0.8; back = 4.2; }
  if (look) { player.x = look.x; player.y = look.y || 0; player.z = look.z; }
  else { player.x = h.x; player.y = h.y; player.z = h.z; y = 1.0; back = 2.2; }
  player.vx = player.vy = player.vz = 0;
  if (!look && deathLying()) return;                 // yerdesin: kamerayı deathCamera kurdu
  camera.rotation.set(Math.max(-1.2, Math.min(0.9, player.pitch)), player.yaw, 0);
  camera.updateMatrixWorld(true);
  camera.getWorldDirection(_spV);
  var x = player.x, z = player.z, cy = player.y + y, d = 0;
  while (d < back) {                                  // duvarın içine girmeden geri çekil
    var nx = x - _spV.x * (d + 0.15), ny = cy - _spV.y * (d + 0.15), nz = z - _spV.z * (d + 0.15);
    if (ny < 0.25 || specSolid(nx, ny, nz)) break;
    d += 0.15;
  }
  d = Math.max(0.05, d - 0.15);
  camera.position.set(x - _spV.x * d, cy - _spV.y * d + 0.12, z - _spV.z * d);
}
function specSolid(x, y, z) {
  if (y < WALL_H && nadeSolid(x, y, z)) return true;
  return y < WALL_H && (nadeSolid(x + 0.18, y, z) || nadeSolid(x - 0.18, y, z) || nadeSolid(x, y, z + 0.18) || nadeSolid(x, y, z - 0.18));
}
// ilk seçim ya da izlenen öldü: en yakındaki arkadaş
function specNextAuto() {
  var best = null, bd = 1e9;
  specList().forEach(function (t) {
    var g = t.group.position, d = (g.x - player.x) * (g.x - player.x) + (g.z - player.z) * (g.z - player.z);
    if (d < bd) { bd = d; best = t; }
  });
  spec.key = best ? specKeyOf(best) : '';
  specFace(best);
}
// yeni kişiye geçince onun baktığı yöne bak; sonrası farede
function specFace(t) { if (t) { player.yaw = t.group.rotation.y; player.pitch = -0.18; specView.snap = true; } }
function specText() {
  if (!spec.on || spec.t < SPEC_WAIT) return '';
  var t = specTarget();
  if (t) return txt('{0} · {1} can', unitName(t), Math.round(t.hp));
  return bomb.st === 'planted' ? txt('Bomba') : watching ? txt('Şu an izlenecek kimse yok') : txt('Takımından kimse kalmadı');
}
