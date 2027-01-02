/* BASIC-STRIKE · Kariyer
   Toplam öldürme, galibiyet ve son maçlar. */
'use strict';

// --- kariyer istatistikleri / son maçlar ---
var career = { matches: 0, wins: 0, losses: 0, draws: 0, kills: 0, headshots: 0, deaths: 0, recent: [] };

function loadCareer() {
  try {
    var raw = localStorage.getItem('dust2-career-r7');
    if (!raw) return;
    var c = JSON.parse(raw);
    if (!c || typeof c !== 'object') return;
    var numKeys = ['matches', 'wins', 'losses', 'draws', 'kills', 'headshots', 'deaths'];
    for (var i = 0; i < numKeys.length; i++)
      if (typeof c[numKeys[i]] === 'number' && isFinite(c[numKeys[i]]))
        career[numKeys[i]] = Math.max(0, c[numKeys[i]] | 0);
    if (Object.prototype.toString.call(c.recent) === '[object Array]') {
      for (var j = 0; j < c.recent.length; j++) {
        var r = c.recent[j];
        if (r && (r.r === 'win' || r.r === 'loss' || r.r === 'draw') && typeof r.map === 'string')
          career.recent.push({ r: r.r, map: r.map, id: String(r.id || ''), s: String(r.s || '0:0') });
      }
      career.recent = career.recent.slice(-5);
    }
  } catch (e) {}
}
function saveCareer() {
  try { localStorage.setItem('dust2-career-r7', JSON.stringify(career)); } catch (e) {}
}
function recordCareerMatch() {
  if (!currentMap) return;
  career.matches++;
  career.kills += Math.max(0, stats.kills);      // dost ateşiyle eksiye düşebilir
  career.headshots += stats.headshots;
  career.deaths += stats.deaths || 0;
  var myScore = player.team === 'blue' ? matchScore.blue : matchScore.red;
  var oppScore = player.team === 'blue' ? matchScore.red : matchScore.blue;
  var res = myScore > oppScore ? 'win' : (myScore < oppScore ? 'loss' : 'draw');
  if (res === 'win') career.wins++;
  else if (res === 'loss') career.losses++;
  else career.draws++;
  career.recent.push({ r: res, map: currentMap.name, id: currentMapId, s: matchScore.blue + ':' + matchScore.red });
  while (career.recent.length > 5) career.recent.shift();
  saveCareer();
}
// kaydın haritası; eski kayıtlarda yalnız adı durur
function recentMapId(m) {
  if (MAP_DEFS[m.id]) return m.id;
  for (var id in MAP_DEFS) if (MAP_DEFS[id].name === m.map) return id;
  return '';
}
function renderCareerUI() {
  var kd = career.deaths > 0 ? career.kills / career.deaths : career.kills;
  if (statKDEl) statKDEl.textContent = kd.toFixed(2);
  if (statMatchesEl) statMatchesEl.textContent = career.matches;
  if (statWinRateEl) statWinRateEl.textContent = (career.matches ? Math.round(career.wins / career.matches * 100) : 0) + '%';
  if (statKillsEl) statKillsEl.textContent = career.kills;
  if (statWinsLossesEl) statWinsLossesEl.textContent = career.wins + ' / ' + career.losses;
  if (!recentMatchesEl) return;
  while (recentMatchesEl.firstChild) recentMatchesEl.removeChild(recentMatchesEl.firstChild);
  if (!career.recent.length) {
    var empty = document.createElement('div');
    empty.className = 'recent-empty';
    empty.textContent = txt('Henüz maç oynanmadı.');
    recentMatchesEl.appendChild(empty);
    return;
  }
  for (var i = career.recent.length - 1; i >= 0; i--) {
    var m = career.recent[i];
    var row = document.createElement('div');
    row.className = 'recent-row' + (m.r === 'win' ? ' win' : (m.r === 'loss' ? ' loss' : ''));
    var art = document.createElement('img'), mid = recentMapId(m);
    art.alt = '';
    if (mid) art.src = 'previews/' + mid + '.jpg'; else art.style.visibility = 'hidden';
    var rr = document.createElement('span');
    rr.className = 'rr';
    rr.textContent = m.r === 'win' ? txt('Galibiyet') : (m.r === 'loss' ? txt('Mağlubiyet') : txt('Beraberlik'));
    var mp = document.createElement('span');
    mp.className = 'rmap';
    mp.textContent = mid ? MAP_DEFS[mid].name : m.map;
    var sc = document.createElement('span');
    sc.className = 'rscore';
    sc.textContent = m.s.replace(':', ' : ');
    row.appendChild(art);
    row.appendChild(mp);
    row.appendChild(rr);
    row.appendChild(sc);
    recentMatchesEl.appendChild(row);
  }
}

loadCareer();
