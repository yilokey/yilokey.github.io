/* BASIC-STRIKE · Skor ve maç sonu
   Takım skoru, süre, hedefe ulaşma ve maç sonu ekranı. */
'use strict';

var stats = { kills: 0, headshots: 0, deaths: 0, assists: 0 };

// öldürmeyi skor tablosunda doğru kişiye yazar (yerel oyuncu hariç; o stats içinde sayılır)
// key: 'p:<oyuncu kimliği>' = bağlı oyuncu, diğerleri = bot (adı ve takımıyla bulunur)
// n: takım arkadaşını vuranda -1
function creditKill(key, name, team, n) {
  n = n || 1;
  if (key && key.indexOf('p:') === 0) {
    var rec = mpGuests[key.slice(2)];
    if (rec) rec.kills = (rec.kills || 0) + n;
    return;
  }
  if (!name || key === 'me') return;
  for (var i = 0; i < targets.length; i++) {
    var b = targets[i];
    if (!b.isRemote && b.name === name && b.team === team) { b.kills = (b.kills || 0) + n; return; }
  }
}

// kendi öldürmen; own: takım arkadaşını vurdun, bir öldürme eksilir
function countMyKill(head, own) {
  if (own) stats.kills--;
  else { stats.kills++; if (head) stats.headshots++; playKill(); }
  updateHudScore();
}
// team takımından biri victimTeam takımından birine hasar verebilir mi
function canHurt(team, victimTeam) { return team !== victimTeam || friendlyFire; }

function fmtClock(sec) {
  sec = Math.max(0, Math.ceil(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
}

function addTeamScore(team, n) {
  if (!startedOnce || matchEnded) return;
  if (mpRole === 'guest') return;                    // skor yetkisi ana makinede
  if (team !== 'blue' && team !== 'red') return;
  matchScore[team] += (n || 1);
  updateTeamScoreHud();
  checkMatchEnd();
}

function checkMatchEnd() {
  if (!startedOnce || matchEnded) return;
  if (mpRole === 'guest') return;                    // bitişi ana makine duyurur
  if (killLimit > 0 && (matchScore.blue >= killLimit || matchScore.red >= killLimit)) {
    endMatch('Öldürme hedefi doldu');
  } else if (timeLimit > 0 && matchTimeLeft <= 0) {
    endMatch('Süre doldu');
  }
}
function endMatch(reason) {
  if (!startedOnce || matchEnded) return;
  matchEnded = true;
  dcClose(true);
  paused = true;
  closeChat(false, true);
  closeBuyMenu(true);
  hideScoreboard();
  triggerHeld = false; triggerQueued = false;
  for (var ek in keys) keys[ek] = false;
  cancelSniperBolt();
  scopeLevel = 0;
  applyScope();
  freeLock();
  overlayMode = 'end';
  overlayEl.className = 'mode-end';
  overlayEl.style.display = 'flex';
  var winner = matchScore.blue === matchScore.red ? 'BERABERE'
    : (matchScore.blue > matchScore.red ? 'MAVİ TAKIM KAZANDI' : 'KIRMIZI TAKIM KAZANDI');
  if (endWinnerEl) {
    endWinnerEl.textContent = winner;
    endWinnerEl.style.color = matchScore.blue === matchScore.red ? '#ffe0a2'
      : (matchScore.blue > matchScore.red ? '#9dcfff' : '#ffb2a9');
  }
  if (endReasonEl) endReasonEl.textContent = reason + ' · ' + fmtClock(matchClock) + ' maç süresi';
  if (endBlueEl) endBlueEl.textContent = matchScore.blue;
  if (endRedEl) endRedEl.textContent = matchScore.red;
  if (mpRole === 'host' && mpConnected) mpHostEndAll(reason);
  if (endMapEl) endMapEl.textContent = currentMap ? currentMap.name : '-';
  if (endKillsEl) endKillsEl.textContent = stats.kills;
  if (endHeadshotsEl) endHeadshotsEl.textContent = stats.headshots;
  recordCareerMatch();
  updateTeamScoreHud();
  updateMatchHudVisibility();
  syncLobbyUI();
  playKill();
  setMenuTab('play');
}
function tickMatchClock(dt) {
  if (!startedOnce || paused || matchEnded) return;
  matchClock += dt;
  if (timeLimit > 0) {
    matchTimeLeft = Math.max(0, matchTimeLeft - dt);
    if (matchTimeLeft <= 0) checkMatchEnd();
  }
}
