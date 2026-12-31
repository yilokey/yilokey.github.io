/* BASIC-STRIKE · Casual: bomba
   Taşıma, düşürme, kurma, imha ve patlama. Bomba her tur saldıran takımdan (kırmızı) birine verilir.
   Bölgelerin yeri harita dosyasındaki "sites" satırındadır. Çok oyunculuda her şeye oda sahibi karar verir. */
'use strict';

var BOMB_TIME = 40;                // kurulduktan sonra patlamasına kalan süre (sn)
var PLANT_TIME = 3;
var DEFUSE_TIME = 10, DEFUSE_KIT = 6;                  // imha süresi: kitsiz, imha kitiyle (sn)
var BOMB_R = 22, BOMB_DMG = 450;   // patlamanın yarıçapı (m) ve ortasındaki hasar; duvar korumaz
var BOMB_TOUCH = 1.15;             // yerdeki bombayı üstünden geçerek alma uzaklığı
var BOMB_REACH = 1.7;              // imha uzaklığı

/* st: none, carried, ground, planted, done · by: taşıyan (p:<oyuncu> ya da b:<bot>) · from: en son bırakan · hero: kuran */
var bomb = { st: 'none', by: '', from: '', hero: '', x: 0, y: 0, z: 0, site: '', left: 0, beepAt: 0, at: 0, fall: null };
var act = { kind: '', t: 0, need: 0, clickAt: 0 };       // senin o an yaptığın iş: plant kurma, defuse imha · need: süresi

// cutter: imha kiti var mı
function defuseTime(cutter) { return cutter ? DEFUSE_KIT : DEFUSE_TIME; }
function myKey() { return 'p:' + mpSelfId; }
function botKey(t) { return 'b:' + t.id; }
function siteAt(x, z) {
  var S = currentMap.sites;
  for (var k in S) if (x >= S[k].x && x <= S[k].x + S[k].w && z >= S[k].z && z <= S[k].z + S[k].d) return k;
  return '';
}
function siteMid(k) { var s = currentMap.sites[k]; return { x: s.x + s.w / 2, z: s.z + s.d / 2 }; }
function bombMine() { return bomb.st === 'carried' && bomb.by === myKey(); }
// anahtarın sahibi: ekrandaki asker (sen değilsen)
function unitSoldier(key) {
  var id = key.slice(2), i;
  if (key.charAt(0) === 'p') return mpAvatars[id] || null;
  for (i = 0; i < targets.length; i++) if (targets[i].id === id && !targets[i].isRemote) return targets[i];
  return null;
}
// oda sahibi ve tek oyuncu: anahtarın sahibi nerede, ayakta mı
function unitAt(key) {
  if (key === myKey()) { var m = meAt(); return { x: m.x, y: m.y, z: m.z, up: player.hp > 0, team: player.team }; }
  if (key.charAt(0) === 'p') {
    var rec = mpGuests[key.slice(2)];
    return rec ? { x: rec.last ? rec.last.x : 0, y: rec.last ? rec.last.y || 0 : 0, z: rec.last ? rec.last.z : 0, up: !!rec.last && mpGuestUp(rec), team: rec.team } : null;
  }
  var t = unitSoldier(key);
  return t ? { x: t.group.position.x, y: t.group.position.y, z: t.group.position.z, up: t.state === 'alive', team: t.team } : null;
}

// ---------- model ----------
var bombMesh = null, bombLamp = null;
function buildBombModel() {
  var g = buildC4();                               // game/grenades/bomb-view.js
  bombLamp = g.userData.lamp;
  bombLamp.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a18, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  bombLamp.glow.scale.set(0.42, 0.42, 1);
  bombLamp.glow.position.copy(bombLamp.position); bombLamp.glow.position.y += 0.03;
  bombLamp.glow.userData.noHit = true;
  g.add(bombLamp.glow);
  g.visible = false;
  scene.add(g);
  return g;
}
// bombayı bir askerin sırtına tak (bone) ya da yere koy (null)
function bombHang(m, bone) {
  if (m.parent !== (bone || scene)) (bone || scene).add(m);
  m.userData.rig.visible = !!bone;
}
function bombShow() {
  if (!bombMesh) bombMesh = buildBombModel();
  return bombMesh;
}

// ---------- durum değişince (herkeste çalışır) ----------
function bombReset() {
  bomb.st = 'none'; bomb.by = bomb.from = bomb.site = bomb.hero = ''; bomb.left = 0; bomb.fall = null;
  if (bombMesh) bombMesh.visible = false;
  actStop(true);
}
function bombPack() {
  var f = bomb.fall;
  return { st: bomb.st, by: bomb.by, from: bomb.from, h: bomb.hero, x: +bomb.x.toFixed(2), y: +bomb.y.toFixed(2), z: +bomb.z.toFixed(2), site: bomb.site, left: +bomb.left.toFixed(2),
    v: f && !f.rest ? [+f.vx.toFixed(2), +f.vy.toFixed(2), +f.vz.toFixed(2)] : null };
}
function bombUnpack(s) {
  bomb.st = s.st; bomb.by = s.by || ''; bomb.from = s.from || ''; bomb.hero = s.h || ''; bomb.x = +s.x || 0; bomb.y = +s.y || 0; bomb.z = +s.z || 0;
  bomb.site = s.site || ''; bomb.left = +s.left || 0; bomb.beepAt = bomb.left; bomb.at = 0; bomb.fall = null;
  if (bomb.st === 'ground') bombDropBody(s.v || [0, 0, 0]);
  if (bomb.st === 'planted') round.planted = true;
}
// oda sahibi: olanı kendinde işle ve herkese bildir
function bombTell(ev) {
  bombEvent(ev);
  mpBroadcast({ t: 'bomb', ev: ev, s: bombPack() });
}
function mpBombMsg(m) {
  if (!casualOn() || !m.s) return;
  bombUnpack(m.s);
  bombEvent(m.ev);
}
function bombEvent(ev) {
  var mine = bomb.by === myKey();
  if (ev === 'give' || ev === 'take') {
    if (mine) { showBuyNote(txt('Bomba sende · A ya da B bölgesinde {0} ile kur · {1} ile eline al', bindLabel('use'), bindLabel('bomb'))); playEquip('pistol'); }
    else if (ev === 'take' && inTeam(ATTACK)) showBuyNote(txt('Bombayı bir arkadaşın aldı'));
  } else if (ev === 'drop') {
    if (inTeam(ATTACK)) showBuyNote(txt('Bomba yere düştü'));
  } else if (ev === 'plant') {
    round.planted = true;
    playBombPlanted(nadeVolume(bomb.x, bomb.z, 60));
    roundBanner(txt('BOMBA KURULDU'), watching ? txt('{0} BÖLGESİ', bomb.site) : txt('{0} bölgesi · {1}', bomb.site, (player.team === ATTACK ? txt('patlayana kadar koru') : txt('imha et'))), ATTACK, 3.5);
  } else if (ev === 'defuse') playBombDefused(nadeVolume(bomb.x, bomb.z, 60));
  else if (ev === 'boom') bombBoom();
  casualHud();
}

// ---------- oda sahibi ve tek oyuncu ----------
function bombGive() {
  if (!bombOn()) return;
  var keys2 = [];
  if (inTeam(ATTACK)) keys2.push(myKey());
  for (var id in mpGuests) if (mpGuests[id].team === ATTACK && mpGuests[id].joined) keys2.push('p:' + id);
  localBots().forEach(function (t) { if (t.team === ATTACK) keys2.push(botKey(t)); });
  if (!keys2.length) return;
  bomb.st = 'carried'; bomb.by = keys2[Math.floor(Math.random() * keys2.length)]; bomb.from = '';
  bombTell('give');
}
function bombDropBody(v) {
  bombHang(bombShow(), null);
  bomb.fall = { mesh: bombShow(), vx: v[0], vy: v[1], vz: v[2], half: 0, rest: false, acc: 0 };
  bomb.fall.mesh.position.set(bomb.x, bomb.y, bomb.z);
}
function bombFall(x, y, z, vx, vy, vz) {
  bomb.from = bomb.by; bomb.by = ''; bomb.st = 'ground';
  bomb.x = x; bomb.y = y; bomb.z = z; bomb.at = 0;
  bombDropBody([vx || 0, vy || 0, vz || 0]);
  bombTell('drop');
}
// G: bombayı önüne bırakır
function bombDropMine() {
  if (!bombMine() || player.hp <= 0) return false;
  var o = gunToss(player.x, player.y + 1.2, player.z, player.yaw, 4.6);
  if (mpRole === 'guest') mpSendHost({ t: 'bdrop', o: o });
  else bombFall(o.x, o.y, o.z, o.vx, o.vy, o.vz);
  return true;
}
function bombPlanted(key, x, y, z, site) {
  if (bomb.st !== 'carried' || bomb.by !== key || !roundLive() || !site) return false;
  bomb.hero = mvpKeyOf(key);                       // patlarsa turun oyuncusu
  bomb.st = 'planted'; bomb.from = key; bomb.by = '';
  bomb.x = x; bomb.y = y; bomb.z = z; bomb.site = site;
  bomb.left = bomb.beepAt = BOMB_TIME; bomb.fall = null; bomb.at = 0;
  bombTell('plant');
  payOne(payKeyOf(key), CASH_JOB, txtNet('bombayı kurdun'));
  return true;
}
function bombDefused(key) {
  if (bomb.st !== 'planted' || round.phase !== 'live') return false;
  bomb.st = 'done'; bomb.by = key;
  bombTell('defuse');
  payOne(payKeyOf(key), CASH_JOB, txtNet('bombayı imha ettin'));
  casualWin(DEFEND, 'defuse');
  return true;
}
// para kime yazılır: bot kontrol eden oyuncunun kazandığı bota gider
function payKeyOf(key) {
  if (key === myKey()) return ctrlOn() ? ctrl.t : 'me';
  var rec = key.charAt(0) === 'p' ? mpGuests[key.slice(2)] : null;
  return rec ? rec.ctrl || key : unitSoldier(key);
}
function bombHost(dt) {
  var u, i, best = '', bd = BOMB_TOUCH;
  if (bomb.st === 'carried') {
    u = unitAt(bomb.by);
    if (u && u.up && u.team === ATTACK) { bomb.x = u.x; bomb.y = u.y; bomb.z = u.z; }
    else bombFall(bomb.x, bomb.y + 0.9, bomb.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2);      // taşıyan öldü ya da ayrıldı
  } else if (bomb.st === 'ground' && round.phase !== 'over') {
    var cand = [myKey()].concat(Object.keys(mpGuests).map(function (id) { return 'p:' + id; }));
    localBots().forEach(function (t) { cand.push(botKey(t)); });
    for (i = 0; i < cand.length; i++) {
      u = unitAt(cand[i]);
      if (!u || !u.up || u.team !== ATTACK || (cand[i] === bomb.from && bomb.at < 1.3)) continue;
      var d = Math.sqrt((u.x - bomb.x) * (u.x - bomb.x) + (u.z - bomb.z) * (u.z - bomb.z));
      if (d < bd && Math.abs(u.y - bomb.y) < 1.5) { bd = d; best = cand[i]; }
    }
    if (best) { bomb.st = 'carried'; bomb.by = best; bomb.fall = null; bombTell('take'); }
  } else if (bomb.st === 'planted' && bomb.left <= 0) {
    bomb.st = 'done';
    if (round.phase === 'live') casualWin(ATTACK, 'bomb');
    bombTell('boom');
    bombHurtAll();
  }
}
function bombHurtAll() {
  function dmgAt(x, y, z) {
    var d = blastDist(bomb.x, bomb.y, bomb.z, x, y, z);
    return d >= BOMB_R ? 0 : BOMB_DMG * Math.pow(1 - d / BOMB_R, 1.6);
  }
  function hitAt(x, y, z) { var h = blastHit(bomb.x, bomb.z, x, y, z); h.w = 'bomb'; h.dy = 0.7; return h; }
  localBots().forEach(function (t) {
    var g = t.group.position, d = dmgAt(g.x, g.y, g.z);
    if (t.state === 'alive' && d > 1) damageTarget(t, d, false, false, ATTACK, txtNet('BOMBA'), 'bomb', false, false, 'c4', hitAt(g.x, g.y, g.z));
  });
  for (var id in mpGuests) {
    var rec = mpGuests[id], L = rec.last;
    if (!L || !mpGuestUp(rec)) continue;
    var dg = dmgAt(L.x, L.y || 0, L.z);
    if (dg > 1) mpSendAuthPd(rec, dg, false, 'bomb', txtNet('BOMBA'), ATTACK, 'c4', false, false, false, hitAt(L.x, L.y || 0, L.z));
  }
  var dm = player.hp > 0 ? dmgAt(player.x, player.y, player.z) : 0;
  if (dm > 1) {
    player.lastHit = hitAt(player.x, player.y, player.z);
    hurtPlayer(dm, false, 'bomb', null, txt('BOMBA'), ATTACK);
    if (player.hp <= 0) {
      addKillFeed(txt('BOMBA'), myName(), ATTACK, player.team, false, true, 'bomb');
      mpBroadcastKf(txtNet('BOMBA'), ATTACK, myName(), player.team, false, null, mpSelfId, 'bomb');
    }
  }
}

// ---------- patlama (herkeste) ----------
function bombBoom() {
  var x = bomb.x, y = bomb.y, z = bomb.z, i, a, d = blastDist(x, y, z, player.x, player.y, player.z);
  if (bombMesh) bombMesh.visible = false;
  soundFrom(x, z, function () { playBombBoom(Math.max(0.35, 1 - d / 90)); });
  heBlast(x, y, z);
  for (i = 0; i < 16; i++) {
    a = i * 2.39996;
    var r = 0.6 + (i % 4) * 0.7, s = 5 + Math.random() * 7;
    fxPuff({ map: fireTex, wait: (i % 4) * 0.03, x: x + Math.cos(a) * r, y: y + 0.8 + Math.random() * 1.4, z: z + Math.sin(a) * r, vx: Math.cos(a) * s, vy: 2.5 + Math.random() * 5, vz: Math.sin(a) * s, drag: 3.6,
      s0: 2.4, s1: 6 + Math.random() * 2, dur: 0.55 + Math.random() * 0.35, op: 1, c0: [1, 0.95, 0.82], c1: [0.5, 0.18, 0.08] });
  }
  for (i = 0; i < 18; i++) {
    a = i * 2.39996 + 0.7;
    var s2 = 2 + Math.random() * 4.5, g = 0.05 + Math.random() * 0.05;
    fxPuff({ map: smokeTex, wait: 0.1 + Math.random() * 0.2, x: x + Math.cos(a), y: y + 0.8 + Math.random() * 1.6, z: z + Math.sin(a), vx: Math.cos(a) * s2, vy: 2 + Math.random() * 3.4, vz: Math.sin(a) * s2, drag: 1.4, rise: 0.7,
      s0: 2.6, s1: 8 + Math.random() * 3, dur: 2.4 + Math.random() * 1.6, op: 0.6, c0: [g, g * 0.95, g * 0.9], c1: [g + 0.2, g + 0.19, g + 0.18] });
  }
  spawnSparks({ x: x, y: y + 0.8, z: z }, null, 100, 17, 1.3);
  addScorch(x, y, z, 8.5);
  blastLight(x, y + 2.6, z, 11, 60, 0.75, 0xff9a45);
  shakeT = Math.max(shakeT, 1.1 * Math.max(0, 1 - d / 45));
}

// ---------- senin işin: E basılı (bomba elindeyse sol tık da kurar) ----------
// o an E ile ne yapabilirim: plant, defuse ya da boş
function bombUse() {
  if (!roundLive() || player.hp <= 0 || !player.grounded) return '';
  if (bombMine() && siteAt(player.x, player.z)) return 'plant';
  if (bomb.st === 'planted' && player.team === DEFEND) {
    var dx = bomb.x - player.x, dz = bomb.z - player.z;
    if (dx * dx + dz * dz < BOMB_REACH * BOMB_REACH && Math.abs(bomb.y - player.y) < 1.4) return 'defuse';
  }
  return '';
}
function stepMyAct(dt) {
  var want = (held('use') || (gadgetSel === 'c4' && triggerHeld)) && !inputBlocked() ? bombUse() : '';
  if (act.kind && want !== act.kind) actStop();
  if (!act.kind) {
    if (!want) return;
    if (want === 'plant' && gadgetSel !== 'c4') equipGadget('c4');
    act.kind = want; act.t = 0; act.clickAt = 0.25;
    act.need = want === 'plant' ? PLANT_TIME : defuseTime(player.cutter);
    cancelReload(); cancelSniperBolt();
    if (scopeLevel) setScoped(false);
    if (gadgetSel && want !== 'plant') switchWeapon(curW, false, true);
    tellAct(want, true);
    if (want === 'defuse') playDefuseStart(1);
    updateViewModelVisibility();
  }
  act.t += dt;
  if (act.t >= act.clickAt) { act.clickAt += want === 'plant' ? 0.36 : 0.62; if (want === 'plant') playBombKey(1); else playDefuseTick(1); }
  if (act.t < act.need) return;
  var x = player.x - Math.sin(player.yaw) * 0.5, z = player.z - Math.cos(player.yaw) * 0.5, site = siteAt(player.x, player.z);
  if (nadeSolid(x, player.y + 0.1, z)) { x = player.x; z = player.z; }
  actStop();
  if (want === 'plant') {
    if (mpRole === 'guest') mpSendHost({ t: 'plant', x: +x.toFixed(2), y: +player.y.toFixed(2), z: +z.toFixed(2), s: site });
    else bombPlanted(myKey(), x, player.y, z, site);
  } else if (mpRole === 'guest') mpSendHost({ t: 'defuse' });
  else bombDefused(myKey());
}
function actStop(quiet) {
  if (!act.kind) return;
  act.kind = ''; act.t = 0;
  if (!quiet) tellAct('', false);
  updateViewModelVisibility();
}
// başkaları da eğildiğini görsün, sesini duysun
function tellAct(kind) {
  var m = { t: 'act', frm: mpSelfId, k: kind };
  if (mpRole === 'guest') mpSendHost(m); else mpBroadcast(m);
}
function mpShowAct(av, kind) {
  if (!av) return;
  av.busy = kind || '';
  av.busyClick = 0.3;
  var p = av.group.position;
  if (kind === 'defuse') soundFrom(p.x, p.z, function () { playDefuseStart(nadeVolume(p.x, p.z, 24)); });
}
// iş yapan askerin tuş sesleri; botlar da buradan geçer
function stepBusy(t, dt) {
  if (!t.busy) return;
  t.busyClick -= dt;
  if (t.busyClick > 0) return;
  t.busyClick = t.busy === 'plant' ? 0.36 : 0.62;
  var p = t.group.position, v = nadeVolume(p.x, p.z, 22);
  soundFrom(p.x, p.z, function () { if (t.busy === 'plant') playBombKey(v); else playDefuseTick(v); });
}

// ---------- her karede ----------
function bombTick(dt) {
  if (bomb.st === 'none') return;
  if (mpRole !== 'guest' && !paused) bombHost(dt);
  var m = bombShow(), s;
  bomb.at += dt;
  if (bomb.st === 'carried') {                       // taşıyanın sırtında; eline aldıysa elinde
    s = bomb.by === myKey() ? null : unitSoldier(bomb.by);
    m.visible = !!s && s.state === 'alive' && !!s.group.parent && s.curGunId !== 'c4';
    if (m.visible) {
      bombHang(m, s.bones[BN.chest]);                // gövdeyle birlikte eğilir, döner
      m.position.set(0, -0.032, 0.243);              // sırt çantasının üstüne kayışla bağlı
      m.rotation.set(Math.PI / 2, 0, 0);
    }
  } else if (bomb.st === 'ground') {
    m.visible = true;
    if (bomb.fall && !bomb.fall.rest) {
      bomb.fall.acc += dt;
      while (bomb.fall.acc >= NADE_STEP && !bomb.fall.rest) { bomb.fall.acc -= NADE_STEP; stepGunFall(bomb.fall, NADE_STEP); }
      bomb.x = m.position.x; bomb.y = m.position.y; bomb.z = m.position.z;
    } else m.position.set(bomb.x, bomb.y, bomb.z);
    m.rotation.set(0, 0.6, 0, 'YXZ');
  } else if (bomb.st === 'planted') {
    m.visible = true;
    bombHang(m, null);
    c4Text(C4_CODE);
    m.position.set(bomb.x, bomb.y + 0.02, bomb.z);
    m.rotation.set(0, 0.3, 0, 'YXZ');
    if (!paused) bomb.left = Math.max(0, bomb.left - dt);
    // bip gittikçe sıklaşır
    if (bomb.beepAt - bomb.left >= 0.13 + 0.95 * Math.pow(bomb.left / BOMB_TIME, 1.05) && bomb.left > 0) {
      bomb.beepAt = bomb.left;
      soundFrom(bomb.x, bomb.z, function () { playBombBeep(nadeVolume(bomb.x, bomb.z, 48), bomb.left < 9); });
    }
  } else m.visible = bomb.st === 'done' && round.why === 'defuse';
  var lit = bomb.st === 'planted' ? clamp01(1 - (bomb.beepAt - bomb.left) / 0.16) : 0;
  bombLamp.material.color.setRGB(bomb.st === 'done' ? 0.1 : 0.23 + lit * 0.77, bomb.st === 'done' ? 0.7 : 0.035 + lit * 0.1, 0.03 + lit * 0.06);
  bombLamp.glow.material.opacity = lit * 0.85;
}
