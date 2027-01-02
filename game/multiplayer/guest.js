/* BASIC-STRIKE · Çok oyunculu: konuk
   Ana makineden gelen mesajlar ve takım seçimi. */
'use strict';

// ---------- KONUK ----------
var mpProbeTimer = 0, mpHelloSent = false;

function mpGuestSendHello(pass) {
  if (mpHelloSent || mpRole !== 'guest') return;
  mpHelloSent = true;
  if (mpProbeTimer) { clearTimeout(mpProbeTimer); mpProbeTimer = 0; }
  mpJoinPassVal = mpSanitizePass(pass);
  mpSendHost({ t: 'hello', v: NET_VER, cid: mpSelfId, av: currentAvatarId(), name: userName, pass: mpJoinPassVal });
  mpSetStatus(txt('Bağlandı. Lobi bilgisi ve takım kartları geliyor…'));
}
// again: oda sahibi kopmuştu, aynı odaya yeniden bağlanılıyor; eski bağlantı yenisi açılana kadar durur
function mpGuestAttach(conn, again) {
  if (!again) mpHostConn = conn;
  var opened = false, closed = false;
  mpAttachEvents(conn, function () {
    if (opened) return;
    opened = true;
    if (again) {
      if (!mpWait || mpWait.tryConn !== conn) { mpConnClose(conn); return; }
      var oldConn = mpHostConn;
      mpHostConn = conn;
      if (oldConn !== conn) mpConnClose(oldConn);
    }
    mpConnected = true;
    mpKicked = false;
    mpHostLastSeen = performance.now();
    mpHelloSent = false;
    // yerel maç açıksa kapat: bağlanılan ana makinenin maçı temiz bir lobiden başlasın
    if (startedOnce && !mpMatchEntered) toLobby();
    if (mpProbeTimer) clearTimeout(mpProbeTimer);
    // önce lobi şifreli mi diye sor; şifresizse hiç şifre istemeden gir
    mpSendHost({ t: 'probe' });
    mpSetStatus(txt('Bağlandı. Lobi bilgisi alınıyor…'));
    mpProbeTimer = setTimeout(function () {
      mpProbeTimer = 0;
      mpGuestSendHello('');
    }, 4000);
    mpApplyMpLocks(); mpRenderRoster();
  }, function (d) {
    if (conn !== mpHostConn) return;
    mpHostLastSeen = performance.now();
    var m = mpParse(d);
    if (!m || mpRole !== 'guest') return;
    if (m.t === 'away') { mpWaitBegin(false); return; }                             // sekmesi kapanmak üzere, belki vazgeçer
    if (m.t === 'gone') { mpHostLost(txt('Oda sahibi oyunu kapattı.')); return; }        // sekmesi kapandı
    if (mpWait) mpWaitHeard(m, conn);
    mpGuestHandleMessage(m);
  }, function () {
    if (closed) return;
    closed = true;
    if (conn === mpHostConn) mpHostLost(txt('Lobi sahibiyle bağlantı kapandı.'));
  });
}
function mpShowTeamPick(show) {
  if (!mpTeamPickEl) return;
  mpTeamPickEl.classList.toggle('on', !!show);
  if (show && mpTeamPickStatusEl) mpTeamPickStatusEl.textContent = '';
}
function mpGuestChooseTeam(team) {
  if (mpRole !== 'guest') return;
  if (team !== 'blue' && team !== 'red') return;
  if (matchOn()) { chooseSide(team); return; }          // maç sürerken: game/match/sides.js
  var acts = mpTeamPickEl ? mpTeamPickEl.querySelectorAll('.mtp-team') : [];
  for (var i = 0; i < acts.length; i++) acts[i].classList.toggle('sel', acts[i].getAttribute('data-team') === team);
  for (var t = 0; t < teamBtns.length; t++) teamBtns[t].classList.toggle('sel', teamBtns[t].getAttribute('data-team') === team);
  if (mpTeamPickStatusEl) mpTeamPickStatusEl.textContent = txt('Gönderildi. Lobi sahibinin onayı bekleniyor…');
  if (mpRosterEl) {
    var rbs = mpRosterEl.querySelectorAll('.mpteamsw button');
    for (var j = 0; j < rbs.length; j++) {
      if (rbs[j].getAttribute('data-cid') === mpSelfId) {
        rbs[j].classList.toggle('on', rbs[j].getAttribute('data-team') === team);
      }
    }
  }
  mpSendHost({ t: 'team', team: team });
}
function mpGuestHandleMessage(m) {
  if (m.t === 'ch') {
    var gmsg = chatSanitize(txtOpen(m.m));
    if (!gmsg) return;
    var gmode = m.md === 'all' ? 'all' : 'team';
    chatAddLine(m.nm || txt('OYUNCU'), m.tm === 'red' || m.tm === 'blue' ? m.tm : null, gmsg, gmode, false);
    return;
  }
  if (m.t === 'sys') {
    chatAddSystem(m.m || '');
    return;
  }
  if ((m.t === 'welcome' || m.t === 'passreq') && m.v !== NET_VER) {
    mpKicked = true;
    mpCleanup();
    mpSetStatus(txt('Oda sahibinin oyunu başka sürüm. İkinizde de aynı oyun dosyaları olmalı.'), true);
    return;
  }
  if (m.t === 'welcome') {
    mpHostId = m.hostId || null;
    mpRoomNameView = m.room ? String(m.room).slice(0, 20) : '';
    mpRoomLockedView = !!m.locked;
    if (m.cfg) mpApplyHostCfg(m.cfg);
    if (typeof m.balance === 'boolean') mpBalance = m.balance;
    mpRosterCache = (m.roster && m.roster.players) ? m.roster.players : [];
    mpStarted = !!m.started;
    mpAssignedTeam = m.team || null;
    if (!mpStarted && startedOnce && mpMatchEntered) toLobby();      // sahibi maçsız döndü
    mpRenderRoster(); mpApplyMpLocks();
    var lbl = (mpRoomNameView ? txt('"{0}" lobisine', mpRoomNameView) : txt('Lobiye')) + (mpRoomLockedView ? txt(' (şifreli)') : '');
    if (!mpAssignedTeam && !m.watch) {
      mpShowTeamPick(true);
      mpSetStatus(txt('{0} bağlandın. {1}', lbl, (mpStarted ? txt('Maç sürüyor, takımın atanıyor…') : txt('Kartlardan takımını seç.'))));
    } else {
      mpShowTeamPick(false);
      mpSetStatus(txt('{0} bağlandın. {1}', lbl, (mpStarted ? txt('Maç sürüyor; doğrudan katılıyorsun…') : txt('Lobi sahibi maçı başlatacak.'))));
    }
    return;
  }
  if (m.t === 'auth') {
    mpKicked = true;
    mpCleanup();
    mpSetStatus(m.m || txt('Lobi şifresi hatalı. Lobi sahibinden doğru şifreyi al.'), true);
    return;
  }
  if (m.t === 'passreq') {
    if (mpHelloSent) return;
    if (mpProbeTimer) { clearTimeout(mpProbeTimer); mpProbeTimer = 0; }
    if (!m.locked) { mpGuestSendHello(''); return; }
    if (mpJoinPassVal) { mpGuestSendHello(mpJoinPassVal); return; }      // yeniden bağlanırken şifreyi tekrar sorma
    var roomName = m.room ? String(m.room).slice(0, 20) : '';
    mpAskOpen('pass', {
      title: txt('ŞİFRE GEREKLİ'),
      sub: txt('{0} şifreli. Odayı kuran arkadaşından aldığın şifreyi yaz.', (roomName ? txt('"{0}" odası', roomName) : txt('Bu oda'))),
      showName: false, showPass: true, ok: txt('BAĞLAN')
    }, function (vals) {
      if (mpRole !== 'guest') { mpSetStatus(txt('Bağlantı kesildi; tekrar KODLA BAĞLAN dene.'), true); return; }
      if (!vals) {
        mpKicked = true;
        mpCleanup();
        mpSetStatus(txt('Giriş iptal edildi. Şifreli lobiye şifre olmadan girilmez.'), true);
        return;
      }
      mpGuestSendHello(vals.pass);
    });
    return;
  }
  if (m.t === 'assigned') {
    mpSideAssigned(m);                       // game/match/sides.js
    if (m.watch) { mpSetStatus(txt('İzleyicisin. Oyunda {0} ile takım seçebilirsin.', bindLabel('side'))); return; }
    mpSetStatus((txtOpen(m.note) || (txt('Takımın: {0}', mpTeamLabel(mpAssignedTeam)))) + (mpStarted ? '' : txt(' · Lobi sahibi maçı başlatacak.')));
    return;
  }
  if (m.t === 'roster') {
    mpRosterCache = m.players || [];
    if (typeof m.balance === 'boolean') mpBalance = m.balance;
    mpRenderRoster(); mpApplyMpLocks();
    return;
  }
  if (m.t === 'cfg') { mpApplyHostCfg(m); return; }
  if (m.t === 'png') { mpSendHost({ t: 'pong', ts: m.ts }); return; }
  if (m.t === 'pong') {
    if (typeof m.ts === 'number') mpPingMs = Math.max(1, Math.round(performance.now() - m.ts));
    return;
  }
  if (m.t === 'pings') { mpPingMap = m.p || {}; return; }
  if (m.t === 'start') {
    mpApplyHostCfg(m);
    if (m.balance !== undefined) mpBalance = !!m.balance;
    mpStarted = true;
    mpShowTeamPick(false);
    mpSetStatus(txt('Maç başlıyor…'));
    mpAllowGuestStart = true;
    var entered = false, already = startedOnce && !matchEnded && mpMatchEntered;
    try { entered = mpStartNetMatch(); } catch (se) { entered = false; }
    mpAllowGuestStart = false;
    if (!entered || !startedOnce) {
      // Başlatma bir nedenle yarıda kaldıysa takılıp kalma; ana makineden tekrar iste
      mpSetStatus(txt('Maça giriş tamamlanamadı, lobi sahibinden tekrar isteniyor…'), true);
      setTimeout(function () {
        if (mpRole === 'guest' && mpStarted && !startedOnce) mpSendHost({ t: 'play' });
      }, 1200);
    } else if (currentMap && currentMap.duel && !(already && duelSwap === (m.dswap ? 1 : 0) && duelRound === (m.dround || 1))) {
      duelSwap = m.dswap ? 1 : 0;
      duelRound = m.dround || 1;
      duelRoundOver = false; duelEndT = 0;
      rebuildMapSpawns();
      respawn();
      duelHoldStart();
    }
    return;
  }
  if (m.t === 'duel') {
    duelSwap = m.swap ? 1 : 0;
    duelRound = m.round || (duelRound + 1);
    duelRoundOver = false; duelEndT = 0;
    clearEffects();                       // önceki turdan kalan bomba, sis, iz kalmasın
    rebuildMapSpawns();
    for (var duId in mpAvatars) {
      var duAv = mpAvatars[duId];
      var duSp = teamSpawnDef(duAv.team);
      netReset(duAv);
      duAv.group.position.set(duSp.x, 0, duSp.z);
      duAv.group.rotation.set(0, duSp.yaw || 0, 0);
      duAv.state = 'alive'; duAv.dead = false; duAv.fallT = 0;
      if (duAv.rag) endRagdoll(duAv);
      if (!duAv.group.parent) { scene.add(duAv.group); rebuildHittables(); }
      duAv.group.visible = true;
      duAv.hp = 100; duAv.armor = 100;
      setAvatarGunVisible(duAv, true);
      drawBotBar(duAv);
    }
    respawn();
    duelHoldStart();
    chatAddSystem(txt('Tur {0} · doğuşlar yer değiştirdi', duelRound));
    return;
  }
  if (mpGuestCasualMsg(m)) return;            // casual-sync.js
  if (m.t === 'wd') { mpWorldUpdate(m); return; }
  if (m.t === 'sw') {
    var swAv = m.frm ? mpAvatars[m.frm] : null;
    if (swAv) mpApplyRemoteWeapon(swAv, m.w, !m.inst && swAv.state === 'alive');
    return;
  }
  if (m.t === 'me') { mpShowRemoteMelee(m, m.frm ? mpAvatars[m.frm] : null); return; }
  if (m.t === 'hs') { mpHeadshotCue(m.x, m.y, m.z); return; }
  if (m.t === 'as') { if (typeof m.n === 'number') stats.assists = m.n; return; }
  if (m.t === 'pf') { mpShowRemoteShot(m, m.frm ? mpAvatars[m.frm] : null); return; }
  if (m.t === 'gn') { mpApplyGrenade(m); return; }
  if (m.t === 'kf') { mpApplyKf(m); return; }
  if (m.t === 'pd') {
    if (watching || !m.kid || m.kid === mpSelfId) return;
    player.lastHit = unpackHit(m.h);
    if (typeof m.ahp === 'number') {
      // ana makine otoriter can yolladı: hasarı yeniden uygulama, canı birebir eşitle
      // (doğuş koruması yalnızca ana makinede tutulur; buradaki yerel koruma pencere farkı yüzünden
      //  paketi yutarsa senkron kayar ve oyuncu ana makinede ölümsüz görünür)
      if (player.hp <= 0 && m.ahp > 0) return;   // ölüm sonrası gelen bayat paket: ölüyü diriltmesin
      var prevAhp = player.hp;
      player.hp = Math.max(0, m.ahp);
      if (typeof m.aar === 'number') player.armor = Math.max(0, m.aar);
      if (player.hp < prevAhp) {
        spawnBlood({ x: player.x, y: player.y + 1.05, z: player.z }, !!m.head, false);
        dmgFlashT = 0.55;
        if (dmgFlashEl) dmgFlashEl.style.opacity = '0.5';
        playHurt();
      }
      updateHudHealth();
      if (player.hp <= 0 && prevAhp > 0) {
        spawnBlood({ x: player.x, y: player.y + 1.2, z: player.z }, !!m.head, true);
        playerDie();
      }
      return;
    }
    var wasAlive = player.hp > 0;
    hurtPlayer(m.dmg, m.head, m.w, m.kid ? 'p:' + m.kid : null, m.kn, m.kt);
    if (wasAlive && player.hp <= 0) {
      mpSendHost({ t: 'dth', kn: m.kn || txtNet('OYUNCU'), kt: m.kt || 'red', kid: m.kid || null, head: !!m.head, w: m.w || 'rifle', ns: !!m.ns, sm: !!m.sm, bl: !!m.bl, h: m.h || null });
    }
    return;
  }
  if (m.t === 'ba') {
    if (m.killed) playKill(); else playDink(m.head);
    return;
  }
  if (m.t === 'full') {
    mpKicked = true;
    mpCleanup();
    mpShowTeamPick(false);
    mpSetStatus(txt('Lobi dolu: {0}', (txtOpen(m.m) || txt('Bu harita 1v1, başka oyuncu alınmıyor.'))), true);
    return;
  }
  if (m.t === 'kick' || m.t === 'ban') {
    mpKicked = true;
    var wasPlaying = startedOnce && overlayMode === 'playing';
    mpCleanup();
    mpShowTeamPick(false);
    if (wasPlaying) toLobby();
    mpSetStatus((m.t === 'ban' ? txt('Bu lobiden yasaklandın: ') : txt('Lobiden atıldın: ')) +
      (txtOpen(m.m) || '') + (m.t === 'kick' ? txt(' Tekrar bağlanabilirsin.') : ''), m.t === 'ban');
    return;
  }
  if (m.t === 'lobby') {
    if (startedOnce) toLobby();
    mpStarted = false;
    mpApplyMpLocks();                      // düğme 'MAÇA KATIL'da kalmasın
    mpSetStatus(txt('Lobidesin. Lobi sahibi maçı başlatacak.'));
    return;
  }
  if (m.t === 'end') {
    matchScore.blue = m.sc ? m.sc.blue : matchScore.blue;
    matchScore.red = m.sc ? m.sc.red : matchScore.red;
    mpStarted = false;                     // açık kalırsa konuk kendi başına maç başlatabilir
    endMatch(txt('Lobi sahibi bitirdi: {0}', (txtOpen(m.r) || txt('maç bitti'))));
    mpSetStatus(txt('Maç bitti. Lobi sahibi lobiye döndüğünde yeni maç başlatabilir.'));
    mpApplyMpLocks();
    return;
  }
  if (m.t === 'bye') { mpOnDisconnect(txt('Lobi sahibi lobiden ayrıldı.')); return; }
}
