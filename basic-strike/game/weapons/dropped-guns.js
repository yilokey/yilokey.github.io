/* BASIC-STRIKE · Yerdeki silahlar
   G ile bırakılan ve ölenin elinden düşen silahlar. Yuvan boşsa üstünden geçince alırsın, doluysa E ile değiştirirsin.
   Çok oyunculuda kimin aldığına oda sahibi karar verir. */
'use strict';

var GUN_MAX = 30;                  // yerde en çok kaç silah durur
var GUN_LIFE_DM = 25;              // ölüm maçında yerde kalma süresi (sn); casual'da tur bitene kadar durur
var GUN_TOUCH = 1.05, GUN_REACH = 2.3;       // üstünden geçerek ve E ile alma uzaklığı (m)
var guns = [], gunSeq = 1;
var _dgQ = new THREE.Quaternion(), _dgV = new THREE.Vector3(), _dgE = new THREE.Euler();

/* o: id, w silahın sırası, a şarjördeki, r yedek mermi, x y z yer, vx vy vz hız, ya yön, by bırakan */
function putGun(o) {
  var wid = WEAPONS[o.w] && WEAPONS[o.w].id, M = wid && heldModel(wid);
  if (!M) return null;
  var m = new THREE.Mesh(M.geo, M.mats);
  m.userData.noHit = true; m.castShadow = true;
  m.position.set(o.x, o.y, o.z);
  m.rotation.set(0.3, o.ya || 0, 0.4);
  scene.add(m);
  var b = M.geo.boundingBox;
  var g = { id: o.id, w: o.w, a: o.a, r: o.r, by: o.by || '', mesh: m, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, acc: 0, t: 0, rest: false, asked: 0,
    half: Math.max(0.02, (b.max.x - b.min.x) / 2), midX: (b.max.x + b.min.x) / 2, midY: (b.max.y + b.min.y) / 2, ya: (o.ya || 0) + 0.5 };
  if (o.still) { g.rest = true; layGun(g, 1); }
  guns.push(g);
  if (guns.length > GUN_MAX) removeGun(guns[0].id);
  return g;
}
function gunById(id) { for (var i = 0; i < guns.length; i++) if (guns[i].id === id) return guns[i]; return null; }
function removeGun(id) {
  for (var i = 0; i < guns.length; i++) if (guns[i].id === id) { scene.remove(guns[i].mesh); guns.splice(i, 1); return; }
}
function clearGuns() { while (guns.length) scene.remove(guns.pop().mesh); useHint(''); }
// yan yatmış duruş
function layGun(g, k) {
  _dgQ.setFromEuler(_dgE.set(0, g.ya, Math.PI / 2, 'YXZ'));
  g.mesh.quaternion.slerp(_dgQ, k);
}
function stepGunFall(g, h) {
  var p = g.mesh.position;
  g.vy -= 13 * h;
  var nx = p.x + g.vx * h, nz = p.z + g.vz * h;
  if (nadeSolid(nx, p.y, p.z)) g.vx *= -0.25; else p.x = nx;
  if (nadeSolid(p.x, p.y, nz)) g.vz *= -0.25; else p.z = nz;
  p.y += g.vy * h;
  var fl = (nadeFloor(p.x, p.y, p.z) || floorLift()) + g.half;
  if (p.y > fl) return;
  p.y = fl;
  if (g.vy < -1.6) { playGunLand(nadeVolume(p.x, p.z, 22)); g.vy *= -0.24; g.vx *= 0.5; g.vz *= 0.5; }
  else { g.vy = 0; g.vx *= 0.8; g.vz *= 0.8; if (g.vx * g.vx + g.vz * g.vz < 0.02) g.rest = true; }
}

// ---------- bırakma ----------
// havaya çıkan silah: oda sahibi ve tek oyuncu hemen koyar, konuk oda sahibinden ister
function tossGun(o) {
  if (mpRole === 'guest') { mpSendHost({ t: 'drop', o: o }); return; }
  o.id = 'g' + (gunSeq++);
  putGun(o);
  mpBroadcast({ t: 'gun', o: o });
}
function gunToss(x, y, z, yaw, speed) {
  return { x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), ya: +yaw.toFixed(2),
    vx: +(-Math.sin(yaw) * speed).toFixed(2), vy: speed > 2 ? 2.2 : 1.2, vz: +(-Math.cos(yaw) * speed).toFixed(2) };
}
// silahı oyuncunun elinden çıkarır. quiet: satın alırken ya da ölünce ayağının dibine
function dropGun(idx, quiet) {
  var w = WEAPONS[idx];
  if (!w || w.melee || idx !== (w.cls === 'rifle' ? effectiveRifle() : effectivePistol())) return false;
  if (idx === curW) { cancelReload(); cancelSniperBolt(); }
  var o = gunToss(player.x, player.y + (player.hp > 0 ? 1.25 : 0.9), player.z, player.yaw + (quiet ? 0.6 : 0), quiet ? 1.4 : 5.2);
  if (!quiet) { o.vx += +(player.vx * 0.5).toFixed(2); o.vz += +(player.vz * 0.5).toFixed(2); }
  o.w = idx; o.a = ammo[idx]; o.r = reserve[idx]; o.by = myKey();
  loadout[w.cls] = -1;
  boughtUsed(bought, w.id);
  uncocked[idx] = false;
  tossGun(o);
  return true;
}
// G tuşu: eldeki silahı atar; bıçak eldeyken bombayı bırakır
function dropHeld() {
  if (player.hp <= 0 || !startedOnce || matchEnded || act.kind) return;
  if (gadgetSel === 'c4') { if (bombDropMine()) switchWeapon(curW, false, true); return; }
  if (gadgetSel) { playClack(240, 0.05, 0.05); return; }
  if (currentWeapon().melee) { if (!bombDropMine()) playClack(240, 0.05, 0.05); return; }
  if (!dropGun(curW, false)) return;
  playNoiseSweep(900, 500, 0.12, 0.05, 1.4);
  switchWeapon(bestGun(), false, true);
}
// elde kalan en iyi silah: tüfek, tabanca, yoksa bıçak
function bestGun() {
  var r = effectiveRifle(), p = effectivePistol();
  return r >= 0 ? r : p >= 0 ? p : 5;
}
// ölünce (yalnız casual): elindeki asıl silah yere düşer
function dropMineOnDeath() {
  if (!casualOn() || !startedOnce) return;
  var r = effectiveRifle(), p = effectivePistol();
  if (r >= 0) dropGun(r, true); else if (p >= 0) dropGun(p, true);
  loadout.rifle = -1; loadout.pistol = -1;
}

// ---------- alma ----------
function takeGun(w, a, r) {
  var W = WEAPONS[w];
  if (!W || player.hp <= 0) return;
  loadout[W.cls] = w;
  ammo[w] = a; reserve[w] = r; uncocked[w] = false;
  playEquip(W.id);
  if (W.cls === 'rifle' || currentWeapon().melee || curW === w) switchWeapon(w, false, true);
  else updateHudAmmo();
}
// g'yi istiyorum: yuvam doluysa önce eskisini bırakırım
function askGun(g) {
  var W = WEAPONS[g.w], now = performance.now();
  if (now < g.asked) return;
  g.asked = now + 700;
  if (loadout[W.cls] >= 0) dropGun(loadout[W.cls], true);
  if (mpRole === 'guest') { mpSendHost({ t: 'take', id: g.id }); return; }
  removeGun(g.id);
  mpBroadcast({ t: 'took', id: g.id });
  takeGun(g.w, g.a, g.r);
}
// E: baktığın yerdeki en yakın silah
function gunInReach() {
  var best = null, bd = GUN_REACH;
  camera.getWorldDirection(_dgV);
  for (var i = 0; i < guns.length; i++) {
    var p = guns[i].mesh.position, dx = p.x - player.x, dy = p.y - player.y - 1.5, dz = p.z - player.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d >= bd || Math.abs(p.y - player.y) > 1.6) continue;
    var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    if (d > 0.7 && (dx * _dgV.x + dy * _dgV.y + dz * _dgV.z) / l < 0.72) continue;
    best = guns[i]; bd = d;
  }
  return best;
}
function useGun() {
  var g = gunInReach();
  if (!g) return false;
  g.asked = 0;
  askGun(g);
  return true;
}
function stepGuns(dt) {
  var up = player.hp > 0 && startedOnce && !matchEnded && !paused, i, g;
  for (i = guns.length - 1; i >= 0; i--) {
    g = guns[i];
    g.t += dt;
    if (!casualOn() && g.t > GUN_LIFE_DM && mpRole !== 'guest') { mpBroadcast({ t: 'took', id: g.id }); removeGun(g.id); continue; }
    if (!g.rest) {
      g.acc += dt;
      while (g.acc >= NADE_STEP && !g.rest) { g.acc -= NADE_STEP; stepGunFall(g, NADE_STEP); }
      layGun(g, Math.min(1, dt * 9));
    } else if (g.lay !== 1) { layGun(g, Math.min(1, dt * 12)); if (g.t > 4) g.lay = 1; }
    if (!up || g.t < (g.by === myKey() ? 1.1 : 0.35)) continue;
    var p = g.mesh.position, dx = p.x - player.x, dz = p.z - player.z;
    if (dx * dx + dz * dz < GUN_TOUCH * GUN_TOUCH && Math.abs(p.y - player.y) < 1.3 && loadout[WEAPONS[g.w].cls] < 0) askGun(g);
  }
  if (!up || act.kind || inputBlocked()) { useHint(''); return; }
  var job = bombUse();
  if (job) useHint(txt('{0} basılı tut · {1}', bindLabel('use'), (job === 'plant' ? txt('bombayı kur') : txt('bombayı imha et'))));
  else { g = guns.length ? gunInReach() : null; useHint(g ? txt('{0} · {1} al', bindLabel('use'), WEAPONS[g.w].name) : ''); }
}
