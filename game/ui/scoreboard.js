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
    data.mvp ? '★ ' + data.mvp : '',
    data.deaths > 0 ? (data.kills / data.deaths).toFixed(2) : data.kills.toFixed(2),
    pingTxt,
    moneyOn() ? (data.hideHp || data.cash === undefined ? '—' : cashText(data.cash)) : data.hideHp ? '—' : (data.alive ? String(data.hp) : '—'),
    data.alive ? txt('CANLI') : (data.waiting ? txt('BEKLİYOR') : txt('ÖLÜ'))
  ];
  for (var i = 0; i < cells.length; i++) {
    var c = document.createElement('span');
    if (i === 0) { c.className = 'sb-name'; c.setAttribute('data-you', txt('SEN')); } else if (i === 4) c.className = 'sb-mvp';
    c.textContent = cells[i];
    row.appendChild(c);
  }
  sec.appendChild(row);
}

/* iki takımdaki herkes, çok öldürenden aza: { name, team, kills, deaths, assists, mvp, hp, alive, self, … }
   Skor tablosu ve maç sonu ekranı (match-end.js) kullanır */
function scoreTeams() {
  var teams = { blue: [], red: [] };
  var pt = player.team === 'red' ? 'red' : 'blue';
  if (!watching) teams[pt].push({ team: pt, mvp: stats.mvp || 0, name: userName || txt('SEN'), kills: stats.kills, deaths: stats.deaths || 0,
    assists: stats.assists || 0,
    hp: ctrlOn() ? 0 : Math.max(0, Math.round(player.hp)), alive: player.hp > 0 && !ctrlOn(), self: true, cash: cash,
    ping: mpRole ? (mpRole === 'host' ? 0 : mpPingMs) : null, hideHp: false });
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (!t || !t.name) continue;
    var tm = t.team === 'red' ? 'red' : 'blue';
    var hp = Math.max(0, Math.round(t.hp || 0));
    var alive = t.state === 'alive' && hp > 0;
    var st = (mpRole === 'host' && t.isRemote && mpGuests[t.netId]) || t;   // bağlı oyuncunun sayıları kaydında durur
    // bot kontrol eden oyuncu ölü görünür, oynadığı botun yanında adı yazar
    var by = t.isRemote ? null : t === ctrl.t && ctrlOn() ? { name: userName, hp: player.hp } : ctlAvatar(t);
    if (by) { alive = true; hp = Math.round(by.hp); }
    if (t.isRemote && ctlBy[t.netId]) { alive = false; hp = 0; }
    teams[tm].push({ team: tm, mvp: mvpCount(t), name: t.name + (by ? ' (' + by.name + ')' : ''), kills: st.kills || 0, deaths: st.deaths || 0, assists: st.assists || 0, hp: hp,
      alive: alive, waiting: t.state === 'down' && !casualOn(), self: false, cash: mpRole === 'guest' ? mateCash[specKeyOf(t)] : st.cash,
      ping: t.isRemote ? mpPingFor(t.netId) : null, hideHp: !watching && tm !== pt });
  }
  function rank(a, b) { return b.kills - a.kills || b.mvp - a.mvp || a.deaths - b.deaths; }
  teams.blue.sort(rank); teams.red.sort(rank);
  return teams;
}

function renderScoreboard() {
  if (!sbTeamsEl) return;
  scoreboardEl.classList.toggle('rounds', casualOn());        // MVP sütunu yalnız turlu maçta
  if (sbMapEl) sbMapEl.textContent = (currentMap ? currentMap.name.toUpperCase() : 'DUST II') + ' · ' +
    (casualOn() ? txt('TUR {0}', round.n) : timeLimit > 0 ? fmtClock(matchTimeLeft) : fmtClock(matchClock));
  document.getElementById('sbHpHead').textContent = moneyOn() ? txt('PARA') : txt('CAN');
  if (sbBlueEl) sbBlueEl.textContent = matchScore.blue;
  if (sbRedEl) sbRedEl.textContent = matchScore.red;
  var teams = scoreTeams(), pt = player.team === 'red' ? 'red' : 'blue';
  sbTeamsEl.innerHTML = '';
  var order = [pt, pt === 'blue' ? 'red' : 'blue'];
  for (var oi = 0; oi < order.length; oi++) {
    var team = order[oi];
    var sec = document.createElement('div');
    sec.className = 'sb-team ' + team;
    var head = document.createElement('div');
    head.className = 'sb-teamhead';
    var tn = document.createElement('span');
    tn.textContent = team === 'blue' ? txt('MAVİ TAKIM') : txt('KIRMIZI TAKIM');
    head.appendChild(tn);
    var ts = document.createElement('b');
    ts.textContent = matchScore[team] || 0;
    head.appendChild(ts);
    sec.appendChild(head);
    for (var ri = 0; ri < teams[team].length; ri++) appendSbRow(sec, teams[team][ri]);
    sbTeamsEl.appendChild(sec);
  }
  renderWatchers();
}
// en altta izleyiciler; kimse izlemiyorsa satır görünmez
function renderWatchers() {
  var box = document.getElementById('sbWatch'), list = watcherList();
  box.classList.toggle('on', list.length > 0);
  if (!list.length) return;
  box.firstChild.textContent = txt('İZLEYİCİLER · {0}', list.length);
  box.lastChild.textContent = list.map(function (p) { return p.self ? txt('{0} (sen)', p.name) : p.name; }).join(', ');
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
