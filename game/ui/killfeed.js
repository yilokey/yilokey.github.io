/* BASIC-STRIKE · Öldürme akışı
   Sağ üstteki kim kimi vurdu listesi. */
'use strict';

function clearKillFeed() {
  if (killFeedEl) killFeedEl.innerHTML = '';
}
function weaponLabel(id) {
  if (!id) return '';
  if (id === 'he') return txt('EL BOMBASI');
  if (id === 'flash') return txt('FLAŞ');
  if (id === 'smoke') return txt('DUMAN');
  if (id === 'bomb') return txt('BOMBA');
  if (id === 'karambit') return txt('KARAMBİT');
  for (var i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].id === id) return WEAPONS[i].name;
  return String(id).toUpperCase();
}
// kendi bombasıyla ya da C4 ile ölen: yalnız bomba ve ölenin adı
// satır: vuran · (kör) · silah · (dürbünsüz) (sis) (kafa) · vurulan. İkonlar: game/ui/feed-icons.js
function addKillFeed(killerName, victimName, killerTeam, victimTeam, head, involvedPlayer, weaponId, noScope, throughSmoke, blind) {
  if (!killFeedEl || !startedOnce || matchEnded) return;
  killerName = txtOpen(killerName); victimName = txtOpen(victimName);      // hazır ad (BOMBA, OYUNCU): senin dilinde
  var meName = myName();
  var self = killerName === victimName && killerTeam === victimTeam;
  var myKill = involvedPlayer && !self && killerName === meName, myDeath = involvedPlayer && victimName === meName;
  var row = document.createElement('div');
  row.className = 'kf kf-by-' + (killerTeam === 'red' ? 'red' : 'blue') + (myKill ? ' kf-mykill' : myDeath ? ' kf-mydeath' : '');
  function name(who, team, me) {
    var s = document.createElement('span');
    s.className = 'kfn ' + (team === 'red' ? 'kf-red' : 'kf-blue') + (me ? ' kf-you' : '');
    s.textContent = who;
    row.appendChild(s);
  }
  function icon(id, title) {
    var el = feedIcon(id, title);
    if (el) row.appendChild(el);
    return !!el;
  }
  if (!self && weaponId !== 'bomb') name(killerName, killerTeam, myKill);
  if (blind) icon('blind');
  var wl = weaponLabel(weaponId);
  if (wl && !icon(weaponId, wl)) {              // ikonu çizilmemiş silah: adı yazılır
    var wc = document.createElement('span'); wc.className = 'kfw'; wc.textContent = wl; row.appendChild(wc);
  }
  if (noScope) icon('noscope');
  if (throughSmoke) icon('smoke');
  if (head) icon('head');
  name(victimName, victimTeam, myDeath);
  killFeedEl.appendChild(row);
  while (killFeedEl.children.length > 5) killFeedEl.removeChild(killFeedEl.firstChild);
  setTimeout(function () { if (row.parentNode) row.parentNode.removeChild(row); }, 5200);
}
