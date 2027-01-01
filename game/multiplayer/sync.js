/* BASIC-STRIKE · Çok oyunculu: eşzamanlama
   Konum, skor, öldürme akışı ve ping paylaşımı. */
'use strict';

function mpPingFor(id) {
  if (!mpConnected || !mpRole) return null;
  if (!id || id === mpSelfId) return mpRole === 'host' ? 0 : mpPingMs;
  if (mpRole === 'host') {
    var g = mpGuests[id];
    return (g && typeof g.ping === 'number') ? g.ping : null;
  }
  return (typeof mpPingMap[id] === 'number') ? mpPingMap[id] : null;
}

function mpApplyKf(m) {
  if (!m || !startedOnce) return;
  addKillFeed(m.kn || 'BOT', m.vn || txt('OYUNCU'), m.kt || 'blue', m.vt || 'red', !!m.head,
    (m.kid && m.kid === mpSelfId) || (m.vid && m.vid === mpSelfId), m.w || null, !!m.ns, !!m.sm, !!m.bl);
  if (m.kid && m.kid === mpSelfId) countMyKill(m.head, m.kt === m.vt);
}
function mpBroadcastKf(kn, kt, vn, vt, head, kid, vid, weaponId, noScope, throughSmoke, blind) {
  if (mpRole !== 'host' || !mpConnected) return;
  mpBroadcast({ t: 'kf', kn: kn || 'BOT', kt: kt || 'blue', vn: vn || txtNet('OYUNCU'), vt: vt || 'red',
    head: !!head, kid: kid || null, vid: vid || null, w: weaponId || null, ns: !!noScope, sm: !!throughSmoke, bl: !!blind });
}

function mpStartNetMatch() {
  // aynı ağ maçına zaten girildiyse yeniden başlatma (istatistik/doğuş sıfırlanmasın);
  // maç bittiyse ya da bu oturumda henüz girilmediyse (yerel maç dahil) temiz başlat
  if (startedOnce && !matchEnded && mpMatchEntered) return true;
  return startMatch();
}

function mpWorldUpdate(m) {
  if (casualOn()) { if (m.ok) mpRoundClock(m.tl); }
  else if (typeof m.tl === 'number' && m.tl > 0) matchTimeLeft = m.tl;
  if (!m.ok) {                               // güvenli kanaldan bir mesaj yolda: şimdilik yalnız konumlar
    for (var mi = 0; mi < m.players.length; mi++) if (mpAvatars[m.players[mi].id]) mpRemoteMove(mpAvatars[m.players[mi].id], m.players[mi]);
    for (var mb = 0; mb < m.bots.length; mb++) if (mpBotGhosts[m.bots[mb].id]) netPush(mpBotGhosts[m.bots[mb].id], m.bots[mb]);
    return;
  }
  if (m.players) {
    var seenP = {}, added = false;
    for (var pi = 0; pi < m.players.length; pi++) {
      var p = m.players[pi];
      if (!p.id) continue;
      if (p.id === mpSelfId) {               // kendi satırın da ana makinedeki sayılarla aynı kalsın
        if (typeof p.k === 'number' && (stats.kills !== p.k || stats.deaths !== p.d)) {
          stats.kills = p.k; stats.deaths = p.d;
          updateHudScore();
        }
        continue;
      }
      seenP[p.id] = 1;
      var av = mpAvatars[p.id];
      if (!av) {
        av = mpMakePlayerAvatar(p.id, p.name, p.team);
        added = true;
        if (casualOn() && p.hp <= 0) entityHide(av);        // çoktan ölmüş ya da sırasını bekliyor
      }
      av.name = p.name || av.name;
      av.kills = p.k || 0; av.deaths = p.d || 0; av.assists = p.as || 0;
      if (p.team) setAvatarTeam(av, p.team);
      mpRemoteUpdate(av, p);
      if (!mpRemote) mpRemote = av;
    }
    for (var pid in mpAvatars) {
      if (!seenP[pid]) { mpRemoveAvatar(pid); added = true; }
    }
    if (added) rebuildHittables();
  }
  var seen = {};
  var botsChanged = false;
  if (m.bots) {
    for (var gi = 0; gi < m.bots.length; gi++) {
      var b = m.bots[gi];
      seen[b.id] = 1;
      var gh = mpBotGhosts[b.id];
      if (!gh) { gh = mpMakeGhost(b); mpBotGhosts[b.id] = gh; botsChanged = true; if (b.st !== 'alive') entityHide(gh); }
      mpGhostApply(gh, b);
    }
    for (var gid in mpBotGhosts) {
      if (!seen[gid]) {
        mpRemoveEntity(mpBotGhosts[gid]);
        delete mpBotGhosts[gid];
        botsChanged = true;
      }
    }
  }
  if (botsChanged) rebuildHittables();
  if (m.sc && (matchScore.blue !== m.sc.blue || matchScore.red !== m.sc.red)) {
    matchScore.blue = m.sc.blue; matchScore.red = m.sc.red;
    updateTeamScoreHud();
  }
}
// kendi dürbünün: izleyen başkasının dürbünü sayılmaz
function mpZoom() { return player.hp > 0 && !spec.on && !watching ? scopeLevel : 0; }
function mpSendZoom() {                                 // konuk: yalnız değişince
  var z = mpZoom();
  if (mpHostConn && mpHostConn.zmSent !== z && mpConnSend(mpHostConn, { t: 'zm', z: z })) mpHostConn.zmSent = z;
}
// konuk: hangi bıçağı ve ajanları seçtiği, girince ve değişince
function mpSendLooks() {
  if (mpHostConn && (mpHostConn.agSent | 0) !== agentCode() && mpConnSend(mpHostConn, { t: 'ag', a: agentCode() })) mpHostConn.agSent = agentCode();
  if (mpHostConn && (mpHostConn.knSent | 0) !== knifeLook && mpConnSend(mpHostConn, { t: 'kn', k: knifeLook })) mpHostConn.knSent = knifeLook;
}
function mpPlayerState() {
  var at = meAt();                                      // ölünce izlerken: öldüğün yer
  var st = { x: at.x, y: at.y, z: at.z, ya: player.yaw, pi: player.pitch, c: player.crouch,
    hp: Math.round(player.hp), ar: Math.round(player.armor), w: heldItemId(),
    rl: reloading ? (reloadEmpty ? 2 : 1) : 0, rt: reloading ? reloadTime() : 0, rn: reloading ? reloadN : 0,       // 1: yalnız şarjör, 2: silah boş; rt: geçen süre
    fb: flashBlindT > 0 ? 1 : 0, bz: buyShield() ? 1 : 0, pn: nadePrimed() ? 1 : 0, rp: mpLife(ctlSeq) };
  if (player.hp <= 0 && player.deathHit) st.dh = player.deathHit;       // ölüm vuruşu
  return st;
}
function mpPingTick(dt) {
  if (!mpConnected || !mpRole) { mpTickAt = 0; return; }
  var now = performance.now();
  if (mpTickAt && now - mpTickAt > 2000) {
    // bu sekme arka planda uyumuş: sessizlik karşı tarafın suçu değil, süreyi baştan say
    mpHostLastSeen = now;
    for (var wid in mpGuests) mpGuests[wid].lastSeen = now;
    mpPingAcc = 2;
    if (mpRole === 'host') mpShiftClocks(now - mpTickAt);
  }
  mpTickAt = now;
  if (mpRole === 'guest' && !mpWait && mpHostLastSeen && now - mpHostLastSeen > (startedOnce && !matchEnded ? MP_SILENT_MS : 5000)) mpWaitBegin(false);
  mpPingAcc += dt;
  if (mpPingAcc < (mpWait ? 1 : 2)) return;
  mpPingAcc = 0;
  if (mpRole === 'guest') {
    mpSendHost({ t: 'png', ts: now });
    return;
  }
  var stale = [];
  for (var sid in mpGuests) {
    if (mpGuests[sid].id && now - mpGuests[sid].lastSeen > MP_WAIT_S * 1000) stale.push(mpGuests[sid]);
  }
  for (var si = 0; si < stale.length; si++) mpHostDropGuest(stale[si], null, false, true);
  var pings = {};
  pings[mpSelfId] = 0;
  for (var id in mpGuests) {
    mpSendTo(id, { t: 'png', ts: now });
    if (typeof mpGuests[id].ping === 'number') pings[id] = mpGuests[id].ping;
  }
  mpBroadcast({ t: 'pings', p: pings });
  mpHostSendCash();
}
// gönderim zamanı geldi mi: FPS ne olursa olsun saniyede NET_HZ (FPS daha düşükse her karede bir)
function mpNetDue(dt) {
  var step = 1 / NET_HZ;
  mpNetAcc += dt;
  if (mpNetAcc < step - 0.0005) return false;
  mpNetAcc = Math.min(mpNetAcc - step, step);
  return true;
}
function mpNetTick(dt) {
  if (!mpConnected || !mpRole || matchEnded) return;
  if (mpRole === 'guest' && !startedOnce) {
    // maç başladıysa ya da takım atandıysa ana makineden başlatma paketini düzenli olarak iste:
    // tek bir 'start' paketi kaçarsa konuk lobide mahsur kalmasın
    mpPlayAcc += dt;
    if ((mpStarted || mpAssignedTeam) && mpPlayAcc >= 4) { mpPlayAcc = 0; mpSendHost({ t: 'play' }); }
    return;
  }
  if (!startedOnce) return;
  if (mpRole === 'guest') mpPlayAcc = 0;
  if (!mpNetDue(dt)) return;
  if (mpRole === 'guest') { mpSendZoom(); mpSendLooks(); if (!watching) mpSendState(mpPlayerState()); return; }
  var bots = [];
  for (var wi = 0; wi < targets.length; wi++) {
    var wb = targets[wi];
    if (wb.isRemote || wb.isGhost) continue;
    bots.push({ id: wb.id, tm: wb.team, nm: wb.name, x: wb.group.position.x, z: wb.group.position.z, ya: wb.group.rotation.y,
      st: wb.state === 'gone' ? 'rising' : wb.state, w: wb.curGunId, bz: wb.busy ? 1 : 0, pn: wb.netPrime ? 1 : 0, hp: Math.round(wb.hp), ar: Math.round(wb.armor),
      k: wb.kills || 0, d: wb.deaths || 0, as: wb.assists || 0, zm: wb.zoom | 0,
      sh: wb.shots || 0, se: wb.flashT > 0 ? wb.shotEnd : null,             // kaçıncı atışı, merminin bittiği yer
      rl: wb.rl ? (wb.rl.empty ? 2 : 1) : 0, rt: wb.rl ? wb.rl.t : 0, rn: wb.rl ? wb.rl.K.n | 0 : 0,
      dh: wb.state === 'falling' && wb.deathHit ? packHit(wb.deathHit) : null });
  }
  var self = mpPlayerState();
  self.id = mpSelfId; self.name = userName || txt('LOBİ SAHİBİ'); self.team = player.team;
  self.k = stats.kills; self.d = stats.deaths || 0; self.as = stats.assists || 0; self.zm = mpZoom(); self.kn = knifeLook; self.ag = agentCode();
  var players = watching ? [] : [self];
  hitNoteMine(watching ? null : self, bots);            // hit-check.js
  for (var id in mpGuests) {
    var g = mpGuests[id];
    if (!g.team || !g.stAt) continue;                    // henüz oyuna girmemiş oyuncu haritada görünmez
    var defW = g.pendingW || (g.avatar && g.avatar.curGunId) || (mapRestricted() ? 'sniper' : 'rifle');
    var gp = g.avatar ? g.avatar.group : null;
    var gs = g.last || { x: gp ? gp.position.x : 0, y: gp ? gp.position.y : 0, z: gp ? gp.position.z : 0, ya: gp ? gp.rotation.y : 0,
      pi: 0, c: 0, hp: g.avatar ? Math.round(g.avatar.hp) : 100, ar: g.avatar ? Math.round(g.avatar.armor) : 100, w: defW };
    players.push({ id: id, name: g.name, team: g.team, at: gs.at || 0, x: gs.x, y: gs.y || 0, z: gs.z, ya: gs.ya || 0, pi: gs.pi || 0, c: gs.c || 0,
      hp: typeof g.hp === 'number' ? g.hp : gs.hp, ar: typeof g.ar === 'number' ? g.ar : gs.ar,
      w: resolveHeldItemId(gs.w !== undefined ? gs.w : defW), rl: gs.rl | 0, rt: +gs.rt || 0, rn: gs.rn | 0, pn: gs.pn ? 1 : 0,
      k: g.kills || 0, d: g.deaths || 0, as: g.assists || 0, zm: g.dead ? 0 : g.zm | 0, kn: g.kn | 0, ag: g.ag | 0,
      dh: g.dead ? (g.deathHit || gs.dh || null) : null });
  }
  mpSendWorld(players, bots);                 // game/multiplayer/packets.js
}
