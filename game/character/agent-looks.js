/* BASIC-STRIKE · Ajan seçimi
   Oyuncu envanterden mavi ve kırmızı için ayrı ajan seçer (game/ui/inventory.js). Hangi takımdaysa o takımın
   ajanı görünür; devre arasında taraf değişince ajan da değişir. Yalnız görünüştür: can, hız ve isabet
   yerleri aynıdır. Botlar klasik askerdir. Çizimler: agents.js */
'use strict';

/* 0 klasik asker, 1-4 o takımın AGENT_IDS sırasındaki ajanı. Sıra kaydedilir ve ağdan gider: yenisini sona ekle.
   Ağdan iki takımın seçimi tek sayıyla gider: mavi + kırmızı * 8 */
var agentPick = { blue: 0, red: 0 };

function agentClean(team, n) { return AGENT_IDS[team][(n | 0) - 1] ? n | 0 : 0; }
function agentCode() { return agentPick.blue + agentPick.red * 8; }
// görünüş kimliği: 'blue' ve 'red' klasik asker, gerisi AGENTS adı
function agentLook(team, code) {
  team = team === 'red' ? 'red' : 'blue';
  return AGENT_IDS[team][(team === 'red' ? code >> 3 & 7 : code & 7) - 1] || team;
}
function myLook() { return agentLook(player.team, agentCode()); }

// envanterden seçildi: eldeki eldivenler hemen değişir, öbür oyunculara sync.js gönderir
function setAgent(team, n) {
  agentPick[team] = agentClean(team, n);
  if (!spec.on) updateViewTeam(myLook());
}
var AGENT_KEY = 'dust2-agents';      // kendi kaydında durur: nedeni game/weapons/knife-looks.js
function saveAgents() { try { localStorage.setItem(AGENT_KEY, agentPick.blue + ',' + agentPick.red); } catch (e) {} }
function loadAgents() {
  var s = '';
  try { s = localStorage.getItem(AGENT_KEY) || ''; } catch (e) {}
  s = s.split(',');
  agentPick.blue = agentClean('blue', s[0]); agentPick.red = agentClean('red', s[1]);
}

// askerin giydiği: takımı ya da seçimi değişince gövde ve eller yeniden giydirilir
function dressSoldier(t) {
  var look = agentLook(t.team, t.agent | 0);
  if (t.look === look) return;
  t.look = look;
  t.body.geometry = soldierGeometry(look);
  t.body.material = soldierMats(t.body.geometry, look, 'skin');
  setHandPose(t, -1, t.handL.userData.pose); setHandPose(t, 1, t.handR.userData.pose);
}
function setAvatarAgent(t, code) {
  if (!t || (t.agent | 0) === (code | 0)) return;
  t.agent = code | 0;
  dressSoldier(t);
}
