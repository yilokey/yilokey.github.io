/* BASIC-STRIKE · Asistler */
'use strict';

// asist defteri: hedefe verilen hasarlar (öldüren hariç, en çok hasar / eşitse ilk vuran)
var assistLedger = {}, assistSeq = 0;

function assistRecord(vKey, aKey, aName, dmg) {
  if (!vKey || !aKey || !(dmg > 0)) return;
  var e = assistLedger[vKey];
  if (!e) e = assistLedger[vKey] = [];
  for (var i = 0; i < e.length; i++) if (e[i].k === aKey) { e[i].d += dmg; return; }
  e.push({ k: aKey, n: aName || 'BOT', d: dmg, t: ++assistSeq });
}
function assistWinner(vKey, killerKey) {
  var e = assistLedger[vKey];
  delete assistLedger[vKey];
  if (!e) return null;
  var best = null;
  for (var i = 0; i < e.length; i++) {
    var x = e[i];
    if (x.k === killerKey || x.d < 30) continue;
    if (!best || x.d > best.d || (x.d === best.d && x.t < best.t)) best = x;
  }
  return best;
}
function giveAssist(key) {
  if (!key) return;
  if (key === 'me') { stats.assists = (stats.assists || 0) + 1; return; }
  if (key.indexOf('p:') === 0) {
    var gid = key.slice(2), rec = mpGuests && mpGuests[gid];
    if (rec) {
      rec.assists = (rec.assists || 0) + 1;
      if (mpRole === 'host') mpSendTo(gid, { t: 'as', n: rec.assists });
    }
    return;
  }
  if (key.indexOf('b:') === 0) {
    for (var i = 0; i < targets.length; i++) {
      var bt = targets[i];
      if ('b:' + (bt.name || '?') + '|' + (bt.team || '?') === key) { bt.assists = (bt.assists || 0) + 1; return; }
    }
  }
}
