/* BASIC-STRIKE · Casual: turun oyuncusu (MVP)
   Tur bitince bir kişiye yıldız verilir: bombayı imha edene, bombası patlayana, yoksa kazanan takımda o turda en çok
   öldürene. Yıldızlar maç boyunca birikir, skor tablosunda görünür. Çok oyunculuda oda sahibi karar verir. */
'use strict';

var mvpNet = {};                   // konukta: herkesin yıldızı, anahtar (p:… ya da b:…) → sayı

// tur başı: herkesin o anki öldürme sayısı
function mvpRoundStart() {
  stats.k0 = stats.kills;
  for (var id in mpGuests) mpGuests[id].k0 = mpGuests[id].kills || 0;
  localBots().forEach(function (t) { t.k0 = t.kills || 0; });
}
// takımlardaki herkes: up ayakta mı, kills bu turda, all bütün maçta, o sayıları tutan kayıt
function mvpList() {
  var L = watching ? [] : [{ key: myKey(), name: userName || txt('OYUNCU'), team: player.team, up: player.hp > 0 && !ctrlOn(), o: stats }], id, g;
  for (id in mpGuests) {
    g = mpGuests[id];
    if (g.team && g.joined) L.push({ key: 'p:' + id, name: g.name, team: g.team, up: mpGuestUp(g) && !g.ctrl, o: g });
  }
  localBots().forEach(function (t) { L.push({ key: botKey(t), name: t.name, team: t.team, up: t.state === 'alive' || !!ctlAvatar(t) || (ctrlOn() && ctrl.t === t), o: t }); });
  L.forEach(function (p) { p.all = p.o.kills || 0; p.kills = p.all - (p.o.k0 || 0); });
  return L;
}
// bombayı kuran ya da imha eden kim; bot kontrol ediyorduysa yıldız botun
function mvpKeyOf(key) {
  var w = payKeyOf(key);
  return w === 'me' ? myKey() : typeof w === 'string' ? w : w ? botKey(w) : key;
}
function mvpBetter(a, b) {
  if (a.kills !== b.kills) return a.kills > b.kills;
  if (a.up !== b.up) return a.up;
  return a.all > b.all;
}
function mvpPick(win, why) {
  var L = mvpList(), hero = why === 'defuse' ? mvpKeyOf(bomb.by) : why === 'bomb' ? bomb.hero : '', best = null, i;
  for (i = 0; i < L.length; i++) if (hero && L[i].key === hero) return { p: L[i], why: why };
  for (i = 0; i < L.length; i++) if ((!win || L[i].team === win) && (!best || mvpBetter(L[i], best))) best = L[i];
  if (!best) return null;
  if (best.kills > 0) return { p: best, why: 'kill' };
  return win && best.up ? { p: best, why: 'stay' } : null;      // kimse öldürmeden süre doldu: ayakta kalanlardan biri
}
// oda sahibi ve tek oyuncu: tur bitince
function mvpGive(win, why) {
  var r = mvpPick(win, why), m;
  if (!r) return;
  r.p.o.mvp = (r.p.o.mvp || 0) + 1;
  m = { t: 'mvp', k: r.p.key, n: r.p.name, w: r.why, c: r.p.kills };
  mvpShow(m);
  mvpTell(null, m);
}
// konuklara duyur; m yoksa yalnız yıldız sayıları gider (maça sonradan giren)
function mvpTell(id, m) {
  if (mpRole !== 'host') return;
  m = m || { t: 'mvp', k: '' };
  m.a = {};
  mvpList().forEach(function (p) { if (p.o.mvp) m.a[p.key] = p.o.mvp; });
  if (id) mpSendTo(id, m); else mpBroadcast(m);
}
function mvpMsg(m) {
  mvpNet = m.a || {};
  stats.mvp = mvpNet[myKey()] || 0;
  if (m.k) mvpShow(m);
  if (scoreboardVisible) renderScoreboard();
}
function mvpWhy(m) {
  return m.w === 'defuse' ? txt('bombayı imha etti') : m.w === 'bomb' ? txt('bombası patladı') : m.w === 'stay' ? txt('ayakta kaldı') : txt('bu turda {0} öldürme', m.c);
}
function mvpShow(m) { roundMvp(m.n, mvpWhy(m), m.k === myKey()); }
// skor tablosundaki yıldız sayısı (sen hariç; seninki stats.mvp)
function mvpCount(t) { return (mpRole === 'guest' ? mvpNet[specKeyOf(t)] : ((t.isRemote && mpGuests[t.netId]) || t).mvp) || 0; }
