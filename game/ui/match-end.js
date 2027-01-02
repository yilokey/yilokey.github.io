/* BASIC-STRIKE · Maç sonu ekranı
   Sonuç, skor, öne çıkan oyuncular ve iki takımın tablosu. Maçın bitmesi: game/match/score.js · Görünüş: css/match-end.css */
'use strict';

var endCountT = null;

function endPut(id, text) { document.getElementById(id).textContent = text; }
function endNode(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
function endBest(list, val) {
  var best = null, i;
  for (i = 0; i < list.length; i++) if (val(list[i]) > 0 && (!best || val(list[i]) > val(best))) best = list[i];
  return best;
}
// maçın oyuncusu: öldürme, asist ve yıldız kazandırır, ölmek azaltır
function endWorth(p) { return p.kills * 2 + p.assists + p.mvp * 3 - p.deaths * 0.5; }

/* teams: scoreTeams() (scoreboard.js) · mine: senin takımın · win: kazanan takım, berabereyse boş */
function endFill(teams, mine, win, reason) {
  var all = teams.blue.concat(teams.red), me = all.filter(function (p) { return p.self; })[0], other = mine === 'blue' ? 'red' : 'blue', box, best;
  document.getElementById('endcard').className = win && me ? (win === mine ? 'won' : 'lost') : 'draw';
  document.getElementById('endcard').classList.toggle('guest', mpRole === 'guest');      // konukta YENİ MAÇ yoktur: sahibi başlatınca kendiliğinden girer
  document.getElementById('endArt').style.backgroundImage = 'url("previews/' + currentMapId + '_hero.jpg")';
  endPut('endResult', !win ? txt('BERABERE') : !me ? txt('MAÇ BİTTİ') : win === mine ? txt('ZAFER') : txt('YENİLGİ'));
  endPut('endWinner', win ? (win === 'blue' ? txt('MAVİ TAKIM KAZANDI') : txt('KIRMIZI TAKIM KAZANDI')) : txt('İKİ TAKIM DA EŞİT'));
  endPut('endEyebrow', modeName() + ' · ' + currentMap.name);
  endPut('endReason', txt('{0} · {1} maç süresi', txtOpen(reason), fmtClock(matchClock)));
  endCount(matchScore.blue, matchScore.red);

  box = document.getElementById('endStars');
  box.innerHTML = '';
  best = endBest(all.filter(function (p) { return p.kills > 0 || p.mvp > 0; }), endWorth);
  if (best) box.appendChild(endStar('main', txt('MAÇIN OYUNCUSU'), best, txt('{0} öldürme · {1} ölüm · {2} asist', best.kills, best.deaths, best.assists)));
  best = endBest(all, function (p) { return p.mvp; });
  if (best) box.appendChild(endStar('', txt('EN ÇOK MVP'), best, txt('{0} yıldız', best.mvp)));
  best = endBest(all, function (p) { return p.kills; });
  if (best) box.appendChild(endStar('', txt('EN ÇOK ÖLDÜREN'), best, txt('{0} öldürme', best.kills)));
  best = endBest(all, function (p) { return p.assists; });
  if (best && box.children.length < 4) box.appendChild(endStar('', txt('EN ÇOK ASİST'), best, txt('{0} asist', best.assists)));

  box = document.getElementById('endTeams');
  box.innerHTML = '';
  box.appendChild(endTeam(mine, teams[mine], win));
  box.appendChild(endTeam(other, teams[other], win));

  box = document.getElementById('endMine');
  box.innerHTML = '';
  if (me) [[txt('Öldürme'), me.kills], [txt('Ölüm'), me.deaths], [txt('Asist'), me.assists], [txt('Kafadan'), stats.kills > 0 ? txt('%{0}', Math.round(stats.headshots / stats.kills * 100)) : '—']].forEach(function (x) {
    var d = endNode('div');
    d.appendChild(endNode('b', '', x[1])); d.appendChild(endNode('small', '', x[0]));
    box.appendChild(d);
  });
}
function endStar(cls, title, p, text) {
  var d = endNode('div', 'end-star ' + p.team + ' ' + cls);
  d.appendChild(endNode('small', '', title));
  d.appendChild(endNode('b', '', p.name));
  d.appendChild(endNode('span', '', text));
  return d;
}
function endTeam(team, list, win) {
  var box = endNode('section', 'end-team ' + team), head = endNode('header'), i, p, row;
  head.appendChild(endNode('b', '', team === 'blue' ? txt('MAVİ TAKIM') : txt('KIRMIZI TAKIM')));
  if (win === team) head.appendChild(endNode('i', '', txt('KAZANDI')));
  [txt('ÖLD.'), txt('ÖLÜM'), txt('ASİST'), '★'].forEach(function (h, n) { head.appendChild(endNode('span', n === 3 ? 'st' : '', h)); });
  box.appendChild(head);
  for (i = 0; i < list.length; i++) {
    p = list[i];
    row = endNode('div', 'end-row' + (p.self ? ' me' : ''));
    row.appendChild(endNode('b', '', p.name));
    row.appendChild(endNode('span', '', p.kills)); row.appendChild(endNode('span', '', p.deaths)); row.appendChild(endNode('span', '', p.assists));
    row.appendChild(endNode('span', 'st', p.mvp ? '★ ' + p.mvp : ''));
    box.appendChild(row);
  }
  return box;
}
// skor sıfırdan sayarak gelir; hareket istemeyen bilgisayarda hemen yazılır
function endCount(blue, red) {
  var t0 = performance.now(), still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearInterval(endCountT);
  function put(k) { endPut('endBlue', Math.round(blue * k)); endPut('endRed', Math.round(red * k)); }
  if (still) { put(1); return; }
  put(0);
  endCountT = setInterval(function () {
    var u = Math.min(1, (performance.now() - t0 - 250) / 800);
    put(u <= 0 ? 0 : 1 - Math.pow(1 - u, 3));
    if (u >= 1) clearInterval(endCountT);
  }, 33);
}
