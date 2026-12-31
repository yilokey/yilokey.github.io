/* BASIC-STRIKE · Casual botu: taktik
   Her takım tur başında bir plan seçer (hızlı giriş, iki yoldan giriş, aldatma, yayılıp bekleme…), planı botlarına dağıtır,
   gördüğünü ve duyduğunu paylaşır ve ona göre karar değiştirir. Tutmayan plan bir dahaki sefere daha az seçilir.
   Yollar, savunma ve kurma yerleri harita dosyasındaki "tactics" bölümünden gelir; yoksa haritanın bot yollarından çıkarılır.
   Yürüyüş, görme ve çatışma: casual-bot.js */
'use strict';

/* tac[ATTACK] / tac[DEFEND]: plan adı, site hedef bölge, phase stage (yerini al) ya da hit (gir), hitAt girişin zamanı,
   seen görülen düşmanlar, noise duyulanlar, deaths ölen arkadaşların yeri */
var tac = null, tacMem = null, tacAt = 0;
var TAC_SITES = ['A', 'B'];

function tacZero() {
  return { plan: '', site: '', fake: '', phase: 'stage', hitAt: 0, hitOn: 0, seen: {}, noise: [], deaths: [], used: {}, thrown: {}, fetch: null, defuser: null, alert: '', alertAt: 0, alertT: 0 };
}
function tacticsReset() {
  tac = { blue: tacZero(), red: tacZero() };
  tacMem = { blue: {}, red: {}, hit: { A: 0, B: 0 } };
}
function tacBots(team) { return localBots().filter(function (t) { return t.team === team && t.state === 'alive'; }); }
function tacOther(site) { return site === 'A' ? 'B' : 'A'; }
function tacElapsed() { return ROUND_TIME - round.left; }
function tacShuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function tacAny(a) { return a[Math.floor(Math.random() * a.length)]; }

// ---------- haritanın yolları ----------
var tacMap = null, tacMapId = '';
function tacData() {
  if (tacMap && tacMapId === currentMapId) return tacMap;
  var D = currentMap.tactics;
  tacMapId = currentMapId;
  if (D) { tacMap = D; return D; }
  // yazılmamışsa: her takımın yolu bir hat, bekleme yeri yolun beşte ikisi
  tacMap = { lanes: { blue: {}, red: {} } };
  ['blue', 'red'].forEach(function (team) {
    (currentMap.routes[team] || []).forEach(function (r, n) {
      var len = 0, at = 0, stage = 0, i, steps = [0];
      for (i = 1; i < r.length; i++) { len += Math.sqrt(Math.pow(r[i][0] - r[i - 1][0], 2) + Math.pow(r[i][1] - r[i - 1][1], 2)); steps.push(len); }
      for (i = 1; i < r.length; i++) if (steps[i] <= len * 0.42) stage = i;
      tacMap.lanes[team]['y' + n] = { way: r.slice(1), stage: Math.max(0, stage - 1), site: '' };
    });
  });
  return tacMap;
}
function tacLanes(team) { var L = tacData().lanes; return L[team] || L; }
function siteLanes(site) { var L = tacLanes(ATTACK), out = []; for (var k in L) if (L[k].site === site) out.push(k); return out; }

// ---------- tur başı ----------
function tacChoose(team, list) {
  var M = tacMem[team], sum = 0, w = list.map(function (o) { var m = M[o[0]] || 0, v = o[1] * Math.pow(m > 0 ? 1.3 : 0.62, Math.abs(m)); sum += v; return v; });
  var r = Math.random() * sum;
  for (var i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i][0]; }
  return list[0][0];
}
function tacticsNewRound() {
  if (!tac) tacticsReset();
  tac.blue = tacZero(); tac.red = tacZero();
  ['blue', 'red'].forEach(function (team) {
    var bots = tacShuffle(tacBots(team));
    bots.forEach(function (t, i) { t.role = ''; t.lane = ''; t.post = null; t.task = null; t.taskKey = ''; t.staged = false; t.nextPlan = 0; t.slow = i * 0.35; t.brave = Math.random() < 0.25; });
    if (!bots.length) return;
    if (!bombOn()) planClear(team, bots);
    else if (team === ATTACK) planAttack(bots);
    else planDefend(bots);
  });
}
function planAttack(bots) {
  var T = tac[ATTACK], n = bots.length, poor = bots.filter(function (t) { return t.kit && t.kit.rifle < 0; }).length > n / 2;
  var name = tacChoose(ATTACK, [['rushA', poor ? 1.4 : 0.7], ['rushB', poor ? 1.6 : 0.9], ['splitA', 1.1], ['splitB', 1.0], ['fakeA', n > 1 ? 0.8 : 0], ['fakeB', n > 1 ? 0.8 : 0], ['roam', poor ? 0.5 : 1.3]]);
  var kind = name.slice(0, -1), S = name === 'roam' ? '' : name.slice(-1), L = S ? siteLanes(S) : [], text;
  T.plan = name; T.site = S;
  // bombayı taşıyan bot planın asıl yönünde olsun, aldatmaya gitmesin
  bots.sort(function (a, b) { return (bomb.by === botKey(b) ? 1 : 0) - (bomb.by === botKey(a) ? 1 : 0); });
  if (kind === 'rush') {
    var one = tacAny(L);
    bots.forEach(function (t) { t.lane = one; });
    T.phase = 'hit'; T.hitOn = 0;
    text = txtNet('Hızlıca {0} bölgesine giriyoruz', S);
  } else if (kind === 'split') {
    bots.forEach(function (t, i) { t.lane = L[i % L.length]; });
    T.hitAt = 24 + Math.random() * 14;
    text = txtNet('{0} bölgesine iki yoldan aynı anda gireceğiz', S);
  } else if (kind === 'fake') {
    var F = siteLanes(tacOther(S)), k = n >= 4 ? 2 : 1;
    T.fake = tacOther(S);
    bots.forEach(function (t, i) { if (i >= n - k) { t.role = 'fake'; t.lane = F[0]; } else t.lane = L[i % L.length]; });
    T.hitAt = 30 + Math.random() * 10;
    text = txtNet('{0} tarafında ses yapıp {1} bölgesine gireceğiz', T.fake, S);
  } else {
    var all = Object.keys(tacLanes(ATTACK));
    tacShuffle(all);
    bots.forEach(function (t, i) { t.lane = all[i % all.length]; });
    T.hitAt = 32 + Math.random() * 18;
    text = txtNet('Yayılıp açık arıyoruz, sonra birlikte gireceğiz');
  }
  tacSay(ATTACK, bots[0], text);
}
function planDefend(bots) {
  var T = tac[DEFEND], n = bots.length, h = tacMem.hit, more = h.A === h.B ? tacAny(TAC_SITES) : h.A > h.B ? 'A' : 'B', less = tacOther(more), order;
  // rakip hep aynı yere geliyorsa oraya yığılır; bazen tersine kumar oynar
  if (Math.random() < 0.15) { order = [less, less, more, 'mid', less]; T.plan = 'stack'; }
  else if (Math.abs(h.A - h.B) >= 2) { order = [more, less, more, 'mid', more]; T.plan = 'stack'; }
  else { order = [more, less, 'mid', more, less]; T.plan = 'even'; }
  var c = { A: 0, B: 0, mid: 0 };
  bots.forEach(function (t, i) {
    var S = order[i % order.length];
    c[S]++;
    t.post = { site: S, i: tacSpot(T, S), at: 0 };
    if (Math.random() < 0.24) t.role = 'peek';                 // erken çıkıp hatta bakar, sonra yerine döner
  });
  if (n > 1) tacSay(DEFEND, bots[0], txtNet('Yerler: A {0}, B {1}{2}', c.A, c.B, c.mid ? txtNet(', orta {0}', c.mid) : ''));
}
// bölgedeki en az kullanılan savunma noktası
function tacSpot(T, S) {
  var G = tacData().guard[S], best = 0, bu = 1e9;
  for (var i = 0; i < G.length; i++) { var u = (T.used[S + i] || 0) + Math.random() * 0.6; if (u < bu) { bu = u; best = i; } }
  T.used[S + best] = (T.used[S + best] || 0) + 1;
  return best;
}
function planClear(team, bots) {
  var T = tac[team], n = bots.length, L = tacShuffle(Object.keys(tacLanes(team))), text;
  T.plan = tacChoose(team, [['push', 1], ['split', 1.2], ['hold', 0.9], ['bait', n > 1 ? 0.8 : 0]]);
  if (T.plan === 'push') { bots.forEach(function (t, i) { t.lane = L[i % 5 < 3 ? 0 : 1 % L.length]; }); T.phase = 'hit'; text = txtNet('Hep birlikte bastırıyoruz'); }
  else if (T.plan === 'split') { bots.forEach(function (t, i) { t.lane = L[i % Math.min(3, L.length)]; }); T.hitAt = 9 + Math.random() * 9; text = txtNet('Ayrı yollardan sıkıştırıyoruz'); }
  else if (T.plan === 'hold') { bots.forEach(function (t, i) { t.lane = L[i % L.length]; }); T.hitAt = 26 + Math.random() * 20; text = txtNet('Acele etmiyoruz, onlar gelsin'); }
  else {
    bots.forEach(function (t, i) { t.lane = L[i === 0 ? 0 : 1 % L.length]; if (!i) t.role = 'fake'; });
    T.hitAt = 13 + Math.random() * 8;
    text = txtNet('Ben dikkatlerini çekeceğim, siz öbür yoldan vurun');
  }
  tacSay(team, bots[0], text);
}
// plan takım sohbetinde söylenir: insan oyuncular da ona göre oynayabilir
function tacSay(team, t, text) {
  if (!t) return;
  if (inTeam(team)) chatAddLine(t.name, team, text, 'team', false);
  if (mpRole === 'host') mpChatRelay(team, t.name, 'team', text);
}

// ---------- tur sonu: tutan planı hatırla ----------
function tacticsRoundOver(win) {
  if (!tac) return;
  ['blue', 'red'].forEach(function (team) {
    var P = tac[team].plan, M = tacMem[team];
    if (P && win) M[P] = Math.max(-3, Math.min(3, (M[P] || 0) + (win === team ? 1 : -1)));
  });
  var S = bomb.site || (tac[ATTACK].phase === 'hit' ? tac[ATTACK].site : '');
  if (S) { tacMem.hit.A *= 0.75; tacMem.hit.B *= 0.75; tacMem.hit[S]++; }
}

// ---------- paylaşılan bilgi ----------
function tacNoise(team, x, z, nowS) {
  var N = tac[team].noise;
  N.push({ x: x, z: z, t: nowS });
  if (N.length > 24) N.shift();
}
function tacDeath(team, x, z) {
  if (!tac || !casualOn()) return;
  tac[team].deaths.push({ x: x, z: z, t: performance.now() / 1000 });
}
// S bölgesinin çevresinde ne kadar düşman belirtisi var
function tacDanger(T, S, nowS) {
  var m = siteMid(S), v = 0, k, n = 0;
  function near(o, r) { return (o.x - m.x) * (o.x - m.x) + (o.z - m.z) * (o.z - m.z) < r * r; }
  for (k in T.seen) if (nowS - T.seen[k].t < 7 && near(T.seen[k], 27)) v++;
  T.noise.forEach(function (o) { if (nowS - o.t < 5 && near(o, 25)) n += 0.3; });
  T.deaths.forEach(function (o) { if (nowS - o.t < 8 && near(o, 25)) v += 1.2; });
  return v + Math.min(1.4, n);
}
// en son nerede görüldüler
function tacLastSeen(T, nowS, age, t) {
  var best = null, bs = 1e9;
  for (var k in T.seen) {
    var o = T.seen[k], a = nowS - o.t;
    if (a > age) continue;
    var s = distTo(t, o.x, o.z) + a * 3;
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}

// ---------- takım kararları (saniyede iki kez) ----------
function tacticsTick(nowS) {
  botPaths = 2;
  if (!tac || mpRole === 'guest' || paused) return;
  botFootsteps(nowS);
  if (round.phase !== 'live' || nowS < tacAt) return;
  tacAt = nowS + 0.5;
  if (bombOn()) { tickAttack(nowS); tickDefend(nowS); }
  else ['blue', 'red'].forEach(function (team) {
    var T = tac[team], b = tacBots(team), c = teamCounts();
    if (T.phase === 'stage' && (tacElapsed() > T.hitAt || c[team].up >= c[otherTeam(team)].up + 2 || round.left < 45)) T.phase = 'hit';
    if (T.phase === 'stage' && T.plan === 'split' && b.length && b.every(function (t) { return t.staged; }) && tacElapsed() > 6) T.phase = 'hit';
  });
}
function tickAttack(nowS) {
  var T = tac[ATTACK], bots = tacBots(ATTACK), c = teamCounts(), u;
  T.fetch = null;
  if (bomb.st === 'ground') {
    bots.forEach(function (t) { if (!T.fetch || distTo(t, bomb.x, bomb.z) < distTo(T.fetch, bomb.x, bomb.z)) T.fetch = t; });
    return;
  }
  if (bomb.st !== 'carried') return;
  if (T.phase === 'stage') {
    var ready = bots.length && bots.every(function (t) { return t.staged; });
    if (tacElapsed() > T.hitAt || round.left < 48 || c[ATTACK].up >= c[DEFEND].up + 2 || (ready && T.plan.indexOf('split') === 0 && tacElapsed() > 14)) {
      if (!T.site) {
        T.site = tacWeakSite(T, nowS);
        tacSay(ATTACK, bots[0], txtNet('{0} daha boş görünüyor, oraya', T.site));
      }
      T.phase = 'hit'; T.hitOn = nowS;
    }
  } else if (!T.hitOn) T.hitOn = nowS;
  else if (nowS - T.hitOn > (T.plan.indexOf('rush') === 0 ? 52 : 38) && round.left > 40 && bots.length > 1 && !bots.some(function (t) { return distTo(t, siteMid(T.site).x, siteMid(T.site).z) < 20; })) {          // yolda takıldılar: öbür bölgeye dön
    T.site = tacOther(T.site); T.hitOn = nowS; T.thrown = {};
    tacSay(ATTACK, bots[0], txtNet('Olmadı, {0} bölgesine dönüyoruz', T.site));
  }
  // bombayı insan taşıyorsa ve bir bölgeye vardıysa botlar oraya gelir
  if (bomb.by.charAt(0) === 'p' && (u = unitAt(bomb.by))) TAC_SITES.forEach(function (S) {
    var m = siteMid(S);
    if (Math.sqrt((u.x - m.x) * (u.x - m.x) + (u.z - m.z) * (u.z - m.z)) < 15 && (T.site !== S || T.phase === 'stage')) { T.site = S; T.phase = 'hit'; T.hitOn = nowS; T.thrown = {}; }
  });
}
function tacWeakSite(T, nowS) {
  var best = 'A', bs = -1e9;
  TAC_SITES.forEach(function (S) {
    var v = -tacDanger(T, S, nowS) * 1.2 + Math.random() * 1.2 - (tacMem.hit[S] || 0) * 0.35;
    if (v > bs) { bs = v; best = S; }
  });
  return best;
}
function tickDefend(nowS) {
  var T = tac[DEFEND], bots = tacBots(DEFEND);
  if (bomb.st === 'planted') {
    // en yakın bot imha eder, kiti olan öne geçer; başında bir insan varsa botlar onu korur
    var best = null;
    function far(t) { return distTo(t, bomb.x, bomb.z) - (t.busy ? 9 : 0) - (t.cutter ? 6 : 0); }
    if (!act.kind || player.team !== DEFEND) bots.forEach(function (t) { if (!best || far(t) < far(best)) best = t; });
    T.defuser = best;
    return;
  }
  var a = tacDanger(T, 'A', nowS), b = tacDanger(T, 'B', nowS), S = a > b ? 'A' : 'B', hi = Math.max(a, b), lo = Math.min(a, b);
  if (hi >= 1.5 && hi > lo + 0.6) {
    if (T.alert !== S) { T.alert = S; T.alertAt = nowS; if (bots.length > 1) tacSay(DEFEND, tacNearest(bots, S), txtNet('{0} tarafına geliyorlar', S)); }
    T.alertT = nowS;
  } else if (T.alert && nowS - T.alertT > 10) T.alert = '';
}
function tacNearest(bots, S) {
  var m = siteMid(S), best = bots[0];
  bots.forEach(function (t) { if (distTo(t, m.x, m.z) < distTo(best, m.x, m.z)) best = t; });
  return best;
}
// köşe tutmaya vakti yok
function tacHurry(t) {
  if (!bombOn()) return round.left < 25;
  if (bomb.st === 'planted') return t.team === DEFEND ? bomb.left < 25 : false;
  return t.team === ATTACK && (round.left < 28 || (tac[ATTACK].phase === 'hit' && tac[ATTACK].plan.indexOf('rush') === 0));
}

// ---------- botun işi ----------
/* way: sırayla geçilecek yerler · hold: [x, z, baktığı x, z] varınca durup tutulacak yer · speed: hız · wait: bu andan önce başlama */
function setTask(t, key, o) {
  if (t.taskKey === key) return;
  t.taskKey = key;
  o.i = 0; o.at = 0;
  if (o.way) o.way = o.way.map(function (w, i) { return tacJitter(w[0], w[1], i === o.way.length - 1 && o.exact ? 0 : 0.9); });
  if (o.hold && !o.exact) { var q = tacJitter(o.hold[0], o.hold[1], 0.6); o.hold = [q.x, q.z, o.hold[2], o.hold[3]]; }
  t.task = o; t.nav = null; t.staged = false;
}
function tacJitter(x, z, r) {
  for (var i = 0; r && i < 4; i++) {
    var nx = x + (Math.random() * 2 - 1) * r, nz = z + (Math.random() * 2 - 1) * r;
    if (npcClear(nx, nz, 0.45) && lineClearCells(x, z, nx, nz)) return { x: nx, z: nz };
  }
  return { x: x, z: z };
}
function tacStep(t, dt, nowS) {
  if (nowS >= t.nextPlan) {
    t.nextPlan = nowS + 0.3 + Math.random() * 0.2;
    if (!bombOn()) thinkClear(t, tac[t.team], nowS);
    else if (t.team === ATTACK) thinkAttack(t, tac[ATTACK], nowS);
    else thinkDefend(t, tac[DEFEND], nowS);
    if (t.busy || t.toss) return;
  }
  var k = t.task, g;
  if (!k) return;
  // yolunun üstündeki tüfeği alır
  if (round.phase === 'live' && !tacHurry(t) && (g = botGunNear(t, 9))) {
    if (botGo(t, g.mesh.position.x, g.mesh.position.z, BOT_RUN, dt, nowS) || distTo(t, g.mesh.position.x, g.mesh.position.z) < 0.9) botTakeGun(t, g);
    tacFace(t, dt, nowS, true);
    return;
  }
  if (k.wait && nowS < k.wait) { tacFace(t, dt, nowS, false); return; }
  if (k.way && k.i < k.way.length) {
    var w = k.way[k.i], end = k.i === k.way.length - 1;
    if (botGo(t, w.x, w.z, k.speed || BOT_RUN, dt, nowS) || (!(end && k.exact) && distTo(t, w.x, w.z) < 1.7)) { k.i++; t.nav = null; }
    tacFace(t, dt, nowS, true);
    return;
  }
  if (!k.hold) { t.nextPlan = Math.min(t.nextPlan, nowS + 0.1); tacFace(t, dt, nowS, false); return; }
  if (!k.at) { if (botGo(t, k.hold[0], k.hold[1], k.speed || BOT_RUN, dt, nowS)) { k.at = nowS; t.staged = true; } tacFace(t, dt, nowS, true); return; }
  if (!tacFace(t, dt, nowS, false)) {              // yerinde: açıyı tutar, hafifçe tarar
    var p = t.group.position, a = Math.atan2(-(k.hold[2] - p.x), -(k.hold[3] - p.z)) + Math.sin(nowS * 0.55 + t.seed) * 0.32;
    turnTo(t, p.x - Math.sin(a) * 5, p.z - Math.cos(a) * 5, 4, dt);
  }
}
// duyduğu ya da arkadaşının gördüğü yere, yoksa yürüdüğü yöne bakar; bakacak bir şey bulduysa true
function tacFace(t, dt, nowS, moving) {
  if (nowS - (t.heardT || -99) < 1.8 && distTo(t, t.heardX, t.heardZ) < (moving && nowS - (t.hurtT || -99) > 1.5 ? 14 : 60)) { turnTo(t, t.heardX, t.heardZ, 6, dt); return true; }
  var o = tacLastSeen(tac[t.team], nowS, 2, t);
  if (o && distTo(t, o.x, o.z) < 18) { turnTo(t, o.x, o.z, 6, dt); return true; }
  if (!moving || !t.nav) return false;
  var p = t.group.position;
  turnTo(t, p.x + (t.dirX || 0) * 5, p.z + (t.dirZ || 0) * 5, 7, dt);
  return true;
}

// ---------- saldırı ----------
function thinkAttack(t, T, nowS) {
  var p = t.group.position, D = tacData(), mine = bomb.st === 'carried' && bomb.by === botKey(t), L = tacLanes(ATTACK);
  if (bomb.st === 'planted') { thinkPost(t, T, nowS); return; }
  if (bomb.st === 'done') { t.task = null; t.taskKey = ''; return; }
  if (bomb.st === 'ground') {
    if (T.fetch === t) { setTask(t, 'fetch' + Math.round(bomb.x) + ',' + Math.round(bomb.z), { way: [[bomb.x, bomb.z]], exact: true }); return; }
    if (T.fetch && distTo(t, bomb.x, bomb.z) < 26 && T.phase === 'hit') { setTask(t, 'cover' + Math.round(bomb.x), { hold: [bomb.x + (t.side || 1) * 2, bomb.z + 1.5, siteMid(T.site || 'A').x, siteMid(T.site || 'A').z] }); return; }
  }
  // vakit azaldı ya da bölgeye girildi: bomba hemen kurulur
  if (mine && (T.phase === 'hit' || round.left < 30)) {
    var S = siteAt(p.x, p.z);
    if (S && t.taskKey.indexOf('plant') === 0 && (!t.task || t.task.i >= t.task.way.length)) { botBusy(t, 'plant'); return; }
    if (S || distTo(t, siteMid(T.site).x, siteMid(T.site).z) < 13) {
      var spot = tacAny(D.plant[S || T.site]);
      setTask(t, 'plant' + (S || T.site), { way: [spot], exact: true });
      return;
    }
  }
  if (!t.lane || !L[t.lane]) t.lane = tacAny(Object.keys(L));
  var lane = L[t.lane];
  if (T.phase === 'stage' || (t.role === 'fake' && nowS - T.hitOn < 5)) {
    // aldatma: asıl giriş başlamadan önce bomba atıp ses yapar
    if (t.role === 'fake' && tacElapsed() > T.hitAt - 8 && t.staged) {
      tacNade(t, T, T.fake, nowS, true);
      if (Math.random() < 0.6 && botCanShoot(t)) botBlindShot(t, lane.way[lane.stage + 1] || lane.way[lane.stage], nowS);
    }
    var next = lane.way[lane.stage + 1] || lane.way[lane.stage];
    setTask(t, 'stage' + t.lane, { way: lane.way.slice(0, lane.stage), hold: [lane.way[lane.stage][0], lane.way[lane.stage][1], next[0], next[1]], wait: nowS + t.slow });
    return;
  }
  // giriş
  tacNade(t, T, T.site, nowS, false);
  if (lane.site !== T.site) {
    var best = '', bd = 1e9;
    siteLanes(T.site).forEach(function (k) { var w = L[k].way[L[k].stage], d = distTo(t, w[0], w[1]); if (d < bd) { bd = d; best = k; } });
    t.lane = best; lane = L[best];
    setTask(t, 'move' + best, { way: lane.way.slice(tacNear(t, lane.way, lane.stage)) });
    return;
  }
  if (t.taskKey === 'move' + t.lane || t.taskKey === 'hit' + t.lane) {
    if (t.task && t.task.i < t.task.way.length) return;
    var i = tacPostSpot(t, T.site), q = D.post[T.site][i];              // içerideyiz: bomba kurulurken çevreyi tut
    setTask(t, 'in' + T.site + i, { hold: [q[0], q[1], q[2], q[3]] });
    return;
  }
  if (t.taskKey.indexOf('in' + T.site) === 0) return;
  var from = tacNear(t, lane.way);
  setTask(t, 'hit' + t.lane, { way: lane.way.slice(from), wait: nowS + (mine ? 1.6 : 0) + t.slow });
}
// yolun bota en yakın durağı
function tacNear(t, way, from) {
  var best = from || 0, bd = 1e9;
  for (var i = best; i < way.length; i++) { var d = distTo(t, way[i][0], way[i][1]); if (d < bd) { bd = d; best = i; } }
  return best;
}
// kurulduktan sonra tutulacak yer: herkese ayrı
function tacPostSpot(t, S) {
  var P = tacData().post[S], T = tac[t.team];
  for (var i = 0, best = 0, bs = 1e9; i < P.length; i++) {
    var s = distTo(t, P[i][0], P[i][1]) + (T.used['p' + S + i] && T.used['p' + S + i] !== t ? 40 : 0);
    if (s < bs) { bs = s; best = i; }
  }
  T.used['p' + S + best] = t;
  return best;
}
function someoneDefusing() {
  if (act.kind === 'defuse') return true;
  for (var i = 0; i < targets.length; i++) if (targets[i].busy === 'defuse' && targets[i].state === 'alive') return true;
  return false;
}
function thinkPost(t, T, nowS) {
  var d = distTo(t, bomb.x, bomb.z), S = bomb.site;
  if (someoneDefusing() && d < 40) { setTask(t, 'stop', { way: [[bomb.x, bomb.z]] }); return; }          // imha sesi: hemen bombaya
  if (t.taskKey === 'stop') t.taskKey = '';
  if (bomb.left < 7 && d < BOMB_R + 3) { tacFlee(t); return; }
  if (t.taskKey === 'flee') return;
  var i = tacPostSpot(t, S), q = tacData().post[S][i];
  setTask(t, 'post' + S + i, { hold: [q[0], q[1], q[2], q[3]] });
}
// patlamadan önce uzaklaş
function tacFlee(t) {
  var L = tacLanes(ATTACK), pts = [], best = null, bs = 1e9;
  for (var k in L) L[k].way.forEach(function (w) { pts.push(w); });
  pts.push([teamSpawnDef(DEFEND).x, teamSpawnDef(DEFEND).z]);
  pts.forEach(function (w) {
    var b = Math.sqrt((w[0] - bomb.x) * (w[0] - bomb.x) + (w[1] - bomb.z) * (w[1] - bomb.z)), d = distTo(t, w[0], w[1]);
    if (b > BOMB_R + 2 && d < bs) { bs = d; best = w; }
  });
  if (best) setTask(t, 'flee', { way: [best] });
}
// giriş bombaları: haritadaki listeden, herkes farklı yere
function tacNade(t, T, S, nowS, noisy) {
  var list = (tacData().nades || {})[S];
  if (!list || !t.kit || t.toss) return;
  for (var i = 0; i < list.length; i++) {
    if (T.thrown[S + i]) continue;
    var n = list[i], type = n[0], d = distTo(t, n[1], n[2]);
    if (!t.kit.nades[type] || d < 7 || d > 27) continue;
    if (botThrow(t, type, n[1], n[2], nowS)) { T.thrown[S + i] = true; return; }
  }
  if (noisy && t.kit.nades.he && botThrow(t, 'he', siteMid(S).x, siteMid(S).z, nowS)) return;
}
// görmeden ateş: ses yapmak için
function botBlindShot(t, w, nowS) {
  if (nowS < t.nextShot) return;
  t.nextShot = nowS + 0.16;
  botSpend(t);
  var mz = botMuzzle(t), dir = new THREE.Vector3(w[0] - mz.x + (Math.random() - 0.5) * 2, 0.4, w[1] - mz.z).normalize();
  raycaster.set(mz, dir); raycaster.far = 60;
  var hit = firstSolidHit(raycaster.intersectObjects(hittables, false));
  botShotLook(t, mz.clone().addScaledVector(dir, hit ? hit.distance : 60));
  playShot(botWeaponId(t), Math.max(0.04, Math.min(1, 1 - distTo(t, player.x, player.z) / shotRange(botWeaponId(t)))), mz.x, mz.z);
  botHear(t.team, t.group.position.x, t.group.position.z, shotRange(botWeaponId(t)), true);
}

// ---------- savunma ----------
function thinkDefend(t, T, nowS) {
  if (bomb.st === 'planted') { thinkRetake(t, T, nowS); return; }
  if (bomb.st === 'done') { t.task = null; t.taskKey = ''; return; }
  var D = tacData(), S = t.post ? t.post.site : 'A', o;
  if (!t.post) t.post = { site: S, i: tacSpot(T, S), at: 0 };
  // bölge basılıyor: yardıma koş. Öbür bölgede son kalan yerinde durur
  if (T.alert && T.alert !== S && nowS > T.alertAt + 0.4 + t.slow) {
    var mates = tacBots(DEFEND).filter(function (b) { return b !== t && b.post && b.post.site === S; }).length;
    if (S === 'mid' || mates || tacBots(DEFEND).length < 3) { t.post = { site: T.alert, i: tacSpot(T, T.alert), at: nowS }; S = T.alert; t.role = ''; }
  }
  // kalabalık geliyorsa bomba at
  if (t.kit && (t.kit.nades.he || t.kit.nades.flash) && (o = tacLastSeen(T, nowS, 2.5, t)) && distTo(t, o.x, o.z) > 8 && Math.random() < 0.25) {
    if (botThrow(t, t.kit.nades.he ? 'he' : 'flash', o.x, o.z, nowS)) return;
  }
  if (t.role === 'peek') {
    if (tacElapsed() > 19 + t.slow * 4 || T.alert) t.role = '';
    else { var k = tacAny(D.peek[S]); setTask(t, 'peek', { hold: [k[0], k[1], k[2], k[3]] }); return; }
  }
  // hep aynı köşede durmaz: arada bölge içinde yer değiştirir
  if (t.task && t.task.at && nowS - t.task.at > 17 + t.seed * 2 && !T.alert) {
    T.used[S + t.post.i] = Math.max(0, (T.used[S + t.post.i] || 1) - 1);
    t.post.i = tacSpot(T, S); t.taskKey = '';
  }
  var g = D.guard[S][t.post.i % D.guard[S].length];
  setTask(t, 'guard' + S + t.post.i, { hold: [g[0], g[1], g[2], g[3]] });
}
function thinkRetake(t, T, nowS) {
  var S = bomb.site, d = distTo(t, bomb.x, bomb.z), R = tacData().retake[S], bots = tacBots(DEFEND), i;
  // yetişemeyecekse silahını kurtarır
  if (bomb.left < defuseTime(t.cutter) + d / BOT_RUN * 0.9 + 0.4 && !t.busy) {
    if (d < BOMB_R + 3) tacFlee(t); else setTask(t, 'save', { hold: [t.group.position.x, t.group.position.z, bomb.x, bomb.z] });
    return;
  }
  if (T.defuser === t && d < 1.35) { if (bomb.st === 'planted') botBusy(t, 'defuse'); return; }
  // girişte toplan, sonra birlikte gir
  if (!T.push) {
    var near = bots.filter(function (b) { return distTo(b, bomb.x, bomb.z) < 24; }).length;
    if (near >= Math.min(bots.length, 3) || bomb.left < 33 || bots.length < 2) { T.push = nowS; if (bots.length > 1) tacSay(DEFEND, t, txtNet('Giriyoruz, biri imha etsin')); }
  }
  if (!T.push) {
    for (var best = R[0], bd = 1e9, n = 0; n < R.length; n++) { var q = distTo(t, R[n][0], R[n][1]); if (q < bd) { bd = q; best = R[n]; } }
    setTask(t, 'gather' + best[0], { hold: [best[0], best[1], bomb.x, bomb.z] });
    return;
  }
  if (T.defuser === t || bomb.left < 19) {
    if (d > 7 && t.kit && t.kit.nades.smoke && botThrow(t, 'smoke', bomb.x, bomb.z, nowS)) return;        // sis içinde imha
    setTask(t, 'defuse', { way: [[bomb.x, bomb.z]], exact: true });
    return;
  }
  i = tacPostSpot(t, S);
  var c = tacData().post[S][i];
  setTask(t, 'clear' + S + i, { hold: [c[0], c[1], c[2], c[3]] });
}

// ---------- bombasız haritalar: karşı takımı bitir ----------
var ROUND_LAST = 50;
function tacNearFoe(t) {
  var best = null, bd = 1e9;
  function see(x, z) { var d = distTo(t, x, z); if (d < bd) { bd = d; best = { x: x, z: z }; } }
  if (player.hp > 0 && player.team !== t.team) see(player.x, player.z);
  targets.forEach(function (o) { if (o.state === 'alive' && o.team !== t.team) see(o.group.position.x, o.group.position.z); });
  return best;
}
function thinkClear(t, T, nowS) {
  var L = tacLanes(t.team), lane = L[t.lane] || L[Object.keys(L)[0]], o;
  if (T.phase === 'stage' && !(t.role === 'fake' && tacElapsed() > 5)) {
    var w = lane.way[lane.stage], n = lane.way[lane.stage + 1] || w;
    setTask(t, 'stage' + t.lane, { way: lane.way.slice(0, lane.stage), hold: [w[0], w[1], n[0], n[1]], wait: nowS + t.slow });
    return;
  }
  if (t.kit && (o = tacLastSeen(T, nowS, 2.5, t)) && distTo(t, o.x, o.z) > 8 && Math.random() < 0.16 && botThrow(t, t.kit.nades.flash ? 'flash' : 'he', o.x, o.z, nowS)) return;
  // yakında görülen varsa peşine düş
  if ((o = tacLastSeen(T, nowS, 7, t)) && distTo(t, o.x, o.z) < (round.left < 45 ? 200 : 30) && t.hp > 30) {
    setTask(t, 'hunt' + Math.round(o.x / 4) + ',' + Math.round(o.z / 4), { way: [[o.x, o.z]] });
    return;
  }
  if (t.taskKey.indexOf('search') === 0 && round.left < ROUND_LAST) t.task = null;
  if (t.taskKey.indexOf('stage') === 0) { setTask(t, 'hit' + t.lane, { way: lane.way.slice(tacNear(t, lane.way)) }); return; }
  if (t.task && t.task.way && t.task.i < t.task.way.length) return;
  if (!t.taskKey) { setTask(t, 'hit' + t.lane, { way: lane.way.slice(tacNear(t, lane.way)), wait: nowS + t.slow }); return; }
  // vakit azaldı, kimse bulunamadı: en yakın düşmanın olduğu tarafa yürür, tur berabere bitmesin
  if (round.left < ROUND_LAST && (o = tacNearFoe(t))) { var q = tacJitter(o.x, o.z, Math.min(9, round.left / 5)); setTask(t, 'last' + Math.floor(nowS / 6), { way: [[q.x, q.z]] }); return; }
  // hattı bitirdi, kimse yok: haritanın başka bir yerini ara
  var all = tacLanes(otherTeam(t.team)), k = all[tacAny(Object.keys(all))], at = Math.floor(Math.random() * k.way.length);
  setTask(t, 'search' + Math.floor(nowS), { way: k.way.slice(at, at + 3) });
}
