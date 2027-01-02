/* BASIC-STRIKE · Çok oyunculu: ana makine
   Konuk kabulü, takım atama, atma/yasaklama ve konuk hasarı. */
'use strict';

// ---------- ANA MAKİNE: konuk bağlantıları ----------
function mpHostAttach(conn) {
  var rec = { id: null, name: null, team: null, conn: conn, last: null, avatar: null, avatarId: '', ping: null, lastSeen: performance.now() };
  var closed = false;
  mpAttachEvents(conn, function () { rec.lastSeen = performance.now(); }, function (d) {
    rec.lastSeen = performance.now();
    var m = mpParse(d);
    if (!m || mpRole !== 'host') return;
    if (m.t === 'hello') mpHostHandleHello(rec, m);
    else if (m.t === 'probe') mpConnSend(rec.conn, { t: 'passreq', v: NET_VER, locked: !!mpRoomPass, room: mpRoomName });
    else if (rec.id) mpHostHandleMessage(rec, m);
  }, function () {
    if (closed) return;
    closed = true;
    mpHostDropGuest(rec, null, false, true);
  });
}
function mpHostHandleHello(rec, m) {
  var cid = String(m.cid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (!cid) cid = 'anon' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  if (m.v !== NET_VER) {
    mpConnSend(rec.conn, { t: 'auth', m: txtNet('Oyun sürümün oda sahibininkinden farklı. İkinizde de aynı oyun dosyaları olmalı.') });
    mpSetStatus(txt('{0} giremedi: oyun dosyaları farklı sürüm. Ona yeni dosyaları gönder.', mpNameSafe(m.name)), true);
    setTimeout(function () { mpConnClose(rec.conn); }, 140);
    return;
  }
  if (mpBanned[cid]) {
    mpConnSend(rec.conn, { t: 'ban', m: txtNet('Lobi sahibi seni yasakladı.') });
    mpSetStatus(txt('Yasaklı oyuncu reddedildi: {0}', mpNameSafe(m.name)), true);
    setTimeout(function () { mpConnClose(rec.conn); }, 120);
    return;
  }
  if (mpRoomPass && mpSanitizePass(m.pass) !== mpRoomPass) {
    mpConnSend(rec.conn, { t: 'auth', m: txtNet('Lobi şifresi hatalı. Lobi sahibinden doğru şifreyi al.') });
    mpSetStatus(txt('Şifre hatalı, katılım reddedildi: {0}', mpNameSafe(m.name)), true);
    chatAddSystem(txt('Şifre hatalı giriş denemesi: {0}', mpNameSafe(m.name)));
    setTimeout(function () { mpConnClose(rec.conn); }, 140);
    return;
  }
  var duelLobby = !!(MAP_DEFS[selectedMapId] && MAP_DEFS[selectedMapId].duel);
  if (duelLobby && Object.keys(mpGuests).length >= 1 && !mpGuests[cid]) {
    mpConnSend(rec.conn, { t: 'full', m: txtNet('Banana 1v1 iki kişilik bir harita: başka oyuncu alınmıyor.') });
    mpSetStatus(txt('Lobi dolu, katılım reddedildi: {0}', mpNameSafe(m.name)), true);
    chatAddSystem(txt('Reddedildi (1v1 harita dolu): {0}', mpNameSafe(m.name)));
    setTimeout(function () { mpConnClose(rec.conn); }, 140);
    return;
  }
  var old = mpGuests[cid];
  var known = old && old !== rec && (old.team || old.watch) ? mpRemember(old) : mpKnown[cid];     // kopup dönen oyuncu
  delete mpKnown[cid];
  if (old && old !== rec) {
    delete mpGuests[cid];
    if (old.avatar) mpRemoveAvatar(cid);
    mpConnClose(old.conn);
  }
  rec.id = cid;
  rec.name = mpNameSafe(m.name);
  rec.avatarId = (typeof m.av === 'string' && avatarById(m.av)) ? m.av : '';
  mpGuests[cid] = rec;
  mpConnected = true;
  rec.back = !!known;
  if (known) rec.inAt = performance.now();
  if (known) { rec.team = known.team; rec.watch = !!known.watch; rec.was = known.was; rec.kills = known.kills; rec.deaths = known.deaths; rec.assists = known.assists; rec.mvp = known.mvp || 0; rec.k0 = known.k0 || 0; mpRecallRound(rec, known.c); }
  var joinedCfg = mpRulesPayload();
  mpConnSend(rec.conn, { t: 'welcome', v: NET_VER, hostId: mpSelfId, hostName: userName || txt('LOBİ SAHİBİ'),
    room: mpRoomName, locked: !!mpRoomPass,
    cfg: joinedCfg, roster: mpRosterPayload(), balance: mpBalance, started: mpStarted,
    team: rec.team, watch: !!rec.watch });
  mpBroadcastRoster();
  chatAddSystem(txtNet('{0} oyuna katıldı', rec.name));
  mpBroadcast({ t: 'sys', m: txtNet('{0} oyuna katıldı', rec.name) });
  mpSetStatus(known ? txt('{0} geri döndü.', rec.name) : txt('{0} lobiye katıldı. Takım kartından seçim yapması bekleniyor…', rec.name));
  // maç sürerken kodla katılan oyuncu takım kartı beklemeden doğrudan maça alınır
  if (known && known.watch) mpHostWatch(rec, true);
  else if (known) mpHostAssignTeam(rec, known.team, true);
  else if (mpStarted && startedOnce) {
    var jc = mpHostTeamCounts(rec);
    mpHostAssignTeam(rec, jc.blue <= jc.red ? 'blue' : 'red');
  }
  mpApplyMpLocks();
  mpSyncRoomView();
}
function mpHostTeamCounts(exceptRec) {
  var c = { blue: 0, red: 0 };
  if (!watching) { if (matchTeam === 'red') c.red++; else c.blue++; }
  for (var id in mpGuests) {
    var g = mpGuests[id];
    if (g === exceptRec || !g.team) continue;
    if (g.team === 'red') c.red++; else c.blue++;
  }
  return c;
}
// back: kopup dönen oyuncu, takımına hemen geri girer
function mpHostAssignTeam(rec, wanted, back) {
  wanted = wanted === 'red' ? 'red' : 'blue';
  if (duelMap() && !watching) wanted = matchTeam === 'blue' ? 'red' : 'blue';
  var counts = mpHostTeamCounts(rec);
  var team = wanted, note = '';
  if (mpBalance) {
    var other = wanted === 'blue' ? 'red' : 'blue';
    if (counts[wanted] > counts[other]) {
      team = other;
      note = txtNet('Takım dengelemesi: {0} takıma yerleştirildin.', team === 'red' ? txtNet('KIRMIZI') : txtNet('MAVİ'));
    }
  }
  if (rec.joined && !back && startedOnce && !matchEnded && casualOn() && round.on) { mpHostTeamLater(rec, team); return rec.team; }
  if (back && rec.team !== team) rec.joined = false;
  var changed = rec.team !== team, live = mpStarted && matchOn();
  if (live && !back && changed && !casualOn()) {         // yeni tarafında dolu canla hemen doğar
    rec.hp = rec.ar = 100; rec.dead = false; rec.hpAt = performance.now(); rec.duelGraceUntil = rec.hpAt + 1000; rec.last = null;
  }
  rec.team = team;
  if (rec.watch) { rec.watch = false; rec.joined = false; }
  if (live && !back && changed && rec.stAt) mpHostSaySide(rec);
  if (changed && rec.avatar) { mpRemoveAvatar(rec.id); rec.avatar = null; }
  mpSendTo(rec.id, { t: 'assigned', team: team, note: note });
  mpSetStatus(txt('{0} → {1} takımı{2}', rec.name, mpTeamLabel(team), (note ? txt(' · dengeleme') : '')));
  mpBroadcastRoster();
  if (mpStarted && startedOnce) {
    if (!rec.avatar) rec.avatar = mpMakePlayerAvatar(rec.id, rec.name, rec.team);
    mpSendTo(rec.id, mpStartPayload());
    rebuildHittables();
    mpHostJoinRound(rec);
  }
  return team;
}
function mpHostDropGuest(rec, reason, ban, silent) {
  if (!rec) return;
  if (rec.id && mpGuests[rec.id] !== rec) return;
  ctrlReturn(rec);
  if (rec.id && ban) mpBanned[rec.id] = 1;
  if (rec.id && silent && (rec.team || rec.watch)) mpKnown[rec.id] = mpRemember(rec);
  if (rec.id) delete mpGuests[rec.id];
  if (!silent && rec.id) {
    mpConnSend(rec.conn, { t: ban ? 'ban' : 'kick', m: reason || (ban ? txtNet('Lobi sahibi seni yasakladı.') : txtNet('Lobi sahibi seni lobiden attı.')) });
  }
  setTimeout(function () { mpConnClose(rec.conn); }, 90);
  if (rec.id) mpRemoveAvatar(rec.id);
  rec.avatar = null;
  mpConnected = Object.keys(mpGuests).length > 0;
  mpBroadcastRoster();
  if (rec.name) {
    var leaveTxt = ban ? txtNet('{0} yasaklandı', rec.name) : txtNet('{0} oyundan ayrıldı', rec.name);
    chatAddSystem(leaveTxt);
    mpBroadcast({ t: 'sys', m: leaveTxt });
    if (silent) mpSetStatus(txt('{0} lobiden ayrıldı.', rec.name));
    else mpSetStatus(ban ? txt('{0} yasaklandı.', rec.name) : txt('{0} lobiden atıldı. Tekrar bağlanabilir.', rec.name), !ban);
  }
  rebuildHittables();
}
function mpHostKick(cid, ban) {
  if (mpRole !== 'host') return;
  var rec = mpGuests[cid];
  if (!rec) return;
  mpHostDropGuest(rec, ban ? txtNet('Lobi sahibi seni bu lobiden yasakladı.') : txtNet('Lobi sahibi seni lobiden attı.'), ban, false);
}

// konuk maça girişte yükleme ekranında ve silah seçerken korunur; süre dolunca (ya da bağlantı donarsa) koruma da biter
function mpHostTrackBuying(rec, buying) {
  var now = performance.now();
  if (buying && !rec.buyUntil) rec.buyUntil = now + (LOAD_MAX + BUY_TIME + 2) * 1000;
  if (rec.buying && !buying && !casualOn()) rec.hpAt = now;      // menü kapandı: normal doğuş koruması başlasın
  rec.buying = buying;
  if (buying && rec.newMap) { rec.newMap = false; rec.duelGraceUntil = 0; }
}

// maçta harita değişti: konuklar da dolu canla doğar ve yüklerken yine korunur
function mpHostNewMap() {
  var now = performance.now();
  for (var id in mpGuests) {
    var g = mpGuests[id];
    g.hp = 100; g.ar = 100; g.dead = false; g.hpAt = now; g.buyUntil = 0;
    g.newMap = true;                             // konuk yeni haritayı yüklemeye başlayana kadar
    g.duelGraceUntil = now + 4000;               // (en çok 4 sn) eski haritadaki can bilgisi sayılmaz
  }
}

// --- ana makine konuk canını da otoriter tutar: menü/alt-tab'daki oyuncu da ölür ---
function mpHostSyncGuestHp(rec, m) {
  if (typeof m.hp !== 'number') return;
  if (casualOn() && !rec.joined) { m.hp = m.ar = 0; return; }          // sıradaki turu bekliyor
  var now = performance.now();
  if (rec.duelGraceUntil && now < rec.duelGraceUntil) return;
  // tura yeni yerleşti: doğmadan önce yola çıkmış "canım 0" paketi onu öldürmesin. Gerçekten öldüyse sonraki paketler de söyler
  if (casualOn() && m.hp <= 0 && !rec.dead && rec.hp > 0 && now - (rec.placedAt || 0) < 1500) { m.hp = rec.hp; m.ar = rec.ar; return; }
  if (typeof rec.hp !== 'number') {
    rec.hp = m.hp; rec.ar = typeof m.ar === 'number' ? m.ar : 0;
    rec.dead = m.hp <= 0; rec.deadAt = rec.dead ? now : 0; rec.hpAt = rec.back ? 0 : now;      // kopup dönen yeni doğmuş sayılmaz
  }
  if (rec.dead) {
    // ölü konuğun bayat can paketi ölümü geri almasın: ölümü yalnızca gerçek yeniden doğuş kaldırır
    if (!casualOn() && m.hp >= 90 && now - (rec.deadAt || 0) > 1200) {
      rec.dead = false; rec.hp = m.hp; rec.hpAt = now;
      rec.ar = typeof m.ar === 'number' ? m.ar : 0;
    } else if (m.hp > 0 && now - (rec.deadPokeAt || 0) > 500) {
      // donmuş istemci ölümü kaçırmış: dönünce ölümü uygulasın diye tekrar bildir
      rec.deadPokeAt = now;
      mpSendTo(rec.id, { t: 'pd', dmg: 0, head: false, kn: '', kt: rec.team === 'blue' ? 'red' : 'blue',
        kid: 'force', w: 'rifle', ahp: 0, aar: 0 });
    }
  } else if (m.hp <= 0) {
    rec.hp = 0; rec.dead = true; rec.deadAt = now; rec.deathHit = null;
    recDied(rec);
    if (duelMap()) duelNoteDeath();
    tacDeath(rec.team, m.x, m.z);
  } else if (m.hp < rec.hp) {
    rec.hp = m.hp;                                  // istemcinin kendi uyguladığı hasar
  } else if (m.hp > rec.hp + 1 && (!rec.hpFixAt || now - rec.hpFixAt > 500)) {
    // istemcide can fazla görünüyor (bayat paket): doğuş korumasını yenileme, otoriter canı dayat
    rec.hpFixAt = now;
    mpSendTo(rec.id, { t: 'pd', dmg: 0, head: false, kn: '', kt: rec.team === 'blue' ? 'red' : 'blue',
      kid: 'force', w: 'rifle', ahp: rec.hp, aar: typeof rec.ar === 'number' ? rec.ar : 0 });
  }
  if (typeof m.ar === 'number' && (typeof rec.ar !== 'number' || m.ar < rec.ar)) rec.ar = m.ar;
  m.hp = rec.hp;
  m.ar = rec.ar;
}
function mpHostDamageGuest(rec, dmg, head, weaponId, killerName, killerTeam, kid, noScope, throughSmoke, blind, hit, byBot) {
  if (!rec || !rec.team || rec.dead) return;
  if (roundFrozen() || (casualOn() && !rec.joined)) return;
  if (rec.buying && performance.now() < rec.buyUntil) return;
  if (!duelMap() && performance.now() - (rec.hpAt || 0) < SPAWN_PROTECT * 1000) return;
  if (typeof rec.hp !== 'number') rec.hp = 100;
  if (typeof rec.ar !== 'number') rec.ar = 0;
  var aKey = kid === mpSelfId ? meKey() : (kid && mpGuests[kid] ? recKey(mpGuests[kid]) : 'b:' + (killerName || '?') + '|' + (killerTeam || '?'));
  var kn = killerName || txtNet('OYUNCU'), kt = killerTeam || 'red', own = kt === rec.team;      // own: takım arkadaşı vurdu
  if (!own) assistRecord(rec.id, aKey, killerName || txt('OYUNCU'), Math.min(dmg, Math.max(0, rec.hp)));
  if (rec.avatar) spawnBlood({ x: rec.avatar.group.position.x, y: rec.avatar.group.position.y + (head ? 1.5 : 1.05), z: rec.avatar.group.position.z }, !!head, false);
  var cut = splitHit(rec.ar, rec.helmet, dmg, head, weaponId, byBot);
  rec.ar -= cut.armor;
  rec.hp = hpLeft(rec.hp, cut.hp);
  if (rec.last) { rec.last.hp = rec.hp; rec.last.ar = rec.ar; }
  if (rec.hp > 0) return;
  rec.dead = true; rec.deadAt = performance.now(); rec.deathHit = packHit(hit);
  recDied(rec);
  if (duelMap()) duelNoteDeath();
  if (rec.last) tacDeath(rec.team, rec.last.x, rec.last.z);
  if (rec.avatar) {
    rec.avatar.hp = 0;
    if (rec.avatar.state === 'alive') {
      rec.avatar.state = 'falling'; rec.avatar.fallT = 0; rec.avatar.dead = true;
      rec.avatar.deathHit = hit || null;
    }
    spawnBlood({ x: rec.avatar.group.position.x, y: rec.avatar.group.position.y + 1.2, z: rec.avatar.group.position.z }, !!head, true);
  }
  var aw = assistWinner(rec.id, aKey);
  if (aw) giveAssist(aw.k);
  var isSelf = !!kid && kid === mpSelfId;
  var feedId = killWeapon(weaponId, kid);
  addKillFeed(kn, recName(rec), kt, rec.team, !!head, isSelf, feedId, !!noScope, !!throughSmoke, !!blind);
  if (isSelf) countMyKill(head, own, weaponId);
  else creditKill(aKey, kn, kt, own ? -1 : 1, weaponId);
  if (!own) addTeamScore(kt, 1);
  if (mpRole === 'host' && mpConnected) mpBroadcastKf(kn, kt, recName(rec), rec.team, head, kid || null, rec.id, feedId, noScope, throughSmoke, !!blind);
}

// Ana makine hasarı uyguladıktan sonra konuğa otoriter can değerini de yollar:
// konuk donmuş/alt-tab olsa bile gerçek canı ve ölümü budur.
// hit: merminin girdiği nokta ve yönü (makeHit); ölürse gövdesi ona göre düşer
function mpSendAuthPd(rec, dmg, head, weaponId, killerName, killerTeam, kid, noScope, throughSmoke, blind, hit, byBot) {
  if (!rec || !rec.id) return;
  mpHostDamageGuest(rec, dmg, head, weaponId, killerName, killerTeam, kid, noScope, throughSmoke, blind, hit, byBot);
  mpSendTo(rec.id, { t: 'pd', dmg: dmg, head: !!head, kn: killerName || txtNet('OYUNCU'), kt: killerTeam,
    kid: kid || null, w: weaponId, ns: !!noScope, sm: !!throughSmoke, bl: !!blind,
    ahp: typeof rec.hp === 'number' ? rec.hp : 100, aar: typeof rec.ar === 'number' ? rec.ar : 0 });
}
// Vuruşlar oda sahibine geliş sırasıyla işlenir. Vuran o sırada ölmüşse mermisi sayılmaz: iki kişi birbirini aynı anda öldüremez
function mpLateHit(rec) { return !!rec.dead || rec.hp === 0 || (casualOn() && round.on && !rec.joined); }
function mpHostHandleMessage(rec, m) {
  if (m.t === 'ch') {
    var cmsg = chatSanitize(m.m);
    if (!cmsg) return;
    var cmode = m.md === 'all' ? 'all' : 'team';
    mpChatRelay(rec.team, rec.name || txt('OYUNCU'), cmode, cmsg, rec.id);
    if (cmode === 'all' || (rec.team || null) === mySide()) {
      chatAddLine(rec.name || txt('OYUNCU'), rec.team, cmsg, cmode, false);
    }
    return;
  }
  if (m.t === 'team') { if (m.team === 'spec') mpHostWatch(rec); else mpHostAssignTeam(rec, m.team); return; }
  if (m.t === 'png') { mpSendTo(rec.id, { t: 'pong', ts: m.ts }); return; }
  if (m.t === 'pong') {
    if (typeof m.ts === 'number') rec.ping = Math.max(1, Math.round(performance.now() - m.ts));
    return;
  }
  if (m.t === 'buy' || m.t === 'take') rec.hitShots = null;      // yeni silah dolu gelir: hit-check.js
  if (mpHostCasualMsg(rec, m)) return;           // casual-sync.js
  if (m.t === 'st') {
    if (rec.watch) return;              // yolda kalmış paket
    if (casualOn() && round.on && m.rp !== mpLife(rec.ctlSeq)) return;        // önceki turdan ya da bot devralmadan önceden kalan paket
    var first = !rec.stAt;
    hitNoteGuest(rec, m);
    rec.stAt = performance.now();
    if (first && !rec.joined && casualOn() && round.on && round.phase === 'freeze') { mpHostJoinRound(rec); return; }      // tur başı beklemesine yetişti
    if (!m.ok) {                          // güvenli kanaldan bir mesaj yolda: şimdilik yalnız konum
      if (rec.last) ['x', 'y', 'z', 'ya', 'pi', 'c', 'T', 'at', 'clk'].forEach(function (f) { rec.last[f] = m[f]; });
      if (rec.avatar) mpRemoteMove(rec.avatar, m);
      return;
    }
    rec.last = m;
    rec.blind = !!m.fb;
    mpHostTrackBuying(rec, !!m.bz);
    mpHostSyncGuestHp(rec, m);
    m.zm = rec.zm | 0; m.kn = rec.kn | 0; m.ag = rec.ag | 0;
    if (rec.avatar) mpRemoteUpdate(rec.avatar, m);
    return;
  }
  if (m.t === 'in') { rec.inAt = performance.now(); return; }        // yüklemesi bitti: game/match/warmup.js
  if (m.t === 'zm') { rec.zm = Math.max(0, Math.min(2, m.z | 0)); return; }        // dürbününü açtı ya da kapattı
  if (m.t === 'kn') { rec.kn = knifeClean(m.k); return; }        // envanterden bıçak seçti
  if (m.t === 'ag') { rec.ag = agentClean('blue', m.a & 7) + agentClean('red', m.a >> 3 & 7) * 8; return; }        // ajan seçti
  if (m.t === 'hs') {
    mpHeadshotCue(m.x, m.y, m.z);
    if (mpRole === 'host') mpBroadcast(m, rec.id);
    return;
  }
  if (m.t === 'sw') {
    var swId = resolveHeldItemId(m.w);
    rec.pendingW = swId;
    if (rec.last) { rec.last.w = swId; rec.last.rl = 0; }      // yarım kalan şarjör eski silahındı
    if (rec.avatar) mpApplyRemoteWeapon(rec.avatar, swId, !m.inst && rec.avatar.state === 'alive');
    mpBroadcast({ t: 'sw', frm: rec.id, w: swId, inst: m.inst ? 1 : 0 }, rec.id);
    return;
  }
  if (m.t === 'me') {
    m.frm = rec.id;
    mpBroadcast(m, rec.id);
    mpShowRemoteMelee(m, rec.avatar);
    return;
  }
  if (m.t === 'pf') {
    boughtUsed(rec.bought, m.w);
    hitShot(rec, m);
    m.frm = rec.id;
    mpBroadcast(m, rec.id);
    mpShowRemoteShot(m, rec.avatar);
    if (rec.team) botHear(rec.team, +m.x || 0, +m.z || 0, shotRange(m.w || 'rifle'), 'shot', rec.avatar ? rec.avatar.id : rec.id);
    return;
  }
  if (m.t === 'gn') {
    if (mpOldRound(m)) return;
    m.frm = rec.id;
    if (rec.ctrl && rec.ctrl.kit && rec.ctrl.kit.nades[m.ty] > 0) rec.ctrl.kit.nades[m.ty]--;
    mpApplyGrenade(m);
    mpBroadcast(m, rec.id);
    return;
  }
  if (m.t === 'bd') {
    if (!startedOnce || mpLateHit(rec)) return;
    var bt = null;
    for (var i = 0; i < targets.length; i++) {
      if (targets[i].id === m.id && !targets[i].isRemote && !targets[i].isGhost) { bt = targets[i]; break; }
    }
    if (!bt || bt.state !== 'alive' || !canHurt(rec.team, bt.team)) return;
    var bj = hitJudge(rec, m, 'b:' + m.id);      // hit-check.js
    if (!bj) return;
    damageTarget(bt, bj.dmg, bj.head, false, rec.team, recName(rec), m.w || 'rifle', !!m.ns, !!m.sm, 'p:' + rec.id, unpackHit(m.h));
    var killed = bt.state !== 'alive';
    mpSendTo(rec.id, { t: 'ba', id: m.id, killed: killed && bt.team !== rec.team ? 1 : 0, head: !!bj.head });
    if (killed) mpBroadcastKf(recName(rec), rec.team, bt.name, bt.team, bj.head, rec.id, null, killWeapon(m.w || 'rifle', rec.id), m.ns, m.sm, !!m.bl);
    return;
  }
  if (m.t === 'pd') {
    if (!startedOnce || mpLateHit(rec)) return;
    if (!m.to || m.to === mpSelfId) {
      if (!canHurt(rec.team, player.team)) return;
      var pj = hitJudge(rec, m, 'me');
      if (!pj) return;
      var was = player.hp > 0, ownHit = rec.team === player.team;
      player.lastHit = unpackHit(m.h);
      hurtPlayer(pj.dmg, pj.head, m.w, recKey(rec), recName(rec), rec.team);
      if (was && player.hp <= 0) {
        creditKill(recKey(rec), recName(rec), rec.team, ownHit ? -1 : 1, m.w);
        var kn = recName(rec), fw = killWeapon(m.w || 'rifle', rec.id);
        addKillFeed(kn, myName(), rec.team, player.team, pj.head, true, fw, !!m.ns, !!m.sm, !!m.bl);
        if (!ownHit) addTeamScore(rec.team, 1);
        mpBroadcastKf(kn, rec.team, myName(), player.team, pj.head, rec.id, mpSelfId, fw, m.ns, m.sm, !!m.bl);
      }
    } else {
      var tg = mpGuests[m.to];
      var tj = tg && canHurt(rec.team, tg.team) && hitJudge(rec, m, 'p:' + m.to);
      if (tj) {
        mpSendAuthPd(tg, tj.dmg, tj.head, m.w || 'rifle', recName(rec), rec.team, rec.id, !!m.ns, !!m.sm, !!m.bl, unpackHit(m.h));
      }
    }
    return;
  }
  if (m.t === 'dth') {
    if (!startedOnce) return;
    var victim = mpGuests[rec.id];
    if (!victim) return;
    var kt = m.kt === 'blue' ? 'blue' : 'red';
    var ownKill = kt === victim.team;
    if (ownKill && m.kid === victim.id && m.w === 'he') {       // kendi bombasıyla öldü: ölümü can paketinden işlenir, burada yalnız satırı yazılır
      var sn = recName(victim);
      addKillFeed(sn, sn, kt, kt, false, false, 'he');
      mpBroadcastKf(sn, kt, sn, kt, false, null, victim.id, 'he');
      return;
    }
    if (ownKill && (!m.kid || m.kid === victim.id || !friendlyFire)) return;
    if (victim.dead) return;         // ana makine ölümü zaten işledi, çift sayma
    victim.dead = true; victim.deadAt = performance.now(); victim.deathHit = null;
    recDied(victim);
    if (duelMap()) duelNoteDeath();
    if (victim.last) tacDeath(victim.team, victim.last.x, victim.last.z);
    if (typeof victim.hp !== 'number' || victim.hp > 0) victim.hp = 0;
    if (victim.last) victim.last.hp = 0;
    if (victim.avatar && victim.avatar.state === 'alive') { victim.avatar.state = 'falling'; victim.avatar.fallT = 0; victim.avatar.dead = true; victim.avatar.deathHit = unpackHit(m.h) || (victim.last && unpackHit(victim.last.dh)); }
    var dk = m.kid === mpSelfId ? myName() : m.kid && mpGuests[m.kid] ? recName(mpGuests[m.kid]) : m.kn || 'BOT', dw = killWeapon(m.w || 'rifle', m.kid);      // bombayı atan belliyse onun adı
    addKillFeed(dk, recName(victim), kt, victim.team, m.head, !!(m.kid === mpSelfId), dw, !!m.ns, !!m.sm, !!m.bl);
    if (!ownKill) addTeamScore(kt, 1);
    if (m.kid === mpSelfId) countMyKill(m.head, ownKill, m.w);
    else creditKill(m.kid && mpGuests[m.kid] ? recKey(mpGuests[m.kid]) : null, m.kid && mpGuests[m.kid] ? recName(mpGuests[m.kid]) : m.kn, kt, ownKill ? -1 : 1, m.w);
    mpBroadcastKf(dk, kt, recName(victim), victim.team, m.head, m.kid || null, victim.id, dw, m.ns, m.sm, !!m.bl);
    return;
  }
  if (m.t === 'play') {
    // Konuk maça girmek istiyor: maç sürüyorsa başlatma paketini yeniden gönder
    if (!mpStarted) return;
    if (rec.watch) { mpHostShowMatch(rec); mpBroadcastRoster(); return; }
    if (!rec.team) mpHostAssignTeam(rec, 'blue');
    if (!rec.avatar) rec.avatar = mpMakePlayerAvatar(rec.id, rec.name, rec.team);
    mpSendTo(rec.id, mpStartPayload());
    mpBroadcastRoster();
    rebuildHittables();
    mpHostJoinRound(rec);
    return;
  }
  if (m.t === 'bye') { mpHostDropGuest(rec, null, false, true); return; }
}
function mpHostStartAll() {
  if (mpRole !== 'host') return;
  mpKnown = {};
  var counts = mpHostTeamCounts(null);
  for (var id in mpGuests) {
    var g = mpGuests[id];
    g.kills = 0; g.deaths = 0; g.assists = 0; g.mvp = g.k0 = 0;      // yeni maç: tablo ve can sıfırdan
    g.hp = null; g.dead = false; g.last = null; g.buying = false; g.buyUntil = 0;
    g.joined = false; g.nextTeam = ''; g.at = null; g.stAt = 0; g.helmet = true; g.cash = CASH_START; g.ctrl = null; g.ctlSeq = 0;      // casual
    if (g.watch) continue;
    if (!g.team) {
      var wanted = counts.blue <= counts.red ? 'blue' : 'red';
      mpHostAssignTeam(g, wanted);
      counts = mpHostTeamCounts(null);
    }
    if (!g.avatar) g.avatar = mpMakePlayerAvatar(g.id, g.name, g.team);
  }
  mpStarted = true;
  for (var id2 in mpGuests) {
    mpSendTo(id2, mpStartPayload());
  }
  mpBroadcastRoster();
  rebuildHittables();
}
function mpHostEndAll(reason) {
  if (mpRole !== 'host') return;
  mpStarted = false;
  mpBroadcast({ t: 'end', sc: { blue: matchScore.blue, red: matchScore.red }, r: reason || txtNet('Maç bitti') });
}
function mpHostLobbyAll() {
  if (mpRole !== 'host') return;
  mpStarted = false;
  mpKnown = {};
  mpBroadcast({ t: 'lobby' });
}
