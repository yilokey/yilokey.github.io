/* BASIC-STRIKE · Ölünce yere düşen bakış
   Ölünce kendi askerinin gövdesi öbür askerler gibi fiziğe bırakılır (game/character/ragdoll.js) ve kamera başına bağlanır:
   vurulduğun yöne göre düşer, yere çarpar, yattığın yerden fareyle etrafa bakarsın. Silahın yanında durur; gövden önünü
   kapatmasın diye yalnız takımı izlerken görünür.
   Casual'da bir süre sonra takım izlenir: spectate.js → SPEC_WAIT. */
'use strict';

var DEATH_ROLL = 0.44;             // yatarken görüntünün yana eğikliği (radyan); 0: düz
var DEATH_EYE = 0.17;              // gözün yere ve duvara en çok bu kadar yaklaşması (m)
var DEATH_PITCH = 0.10;            // yere düşünce bakışın geldiği yükseklik açısı
var DEATH_LOW = -0.35;             // yatarken bundan aşağı bakılmaz, yoksa ekranı yer kaplar
// body: kendi askerin (bir kez kurulur) · on: kamera yerdeki başta · k: düşüşün neresinde (0 ayakta, 1 yerde)
var fallen = { body: null, on: false, map: null, k: 0, side: 1, tilt: 0, top: 0, hit: -1, at: new THREE.Vector3(), off: new THREE.Vector3() };
var _dvP = new THREE.Vector3();

function deathLying() { return fallen.on && player.hp <= 0; }

// asker ilk doğuşta (yükleme ekranının arkasında) kurulur ki ilk ölümde oyun takılmasın
function deathReady() {
  if (!fallen.body) {
    var g = (fallen.body = buildMenuSoldier(player.team)).group;      // bot listesine girmez, mermi çarpmaz
    scene.remove(g);
  }
  var t = fallen.body;
  if (t.rag || fallen.on) return t;
  t.team = player.team; t.agent = agentCode();
  dressSoldier(t);
  return t;
}
function deathClear() {
  fallen.on = false;
  var t = fallen.body;
  if (!t || !t.group.parent) return;
  scene.remove(t.group);
  endRagdoll(t);
}

// playerDie çağırır: elindeki silah ve duruşun henüz değişmemişken. hit: son vuruş, bilinmiyorsa null
function deathFall(hit) {
  var F = fallen, held = heldItemId(), s = Math.sin(player.yaw), c = Math.cos(player.yaw), P = _poseP, t, dx, dz, along, across;
  deathClear();
  t = deathReady();
  t.group.position.set(player.x, player.y, player.z);
  t.group.rotation.set(0, player.yaw, 0);
  t.knife = knifeLook;
  setAvatarWeapon(t, held, false);
  setAvatarGunVisible(t, true);
  t.velX = player.vx; t.velZ = player.vz;
  P.pitch = Math.max(-1.1, Math.min(1.1, player.pitch)); P.crouch = player.crouch; P.recoil = 0;
  P.vx = t.velX * c - t.velZ * s; P.vz = t.velX * s + t.velZ * c;
  P.sw = P.melee = P.thr = P.prime = 0; P.heavy = false;
  poseSoldier(t, 1, P, performance.now() / 1000);
  scene.add(t.group);
  startRagdoll(t, hit);
  t.rag.rad[5] = DEATH_EYE;                          // baş duvara ve yere kameranın içine girmeyeceği kadar yaklaşır
  // merminin gidiş yönü bakışa göre: along öne (arkadan vuruldun), across sağa
  dx = hit ? hit.dx : s; dz = hit ? hit.dz : c;
  var l = Math.sqrt(dx * dx + dz * dz) || 1;
  along = (-dx * s - dz * c) / l; across = (dx * c - dz * s) / l;
  F.side = Math.abs(across) > 0.2 ? (across > 0 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1;
  F.tilt = -along * (hit && hit.part === 'head' ? 0.62 : 0.42);      // önden vurulan geriye (göğe), arkadan vurulan öne (yere) bakar
  F.k = 0; F.hit = -1; F.map = currentMap;
  headAt(t, 0);
  F.top = Math.max(0.3, _dvP.y - player.y);
  F.at.copy(_dvP);
  F.off.copy(camera.position).sub(_dvP);
  F.on = true;
}
// başın yeri: fizik adımları arasını da doldurur, yüksek FPS'te titremez
function headAt(t, f) {
  var p = t.rag.p, q = t.rag.q;
  if (t.rag.sleep) f = 1;
  _dvP.set(q[15] + (p[15] - q[15]) * f, q[16] + (p[16] - q[16]) * f, q[17] + (p[17] - q[17]) * f);
}

// loop.js: kamera kurulduktan sonra, izlemeden (specCamera) önce
function deathCamera(dt) {
  var F = fallen, t = F.body, k0, pull;
  if (!t || !t.group.parent) return;
  if (!matchOn() || F.map !== currentMap || (player.hp > 0 && !ctrlOn())) { deathClear(); return; }
  if (player.hp > 0) F.on = false;                   // bot kontrol ediyorsun: gövden yerde kalır
  if (paused) dt = 0;
  updateRagdoll(t, dt);
  t.body.visible = t.handL.visible = t.handR.visible = !F.on || deathLeft();      // kamera gövdenin başındayken gövde çizilmez
  if (!F.on) return;
  headAt(t, t.rag.acc / RAG_STEP);
  F.at.lerp(_dvP, 1 - Math.exp(-32 * dt));
  F.off.multiplyScalar(Math.exp(-9 * dt));
  k0 = F.k;
  F.k = Math.max(F.k, clamp01((F.top - (F.at.y - player.y)) / (F.top - DEATH_EYE - 0.1)));
  if (t.rag.sleep) F.k = Math.min(1, F.k + dt * 2);      // duvara ya da kasaya yaslanıp kaldı
  // düşerken bakış yere paralel hâle gelir; fare bu sırada da çalışır
  if (F.k > k0) {
    pull = (F.k - k0) / Math.max(0.05, 1 - k0);
    player.pitch += (DEATH_PITCH - player.pitch) * Math.min(1, pull);
  }
  if (F.hit < 0 && F.k > 0.94) { F.hit = 0; playBodyFall(); }
  if (F.hit >= 0) F.hit += dt;
  if (F.k >= 1 && player.pitch < DEATH_LOW) player.pitch = DEATH_LOW;
  if (deathLeft()) return;                           // takım izleniyor: kamera orada
  var ease = smooth01(F.k), jolt = F.hit >= 0 ? Math.exp(-8 * F.hit) * Math.cos(26 * F.hit) : 0;      // yere çarpınca kısa sarsıntı
  camera.position.copy(F.at).add(F.off);
  camera.rotation.set(player.pitch + F.tilt * Math.sin(Math.PI * ease) - jolt * 0.045, player.yaw, -F.side * (DEATH_ROLL * ease + jolt * 0.07));
}
// casual'da izleme başladı ve bakılacak biri (ya da kurulan bomba) var
function deathLeft() { return spec.on && spec.t >= SPEC_WAIT && (!!specTarget() || bomb.st === 'planted'); }
