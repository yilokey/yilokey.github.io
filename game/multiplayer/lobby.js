/* BASIC-STRIKE · Çok oyunculu: lobi
   Oyuncu listesi, kural paylaşımı, kilitler ve oda adı/şifresi. */
'use strict';

function mpTeamLabel(team) { return team === 'red' ? txt('KIRMIZI') : txt('MAVİ'); }
function mpRulesPayload() {
  return { map: selectedMapId, bots: { blue: matchBots.blue, red: matchBots.red },
    diff: botDifficulty, kill: killLimit, time: timeLimit, balance: mpBalance, ff: friendlyFire, mode: matchMode, goal: roundGoal, warm: warmPack() };
}
// konuğu maça alan mesaj
function mpStartPayload() {
  var m = mpRulesPayload();
  m.t = 'start'; m.dswap = duelSwap; m.dround = duelRound;
  return m;
}
function mpRosterPayload() {
  var players = [];
  if (mpRole === 'host') {
    players.push({ id: mpSelfId, name: userName || txt('ANA MAKİNE'), team: watching ? null : matchTeam, watch: watching, host: true, av: currentAvatarId() });
    for (var id in mpGuests) {
      var g = mpGuests[id];
      players.push({ id: id, name: g.name || txt('OYUNCU'), team: g.team || null, watch: !!g.watch, host: false, av: g.avatarId || '' });
    }
  } else {
    players = mpRosterCache.slice();
  }
  return { t: 'roster', players: players, balance: mpBalance, count: players.length };
}

function mpRenderRoster() {
  if (!mpRosterEl) return;
  var list = [];
  if (mpRole === 'host') {
    list.push({ id: mpSelfId, name: userName || txt('ANA MAKİNE'), team: watching ? null : matchTeam, watch: watching, host: true, av: currentAvatarId() });
    for (var id in mpGuests) {
      var g = mpGuests[id];
      list.push({ id: id, name: g.name || txt('OYUNCU'), team: g.team || null, watch: !!g.watch, host: false, av: g.avatarId || '' });
    }
  } else if (mpRole === 'guest') {
    list = mpRosterCache.slice();
  }
  mpRosterEl.innerHTML = '';
  if (!list.length) {
    var em = document.createElement('div');
    em.className = 'mpempty';
    em.textContent = txt('Lobi bilgisi bekleniyor…');
    mpRosterEl.appendChild(em);
  }
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var row = document.createElement('div');
    var canChangeTeam = (mpRole === 'host' && !p.host) || (mpRole === 'guest' && p.id === mpSelfId);
    row.className = 'mprow' + (p.team === 'red' ? ' red' : '') + (p.id === mpSelfId ? ' self' : '') + (canChangeTeam ? ' manage' : '');
    var avd = avatarById(p.av);
    var avs = document.createElement('span');
    avs.className = 'mpav';
    avs.textContent = avd ? avd.glyph : (p.name || 'O').charAt(0).toUpperCase();
    if (avd) avs.style.background = 'linear-gradient(150deg,' + avd.color + ',#0d1319)';
    row.appendChild(avs);
    var nm = document.createElement('span');
    nm.className = 'mpname';
    nm.textContent = p.name || txt('OYUNCU');
    row.appendChild(nm);
    if (p.host) {
      var tag = document.createElement('span'); tag.className = 'mptag'; tag.textContent = txt('ANA MAKİNE'); row.appendChild(tag);
    }
    if (p.watch) {
      var wt = document.createElement('span'); wt.className = 'mptag'; wt.textContent = txt('İZLEYİCİ'); row.appendChild(wt);
    }
    if (canChangeTeam) {
      var sw = document.createElement('span');
      sw.className = 'mpteamsw';
      var teams = ['blue', 'red'];
      for (var ti = 0; ti < teams.length; ti++) {
        var tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'mtsw' + (p.team === teams[ti] ? ' on' : '');
        tb.setAttribute('data-act', 'team');
        tb.setAttribute('data-team', teams[ti]);
        tb.setAttribute('data-cid', p.id);
        tb.textContent = mpTeamLabel(teams[ti]);
        sw.appendChild(tb);
      }
      row.appendChild(sw);
    } else {
      var tm = document.createElement('span');
      tm.className = 'mpteam';
      tm.textContent = p.team ? mpTeamLabel(p.team) : p.watch ? '' : txt('TAKIM SEÇİYOR');
      row.appendChild(tm);
    }
    if (mpRole === 'host' && !p.host && p.id !== mpSelfId) {
      var acts = document.createElement('span');
      acts.className = 'mpact';
      var kb = document.createElement('button');
      kb.type = 'button'; kb.className = 'mpkick'; kb.setAttribute('data-act', 'kick');
      kb.setAttribute('data-cid', p.id); kb.textContent = 'KICK';
      var bb = document.createElement('button');
      bb.type = 'button'; bb.className = 'mpban'; bb.setAttribute('data-act', 'ban');
      bb.setAttribute('data-cid', p.id); bb.textContent = 'BAN';
      acts.appendChild(kb); acts.appendChild(bb);
      row.appendChild(acts);
    }
    mpRosterEl.appendChild(row);
  }
  if (mpRole === 'host' && list.length === 1) {
    var wait = document.createElement('div');
    wait.className = 'mpempty';
    wait.textContent = txt('Katılan arkadaşların burada görünecek.');
    mpRosterEl.appendChild(wait);
  }
  if (mpRosterCountEl) mpRosterCountEl.textContent = txt('{0} OYUNCU', list.length);
  syncLobbyStage();
  mpSyncRoomView();
}
function mpApplyHostCfg(m) {
  if (!m) return;
  var newMap = false;
  warmNet = m.warm || null;
  if (m.mode === 'dm' || m.mode === 'casual') matchMode = m.mode;
  if (ROUND_GOALS.indexOf(m.goal) >= 0) roundGoal = m.goal;
  if (m.map && MAP_DEFS[m.map] && m.map !== selectedMapId) {
    if (round.on) casualStop();
    selectedMapId = m.map;
    mpAvatars = {}; mpRemote = null; mpBotGhosts = {};
    loadMap(m.map);
    if (warmNet && startedOnce && !matchEnded && casualMode()) warmBegin();
    newMap = true;
    if (currentMap.restricted && !casualOn() && player.hp > 0 && startedOnce) switchWeapon(spawnClass === 'pistol' ? 4 : 2, true, true);
  }
  if (warmNet && startedOnce && !matchEnded && casualMode() && !warm.on) {      // aynı haritada maç baştan başladı
    if (round.on) casualStop();
    warmBegin();
    respawn();
  }
  if (m.bots) {
    matchBots.blue = Math.max(0, Math.min(15, parseInt(m.bots.blue, 10) || 0));
    matchBots.red = Math.max(0, Math.min(15, parseInt(m.bots.red, 10) || 0));
  }
  if (m.diff) botDifficulty = m.diff;
  if (typeof m.kill === 'number') killLimit = m.kill;
  if (typeof m.time === 'number') timeLimit = m.time;
  if (typeof m.balance === 'boolean') mpBalance = m.balance;
  if (typeof m.ff === 'boolean') friendlyFire = m.ff;
  syncLobbyUI(); syncSettingLabels(); syncWeaponCards(); mpApplyMpLocks(); mpRenderRoster();
  if (newMap && startedOnce && !matchEnded) showMatchLoad(false);
}
function mpBroadcastCfg() {
  if (mpRole !== 'host' || !mpConnected) return;
  var m = mpRulesPayload();
  m.t = 'cfg';
  mpBroadcast(m);
}
function mpBroadcastRoster() {
  if (mpRole !== 'host') return;
  var payload = mpRosterPayload();
  payload.balance = mpBalance;
  mpBroadcast(payload);
  mpRenderRoster();
}
function mpApplyMpLocks() {
  var guest = mpRole === 'guest';
  var nodes = document.querySelectorAll('[data-hostonly]');
  for (var i = 0; i < nodes.length; i++) {
    nodes[i].classList.toggle('hostonly-lock', guest);
    nodes[i].title = guest ? txt('Lobi ayarlarını yalnızca ana makine değiştirebilir') : '';
  }
  if (mpBalanceEl) {
    mpBalanceEl.checked = mpBalance;
    mpBalanceEl.disabled = guest;
  }
  var hint = document.getElementById('mpLockHint');
  if (hint) {
    hint.textContent = guest
      ? txt('Haritayı ve kuralları odayı kuran seçer. Takımını buradan değiştirebilirsin.')
      : '';
  }
  var play = document.getElementById('play');
  if (play) {
    play.disabled = false;
    play.classList.toggle('wait', guest && !mpStarted && !startedOnce);        // beklerken yeşil değil
    if (guest) {
      play.textContent = (mpStarted || startedOnce) ? txt('MAÇA KATIL') : txt('ANA MAKİNE BEKLENİYOR');
    } else {
      play.textContent = txt('MAÇI BAŞLAT');
    }
  }
  // ölümsüzlük / sınırsız mermi yalnızca lobi sahibinde
  if (godEl) {
    godEl.disabled = guest;
    var godLab = godEl.closest ? godEl.closest('label') : null;
    if (godLab) {
      godLab.classList.toggle('hostonly-lock', guest);
      godLab.title = guest ? txt('Bu ayarı yalnızca ana makine açabilir') : '';
    }
    if (guest) { godMode = false; noclip = false; godEl.checked = false; }
  }
  if (infEl) {
    infEl.disabled = guest;
    var infLab = infEl.closest ? infEl.closest('label') : null;
    if (infLab) {
      infLab.classList.toggle('hostonly-lock', guest);
      infLab.title = guest ? txt('Bu ayarı yalnızca ana makine açabilir') : '';
    }
    if (guest) { infAmmo = false; infEl.checked = false; }
  }
}

function mpNameSafe(v) {
  var s = String(v || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 16);
  return s || txt('OYUNCU');
}
function mpSanitizeRoomName(v) {
  return String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
}
function mpSanitizePass(v) {
  return String(v || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16);
}
