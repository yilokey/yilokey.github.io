/* BASIC-STRIKE · Casual botu: göz, kulak, yürüyüş, çatışma
   Bot önündekini görür (arkasını görmez), ateş ve koşma sesini duyar, siper alır, bomba atar.
   Nereye gideceğine ve neyi koruyacağına tactics.js karar verir. Ölüm maçındaki botlar update.js'deki gibi oynar. */
'use strict';

var BOT_RUN = 4.1, BOT_SNEAK = 2.3;          // koşma ve sessiz yürüme hızı (m/s); oyuncu 4,7 koşar
var BOT_FOV = 0.26;                          // görüş açısı: bakış yönüyle hedef arasındaki açının kosinüsü bundan büyükse görür
var BOT_REACT = { easy: 0.75, normal: 0.45, hard: 0.25 };       // gördükten sonra ateş edene kadar (sn)
// silaha göre hasar çarpanı, sıkma düzeni ve rahat vurduğu uzaklık
var BOT_GUN = {
  rifle: { dmg: 1.45, gap: 0.10, burst: 0, far: 40 }, rifle2: { dmg: 1.35, gap: 0.09, burst: 1, far: 40 },
  glock: { dmg: 0.95, gap: 0.17, burst: 0, far: 17 }, pistol: { dmg: 1.2, gap: 0.19, burst: -1, far: 20 }, pistol2: { dmg: 2.3, gap: 0.42, burst: -2, far: 24 },
  sniper: { dmg: 1, gap: 1, burst: 0, far: 70 }
};
// bot bota karşı: kolay botlar sana yumuşak davranır ama kendi aralarındaki çatışma uzayıp gitmesin
var BOT_VS_BOT = { easy: 2.6, normal: 1.35, hard: 1.15 };
var botPaths = 0;                            // bu karede daha kaç yol hesaplanabilir

function turnTo(t, x, z, rate, dt) {
  var g = t.group, d = Math.atan2(-(x - g.position.x), -(z - g.position.z)) - g.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  g.rotation.y += d * Math.min(1, dt * rate);
  return d;
}
function distTo(t, x, z) { var p = t.group.position; return Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)); }
function foePos(tgt) { return tgt.kind === 'player' ? player : tgt.bot.group.position; }
function foeAlive(tgt) { return tgt.kind === 'player' ? player.hp > 0 : tgt.bot.state === 'alive'; }

// ---------- yürüyüş ----------
// x,z'ye yürür; vardıysa true. Yol A* ile bulunur, arkadaşların içinden geçilmez, köşeye takılınca yol yenilenir
function botGo(t, x, z, speed, dt, nowS) {
  var p = t.group.position, R = t.nav, d = distTo(t, x, z), i;
  if (d < 0.3) { t.nav = null; return true; }
  if (!R || Math.abs(R.x - x) + Math.abs(R.z - z) > 0.7) R = t.nav = { x: x, z: z, path: null, i: 1, ask: 0, bad: 0 };
  if (!R.path) {
    if (d < 9 && lineClearCells(p.x, p.z, x, z)) { R.path = [[p.x, p.z], [x, z]]; R.i = 1; }
    else {
      if (nowS < R.ask || botPaths <= 0) return false;
      botPaths--;
      R.path = findPath(p.x, p.z, x, z);
      R.ask = nowS + 0.8;
      if (!R.path) { if (d < 1.5) { t.nav = null; return true; } return false; }
      R.i = !npcClear(R.path[0][0], R.path[0][1], 0.36) || lineClearCells(p.x, p.z, R.path[1][0], R.path[1][1]) ? 1 : 0;
    }
  }
  var node = R.path[R.i], last = R.i >= R.path.length - 1, tx = node ? node[0] : x, tz = node ? node[1] : z;
  if (last && npcClear(x, z, 0.4)) { tx = x; tz = z; }
  var dx = tx - p.x, dz = tz - p.z, l = Math.sqrt(dx * dx + dz * dz);
  if (l < 0.35) {
    if (last) { t.nav = null; return true; }
    R.i++;
    return false;
  }
  dx /= l; dz /= l;
  t.dirX = dx; t.dirZ = dz;
  // önünde duran arkadaşın yanından dolan
  var ax = 0, az = 0, ahead = false;
  function shy(ox, oz) {
    var ex = p.x - ox, ez = p.z - oz, q = Math.sqrt(ex * ex + ez * ez);
    if (q > 1.0 || q < 0.001) return;
    var w = (1.0 - q) * 1.5;
    ax += ex / q * w; az += ez / q * w;
    if (-(ex * dx + ez * dz) / q > 0.5) ahead = true;
  }
  for (i = 0; i < targets.length; i++) if (targets[i] !== t && targets[i].state === 'alive') shy(targets[i].group.position.x, targets[i].group.position.z);
  if (player.hp > 0) shy(player.x, player.z);
  if (ahead) { ax += -dz * 0.7 * t.side; az += dx * 0.7 * t.side; }
  if (last && l < 1.3 && ahead) { t.nav = null; return true; }          // yer dolu: yanında dur
  dx += ax; dz += az;
  l = Math.sqrt(dx * dx + dz * dz) || 1;
  var step = Math.min(distTo(t, tx, tz), speed * dt), nx = p.x + dx / l * step, nz = p.z + dz / l * step, ox = p.x, oz = p.z;
  var r = npcClear(p.x, p.z, 0.36) ? 0.36 : 0.28;                     // yol 0,4 payla çizilir: hareket biraz daha dar ki köşeye sürtünüp kalmasın
  if (npcClear(nx, p.z, r) && !botBodyAt(t, nx, p.z)) p.x = nx;
  if (npcClear(p.x, nz, r) && !botBodyAt(t, p.x, nz)) p.z = nz;
  var went = Math.sqrt((p.x - ox) * (p.x - ox) + (p.z - oz) * (p.z - oz)), s;
  if (went < step * 0.35 && l > 0) {                    // köşeye sürtündü: önce durağın hizasına gir
    s = Math.max(-step, Math.min(step, tz - p.z));
    if (npcClear(p.x, p.z + s, r) && !botBodyAt(t, p.x, p.z + s)) p.z += s;
    else { s = Math.max(-step, Math.min(step, tx - p.x)); if (npcClear(p.x + s, p.z, r) && !botBodyAt(t, p.x + s, p.z)) p.x += s; }
    if (nowS < (R.nudge || 0) && npcClear(p.x + R.nx * step, p.z + R.nz * step, 0.28) && !botBodyAt(t, p.x + R.nx * step, p.z + R.nz * step)) { p.x += R.nx * step; p.z += R.nz * step; }
    went = Math.sqrt((p.x - ox) * (p.x - ox) + (p.z - oz) * (p.z - oz));
  }
  R.bad = went < step * 0.35 ? R.bad + dt : Math.max(0, R.bad - dt * 2);
  if (R.bad > 0.6) { R.path = null; R.bad = 0; R.ask = 0; t.side = -t.side; R.tries = (R.tries || 0) + 1; s = Math.random() * 6.283; R.nx = Math.cos(s); R.nz = Math.sin(s); R.nudge = nowS + 0.5; }
  if (R.tries > 4) { R.tries = 0; t.taskKey = ''; t.nextPlan = 0; }
  return false;
}
// gövdeler iç içe girmesin
function botBodyAt(t, x, z) {
  function hit(ox, oz) {
    var a = (x - ox) * (x - ox) + (z - oz) * (z - oz);
    if (a > 0.42 * 0.42) return false;
    var p = t.group.position;
    return a < (p.x - ox) * (p.x - ox) + (p.z - oz) * (p.z - oz);        // zaten içindeyse uzaklaşabilsin
  }
  if (player.hp > 0 && hit(player.x, player.z)) return true;
  for (var i = 0; i < targets.length; i++) if (targets[i] !== t && targets[i].state === 'alive' && hit(targets[i].group.position.x, targets[i].group.position.z)) return true;
  return false;
}
// düşmanın göremediği en yakın yer
function botCover(t, ex, ez) {
  var p = t.group.position, best = null, bs = 1e9;
  for (var i = 0; i < 20; i++) {
    var a = i * 2.39996, r = 1.2 + (i % 5) * 1.25, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
    if (!npcClear(x, z, 0.42) || !lineClearCells(p.x, p.z, x, z) || sightClear(x, z, ex, ez)) continue;
    var s = r + (Math.sqrt((x - ex) * (x - ex) + (z - ez) * (z - ez)) < 5 ? 6 : 0);
    if (s < bs) { bs = s; best = { x: x, z: z }; }
  }
  return best;
}
// iki yer birbirini görüyor mu (ayakta, sis sayılmaz)
function sightClear(ax, az, bx, bz) { return losClear(ax, 1.3, az, bx, 1.3, bz); }

// ---------- görme ve duyma ----------
function botSees(t, x, y, z) {
  var g = t.group, dx = x - g.position.x, dz = z - g.position.z, d = Math.sqrt(dx * dx + dz * dz), wid = botWeaponId(t);
  if (d > (wid === 'sniper' ? 80 : 55)) return false;
  if (d > 2.2 && (-Math.sin(g.rotation.y) * dx - Math.cos(g.rotation.y) * dz) / d < BOT_FOV) return false;
  return botLosClear(t, x, y + 1.25, z);
}
function botLook(t, nowS) {
  var g = t.group.position, best = null, bd = 1e9, T = tac && tac[t.team], i, o, d;
  function spot(key, kind, bot, x, z) {
    if (T) T.seen[key] = { x: x, z: z, t: nowS };
    d = Math.sqrt((x - g.x) * (x - g.x) + (z - g.z) * (z - g.z));
    if (kind === 'player' ? player.protectUntil > nowS : bot.protectUntil > nowS) return;
    if (d < bd) { bd = d; best = { kind: kind, bot: bot, d: d, key: key }; }
  }
  if (player.hp > 0 && player.team !== t.team && botSees(t, player.x, player.y, player.z)) spot(myKey(), 'player', null, player.x, player.z);
  for (i = 0; i < targets.length; i++) {
    o = targets[i];
    if (o === t || o.state !== 'alive' || o.team === t.team) continue;
    if (botSees(t, o.group.position.x, o.group.position.y, o.group.position.z)) spot(specKeyOf(o), 'bot', o, o.group.position.x, o.group.position.z);
  }
  return best;
}
// team takımından biri burada ses çıkardı: karşı takımın yakındaki botları duyar
function botHear(team, x, z, range, sure) {
  if (!casualOn() || mpRole === 'guest' || !tac) return;
  var nowS = performance.now() / 1000;
  localBots().forEach(function (t) {
    if (t.team === team || t.state !== 'alive') return;
    var d = distTo(t, x, z);
    if (d > range) return;
    var off = Math.min(4, d * 0.12);                 // uzaktaki sesin yeri tam bilinmez
    t.heardX = x + (Math.random() - 0.5) * off; t.heardZ = z + (Math.random() - 0.5) * off; t.heardT = nowS;
    if (sure) tacNoise(t.team, t.heardX, t.heardZ, nowS);
  });
}
var stepNoiseAt = 0;
function botFootsteps(nowS) {
  if (nowS < stepNoiseAt) return;
  stepNoiseAt = nowS + 0.4;
  if (player.hp > 0 && player.grounded && moveAmt > 0.75 && !held('walk')) botHear(player.team, player.x, player.z, 13);
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (t.state === 'alive' && t.velX * t.velX + t.velZ * t.velZ > 9) botHear(t.team, t.group.position.x, t.group.position.z, 12);
  }
}

// ---------- bomba atma ----------
// from'dan to'ya düşecek atışı dener: gerçek uçuşu önden hesaplar
var NADE_LOBS = [0.34, 0.62, 0.95];          // atış açıları (radyan)
function nadeSolve(type, x, y, z, tx, tz) {
  var dx = tx - x, dz = tz - z, d = Math.sqrt(dx * dx + dz * dz), best = null, be = type === 'smoke' ? 2.6 : 3.4;
  if (d < 4 || d > 30) return null;
  for (var a = 0; a < NADE_LOBS.length; a++) for (var k = 0; k < 3; k++) {
    var e = NADE_LOBS[a], v = Math.min(17, Math.sqrt(d * (0.72 + k * 0.13) * NADE_GRAV / Math.sin(2 * e)));
    var g = { mesh: { position: new THREE.Vector3(x, y, z) }, type: '', vel: new THREE.Vector3(dx / d * Math.cos(e) * v, Math.sin(e) * v, dz / d * Math.cos(e) * v),
      fuse: NADE_FUSE[type], age: 0, hitAt: 1e9, spin: new THREE.Vector3() };
    for (var s = 0; s < 420 && (g.fuse > 0 || (type === 'smoke' && !(g.ground && g.vel.x * g.vel.x + g.vel.z * g.vel.z < 0.5))); s++) stepNade(g);
    var q = g.mesh.position, err = Math.sqrt((q.x - tx) * (q.x - tx) + (q.z - tz) * (q.z - tz));
    if (err < be) { be = err; best = new THREE.Vector3(dx / d * Math.cos(e) * v, Math.sin(e) * v, dz / d * Math.cos(e) * v); }
  }
  return best;
}
function botThrow(t, type, tx, tz, nowS) {
  if (!t.kit || !t.kit.nades[type] || t.toss || t.busy || t.rl || t.stunT > 0 || nowS < (t.tossAt || 0)) return false;
  t.tossAt = nowS + 1.2;
  var p = t.group.position, vel = nadeSolve(type, p.x, 1.55, p.z, tx, tz);
  if (!vel) return false;
  t.kit.nades[type]--;
  t.toss = { type: type, vel: vel, t: 0, x: tx, z: tz, out: false };
  t.tossAt = nowS + 5;
  setAvatarWeapon(t, type, true);
  return true;
}
function botTossStep(t, dt) {
  var o = t.toss;
  if (!o) return;
  o.t += dt;
  t.netPrime = o.t > 0.12 && !o.out ? 1 : 0;
  turnTo(t, o.x, o.z, 12, dt);
  if (!o.out && o.t > 0.55) {
    o.out = true;
    t.throwT = 1;
    var p = t.group.position, pos = new THREE.Vector3(p.x, p.y + 1.55, p.z);
    launchNade(o.type, t.team, botKey(t), pos, o.vel);
    if (mpRole === 'host') mpBroadcast({ t: 'gn', frm: botKey(t), rd: mpRoundNo(), ty: o.type, kt: t.team, x: pos.x, y: pos.y, z: pos.z, vx: o.vel.x, vy: o.vel.y, vz: o.vel.z });
  }
  if (o.t > 1.05) { t.toss = null; t.netPrime = 0; botHoldGun(t); }
}

// ---------- çatışma ----------
function botShotSpread(t, tgt) {            // yürüyen bot da seken mermi atar
  var v = Math.sqrt(t.velX * t.velX + t.velZ * t.velZ);
  t.moveSpread = Math.min(0.05, v * 0.008) + (tgt.d > (BOT_GUN[botWeaponId(t)] || BOT_GUN.rifle).far ? 0.012 : 0);
  if (botHolds(t) && v < 0.4) t.moveSpread -= botTuning(t).spread * 0.4;          // yerinde bekleyen daha isabetli
}
function botTrigger(t, tgt, nowS) {
  var D = botTuning(t), G = BOT_GUN[botWeaponId(t)] || BOT_GUN.rifle;
  if (nowS < t.nextShot || nowS < t.reactAt || !botCanShoot(t) || botFriendAhead(t, tgt)) return;
  if (botAwpMode(t)) {
    if (t.velX * t.velX + t.velZ * t.velZ > 1.2) return;                    // dürbünle ancak durunca sıkar
    t.nextShot = nowS + D.pause + Math.random() * D.pauseJitter;
    botShoot(t, tgt);
    t.shyT = botDifficulty === 'easy' ? 0 : 1.0;                            // sıkınca kenara çekilir
    return;
  }
  if (t.burstLeft <= 0) t.burstLeft = Math.max(1, 2 + D.burst + G.burst + (Math.random() * 2 | 0));
  t.burstLeft--;
  t.nextShot = nowS + (t.burstLeft > 0 ? G.gap : D.pause * 0.8 + Math.random() * D.pauseJitter * 0.7);
  botShotSpread(t, tgt);
  botShoot(t, tgt);
}
function botFight(t, tgt, dt, nowS) {
  var o = foePos(tgt), p = t.group.position, T = tac[t.team];
  tgt.d = distTo(t, o.x, o.z);
  t.lastSeenX = o.x; t.lastSeenZ = o.z; t.lastSeenT = nowS;
  T.seen[tgt.key] = { x: o.x, z: o.z, t: nowS };
  var off = turnTo(t, o.x, o.z, 8, dt);
  var weak = (t.rl || t.hp < 32) && !t.brave, G = BOT_GUN[botWeaponId(t)] || BOT_GUN.rifle;
  // şarjör değiştirirken, canı azken ve AWP'yle sıkınca siper alır
  if (!weak && botHolds(t) && !t.brave && nowS - (t.fightT || 0) > 1.1 && nowS > (t.countAt || 0)) { t.countAt = nowS + 1.6; if (botOutnumbered(t, nowS)) t.shyT = 0.9; }
  if ((weak || t.shyT > 0) && botDifficulty !== 'easy') {
    if (!t.cover || nowS > t.coverT) { t.cover = botCover(t, o.x, o.z); t.coverT = nowS + 1.4; }
    if (t.cover) { botGo(t, t.cover.x, t.cover.z, BOT_RUN * 0.9, dt, nowS); }
    else if (weak) botStrafe(t, dt, nowS, 2.6);
  } else if (nowS < (t.closeT || 0)) {
    botGo(t, o.x, o.z, BOT_RUN * 0.75, dt, nowS);
  } else {
    t.cover = null;
    if (t.missN >= 9 && tgt.d > 5) { t.missN = 0; t.closeT = nowS + 0.9; }          // mermiler kasaya ya da boşa gidiyor: açısını değiştirir
    if (tgt.d > G.far * 1.1 && botMayChase(t)) botGo(t, o.x, o.z, BOT_RUN * 0.8, dt, nowS);        // tabancayla uzaktan uğraşmaz, yaklaşır
    else if (!botAwpMode(t) && botDifficulty !== 'easy' && !(botHolds(t) && nowS - (t.hurtT || -99) > 0.7)) botStrafe(t, dt, nowS, 2.3);      // yerini tutan, vurulana kadar kıpırdamadan sıkar
  }
  if (Math.abs(off) < 0.3) botTrigger(t, tgt, nowS);
}
function botHolds(t) { return !!(t.task && t.task.hold && t.task.at); }
// tek başına, karşısında en az iki kişi fazla: açıkta dövüşmez, siperden oyalar
function botOutnumbered(t, nowS) {
  var T = tac[t.team], foes = 0, mates = 1, k;
  for (k in T.seen) if (nowS - T.seen[k].t < 1.2 && distTo(t, T.seen[k].x, T.seen[k].z) < 40) foes++;
  if (foes < 3) return false;
  localBots().forEach(function (b) { if (b !== t && b.team === t.team && b.state === 'alive' && distTo(b, t.group.position.x, t.group.position.z) < 16) mates++; });
  if (player.hp > 0 && player.team === t.team && distTo(t, player.x, player.z) < 16) mates++;
  return foes >= mates + 2;
}
// yerini tutan ve bombayla işi olan bot düşmanın peşine düşmez
function botMayChase(t) { return !botHolds(t) && !/^(plant|fetch|defuse|save|flee)/.test(t.taskKey || ''); }
// uzaktaki düşmanla oyalanmadan işine devam eder
function botOnJob(t, tgt, nowS) {
  if (!/^(plant|fetch|defuse|stop)/.test(t.taskKey || '') || nowS - (t.hurtT || -99) < 0.8) return false;
  return tgt.d > ((BOT_GUN[botWeaponId(t)] || BOT_GUN.rifle).far > 30 ? 26 : 17);
}
// sağa sola adım: yürür, durur sıkar, yön değiştirir
function botStrafe(t, dt, nowS, speed) {
  if (nowS > (t.strafeAt || 0)) {
    t.strafeOn = !t.strafeOn;
    if (t.strafeOn && Math.random() < 0.65) t.side = -t.side;
    t.strafeAt = nowS + (t.strafeOn ? 0.22 + Math.random() * 0.3 : 0.4 + Math.random() * 0.5);
  }
  if (!t.strafeOn) return;
  var p = t.group.position, ry = t.group.rotation.y, nx = p.x + Math.cos(ry) * t.side * speed * dt, nz = p.z - Math.sin(ry) * t.side * speed * dt;
  if (npcClear(nx, nz, 0.42) && !botBodyAt(t, nx, nz)) { p.x = nx; p.z = nz; } else t.side = -t.side;
}

// ---------- her karede ----------
// botun bu karedeki işi; dönen hedef duruşa (nişan yüksekliği) gider
function casualBot(t, dt, nowS) {
  if (t.side === undefined) t.side = Math.random() < 0.5 ? 1 : -1;
  if (t.shyT > 0) t.shyT -= dt;
  if (t.stunT > 0) {                                   // flaş yedi: durur, sersemler
    t.stunT -= dt;
    t.target = null; botIdle(t);
    t.group.rotation.y += (Math.random() - 0.5) * 0.6 * Math.sqrt(dt);
    return null;
  }
  if (roundFrozen()) { botIdle(t); turnTo(t, t.group.position.x - Math.sin(t.spawnYaw || 0), t.group.position.z - Math.cos(t.spawnYaw || 0), 3, dt); return null; }
  if (nowS >= t.nextThink) {
    t.nextThink = nowS + 0.11 + Math.random() * 0.08;
    var was = t.target, now = botLook(t, nowS);
    if (now && (!was || was.key !== now.key)) {
      if (was && foeAlive(was) && botSees(t, foePos(was).x, foePos(was).y, foePos(was).z)) { now = was; }     // hedefi durup dururken değiştirmez
      else {
        var ready = Math.abs(yawOff(t, foePos(now).x, foePos(now).z)) < 0.25 ? 0.55 : 1;                       // zaten oraya bakıyorsa, hele yerinde bekliyorsa daha hızlı
        t.reactAt = nowS + (BOT_REACT[botDifficulty] || 0.45) * ready * (botHolds(t) ? 0.6 : t.velX * t.velX + t.velZ * t.velZ > 6 ? 1.3 : 1) * (0.8 + Math.random() * 0.5);        // koşarken yakalanan geç toparlar
        t.fightT = nowS;
        t.burstLeft = 0;
      }
    }
    if (!now && was) { t.lostT = nowS; t.peekUntil = nowS + 0.9 + Math.random() * 1.8; }
    t.target = now;
  }
  var tgt = t.target;
  if (tgt && !foeAlive(tgt)) tgt = t.target = null;
  botAmmoTick(t, tgt, nowS);
  if (t.toss) { botTossStep(t, dt); return null; }
  if (t.busy) { if (botJob(t, tgt, dt, nowS)) return null; }
  if (tgt) tgt.d = distTo(t, foePos(tgt).x, foePos(tgt).z);
  if (tgt && !botOnJob(t, tgt, nowS)) { botFight(t, tgt, dt, nowS); return tgt; }
  if (round.phase === 'over' && bomb.st !== 'planted') { botIdle(t); return null; }
  t.moveSpread = 0;
  // gözden kaybolan düşmanın çıkacağı köşeyi biraz tutar, bazen oraya bomba atar
  if (nowS < (t.peekUntil || 0) && !tacHurry(t)) {
    turnTo(t, t.lastSeenX, t.lastSeenZ, 7, dt);
    if (t.kit && nowS - t.lostT < 0.6 && Math.random() < dt * 0.7) botThrow(t, t.kit.nades.he ? 'he' : 'flash', t.lastSeenX, t.lastSeenZ, nowS);
    if (t.rl && t.cover) botGo(t, t.cover.x, t.cover.z, BOT_RUN, dt, nowS);
    return null;
  }
  t.cover = null;
  tacStep(t, dt, nowS);                                 // game/bots/tactics.js
  return null;
}
function yawOff(t, x, z) {
  var g = t.group, d = Math.atan2(-(x - g.position.x), -(z - g.position.z)) - g.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function botIdle(t) { if (t.busy) botBusy(t, ''); t.nav = null; }
// eğilip bomba kurma ve imha
function botBusy(t, kind) {
  if (t.busy === kind) return;
  t.busyT = 0;
  mpShowAct(t, kind);
  avatarWork(t, kind);
}
// true: işine devam ediyor
function botJob(t, tgt, dt, nowS) {
  var plant = t.busy === 'plant', need = plant ? PLANT_TIME : defuseTime(t.cutter), left = need - t.busyT, p = t.group.position;
  var ok = round.phase === 'live' && (plant ? bomb.st === 'carried' && bomb.by === botKey(t) : bomb.st === 'planted');
  if (ok && tgt) {                                      // düşman göründü: bitmesine az kaldıysa ya da vakit yoksa bırakmaz
    ok = left < 1.1 || (!plant && bomb.left - left < 2.5);
  }
  if (!ok) { botBusy(t, ''); return false; }
  t.busyT += dt;
  if (!plant) turnTo(t, bomb.x, bomb.z, 6, dt);
  if (t.busyT < need) return true;
  botBusy(t, '');
  if (plant) bombPlanted(botKey(t), p.x - Math.sin(t.group.rotation.y) * 0.4, 0, p.z - Math.cos(t.group.rotation.y) * 0.4, siteAt(p.x, p.z));
  else bombDefused(botKey(t));
  t.nextPlan = 0;
  return true;
}
