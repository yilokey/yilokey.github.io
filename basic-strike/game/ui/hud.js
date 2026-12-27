/* BASIC-STRIKE · Oyun içi göstergeler (HUD)
   Can, zırh, mermi, bomba, skor ve takım rozeti. */
'use strict';

var dmgFlashT = 0, deathT = 0, shakeT = 0;

function updateHudNades() {
  if (!nadesEl) return;
  nadesEl.textContent = bindLabel('smoke') + ' Sis ' + nades.smoke + ' · ' + bindLabel('flash') + ' Flaş ' + nades.flash + ' · ' + bindLabel('he') + ' HE ' + nades.he;
}
function updateHudAmmo() {
  if (!ammoEl || !wepEl) return;
  ammoEl.classList.toggle('rl', reloading && !gadgetSel);      // dönen halka: css/hud.css
  if (gadgetSel) {
    ammoEl.textContent = nades[gadgetSel] + ' ADET';
    wepEl.textContent = gadgetName(gadgetSel) + ' · SOL UZAĞA / SAĞ YAKINA';
    updateHudNades();
    return;
  }
  var wcur = currentWeapon();
  var suf = scopeLevel === 2 ? ' · 2x' : scopeLevel === 1 ? ' · 1x' : '';
  if (wcur.melee) {
    ammoEl.textContent = '—';
    wepEl.textContent = wcur.name + ' · SOL HIZLI / SAĞ AĞIR';
    updateHudNades();
    return;
  }
  ammoEl.textContent = ammo[curW] + ' / ' + (infAmmo ? '∞' : reserve[curW]);
  if (wcur.id === 'sniper' && awpBoltT > 0) suf += ' · SÜRGÜ';
  wepEl.textContent = wcur.name + suf;
  updateHudNades();
}
function updateHudScore() {
  if (scoreEl) scoreEl.textContent = (currentMap ? currentMap.name + ' · ' : '') + stats.kills + ' öldürme · ' + stats.headshots + ' kafa';
}

function updateTeamScoreHud() {
  if (blueScoreEl) blueScoreEl.textContent = matchScore.blue;
  if (redScoreEl) redScoreEl.textContent = matchScore.red;
  if (matchGoalEl) matchGoalEl.textContent = killLimit > 0 ? 'HEDEF ' + killLimit : 'HEDEF SINIRSIZ';
  if (matchTimerEl) {
    matchTimerEl.textContent = timeLimit > 0 ? fmtClock(matchTimeLeft) : fmtClock(matchClock);
  }
  var bsEl = document.getElementById('briefScore');
  if (bsEl && startedOnce) bsEl.textContent = 'Skor  ' + matchScore.blue + ' : ' + matchScore.red;
}
function updateMatchHudVisibility() {
  if (!matchbarEl) return;
  matchbarEl.style.display = (startedOnce && !matchEnded && overlayMode !== 'lobby' && overlayMode !== 'end') ? 'flex' : 'none';
}

function updateViewTeam(team) {
  setViewArmsTeam(team);
}
function updateTeamHud() {
  updateViewTeam(player.team);
  if (teamBadgeEl) {
    teamBadgeEl.textContent = player.team === 'blue' ? 'MAVİ TAKIM' : 'KIRMIZI TAKIM';
    teamBadgeEl.className = 'teambadge ' + player.team;
  }
  syncAvatarUI();
}
function updateMapHud() {
  updateHudScore();
  updateTeamHud();
}
function updateHudHealth() {
  if (hpBarEl) {
    hpBarEl.style.width = Math.max(0, player.hp) + '%';
    hpBarEl.style.background = player.hp > 60 ? '#57c04b' : player.hp > 25 ? '#d8a434' : '#cf4436';
  }
  if (armorBarEl) armorBarEl.style.width = Math.max(0, player.armor) + '%';
  if (hpNumEl) hpNumEl.textContent = Math.max(0, Math.round(player.hp));
  if (armorNumEl) armorNumEl.textContent = Math.max(0, Math.round(player.armor));
}

// sol üstteki satır: FPS, ping ve konum (hangisinin görüneceği ayarlardan)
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
  if (hudShow.place) parts.push('X:' + player.x.toFixed(0) + ' Z:' + player.z.toFixed(0));
  statsEl.textContent = parts.join(' · ');
}

var fpsAcc = 0, fpsFrames = 0, fpsVal = 60, hudAcc = 0;
