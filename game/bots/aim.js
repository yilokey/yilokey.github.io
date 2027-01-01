/* BASIC-STRIKE · Botlar: nişan
   Botun nişanı rakibin üstüne yapışmaz: önce yanına gelir, sonra oturur. Rakip yön değiştirince geriden izler, sıktıkça savrulur.
   Mermi botun baktığı yere gider (combat.js). Ne kadar iyi nişan aldığını aşağıdaki sayılardan ayarla. */
'use strict';

/* turn en hızlı dönüşü (radyan/sn) · first rakibi yeni görünce nişanın ne kadar yanda olduğu (radyan) · settle yerine oturma süresi (sn)
   hold oturduktan sonraki titreme (radyan) · lag rakibin yön değiştirmesine uyma gecikmesi (sn) · kick her mermide savrulma (radyan) */
var BOT_AIM = {
  easy:   { turn: 3.6, first: 0.13,  settle: 0.75, hold: 0.022, lag: 0.34, kick: 0.010 },
  normal: { turn: 5.5, first: 0.085, settle: 0.42, hold: 0.012, lag: 0.24, kick: 0.007 },
  hard:   { turn: 8.5, first: 0.05,  settle: 0.26, hold: 0.007, lag: 0.16, kick: 0.004 }
};
function botAimK() { return BOT_AIM[botDifficulty] || BOT_AIM.normal; }

// yeni hedef: çok dönmesi gerekiyorsa nişanı daha çok şaşar
function botAimNew(t, tgt) {
  var K = botAimK(), far = Math.min(1, Math.abs(yawOff(t, tgt.x, tgt.z)) / 0.7);
  t.aim = { key: tgt.key, x: tgt.x, z: tgt.z, vx: tgt.vx * 0.4, vz: tgt.vz * 0.4,
    yaw: (Math.random() < 0.5 ? -1 : 1) * K.first * (0.45 + 0.55 * far) * (0.5 + Math.random()), pitch: (Math.random() - 0.5) * K.first * 0.8 };
}
// rakip köşeyi dönüp yeniden çıktı: nişan biraz bozulur
function botAimShake(t) {
  if (t.aim) t.aim.yaw += (Math.random() < 0.5 ? -1 : 1) * botAimK().first * (0.25 + Math.random() * 0.45);
}
// şu anki yanılgısı: oturmamış kısım ve el titremesi
function botAimErr(t, nowS) {
  var h = botAimK().hold * (botAwpMode(t) ? 0.6 : 1), s = t.seed * 7;
  return { yaw: t.aim.yaw + h * (Math.sin(nowS * 2.3 + s) + 0.6 * Math.sin(nowS * 5.1 + s * 3)), pitch: t.aim.pitch + h * 0.6 * Math.sin(nowS * 3.1 + s * 2) };
}
// her karede: nişanı hedefe götürür, gövdeyi çevirir. Dönen: gövdenin nişandan ne kadar geride olduğu (radyan)
function botAimStep(t, tgt, dt, nowS) {
  if (!t.aim || t.aim.key !== tgt.key) botAimNew(t, tgt);
  var A = t.aim, K = botAimK(), k = Math.min(1, dt / K.lag), p = t.group.position;
  if (tgt.see) {
    A.vx += (tgt.vx - A.vx) * k; A.vz += (tgt.vz - A.vz) * k;
    A.x += A.vx * dt; A.z += A.vz * dt;
    var calm = Math.exp(-dt / K.settle);
    A.yaw *= calm; A.pitch *= calm;
  }
  A.x += (tgt.x - A.x) * k; A.z += (tgt.z - A.z) * k;
  var a = Math.atan2(-(A.x - p.x), -(A.z - p.z)) + botAimErr(t, nowS).yaw;
  return turnTo(t, p.x - Math.sin(a) * 5, p.z - Math.cos(a) * 5, 12, dt);
}
// namlu nişanına geldi mi; AWP'li nişanı oturmadan sıkmaz
function botOnAim(t, tgt, off) {
  return Math.abs(off) < 0.07 + 0.25 / Math.max(1, tgt.d) && !(botAwpMode(t) && Math.abs(t.aim.yaw) > 0.018);
}
function botAimKick(t) {
  var k = botAimK().kick;
  if (t.aim) { t.aim.yaw += (Math.random() - 0.5) * 2 * k; t.aim.pitch += (Math.random() - 0.4) * k; }
}
