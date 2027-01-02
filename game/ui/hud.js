/* BASIC-STRIKE · Oyun içi göstergeler (HUD)
   Can, zırh, mermi, bomba, skor ve takım rozeti. */
'use strict';

var dmgFlashT = 0, deathT = 0, shakeT = 0;

function updateHudNades() {
  if (!nadesEl) return;
  // yalnız elinde olanlar: 6 Flaş ×2 · 7 Sis
  nadesEl.textContent = [['flash', txt('Flaş')], ['smoke', txt('Sis')], ['he', 'HE']].filter(function (n) { return nades[n[0]] > 0; })
    .map(function (n) { return bindLabel(n[0]) + ' ' + n[1] + (nades[n[0]] > 1 ? ' ×' + nades[n[0]] : ''); }).join(' · ');
}
function updateHudAmmo() {
  if (!ammoEl || !wepEl) return;
  ammoEl.classList.toggle('rl', reloading && !gadgetSel);      // dönen halka: css/hud.css
  if (gadgetSel === 'c4') {
    ammoEl.textContent = 'C4';
    wepEl.textContent = txt('BOMBA · SOL TIK KUR');
    updateHudNades();
    return;
  }
  if (gadgetSel) {
    ammoEl.textContent = txt('{0} ADET', nades[gadgetSel]);
    wepEl.textContent = txt('{0} · SOL UZAĞA / SAĞ YAKINA', gadgetName(gadgetSel));
    updateHudNades();
    return;
  }
  var wcur = currentWeapon();
  var suf = scopeLevel === 2 ? ' · 2x' : scopeLevel === 1 ? ' · 1x' : '';
  if (wcur.melee) {
    ammoEl.textContent = '—';
    wepEl.textContent = viewKnife ? txt('KARAMBİT') : wcur.name;
    updateHudNades();
    return;
  }
  ammoEl.textContent = ammo[curW] + ' / ' + (infAmmo ? '∞' : reserve[curW]);
  if (awpBoltT > 0) suf += wcur.pellets ? txt(' · POMPA') : txt(' · SÜRGÜ');
  wepEl.textContent = wcur.name + suf;
  updateHudNades();
}
function updateHudScore() {
  if (scoreEl) scoreEl.textContent = txt('{0} öldürme · {1} kafa', (currentMap ? currentMap.name + ' · ' : '') + stats.kills, stats.headshots);
}

function updateTeamScoreHud() {
  if (blueScoreEl) blueScoreEl.textContent = matchScore.blue;
  if (redScoreEl) redScoreEl.textContent = matchScore.red;
  if (casualOn() && round.on) casualClock();
  else if (warm.on) { if (matchGoalEl) matchGoalEl.textContent = warmGoal(); }
  else if (matchGoalEl) matchGoalEl.textContent = killLimit > 0 ? txt('HEDEF {0}', killLimit) : txt('HEDEF SINIRSIZ');
  if (matchTimerEl && !(casualOn() && round.on)) {
    matchTimerEl.textContent = warm.on ? fmtClock(Math.ceil(warm.left)) : timeLimit > 0 ? fmtClock(matchTimeLeft) : fmtClock(matchClock);
  }
  var bsEl = document.getElementById('briefScore');
  if (bsEl && startedOnce) bsEl.textContent = txt('Skor  {0} : {1}', matchScore.blue, matchScore.red);
}
function updateMatchHudVisibility() {
  if (!matchbarEl) return;
  matchbarEl.style.display = (startedOnce && !matchEnded && overlayMode !== 'lobby' && overlayMode !== 'end') ? 'flex' : 'none';
}

function updateViewTeam(look) {
  setViewArmsLook(look);
}
function updateTeamHud() {
  updateViewTeam(myLook());
  if (teamBadgeEl) {
    teamBadgeEl.textContent = watching ? txt('İZLEYİCİ') : player.team === 'blue' ? txt('MAVİ TAKIM') : txt('KIRMIZI TAKIM');
    teamBadgeEl.className = 'teambadge ' + (mySide() || 'spec');
  }
  document.body.classList.toggle('watching', watching);
  // üstteki skorda kendi tarafının altı çizili
  ['blue', 'red'].forEach(function (s) { matchbarEl.querySelector('.mscore.' + s).classList.toggle('mine', mySide() === s); });
  syncAvatarUI();
}
function updateMapHud() {
  updateHudScore();
  updateTeamHud();
}
function updateHudHealth() {
  if (hpBarEl) {
    hpBarEl.style.width = Math.max(0, player.hp) + '%';
    hpBarEl.style.background = player.hp > 50 ? '#eef1f4' : player.hp > 25 ? '#e8b04a' : '#e0584a';
  }
  if (armorBarEl) armorBarEl.style.width = Math.max(0, player.armor) + '%';
  if (hpNumEl) hpNumEl.textContent = Math.max(0, Math.round(player.hp));
  if (armorNumEl) armorNumEl.textContent = Math.max(0, Math.round(player.armor));
  document.getElementById('healthbox').classList.toggle('bare', !(player.armor > 0));      // zırh yoksa zırh göstergesi de yok
  helmTagEl.classList.toggle('on', player.armor > 0 && player.helmet);
  kitTagEl.classList.toggle('on', !!player.cutter && bombOn());
}

// sol üstteki satır: FPS ve ping
function updateHudStats() {
  if (!statsEl) return;
  var parts = [];
  if (hudShow.fps) {
    parts.push(fpsVal.toFixed(0) + ' FPS');
    if (mpConnected && mpRole) {
      var ping = mpRole === 'host' ? 0 : mpPingMs;
      parts.push(typeof ping === 'number' ? Math.round(ping) + ' MS' : '— MS');
    }
  }
  statsEl.textContent = parts.join(' · ');
}

var fpsAcc = 0, fpsFrames = 0, fpsVal = 60, hudAcc = 0;
