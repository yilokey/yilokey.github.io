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
  addKillFeed(m.kn || 'BOT', m.vn || 'OYUNCU', m.kt || 'blue', m.vt || 'red', !!m.head,
    (m.kid && m.kid === mpSelfId) || (m.vid && m.vid === mpSelfId), m.w || null, !!m.ns, !!m.sm, !!m.bl);
  if (m.kid && m.kid === mpSelfId) {
    stats.kills++; if (m.head) stats.headshots++;
    playKill(); updateHudScore();
  }
}
function mpBroadcastKf(kn, kt, vn, vt, head, kid, vid, weaponId, noScope, throughSmoke, blind) {
  if (mpRole !== 'host' || !mpConnected) return;
  mpBroadcast({ t: 'kf', kn: kn || 'BOT', kt: kt || 'blue', vn: vn || 'OYUNCU', vt: vt || 'red',
    head: !!head, kid: kid || null, vid: vid || null, w: weaponId || null, ns: !!noScope, sm: !!throughSmoke, bl: !!blind });
}

function mpStartNetMatch() {
  // aynı ağ maçına zaten girildiyse yeniden başlatma (istatistik/doğuş sıfırlanmasın);
  // maç bittiyse ya da bu oturumda henüz girilmediyse (yerel maç dahil) temiz başlat
  if (startedOnce && !matchEnded && mpMatchEntered) return true;
  return startMatch();
}

function mpWorldUpdate(m) {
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
      if (!gh) { gh = mpMakeGhost(b); mpBotGhosts[b.id] = gh; botsChanged = true; }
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
  if (m.sc) {
    matchScore.blue = m.sc.blue; matchScore.red = m.sc.red;
    updateTeamScoreHud();
  }
  if (typeof m.tl === 'number' && m.tl > 0) matchTimeLeft = m.tl;
}
function mpPlayerState() {
  var st = { x: +player.x.toFixed(2), y: +player.y.toFixed(2), z: +player.z.toFixed(2),
    ya: +player.yaw.toFixed(3), pi: +player.pitch.toFixed(3), c: +player.crouch.toFixed(2),
    hp: Math.round(player.hp), ar: Math.round(player.armor), w: heldItemId(), g: scopeLevel,
    rl: reloading ? (reloadEmpty ? 2 : 1) : 0, rt: reloading ? +reloadTime().toFixed(2) : 0,       // 1: yalnız şarjör, 2: silah boş; rt: geçen süre
    fb: flashBlindT > 0 ? 1 : 0, bz: buyShield() ? 1 : 0, pn: nadePrimed() ? 1 : 0 };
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
  if (mpRole === 'guest') {
    mpPlayAcc = 0;
    mpStateAcc += dt;
    if (mpStateAcc < 0.03) return;
    mpStateAcc = 0;
    var st = mpPlayerState();
    st.t = 'st';
    mpSendHost(st);
  } else {
    mpWorldAcc += dt;
    if (mpWorldAcc < 0.03) return;
    mpWorldAcc = 0;
    var bots = [];
    for (var wi = 0; wi < targets.length; wi++) {
      var wb = targets[wi];
      if (wb.isRemote || wb.isGhost) continue;
      bots.push({ id: wb.id, tm: wb.team, nm: wb.name,
        x: +wb.group.position.x.toFixed(2), z: +wb.group.position.z.toFixed(2),
        ya: +wb.group.rotation.y.toFixed(3), st: wb.state,
        hp: Math.round(wb.hp), ar: Math.round(wb.armor), fl: wb.flashT > 0 ? 1 : 0,
        k: wb.kills || 0, d: wb.deaths || 0, as: wb.assists || 0 });
      if (wb.flashT > 0 && wb.shotEnd) bots[bots.length - 1].se = packVec(wb.shotEnd);        // merminin bittiği yer
      if (wb.rl) { bots[bots.length - 1].rl = wb.rl.empty ? 2 : 1; bots[bots.length - 1].rt = +wb.rl.t.toFixed(2); }
      if (wb.state === 'falling' && wb.deathHit) bots[bots.length - 1].dh = packHit(wb.deathHit);
    }
    var players = [{ id: mpSelfId, name: userName || 'ANA MAKİNE', team: player.team }];
    var selfSt = mpPlayerState();
    for (var sk in selfSt) players[0][sk] = selfSt[sk];
    players[0].k = stats.kills; players[0].d = stats.deaths || 0; players[0].as = stats.assists || 0;
    for (var id in mpGuests) {
      var g = mpGuests[id];
      if (!g.team) continue;
      var defW = g.pendingW || (g.avatar && g.avatar.curGunId) || (mapRestricted() ? 'sniper' : 'rifle');
      var gs = g.last ? g.last : (g.avatar ? {
        x: +g.avatar.group.position.x.toFixed(2), y: +g.avatar.group.position.y.toFixed(2),
        z: +g.avatar.group.position.z.toFixed(2),
        ya: +g.avatar.group.rotation.y.toFixed(3), c: 0, pi: 0,
        hp: Math.round(g.avatar.hp), ar: Math.round(g.avatar.armor), w: defW, g: 0, rl: 0
      } : { x: 0, y: 0, z: 0, ya: 0, c: 0, pi: 0, hp: 100, ar: 100, w: defW, g: 0, rl: 0 });
      players.push({ id: id, name: g.name, team: g.team, x: gs.x, y: gs.y || 0, z: gs.z,
        ya: gs.ya || 0, pi: gs.pi || 0, c: gs.c || 0,
        hp: typeof g.hp === 'number' ? g.hp : gs.hp, ar: typeof g.ar === 'number' ? g.ar : gs.ar,
        w: resolveHeldItemId(gs.w !== undefined ? gs.w : defW), g: gs.g || 0, rl: gs.rl | 0, rt: +gs.rt || 0, pn: gs.pn ? 1 : 0,
        k: g.kills || 0, d: g.deaths || 0, as: g.assists || 0,
        dh: g.dead ? (g.deathHit || gs.dh || undefined) : undefined });
    }
    var wd = { t: 'wd', bots: bots, players: players,
      sc: { blue: matchScore.blue, red: matchScore.red },
      tl: timeLimit > 0 ? +matchTimeLeft.toFixed(1) : 0 };
    mpBroadcast(wd);
  }
}
