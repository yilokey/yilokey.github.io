/* BASIC-STRIKE · Casual göstergeleri
   Tur yazısı, ayakta kalanlar, para, bomba ve iş çubuğu, "E ile al" ipucu, izlenen oyuncunun adı.
   Görünüş: css/casual.css */
'use strict';

var chEl = {};
['roundBanner', 'roundTitle', 'roundSub', 'useHint', 'actBar', 'actName', 'actFill', 'specBar', 'specName', 'specHelp', 'cashBox', 'cashNow', 'cashLog', 'aliveBlue', 'aliveRed', 'bombTag'].forEach(function (id) { chEl[id] = document.getElementById(id); });
var bannerT = null, hudWas = {};

// yazı değişmediyse sayfaya dokunma: her karede çağrılıyor
function hudText(id, text) { if (hudWas[id] !== text) { hudWas[id] = text; chEl[id].textContent = text; } }
function hudOn(id, on) { on = !!on; if (hudWas[id + '+'] !== on) { hudWas[id + '+'] = on; chEl[id].classList.toggle('on', on); } }

// ekranın üstündeki büyük tur yazısı; team rengi verir
function roundBanner(title, sub, team, sn) {
  chEl.roundTitle.textContent = title;
  chEl.roundSub.textContent = sub || '';
  document.getElementById('roundMvp').className = '';
  chEl.roundBanner.className = 'on ' + (team || '');
  clearTimeout(bannerT);
  bannerT = setTimeout(function () { chEl.roundBanner.className = ''; }, sn * 1000);
}
// tur yazısının altındaki yıldız satırı: turun oyuncusu (game/match/mvp.js)
function roundMvp(name, why, mine) {
  document.getElementById('mvpName').textContent = name;
  document.getElementById('mvpWhy').textContent = why;
  document.getElementById('roundMvp').className = 'on' + (mine ? ' mine' : '');
}
function roundBannerOff() { clearTimeout(bannerT); chEl.roundBanner.className = ''; }
function useHint(text) { hudText('useHint', text); hudOn('useHint', text); }

// paranın yanında birkaç saniye duran satır: +300 öldürme
function cashShow(n, why) {
  var row = document.createElement('div');
  row.className = n < 0 ? 'less' : '';
  row.textContent = (n < 0 ? '−$' : '+$') + Math.abs(n) + (why ? ' ' + txtOpen(why) : '');
  chEl.cashLog.appendChild(row);
  while (chEl.cashLog.children.length > 3) chEl.cashLog.removeChild(chEl.cashLog.firstChild);
  setTimeout(function () { if (row.parentNode) row.parentNode.removeChild(row); }, 3600);
}

function aliveDots(id, c) {
  var key = c.up + '/' + c.all, el = chEl[id], i, s = '';
  if (hudWas[id] === key) return;
  hudWas[id] = key;
  if (c.all > 6) { el.textContent = txt('{0} ayakta', key); return; }
  for (i = 0; i < c.all; i++) s += '<i' + (i < c.up ? '' : ' class="off"') + '></i>';
  el.innerHTML = s;
}
function casualHud() {
  var on = casualOn() && startedOnce && !matchEnded && round.on, c;
  if (hudWas.body !== on) { hudWas.body = on; document.body.classList.toggle('casual', on); if (!on) { roundBannerOff(); useHint(''); chEl.cashLog.innerHTML = ''; } }
  if (!on) { hudOn('actBar', false); hudOn('cashBox', false); hudOn('bombTag', false); return; }
  c = teamCounts();
  aliveDots('aliveBlue', c.blue);
  aliveDots('aliveRed', c.red);
  hudOn('cashBox', moneyOn());
  hudText('cashNow', cashText(cash));
  casualClock();
  hudOn('actBar', act.kind);
  if (act.kind) {
    hudText('actName', act.kind === 'plant' ? txt('BOMBA KURULUYOR') : player.cutter ? txt('KİTLE İMHA EDİLİYOR') : txt('BOMBA İMHA EDİLİYOR'));
    chEl.actFill.style.transform = 'scaleX(' + Math.min(1, act.t / act.need).toFixed(3) + ')';
  }
  hudOn('bombTag', bombMine() && player.hp > 0);
  if (bombMine()) hudText('bombTag', txt('BOMBA SENDE'));
}
// her modda, her karede: izlenenin adı ve tuşlar
function specHud() {
  var on = matchOn(), dead = on && player.hp <= 0 && (watching || deathLying() || (casualOn() && round.on)), who = on ? specText() : '', t = who ? specTarget() : null, side = t && watching ? t.team : '';
  if (hudWas.dead !== dead) { hudWas.dead = dead; document.body.classList.toggle('dead', dead); }          // ölüyken nişan ve mermi gizli
  hudOn('specBar', who);
  if (hudWas.specSide !== side) { hudWas.specSide = side; chEl.specName.className = side; }
  if (who) { hudText('specName', who); hudText('specHelp', specTarget() ? txt('{0} sonraki · {1} önceki', (ctrlAble(specTarget()) ? txt('{0} botu kontrol et · ', bindLabel('use')) : '') + bindLabel('crouch') + (specFps ? txt(' dışarıdan bak · ') : txt(' gözünden bak · ')) + bindLabel('fire'), bindLabel('alt')) + (watching ? txt(' · {0} taraf seç', bindLabel('side')) : '') : watching ? txt('{0} ile bir takıma geçebilirsin', bindLabel('side')) : txt('Yeni tur başlayınca doğacaksın')); }
  document.body.classList.toggle('specfps', !!specHid);
}
// maç çubuğunun ortası: süre, kurulduysa BOMBA
function casualClock() {
  var text = round.planted && round.phase === 'live' ? txt('BOMBA') : fmtClock(Math.ceil(round.left)), goal = txt('TUR {0} · İLK {1}', round.n, roundGoal);
  if (round.phase === 'freeze') goal = moneyOn() ? txt('SATIN ALMA') : txt('HAZIRLAN');
  else if (round.phase === 'over') goal = txt('TUR BİTTİ');
  else if (round.planted) goal = txt('{0} BÖLGESİ', bomb.site);
  if (hudWas.clock !== text) { hudWas.clock = text; matchTimerEl.textContent = text; }
  if (hudWas.goal !== goal) { hudWas.goal = goal; matchGoalEl.textContent = goal; }
  var hot = round.phase === 'live' && (round.planted || round.left <= 10);
  if (hudWas.hot !== hot) { hudWas.hot = hot; matchTimerEl.classList.toggle('hot', hot); }
}
// ölüm maçına dönünce yazılar yeniden yazılsın
function casualClockReset() { hudWas.clock = hudWas.goal = null; hudWas.hot = false; matchTimerEl.classList.remove('hot'); }
