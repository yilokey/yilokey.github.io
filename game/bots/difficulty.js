/* BASIC-STRIKE · Botlar: zorluk
   Kolay, Normal ve Zor botların hasarı, isabeti ve tepki süresi. Botları buradan ayarla. */
'use strict';

var BOT_RANGE = 42;
var BOT_DIFF = {
  easy:   { dmgMin: 5,  dmgMax: 9,  spread: 0.024, think: 0.55, pause: 1.0, pauseJitter: 1.2, burst: 1 },
  normal: { dmgMin: 8,  dmgMax: 13, spread: 0.014, think: 0.34, pause: 0.55, pauseJitter: 0.9, burst: 3 },
  hard:   { dmgMin: 11, dmgMax: 17, spread: 0.0085, think: 0.20, pause: 0.34, pauseJitter: 0.55, burst: 4 }
};
// AWP modu (kısıtlı haritalar): tek isabetli atış, sürgü beklemesi, zırhtan geçen sniper hasarı.
// pause, silahın kurulma süresinden (AWP_BOLT_TIME, 1,2 sn) kısa olmasın: botlar da oyuncularla aynı hızda sıkar
var BOT_AWP_DIFF = {
  easy:   { dmgMin: 42, dmgMax: 62, spread: 0.018, think: 0.62, pause: 1.75, pauseJitter: 0.8 },
  normal: { dmgMin: 58, dmgMax: 80, spread: 0.009, think: 0.42, pause: 1.4, pauseJitter: 0.6 },
  hard:   { dmgMin: 72, dmgMax: 96, spread: 0.0042, think: 0.26, pause: 1.2, pauseJitter: 0.45 }
};

// casual'da her botun silahı kendine göredir (t.gunId); ölüm maçında hepsininki aynı
function botAwpMode(t) { return t && t.gunId ? t.gunId === 'sniper' : mapRestricted(); }
function botTuning(t) {
  var tbl = botAwpMode(t) ? BOT_AWP_DIFF : BOT_DIFF;
  return tbl[botDifficulty] || tbl.normal;
}
function botWeaponId(t) { return (t && t.gunId) || (mapRestricted() ? 'sniper' : 'rifle'); }
