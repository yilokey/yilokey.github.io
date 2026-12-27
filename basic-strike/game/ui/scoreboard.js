/* BASIC-STRIKE · Skor tablosu
   Tab tuşuyla açılan tablo. */
'use strict';

var scoreboardVisible = false;

function appendSbRow(sec, data) {
  var row = document.createElement('div');
  row.className = 'sb-row' + (data.self ? ' me' : '') + (data.alive ? '' : ' dead');
  var pingTxt = (data.ping === null || data.ping === undefined) ? '—' : data.ping + ' ms';
  var cells = [
    data.name,
    String(data.kills),
    String(data.deaths),
    String(data.assists || 0),
    data.deaths > 0 ? (data.kills / data.deaths).toFixed(2) : data.kills.toFixed(2),
    pingTxt,
    data.hideHp ? '—' : (data.alive ? String(data.hp) : '—'),
    data.alive ? 'CANLI' : (data.waiting ? 'BEKLİYOR' : 'ÖLÜ')
  ];
  for (var i = 0; i < cells.length; i++) {
    var c = document.createElement('span');
    if (i === 0) c.className = 'sb-name';
    c.textContent = cells[i];
    row.appendChild(c);
  }
  sec.appendChild(row);
}

function renderScoreboard() {
  if (!sbTeamsEl) return;
  if (sbMapEl) sbMapEl.textContent = (currentMap ? currentMap.name.toUpperCase() : 'DUST II') + ' · ' +
    (timeLimit > 0 ? fmtClock(matchTimeLeft) : fmtClock(matchClock));
  if (sbBlueEl) sbBlueEl.textContent = matchScore.blue;
  if (sbRedEl) sbRedEl.textContent = matchScore.red;
  var teams = { blue: [], red: [] };
  var pt = player.team === 'red' ? 'red' : 'blue';
  teams[pt].push({ name: userName || 'SEN', kills: stats.kills, deaths: stats.deaths || 0,
    assists: stats.assists || 0,
    hp: Math.max(0, Math.round(player.hp)), alive: player.hp > 0, self: true,
    ping: mpRole ? (mpRole === 'host' ? 0 : mpPingMs) : null, hideHp: false });
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (!t || !t.name) continue;
    var tm = t.team === 'red' ? 'red' : 'blue';
    var hp = Math.max(0, Math.round(t.hp || 0));
    var alive = t.state === 'alive' && hp > 0;
    var st = (mpRole === 'host' && t.isRemote && mpGuests[t.netId]) || t;   // bağlı oyuncunun sayıları kaydında durur
    teams[tm].push({ name: t.name, kills: st.kills || 0, deaths: st.deaths || 0, assists: st.assists || 0, hp: hp,
      alive: alive, waiting: t.state === 'down', self: false,
      ping: t.isRemote ? mpPingFor(t.netId) : null, hideHp: tm !== pt });
  }
  sbTeamsEl.innerHTML = '';
  var order = [pt, pt === 'blue' ? 'red' : 'blue'];
  for (var oi = 0; oi < order.length; oi++) {
    var team = order[oi];
    var sec = document.createElement('div');
    sec.className = 'sb-team ' + team;
    var head = document.createElement('div');
    head.className = 'sb-teamhead';
    var tn = document.createElement('span');
    tn.textContent = team === 'blue' ? 'MAVİ TAKIM' : 'KIRMIZI TAKIM';
    head.appendChild(tn);
    var ts = document.createElement('b');
    ts.textContent = matchScore[team] || 0;
    head.appendChild(ts);
    sec.appendChild(head);
    teams[team].sort(function (a, b) { return b.kills - a.kills || b.hp - a.hp; });
    for (var ri = 0; ri < teams[team].length; ri++) appendSbRow(sec, teams[team][ri]);
    sbTeamsEl.appendChild(sec);
  }
}
function showScoreboard() {
  if (!startedOnce || paused || matchEnded || overlayMode !== 'playing') return;
  scoreboardVisible = true;
  if (scoreboardEl) scoreboardEl.classList.add('on');
  renderScoreboard();
}
function hideScoreboard() {
  scoreboardVisible = false;
  if (scoreboardEl) scoreboardEl.classList.remove('on');
}
