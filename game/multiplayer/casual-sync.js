/* BASIC-STRIKE · Çok oyunculu: casual
   Turların, paranın, bombanın ve yerdeki silahların oda sahibinden konuklara aktarılması.
   Karar hep oda sahibinindir: konuk ne yaptığını söyler, oda sahibi uygun bulursa herkese bildirir.
   Turun ortasında gelen oyuncu bekler, sıradaki turda doğar.
   rec (konuk kaydı) içindekiler: joined bu turda oynuyor mu · cash, ar, helmet, cutter (imha kiti), bought (iade edilebilecekler, refund.js) · nextTeam sıradaki turda geçeceği takım
   · keep silahları kaldı mı · at kopup döndüyse kaldığı yer · actK, actAt kurma ya da imha işi */
'use strict';

// ---------- iki tarafta ortak ----------
// görünürde olmayan asker: beklemedeki oyuncu, çoktan ölmüş bot
function entityHide(t) {
  t.state = 'gone'; t.dead = true; t.hp = 0;
  if (t.rag) endRagdoll(t);
  if (t.group.parent) scene.remove(t.group);
  if (t.bar && t.bar.sprite) t.bar.sprite.visible = false;
}
function avatarPlace(av, sp) {
  netReset(av);
  if (av.rag) endRagdoll(av);
  av.group.position.set(sp.x, 0, sp.z);
  av.group.rotation.set(0, sp.yaw || 0, 0);
  av.prevX = undefined;
  av.state = 'alive'; av.dead = false; av.fallT = 0; av.busy = ''; av.protectUntil = 0;
  av.hp = 100;
  if (!av.group.parent) scene.add(av.group);
  av.group.visible = true;
  setAvatarGunVisible(av, true);
  drawBotBar(av);
}

// ---------- ODA SAHİBİ: konuklar ----------
// oyuna giremeyip hiç konum yollamayan konuk turu kilitlemesin
function mpGuestUp(rec) { return !!rec.joined && !rec.dead && rec.hp > 0 && (!!rec.stAt || performance.now() - rec.placedAt < 20000); }

function mpHostPlace(rec, sp, fresh) {
  var keep = !fresh && mpGuestUp(rec);
  if (!moneyOn()) { rec.ar = 100; rec.helmet = true; }
  else if (!keep) { rec.ar = 0; rec.helmet = false; }
  if (!keep) rec.cutter = false;
  rec.bought = [];
  if (typeof rec.cash !== 'number') rec.cash = CASH_START;
  rec.joined = true; rec.keep = keep; rec.dead = false; rec.hp = 100;
  rec.hpAt = rec.duelGraceUntil = 0; rec.deathHit = null; rec.actK = '';
  rec.placedAt = performance.now();
  if (!rec.avatar) rec.avatar = mpMakePlayerAvatar(rec.id, rec.name, rec.team);
  rec.last = { x: sp.x, y: 0, z: sp.z, ya: sp.yaw || 0, pi: 0, c: 0, hp: 100, ar: rec.ar, w: rec.avatar.curGunId };
  avatarPlace(rec.avatar, sp);
}
function mpHostPlaceGuests(fresh, spot) {
  for (var id in mpGuests) {
    var g = mpGuests[id];
    if (!g.team) continue;
    if (g.stAt || g.joined) mpHostPlace(g, spot[g.team](), fresh); else mpHostBench(g);
  }
  rebuildHittables();
}
// bu turda oynamıyor: henüz bağlanmadı ya da tur sürerken geldi
function mpHostBench(rec) {
  rec.joined = false; rec.hp = 0; rec.ar = 0; rec.dead = true;
  if (typeof rec.cash !== 'number') rec.cash = CASH_START;
  if (rec.avatar) entityHide(rec.avatar);
}
// maça sonradan giren ya da kopup dönen konuk ('start' gönderildikten sonra)
function mpHostJoinRound(rec) {
  var late = false;
  if (!casualOn() || !round.on) return;
  if (!rec.joined && round.phase === 'freeze') {
    var next = casualSpots(rec.team), sp = next(), i;
    for (i = 0; i < 9 && spawnSpotBlocked(rec.team, sp, true); i++) sp = next();
    mpHostPlace(rec, sp, true);
    late = true;
  } else if (!rec.joined) mpHostBench(rec);
  else if (rec.at && rec.avatar) {
    if (mpGuestUp(rec)) { avatarPlace(rec.avatar, { x: rec.at[0], z: rec.at[1], yaw: rec.at[2] }); rec.avatar.hp = rec.hp; }
    else entityHide(rec.avatar);
  }
  rebuildHittables();
  mpHostShowRound(rec);
  if (late && bomb.st === 'none') bombGive();            // saldıran takım boştu, bomba kimsede değildi
}
// turu, bombayı, yerdeki silahları ve bot kontrolünü bu konuğa anlatır
function mpHostShowRound(rec) {
  mpHostRoundTo(rec);
  mpSendTo(rec.id, { t: 'bomb', ev: '', s: bombPack() });
  guns.forEach(function (g) {
    var p = g.mesh.position;
    mpSendTo(rec.id, { t: 'gun', o: { id: g.id, w: g.w, a: g.a, r: g.r, by: g.by, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), ya: +(g.ya - 0.5).toFixed(2), still: 1 } });
  });
  for (var cid in ctlBy) mpSendTo(rec.id, { t: 'ctl', frm: cid, b: ctlBy[cid] });
  mpHostSendCash();
  mvpTell(rec.id);
}

// ---------- ODA SAHİBİ: turu bildirme ----------
function mpHostRoundTo(rec) {
  var L = rec.last, at = L ? [+(+L.x).toFixed(2), +(+L.z).toFixed(2), +(L.ya || 0).toFixed(2)] : rec.at || null;
  mpSendTo(rec.id, { t: 'rnd', id: round.id, n: round.n, ph: round.phase, left: +round.left.toFixed(2), win: round.win, why: round.why, half: round.half, fr: round.fresh,
    pl: round.planted, goal: roundGoal, sc: [matchScore.blue, matchScore.red],
    me: { team: rec.team, up: mpGuestUp(rec), keep: !!rec.keep, hp: Math.round(rec.hp || 0), ar: Math.round(rec.ar || 0), he: !!rec.helmet, cu: !!rec.cutter, cs: rec.ctlSeq | 0, cash: rec.cash || 0, at: at } });
}
function mpHostSendRound() {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) if (mpGuests[id].team || mpGuests[id].watch) mpHostRoundTo(mpGuests[id]);
}
// herkese kendi takımındakilerin parası (skor tablosu)
function mpHostSendCash() {
  if (mpRole !== 'host' || !moneyOn() || !round.on) return;
  var c = { blue: {}, red: {} }, id;
  if (!watching) c[player.team][myKey()] = cash;
  for (id in mpGuests) if (mpGuests[id].team) c[mpGuests[id].team]['p:' + id] = mpGuests[id].cash || 0;
  localBots().forEach(function (t) { c[t.team][botKey(t)] = t.cash || 0; });
  for (id in mpGuests) if (mpGuests[id].team) mpSendTo(id, { t: 'mc', m: c[mpGuests[id].team] });
}

// ---------- ODA SAHİBİ: takımlar ----------
// maç sürerken takım değiştirmek isteyen konuk sıradaki turda geçer
function mpHostTeamLater(rec, team) {
  rec.nextTeam = team === rec.team ? '' : team;
  mpSendTo(rec.id, { t: 'assigned', team: rec.team, next: rec.nextTeam });
  mpSendTo(rec.id, { t: 'sys', m: rec.nextTeam ? txtNet('Sonraki turda {0} takıma geçeceksin', (team === 'blue' ? txtNet('mavi') : txtNet('kırmızı'))) : txtNet('Takımında kalıyorsun') });
}
function mpHostTellTeam(rec) {
  if (rec.avatar) setAvatarTeam(rec.avatar, rec.team);
  mpSendTo(rec.id, { t: 'assigned', team: rec.team, next: rec.nextTeam || '' });
}
// devre arası: takımı, izleyiciyse döneceği takım da değişir
function mpHostFlip(rec) {
  if (rec.team) rec.team = otherTeam(rec.team);
  if (rec.was) rec.was = otherTeam(rec.was);
}
function mpHostTeamMoves() {
  var moved = false;
  for (var id in mpGuests) {
    var rec = mpGuests[id];
    if (!rec.nextTeam) continue;
    rec.team = rec.nextTeam; rec.nextTeam = '';
    rec.dead = true;                                   // yeni takımda tabancayla başlar
    mpHostTellTeam(rec);
    mpHostSaySide(rec);
    moved = true;
  }
  if (moved) mpBroadcastRoster();
}
function mpHostTeamsFlipped() {
  if (mpRole !== 'host') return;
  for (var id in mpGuests) {
    if (mpGuests[id].nextTeam) mpGuests[id].nextTeam = otherTeam(mpGuests[id].nextTeam);
    if (mpGuests[id].team) mpHostTellTeam(mpGuests[id]);
  }
  mpBroadcastCfg();
  mpBroadcastRoster();
}
// boş takımın beklediği oyuncu geldi: tur hemen yeniden başlasın
function mpHostWaiting(team) {
  for (var id in mpGuests) if (mpGuests[id].team === team && !mpGuests[id].joined && mpGuests[id].stAt) return true;
  return false;
}

// ---------- ODA SAHİBİ: konuğun istekleri ----------
// true: mesaj buradaydı
function mpHostCasualMsg(rec, m) {
  var key = 'p:' + rec.id, now = performance.now(), up = casualOn() ? mpGuestUp(rec) : !rec.dead, L = rec.last, g, d, late;
  if (m.t === 'drop') {                                // silah bıraktı; ölünce de düşer
    var o = m.o || {}, W = WEAPONS[o.w];
    if (W) boughtUsed(rec.bought, W.id);
    if (W && rec.ctrl && rec.ctrl.kit && rec.ctrl.kit[W.cls] === o.w) rec.ctrl.kit[W.cls] = -1;
    if (!startedOnce || !W || W.melee || !(up || now - (rec.deadAt || 0) < 4000) || !isFinite(o.x + o.y + o.z)) return true;
    tossGun({ x: +o.x, y: +o.y, z: +o.z, ya: +o.ya || 0, vx: +o.vx || 0, vy: +o.vy || 0, vz: +o.vz || 0, w: o.w, a: Math.max(0, Math.min(W.magSize, o.a | 0)), r: Math.max(0, Math.min(W.reserveMax, o.r | 0)), by: key });
    return true;
  }
  if (m.t === 'take') {
    g = gunById(m.id);
    if (!g || !up || !L) return true;
    d = Math.sqrt((g.mesh.position.x - L.x) * (g.mesh.position.x - L.x) + (g.mesh.position.z - L.z) * (g.mesh.position.z - L.z));
    if (d > GUN_REACH + 1.5) return true;
    removeGun(g.id);
    mpBroadcast({ t: 'took', id: g.id });
    if (rec.ctrl && rec.ctrl.kit) rec.ctrl.kit[WEAPONS[g.w].cls] = g.w;
    mpSendTo(rec.id, { t: 'gave', w: g.w, a: g.a, r: g.r });
    return true;
  }
  if (m.t === 'ctl') { if (casualOn() && !up) mpHostControl(rec, m.b); return true; }
  if (!/^(buy|sell|bdrop|act|plant|defuse)$/.test(m.t)) return false;
  if (!casualOn() || !round.on || !up) return true;
  if (m.t === 'buy' || m.t === 'sell') {
    var s = shopOf[m.i], who = { armor: rec.ar || 0, helmet: !!rec.helmet, hp: rec.hp }, price = s ? shopPrice(m.i, who) : 0;
    late = round.phase === 'live' && round.left > ROUND_TIME - ROUND_BUY - 1.5;
    if (s && moneyOn() && !rec.ctrl && shopSells(s, rec.team) && (roundCanBuy() || late)) {
      if (m.t === 'sell') {
        var r = boughtLast(rec.bought, m.i, who);
        if (r) {
          rec.bought.splice(rec.bought.indexOf(r), 1);
          rec.cash += r.price;
          if (isArmor(m.i)) { rec.ar = r.armor; rec.helmet = r.helmet; }
          if (m.i === 'kit') rec.cutter = false;
        }
      } else if (rec.cash >= price) {
        rec.cash -= price;
        boughtAdd(rec.bought, m.i, price, who);
        if (isArmor(m.i)) { rec.ar = 100; if (m.i === 'helm') rec.helmet = true; }
        if (m.i === 'kit') rec.cutter = true;
      }
    }
    mpSendTo(rec.id, { t: 'cash', c: rec.cash });
  } else if (m.t === 'bdrop') {
    if (bomb.st === 'carried' && bomb.by === key && m.o && isFinite(m.o.x + m.o.y + m.o.z)) bombFall(+m.o.x, +m.o.y, +m.o.z, +m.o.vx || 0, +m.o.vy || 0, +m.o.vz || 0);
  } else if (m.t === 'act') {
    var k = m.k === 'plant' || m.k === 'defuse' ? m.k : '';
    if (k) { rec.actK = k; rec.actAt = now; rec.actOff = 0; } else rec.actOff = now;
    mpShowAct(rec.avatar, k);
    avatarWork(rec.avatar, k);
    mpBroadcast({ t: 'act', frm: rec.id, k: k }, rec.id);
  } else {                                             // kurdu ya da imha etti: süresini doldurmuş mu
    var need = (m.t === 'plant' ? PLANT_TIME : defuseTime(rec.cutter)) - 0.7;
    if (rec.actK !== m.t || (now - rec.actAt) / 1000 < need || (rec.actOff && now - rec.actOff > 600)) return true;
    rec.actK = '';
    if (m.t === 'plant') { if (isFinite(m.x + m.y + m.z)) bombPlanted(key, +m.x, +m.y, +m.z, siteAt(+m.x, +m.z) || (currentMap.sites && currentMap.sites[m.s] ? m.s : '')); }
    else if (L && Math.abs(L.x - bomb.x) + Math.abs(L.z - bomb.z) < BOMB_REACH * 2 + 1) bombDefused(key);
  }
  return true;
}

// ---------- KONUK ----------
// true: mesaj buradaydı
function mpGuestCasualMsg(m) {
  var av;
  if (m.t === 'warm') { warmMsg(m); return true; }
  if (m.t === 'rnd') { if (startedOnce && !matchEnded) mpRoundMsg(m); return true; }
  if (m.t === 'bomb') { if (startedOnce && round.on) mpBombMsg(m); return true; }
  if (m.t === 'cash') { cash = m.c | 0; if (m.add) cashShow(m.add, m.why); if (buyOpen) renderBuyMenu(); return true; }
  if (m.t === 'ctl') { if (startedOnce && casualOn()) mpCtlMsg(m); return true; }
  if (m.t === 'mvp') { if (startedOnce && !matchEnded) mvpMsg(m); return true; }
  if (m.t === 'mc') { mateCash = m.m || {}; return true; }
  if (m.t === 'gun') { if (startedOnce && m.o && !gunById(m.o.id)) putGun(m.o); return true; }
  if (m.t === 'took') { removeGun(m.id); return true; }
  if (m.t === 'gave') { takeGun(m.w | 0, m.a | 0, m.r | 0); return true; }
  if (m.t === 'act') {
    av = mpAvatars[m.frm];
    if (av) { mpShowAct(av, m.k); avatarWork(av, m.k); }
    return true;
  }
  return false;
}
// yeni tur, turun başlaması, bitmesi ya da maça sonradan giriş
function mpRoundMsg(m) {
  if (!casualMode()) return;
  var me = m.me, first = warm.on, fresh, was;
  if (first) warmLeave();                              // ısınma bitti
  // late: tur başında henüz bağlanamamıştın, bekleme sürerken yetiştin
  var late = m.ph === 'freeze' && me.up && player.hp <= 0 && !watching;
  fresh = !round.on || m.id !== round.id || late;
  was = round.phase;
  if (!round.on) { round = roundZero(); round.on = true; roundTimeFor(currentMap); }
  round.id = m.id; round.n = m.n; round.phase = m.ph; round.left = m.left; round.win = m.win || ''; round.why = m.why || '';
  round.half = !!m.half; round.fresh = !!m.fr; round.planted = !!m.pl; round.tock = 0;
  roundGoal = m.goal;
  matchScore.blue = m.sc[0]; matchScore.red = m.sc[1];
  cash = me.cash;
  if (me.team) matchTeam = player.team = me.team;
  ctlSeq = me.cs | 0;
  if (fresh) {
    ctrlClear();
    clearEffects(); clearGuns(); bombReset();
    assistLedger = {};
    round.planted = !!m.pl;
    if (me.up && me.at) {
      casualPlaceMe({ x: me.at[0], z: me.at[1], yaw: me.at[2] }, !me.keep);
      player.hp = me.hp; player.armor = me.ar; player.helmet = me.he; player.cutter = !!me.cu;
      if (m.ph === 'freeze') casualRoundIntro(round.fresh);
    } else if (watching) { watchSit(); if (m.ph === 'freeze') casualRoundIntro(round.fresh); }
    else casualSitOut();
    updateHudHealth(); updateMapHud();
  } else if (ctrlOn() && !me.up) {                     // bağlantın kopmuştu, bot artık kendi oynuyor
    ctrlClear();
    casualSitOut();
  } else if (m.ph !== was) {
    if (m.ph === 'live') { casualGoLive(); round.left = m.left; }
    else if (m.ph === 'over') casualRoundOutro();
  }
  if (first && m.ph === 'freeze' && me.up) warmShop();
  updateTeamScoreHud();
}
// tur sürerken geldin: takımını izle, sıradaki turda doğarsın
function casualSitOut() {
  cancelReload(); cancelSniperBolt();
  if (scopeLevel) setScoped(false);
  player.hp = 0; player.armor = 0; player.helmet = player.cutter = false; player.deathHit = null; deathT = 0;
  if (deathEl) deathEl.style.display = 'none';
  if (moneyOn()) { loadout.rifle = -1; loadout.pistol = -1; }
  closeBuyMenu(true);
  updateViewModelVisibility();
  specBegin();
  spec.t = SPEC_WAIT;
  if (round.phase !== 'freeze') chatAddSystem(txt('Tur sürüyor, sıradaki turda doğacaksın'));
}
// saatler oda sahibininkiyle aynı kalsın (konum paketindeki süre)
function mpRoundClock(left) {
  if (!round.on) return;
  if (bomb.st === 'planted') { if (Math.abs(bomb.left - left) > 0.2) { bomb.left = left; bomb.beepAt = Math.max(left, Math.min(bomb.beepAt, left + 1)); } }
  else if (Math.abs(round.left - left) > 0.25) round.left = left;
}

// ---------- ODA SAHİBİ: kopan konuk ve kapanan sekme ----------
function mpRememberRound(rec) {
  var L = rec.last;
  return { id: round.id, joined: !!rec.joined, dead: !!rec.dead || !!rec.ctrl, hp: rec.hp || 0, ar: rec.ar || 0, he: !!rec.helmet, cu: !!rec.cutter, cash: rec.cash || 0, next: rec.nextTeam || '', at: L ? [L.x, L.z, L.ya || 0] : rec.at || null };
}
function mpRecallRound(rec, c) {
  if (!c || !casualOn() || !round.on) return;
  rec.cash = c.cash; rec.nextTeam = c.next;
  if (c.id !== round.id || !c.joined) return;          // o tur bitti: yeni gelmiş gibi
  rec.joined = true; rec.dead = c.dead; rec.hp = c.hp; rec.ar = c.ar; rec.helmet = c.he; rec.cutter = !!c.cu; rec.bought = []; rec.at = c.at;
  rec.placedAt = performance.now();
}
function casualSave() {
  if (!casualOn() || !round.on) return null;
  return { round: round, seq: roundSeq, flip: casualFlipped, cash: cash, bomb: bombPack(), mem: tacMem, free: freePick, helmet: player.helmet, cutter: !!player.cutter, dead: player.hp <= 0 || ctrlOn(), home: meAt() === player ? null : spec.home,
    guns: guns.map(function (g) { var p = g.mesh.position; return { id: g.id, w: g.w, a: g.a, r: g.r, by: g.by, x: p.x, y: p.y, z: p.z, ya: g.ya - 0.5, still: 1 }; }), gunSeq: gunSeq };
}
// bots: kayıttaki sırayla botlar (comeback.js), her birinin o andaki parası ve silahları
function casualRestore(c, bots, load) {
  var i, t, o, list = localBots();
  round = c.round; roundSeq = c.seq; casualFlipped = !!c.flip; cash = c.cash;
  roundTimeFor(currentMap);
  freePick.rifle = c.free.rifle; freePick.pistol = c.free.pistol;
  clearEffects(); clearGuns(); bombReset();
  gunSeq = c.gunSeq;
  c.guns.forEach(putGun);
  for (i = 0; i < list.length; i++) {
    t = list[i]; o = bots[i];
    if (!o || o.team !== t.team) continue;
    t.cash = o.cash; t.kit = o.kit; t.helmet = o.he; t.cutter = !!o.cu;
    if (!o.alive) { entityHide(t); t.kit = null; continue; }
    t.busy = ''; t.toss = null; t.task = null; t.taskKey = ''; t.target = null;
    botHoldGun(t); botFillMag(t);
  }
  bombUnpack(c.bomb);
  if (c.mem) tacMem = c.mem;
  tacticsNewRound();
  loadout.rifle = load.rifle; loadout.pistol = load.pistol;
  player.helmet = c.helmet; player.cutter = !!c.cutter;
  if (c.dead) {
    player.hp = 0; deathT = 0;
    if (c.home) { player.x = c.home.x; player.z = c.home.z; }
    updateViewModelVisibility();
    specBegin();
  }
  rebuildHittables();
}
