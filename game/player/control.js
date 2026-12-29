/* BASIC-STRIKE · Casual: botu kontrol etme
   Ölünce izlediğin kendi takımından bir botun yerine geçersin (izlerken E). Onun yeri, canı, silahları ve bombaları
   senin olur; öldürmelerin, ölümün ve kazandığı para botun hanesine yazılır. Tur bitince bot yine kendi oynar,
   sen de sıradan ölmüş biri gibi yeni tura başlarsın.
   Çok oyunculuda kararı oda sahibi verir: konuk "ctl" ile ister, oda sahibi botu verip herkese bildirir.
   rec.ctrl: konuğun kontrol ettiği bot · rec.ctlSeq: kaçıncı devralışı (bayat paketleri ayıklar, mpLife) */
'use strict';

var ctrl = { t: null, name: '', askAt: 0 };      // bu tur kontrol ettiğin (öldüysen en son ettiğin) bot
var ctlSeq = 0;                    // konukta: kaçıncı devralışın
var ctlBy = {};                    // oyuncu kimliği → kontrol ettiği botun kimliği

// ---------- kim kimin adına oynuyor ----------
function ctrlOn() { return !!ctrl.t && player.hp > 0; }
function myName() { return ctrl.t ? ctrl.name : userName || txt('SEN'); }
function botNameKey(name, team) { return 'b:' + name + '|' + team; }
function meKey() { return ctrl.t ? botNameKey(ctrl.name, player.team) : 'me'; }
function recName(rec) { return (rec.ctrl ? rec.ctrl.name : rec.name) || txt('OYUNCU'); }
function recKey(rec) { return rec.ctrl ? botNameKey(rec.ctrl.name, rec.team) : 'p:' + rec.id; }
// "p:" ile gelen vuran, bot kontrol ediyorsa botun anahtarı olur
function killKey(key) {
  var rec = key && key.indexOf('p:') === 0 ? mpGuests[key.slice(2)] : null;
  return rec ? recKey(rec) : key;
}
function recDied(rec) {
  if (!rec.ctrl) { rec.deaths = (rec.deaths || 0) + 1; return; }
  rec.ctrl.deaths = (rec.ctrl.deaths || 0) + 1;
  rec.ctrl.kit = null;
}
// konum paketindeki işaret: önceki turdan ya da devralmadan önceki ölü halinden kalan paket sayılmaz
function mpLife(seq) { return (round.id + (seq | 0)) & 1; }
// bu botu şu an oynayan başka oyuncunun askeri
function ctlAvatar(t) {
  for (var id in ctlBy) if (ctlBy[id] === t.id && mpAvatars[id] && mpAvatars[id].state === 'alive') return mpAvatars[id];
  return null;
}
function unitName(t) {
  if (t.isRemote && ctlBy[t.netId]) for (var i = 0; i < targets.length; i++) if (!targets[i].isRemote && targets[i].id === ctlBy[t.netId]) return targets[i].name + ' (' + t.name + ')';
  return t.name;
}

// ---------- devralma ----------
function ctrlAble(t) { return !!t && !watching && !t.isRemote && casualOn() && round.phase === 'live' && spec.on && t.team === player.team && t.state === 'alive'; }
function ctrlAsk() {
  var t = specTarget(), now = performance.now(), o;
  if (!ctrlAble(t) || now - ctrl.askAt < 400) { if (spec.t >= SPEC_WAIT) uiSound('no'); return; }
  ctrl.askAt = now;
  if (mpRole === 'guest') { mpSendHost({ t: 'ctl', b: t.id }); return; }
  o = ctrlGrab(t, myKey(), 'me');
  if (mpRole) { ctlBy[mpSelfId] = t.id; mpBroadcast({ t: 'ctl', frm: mpSelfId, b: t.id }); }
  ctrlEnter(t, o);
}
// oda sahibi ve tek oyuncu: botu sahneden alır, üstündekileri döner
function ctrlGrab(t, key, ledger) {
  var g = t.group.position, K = t.kit || botKit(-1, -1), o;
  if (t.busy) botBusy(t, '');
  endSoldierReload(t);
  o = { x: +g.x.toFixed(2), z: +g.z.toFixed(2), ya: +t.group.rotation.y.toFixed(3), hp: Math.max(1, Math.round(t.hp)), ar: Math.round(t.armor), he: !!t.helmet, cu: !!t.cutter,
    rf: K.rifle, pi: K.pistol, nd: { smoke: K.nades.smoke, flash: K.nades.flash, he: K.nades.he }, w: botGunIdx(t), a: Math.max(0, t.clip | 0) };
  t.toss = null; t.netPrime = 0; t.target = null; t.task = null; t.taskKey = '';
  entityHide(t);
  rebuildHittables();
  if (assistLedger[t.id]) { assistLedger[ledger] = assistLedger[t.id]; delete assistLedger[t.id]; }
  if (bomb.st === 'carried' && bomb.by === botKey(t)) { bomb.by = key; bombTell('give'); }
  return o;
}
// artık sen oynuyorsun
function ctrlEnter(t, o) {
  specStop();
  ctrl.t = t; ctrl.name = t.name;
  player.x = o.x; player.y = 0; player.z = o.z; stepEase = 0;
  player.vx = player.vy = player.vz = 0; player.grounded = true;
  player.yaw = o.ya; player.pitch = 0; player.crouch = 0;
  clearRecoil();
  player.hp = o.hp; player.armor = o.ar; player.helmet = o.he; player.cutter = o.cu;
  player.protectUntil = 0; player.deathHit = null; deathT = 0;
  loadout.rifle = o.rf; loadout.pistol = o.pi;
  for (var k in o.nd) nades[k] = o.nd[k];
  for (var i = 0; i < WEAPONS.length; i++) { ammo[i] = WEAPONS[i].magSize; reserve[i] = WEAPONS[i].reserveMax; }
  if (o.w >= 0) ammo[o.w] = o.a;
  bought = []; reloading = false; uncocked = {};
  triggerHeld = triggerQueued = triggerHeavyQueued = false;
  switchWeapon(bestGun(), true, true);
  updateHudHealth(); updateHudNades(); updateHudAmmo(); updateMapHud();
  showBuyNote(txt('{0} botunu kontrol ediyorsun', t.name));
  playEquip(currentWeapon().id);
}

// ---------- geri verme ----------
// yeni tur kurulmadan hemen önce: sağ kalan botlar kendi silahlarıyla sürdürür, oyuncular ölmüş sayılır
function ctrlReleaseAll() {
  if (mpRole === 'guest') return;
  var t, id, rec;
  if (ctrlOn()) {
    t = ctrl.t;
    t.state = 'alive'; t.kit = ctrlMyKit();
    t.armor = player.armor; t.helmet = player.helmet; t.cutter = player.cutter;
    player.hp = 0;
  }
  for (id in mpGuests) {
    rec = mpGuests[id]; t = rec.ctrl;
    if (!t || !mpGuestUp(rec) || !t.kit) continue;
    t.state = 'alive'; t.armor = rec.ar; t.helmet = rec.helmet; t.cutter = rec.cutter;
    rec.dead = true;
  }
  ctrlClear();
}
// oda sahibi ya da tek oyuncu izleyici oluyor: kontrol ettiği bot kendi oynamayı sürdürür
function ctrlReturnMe() {
  var t = ctrl.t;
  if (!ctrlOn()) return;
  avatarPlace(t, { x: player.x, z: player.z, yaw: player.yaw });
  t.hp = player.hp; t.armor = player.armor; t.helmet = player.helmet; t.cutter = player.cutter; t.kit = ctrlMyKit();
  t.nextPlan = t.nextThink = 0; t.nav = null; t.post = null;
  botHoldGun(t); botFillMag(t); drawBotBar(t);
  if (bombMine()) { bomb.by = botKey(t); bombTell('give'); }
  player.hp = 0; ctrl.t = null; ctrl.name = '';
  rebuildHittables();
  if (mpRole) { delete ctlBy[mpSelfId]; mpBroadcast({ t: 'ctl', frm: mpSelfId, b: '' }); }
}
function ctrlMyKit() {
  var k = botKit(effectiveRifle(), effectivePistol());
  for (var n in k.nades) k.nades[n] = nades[n];
  return k;
}
function ctrlClear() {
  ctrl.t = null; ctrl.name = ''; ctlBy = {};
  for (var id in mpGuests) mpGuests[id].ctrl = null;
}

// ---------- ODA SAHİBİ ----------
function mpHostControl(rec, id) {
  var t = localBots().filter(function (b) { return b.id === id; })[0], o, wid;
  if (!round.on || round.phase !== 'live' || !rec.team || !rec.avatar || !t || t.state !== 'alive' || t.team !== rec.team) return;
  o = ctrlGrab(t, 'p:' + rec.id, rec.id);
  rec.ctrl = t; rec.ctlSeq = (rec.ctlSeq | 0) + 1;
  rec.joined = true; rec.dead = false; rec.hp = o.hp; rec.ar = o.ar; rec.helmet = o.he; rec.cutter = o.cu; rec.bought = [];
  rec.hpAt = rec.duelGraceUntil = 0; rec.deathHit = null; rec.actK = ''; rec.placedAt = performance.now();
  wid = o.w >= 0 ? WEAPONS[o.w].id : 'knife';
  rec.pendingW = wid;
  rec.last = { x: o.x, y: 0, z: o.z, ya: o.ya, pi: 0, c: 0, hp: o.hp, ar: o.ar, w: wid };
  avatarPlace(rec.avatar, { x: o.x, z: o.z, yaw: o.ya });
  rec.avatar.hp = o.hp; rec.avatar.armor = o.ar;
  setAvatarWeapon(rec.avatar, wid, true);
  drawBotBar(rec.avatar);
  rebuildHittables();
  ctlBy[rec.id] = t.id;
  o.cs = rec.ctlSeq;
  mpSendTo(rec.id, { t: 'ctl', frm: rec.id, b: t.id, o: o });
  mpBroadcast({ t: 'ctl', frm: rec.id, b: t.id }, rec.id);
}
// bot kontrol eden konuk koptu ya da ayrıldı: bot kaldığı yerden kendi oynar
function ctrlReturn(rec) {
  var t = rec.ctrl, L = rec.last;
  if (!t) return;
  if (mpGuestUp(rec) && t.kit && L) {
    avatarPlace(t, { x: L.x, z: L.z, yaw: L.ya || 0 });
    t.hp = rec.hp; t.armor = rec.ar || 0; t.helmet = !!rec.helmet; t.cutter = !!rec.cutter;
    t.nextPlan = t.nextThink = 0; t.nav = null; t.post = null;
    botHoldGun(t); botFillMag(t); drawBotBar(t);
    if (bomb.st === 'carried' && bomb.by === 'p:' + rec.id) { bomb.by = botKey(t); bombTell('give'); }
    rec.dead = true; rec.hp = 0;
    rebuildHittables();
  }
  rec.ctrl = null;
  delete ctlBy[rec.id];
  mpBroadcast({ t: 'ctl', frm: rec.id, b: '' }, rec.id);
}
// oda saklanırken botun kaydı (comeback.js): kontrol edilen bot, oynayanın yerinde ayakta yazılır
function ctrlSaved(b, o) {
  var r = null, id;
  if (ctrlOn() && ctrl.t === b) { r = player; o.kit = ctrlMyKit(); o.ya = player.yaw; o.hp = player.hp; o.ar = player.armor; }
  for (id in mpGuests) if (mpGuests[id].ctrl === b && mpGuestUp(mpGuests[id]) && mpGuests[id].last) { r = mpGuests[id].last; o.ya = r.ya || 0; o.hp = mpGuests[id].hp; o.ar = mpGuests[id].ar; o.he = mpGuests[id].helmet; }
  if (r) { o.alive = true; o.x = r.x; o.z = r.z; }
  return o;
}

// ---------- KONUK ----------
function mpCtlMsg(m) {
  var gh = mpBotGhosts[m.b], av;
  if (m.frm === mpSelfId) {
    if (!m.o || !gh || player.hp > 0 || !round.on) return;
    ctlSeq = m.o.cs | 0;
    entityHide(gh);
    rebuildHittables();
    ctrlEnter(gh, m.o);
    return;
  }
  if (!m.b) { delete ctlBy[m.frm]; return; }
  ctlBy[m.frm] = m.b;
  av = mpAvatars[m.frm];
  if (!av || !gh || av.state === 'alive') return;
  avatarPlace(av, { x: gh.group.position.x, z: gh.group.position.z, yaw: gh.group.rotation.y });
  if (gh.curGunId) setAvatarWeapon(av, gh.curGunId, true);
  entityHide(gh);
  rebuildHittables();
}
