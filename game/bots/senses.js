/* BASIC-STRIKE · Botlar: göz, kulak, hafıza
   Bot rakibin yerini yalnız üç yoldan öğrenir: kendi görür, sesini duyar, arkadaşı haber verir. Duvarın arkasındaki gerçek
   yeri hiçbir yerde kullanılmaz. Bildiği yer görünmüyorsa duvara değil, oradan çıkılacak köşeye bakar (botEntry).
   Bütün modlardaki botlar kullanır. Bu bilgiyle ne yapacağı: casual-bot.js, tactics.js, ölüm maçında update.js */
'use strict';

var BOT_EYE = 1.4;                           // gözünün yüksekliği (m)
var BOT_FOV = 0.26, BOT_CLEAR = 0.85;        // bakış yönüyle arasındaki açının kosinüsü: birincinin altını hiç görmez, ikincinin üstünü hemen fark eder
var BOT_SIGHT = 55, BOT_SIGHT_AWP = 80;      // gördüğü uzaklık (m)
var BOT_REACT = { easy: 0.85, normal: 0.55, hard: 0.34 };       // fark ettikten sonra ateş edene kadar (sn)
var BOT_NOTICE = { easy: 1.5, normal: 1, hard: 0.7 };           // göz ucuyla fark etme süresinin çarpanı
var BOT_KEEP = 0.4;                          // köşeyi dönen rakibi gözünde canlandırdığı süre (sn); bu sırada ateş etmez
var BOT_STEP_HEAR = 13, BOT_RELOAD_HEAR = 13, BOT_JOB_HEAR = 16;       // koşma, şarjör ve bomba başındaki seslerin duyulduğu uzaklık (m)
var botLooks = 0;                            // bu karede daha kaç köşe hesaplanabilir

function botForget(t) {
  t.notice = {}; t.mine = {}; t.ears = {}; t.entry = t.glance = t.aim = null;
  t.heardT = t.hurtT = -99; t.heardX = t.heardZ = t.heardV = t.hearAt = 0; t.heardKind = '';
  t.ambushT = t.rushT = t.listenNext = t.sneakEnd = t.sneakNext = t.glanceAt = t.lookAt = t.reactAt = 0;
}

// ---------- göz ----------
function foePos(tgt) { return tgt.kind === 'player' ? player : tgt.bot.group.position; }
function foeAlive(tgt) { return tgt.kind === 'player' ? player.hp > 0 : tgt.bot.state === 'alive'; }
function foeCrouch(tgt) { return tgt.kind === 'player' ? player.crouch || 0 : tgt.bot.crouchAmt || 0; }
// t'nin yerinden o noktası görünüyor mu (sis dahil)
function botLosClear(t, x, y, z) {
  var g = t.group.position, ey = (g.y || 0) + BOT_EYE - (t.crouchAmt || 0) * 0.45;
  return losClear(g.x, ey, g.z, x, y, z) && !smokeBlocks(g.x, ey, g.z, x, y, z);
}
// gövdenin görünen bir yeri: göğüs, baş, sağ ya da sol yan. Dönen, o yerin ayaklara göre kayması; görünmüyorsa null
function botSeesBody(t, o, c) {
  var g = t.group.position, dx = o.x - g.x, dz = o.z - g.z, d = Math.sqrt(dx * dx + dz * dz) || 1, y = o.y || 0, ux = -dz / d * 0.2, uz = dx / d * 0.2;
  if (botLosClear(t, o.x, y + 1.25 - c * 0.35, o.z)) return { x: 0, y: 1.25 - c * 0.35, z: 0 };
  if (botLosClear(t, o.x, y + 1.5 - c * 0.45, o.z)) return { x: 0, y: 1.5 - c * 0.45, z: 0 };
  for (var s = -1; s < 2; s += 2) if (botLosClear(t, o.x + ux * s, y + 1.2 - c * 0.35, o.z + uz * s)) return { x: ux * s, y: 1.2 - c * 0.35, z: uz * s };
  return null;
}
// bakış yönüne göre: 1 tam karşısı, 0 yanı, -1 arkası
function botFacing(t, x, z) {
  var g = t.group, dx = x - g.position.x, dz = z - g.position.z, d = Math.sqrt(dx * dx + dz * dz);
  return d < 1.6 ? 1 : (-Math.sin(g.rotation.y) * dx - Math.cos(g.rotation.y) * dz) / d;
}
// yavaş yavaş fark eder: karşısındakini hemen, göz ucundakini, uzaktakini ve kıpırdamayanı daha geç. Fark ettiyse gördüğü yer döner
function botNotice(t, key, kind, bot, dt, nowS) {
  var tgt = { kind: kind, bot: bot, key: key }, o = foePos(tgt), N = t.notice[key] || (t.notice[key] = { v: 0, t: 0 }), d = distTo(t, o.x, o.z), c = botFacing(t, o.x, o.z), see = null;
  if (d < (botWeaponId(t) === 'sniper' ? BOT_SIGHT_AWP : BOT_SIGHT) && c > BOT_FOV) see = botSeesBody(t, o, foeCrouch(tgt));
  if (!see) { N.v = Math.max(0, N.v - dt * 1.5); return null; }
  var vx = bot ? bot.velX || 0 : player.vx, vz = bot ? bot.velZ || 0 : player.vz, loud = bot ? bot.flashT > 0 : gunKick > 0.4;
  var need = 0.1 + 0.5 * (1 - clamp01((c - BOT_FOV) / (BOT_CLEAR - BOT_FOV))) + Math.max(0, d - 25) * 0.008;
  if (vx * vx + vz * vz < 0.5) need *= 1.5;
  if (see.x || see.y > 1.4 - foeCrouch(tgt) * 0.45) need *= 1.6;          // yalnız omzu ya da başı görünüyor
  if (loud) need *= 0.35;                                                 // namlu alevi göze çarpar
  if (nowS - N.t < 3 || nowS - t.hurtT < 1.5 || (nowS - t.heardT < 2.5 && Math.abs(t.heardX - o.x) + Math.abs(t.heardZ - o.z) < 8)) need *= 0.7;      // zaten bekliyordu
  N.v += dt / (need * (BOT_NOTICE[botDifficulty] || 1));
  if (N.v < 1) return null;
  N.v = 1; N.t = nowS;
  return { kind: kind, bot: bot, key: key, d: d, x: o.x, z: o.z, vx: vx, vz: vz, see: see, seenT: nowS };
}
// etrafına bakar: fark ettiği en yakın rakip. Gördüklerini aklında tutar ve takımına söyler
function botLook(t, nowS) {
  var best = null, dt = Math.min(0.35, nowS - (t.lookAt || 0)), i, o;
  t.lookAt = nowS;
  function check(key, kind, bot) {
    var s = botNotice(t, key, kind, bot, dt, nowS);
    if (!s) return;
    t.mine[key] = { x: s.x, z: s.z, t: nowS };
    tacReport(t, key, s.x, s.z, nowS);                                    // game/bots/tactics.js
    if (kind === 'player' ? player.protectUntil > nowS : bot.protectUntil > nowS) return;
    if (!best || s.d < best.d) best = s;
  }
  if (startedOnce && player.hp > 0 && player.team !== t.team) check(myKey(), 'player', null);
  for (i = 0; i < targets.length; i++) { o = targets[i]; if (o !== t && o.state === 'alive' && o.team !== t.team) check(specKeyOf(o), 'bot', o); }
  return best;
}
/* her karede: hedefini seçer ve gözüyle izler. tgt.see doluysa şu an görüyor ve ateş edebilir; boşsa rakip köşeyi döndü,
   tgt.x ve tgt.z onu son gördüğü yerden çok az ilerletip durur. Dönen: hedef ya da null */
function botEyes(t, dt, nowS) {
  var was = t.target, now, o;
  if (was && !foeAlive(was)) was = t.target = null;
  if (was) {
    o = foePos(was);
    was.see = botSeesBody(t, o, foeCrouch(was));
    if (was.see) {
      if (nowS - was.seenT > 0.12) { t.reactAt = Math.max(t.reactAt, nowS + (BOT_REACT[botDifficulty] || 0.55) * (0.4 + Math.random() * 0.3)); botAimShake(t); }      // köşeden yeniden çıktı: bir daha tepki verir
      was.x = o.x; was.z = o.z; was.vx = was.bot ? was.bot.velX || 0 : player.vx; was.vz = was.bot ? was.bot.velZ || 0 : player.vz; was.seenT = nowS; }
    else {
      if (nowS - was.seenT < 0.15) { was.x += was.vx * dt; was.z += was.vz * dt; }      // sonra duvarın arkasından izlemez, köşede bekler
      if (nowS - was.seenT > BOT_KEEP) { t.lostT = nowS; t.peekUntil = nowS + 0.9 + Math.random() * 1.8; was = t.target = null; }
    }
    if (was) { was.d = distTo(t, was.x, was.z); t.lastSeenX = was.x; t.lastSeenZ = was.z; t.lastSeenT = nowS; }
  }
  if (nowS >= t.nextThink) {
    t.nextThink = nowS + 0.11 + Math.random() * 0.08;
    now = botLook(t, nowS);
    if (casualOn()) tacScan(t, nowS);
    // hedefi durup dururken değiştirmez: görünmüyorsa ya da çok daha yakında biri çıktıysa değişir
    if (now && (!was || (was.key !== now.key && (!was.see || now.d < was.d * 0.45)))) {
      var ready = Math.abs(yawOff(t, now.x, now.z)) < 0.25 ? 0.8 : 1;                                     // zaten oraya bakıyorsa, hele yerinde bekliyorsa daha hızlı
      t.reactAt = nowS + (BOT_REACT[botDifficulty] || 0.55) * ready * (botHolds(t) ? 0.85 : t.velX * t.velX + t.velZ * t.velZ > 6 ? 1.3 : 1) * (0.85 + Math.random() * 0.45);      // koşarken yakalanan geç toparlar
      t.fightT = nowS; t.burstLeft = 0;
      t.target = now;
      botAimNew(t, now);
    }
  }
  return t.target;
}

// ---------- kulak ----------
/* team takımından who burada ses çıkardı: karşı takımın yakındaki botları duyar. kind: shot, step, reload, job (bomba kuruyor, imha ediyor).
   Araya duvar girince ses daha az uzağa gider ve yeri daha kötü kestirilir. Kestirme yanılgısı bir süre aynı kalır: ses dinledikçe netleşmez */
function botHear(team, x, z, range, kind, who) {
  if (mpRole === 'guest') return;
  var nowS = performance.now() / 1000, shot = kind === 'shot';
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.isRemote || t.isGhost || t.team === team || t.state !== 'alive') continue;
    var d = distTo(t, x, z);
    if (d > range) continue;
    var clear = sightClear(t.group.position.x, t.group.position.z, x, z);
    if (!clear && d > range * (shot ? 0.85 : 0.8)) continue;
    if (!shot && (nowS - (t.shotAt || -9) < 0.35 || (d > range * 0.6 && t.velX * t.velX + t.velZ * t.velZ > 9))) continue;      // kendi ateşi ve koşması bastırır
    var v = (shot ? 0.5 : 0.75) + 0.5 * (1 - d / range);
    if (nowS - t.heardT < 0.9 && t.heardV > v && t.heardWho !== who) continue;                                                // daha belirgin bir sese kulak veriyor
    var E = t.ears[who];
    if (!E || nowS > E.end) { var a = Math.random() * 6.283, k = 0.35 + Math.random() * 0.65; E = t.ears[who] = { x: Math.cos(a) * k, z: Math.sin(a) * k, end: nowS + 2.5 }; }
    var off = clear ? 0.3 + d * 0.05 : 1 + d * 0.14;
    if (nowS - t.heardT > 1.5) t.hearAt = nowS + 0.15 + Math.random() * 0.25;
    t.heardX = x + E.x * off; t.heardZ = z + E.z * off; t.heardT = nowS; t.heardV = v; t.heardKind = kind; t.heardWho = who;
    if (shot) tacNoise(t, who, t.heardX, t.heardZ, nowS);
  }
}
// koşanların ve bomba başındakilerin sesi; her modda
var stepNoiseAt = 0;
function botEars(nowS) {
  if (nowS < stepNoiseAt && stepNoiseAt - nowS < 1) return;
  stepNoiseAt = nowS + 0.4;
  if (player.hp > 0) {
    if (hopNoise || (player.grounded && moveAmt > 0.75 && !held('walk'))) botHear(player.team, player.x, player.z, BOT_STEP_HEAR, 'step', 'me');
    hopNoise = false;
    if (act.kind) botHear(player.team, player.x, player.z, BOT_JOB_HEAR, 'job', 'me');
  }
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i], g = t.group.position;
    if (t.state !== 'alive') continue;
    if (t.velX * t.velX + t.velZ * t.velZ > 9) botHear(t.team, g.x, g.z, BOT_STEP_HEAR, 'step', t.id);
    if (t.busy) botHear(t.team, g.x, g.z, BOT_JOB_HEAR, 'job', t.id);
  }
}
// vuruldu: merminin geldiği yönü anlar, tam yerini değil
function botHurtFrom(t, x, z, nowS) {
  var r = 0.5 + distTo(t, x, z) * 0.08, a = Math.random() * 6.283;
  t.heardX = x + Math.cos(a) * r; t.heardZ = z + Math.sin(a) * r;
  if (nowS - t.hurtT > 1) t.hearAt = nowS + 0.1 + Math.random() * 0.15;
  t.heardT = nowS; t.heardV = 2; t.heardKind = 'shot'; t.heardWho = 'hit';
  if (!t.target) { t.lastSeenX = t.heardX; t.lastSeenZ = t.heardZ; t.lastSeenT = nowS; }
}

// ---------- nereye bakacağı ----------
/* x,z'deki birinin botun karşısına çıkacağı yer. Orası görünüyorsa kendisi; değilse oradan gelen yolun buradan görünen
   son noktası, yani köşe ya da kapı ağzı. Bilinmiyorsa null */
function botEntry(t, x, z, nowS) {
  var g = t.group.position, E = t.entry, near = E && Math.abs(E.x - x) + Math.abs(E.z - z) < 2.5 && Math.abs(E.gx - g.x) + Math.abs(E.gz - g.z) < 1.8;
  if (near && nowS < E.end) return E.at;
  var at = null;
  if (sightClear(g.x, g.z, x, z)) at = { x: x, z: z };
  else {
    if (botLooks <= 0) return near ? E.at : null;
    botLooks--;
    var P = findPath(g.x, g.z, x, z), ax = g.x, az = g.z, gone = 0;
    for (var i = 1; P && i < P.length && gone < 30; i++) {
      var l = Math.sqrt((P[i][0] - ax) * (P[i][0] - ax) + (P[i][1] - az) * (P[i][1] - az)), n = Math.max(1, Math.ceil(l / 0.6)), cut = false;
      for (var s = 1; s <= n; s++) {
        var px = ax + (P[i][0] - ax) * s / n, pz = az + (P[i][1] - az) * s / n;
        if (!sightClear(g.x, g.z, px, pz)) { cut = true; break; }
        at = { x: px, z: pz };
      }
      if (cut) break;
      gone += l; ax = P[i][0]; az = P[i][1];
    }
    if (at && distTo(t, at.x, at.z) < 1) at = null;
  }
  t.entry = { x: x, z: z, gx: g.x, gz: g.z, at: at, end: nowS + 0.8 + Math.random() * 0.4 };
  return at;
}
// oradan çıkacak olana nişan alıp bekler; bakacak yer bulduysa true
function botWatch(t, x, z, rate, dt, nowS) {
  var e = botEntry(t, x, z, nowS), p = t.group.position;
  if (!e) return false;
  var a = Math.atan2(-(e.x - p.x), -(e.z - p.z)) + Math.sin(nowS * 0.9 + t.seed * 7) * (botDifficulty === 'hard' ? 0.05 : 0.1);
  turnTo(t, p.x - Math.sin(a) * 5, p.z - Math.cos(a) * 5, rate, dt);
  return true;
}
// yanından geçerken yeni açılan aralığa göz atar: bir adım önce görünmeyen ama şimdi uzağı görünen yön
var GLANCE_AT = [0.7, 1.15, 1.6, -0.7, -1.15, -1.6];
function botGlance(t, dt, nowS) {
  var p = t.group.position, G = t.glance, i, best = -1, bs = 0;
  if (G && nowS < G.end) { turnTo(t, p.x - Math.sin(G.yaw) * 5, p.z - Math.cos(G.yaw) * 5, 10, dt); return true; }
  if (nowS < (t.glanceAt || 0) || t.dirX === undefined) return false;
  t.glanceAt = nowS + 0.3 + Math.random() * 0.25;
  if (Math.random() < (botDifficulty === 'easy' ? 0.7 : botDifficulty === 'hard' ? 0.1 : 0.25)) return false;
  var yaw = Math.atan2(-t.dirX, -t.dirZ);
  for (i = 0; i < GLANCE_AT.length; i++) {
    var a = yaw + GLANCE_AT[i], vx = -Math.sin(a), vz = -Math.cos(a), far = sightFar(p.x, p.z, vx, vz, 26);
    if (far < 8 || sightFar(p.x - t.dirX * 1.6, p.z - t.dirZ * 1.6, vx, vz, 26) > far * 0.6) continue;
    var s = far + Math.random() * 8;
    if (s > bs) { bs = s; best = a; }
  }
  if (!bs) return false;
  t.glance = { yaw: best, end: nowS + 0.28 + Math.random() * 0.22 };
  t.glanceAt = nowS + 0.9 + Math.random() * 0.6;
  return true;
}
// yürürken: aralıklara göz atar, yoksa yolunun bir sonraki dönüşüne bakar
function botFaceWay(t, dt, nowS) {
  if (botGlance(t, dt, nowS)) return;
  var p = t.group.position, R = t.nav, n = R && R.path && R.path[R.i], m = n && R.path[R.i + 1];
  if (n && m && distTo(t, n[0], n[1]) < 2.6) n = m;
  if (n && distTo(t, n[0], n[1]) > 0.8) turnTo(t, n[0], n[1], 7, dt);
  else if (t.dirX !== undefined) turnTo(t, p.x + t.dirX * 5, p.z + t.dirZ * 5, 7, dt);
}
