/* BASIC-STRIKE · Oyuncu sesleri
   Ayak sesi, isabet, öldürme ve hasar alma sesleri. */
'use strict';

// merdiven basamağı: ayak sesi ve hafif metal tınısı
function playLadder(quiet) {
  if (!actx) return;
  playStep(Math.random() < 0.5, quiet);
  var t0 = actx.currentTime, o = actx.createOscillator(), g = env(t0, quiet ? 0.012 : 0.028, 0.002, 0.09);
  o.type = 'triangle'; o.frequency.value = 410 + Math.random() * 90;
  o.connect(g); g.connect(sfxOut);
  o.start(t0); o.stop(t0 + 0.12);
}
// surface: haritanın bildirdiği zemin (snow, wood); boşsa sert zemin
function playStep(low, quiet, surface) {
  if (!actx) return;
  if (surface === 'snow') { stepSnow(low, quiet); return; }
  if (surface === 'wood') {                        // tahta: altı boş, tok
    var tw = actx.currentTime, ow = actx.createOscillator(), gw = env(tw, quiet ? 0.03 : 0.07, 0.003, 0.09);
    ow.type = 'triangle'; ow.frequency.setValueAtTime(low ? 128 : 150, tw); ow.frequency.exponentialRampToValueAtTime(70, tw + 0.09);
    ow.connect(gw); gw.connect(sfxOut); ow.start(tw); ow.stop(tw + 0.12);
  }
  var t0 = actx.currentTime;
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(0.09);
  var lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = low ? 650 : 1050;
  var g = env(t0, quiet ? 0.05 : 0.1, 0.005, 0.085);
  src.connect(lp); lp.connect(g); g.connect(sfxOut);
  src.start(t0); src.stop(t0 + 0.12);
}

// karda ayak sesi: önce basış, ardından ezilen karın gıcırtısı
function stepSnow(low, quiet) {
  var t0 = actx.currentTime, v = quiet ? 0.45 : 1;
  [[0, 0.055, low ? 620 : 760, 0.10], [0.045, 0.10, low ? 1900 : 2300, 0.055], [0.10, 0.06, low ? 3000 : 3400, 0.022]].forEach(function (q) {
    var src = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = env(t0 + q[0], q[3] * v, 0.012, q[1]);
    src.buffer = noiseBuffer(0.16); bp.type = 'bandpass'; bp.frequency.value = q[2] * (0.92 + Math.random() * 0.16); bp.Q.value = 0.9;
    src.connect(bp); bp.connect(g); g.connect(sfxOut); src.start(t0 + q[0]); src.stop(t0 + q[0] + q[1] + 0.04);
  });
}

// mermi isabeti: et/ten sesi (gövde tok darbe, kafa ek çatlama) - ton yok
var dinkAt = -1, dinkVol = 0, dinkHead = false, hurtAt = -1;      // pompalının misketleri aynı anda değer: tek ses çıkar
function playDink(head, vol) {
  if (!actx) return;
  vol = vol === undefined ? 1 : Math.max(0, Math.min(1, vol));
  if (vol <= 0.02) return;
  var t0 = actx.currentTime;
  if (t0 - dinkAt < 0.03 && vol <= dinkVol && (dinkHead || !head)) return;
  dinkAt = t0; dinkVol = vol; dinkHead = !!head;
  var o = actx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(head ? 165 : 120, t0);
  o.frequency.exponentialRampToValueAtTime(head ? 62 : 46, t0 + 0.13);
  var g = env(t0, (head ? 0.2 : 0.16) * vol, 0.002, head ? 0.14 : 0.11);
  o.connect(g); g.connect(sfxOut);
  o.start(t0); o.stop(t0 + 0.17);
  playNoiseSweep(head ? 1100 : 620, head ? 240 : 150, head ? 0.1 : 0.12, 0.055 * vol, 0.9);
  if (head) playClack(300, 0.1 * vol, 0.05);
}

// suya giren mermi: tok "lup", ardından saçılan damlaların hışırtısı. v: düzey
function playSplash(v) {
  if (!actx || v <= 0.02) return;
  var t0 = actx.currentTime, o = actx.createOscillator(), g = env(t0, 0.15 * v, 0.004, 0.11), f = 210 + Math.random() * 70;
  o.type = 'sine'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.3, t0 + 0.1);
  o.connect(g); g.connect(sfxOut); o.start(t0); o.stop(t0 + 0.14);
  playNoiseSweep(900, 2600, 0.13, 0.16 * v, 0.7);
  playNoiseSweep(3400, 1500, 0.34, 0.07 * v, 0.6, 0.07);
}

// öldürme teyidi: ton yerine kısa tok darbe
function playKill() {
  if (!actx) return;
  var t0 = actx.currentTime;
  var o = actx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(100, t0);
  o.frequency.exponentialRampToValueAtTime(42, t0 + 0.2);
  var g = env(t0, 0.16, 0.003, 0.2);
  o.connect(g); g.connect(sfxOut); o.start(t0); o.stop(t0 + 0.24);
  playNoiseSweep(520, 180, 0.18, 0.04, 0.8);
}

function playHurt() {
  if (!actx) return;
  var t0 = actx.currentTime;
  if (t0 - hurtAt < 0.03) return;
  hurtAt = t0;
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(0.22);
  var lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
  var g = env(t0, 0.3, 0.004, 0.18);
  src.connect(lp); lp.connect(g); g.connect(sfxOut);
  src.start(t0); src.stop(t0 + 0.26);
  var o = actx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(180, t0);
  o.frequency.exponentialRampToValueAtTime(90, t0 + 0.18);
  var g2 = env(t0, 0.22, 0.003, 0.16);
  o.connect(g2); g2.connect(sfxOut); o.start(t0); o.stop(t0 + 0.22);
}

// yere yığılma: tok gövde vuruşu, ardından kumaş ve teçhizatın sesi
function playBodyFall() {
  if (!actx) return;
  var t0 = actx.currentTime, o = actx.createOscillator(), g = env(t0, 0.26, 0.004, 0.17);
  o.type = 'sine'; o.frequency.setValueAtTime(96, t0); o.frequency.exponentialRampToValueAtTime(40, t0 + 0.16);
  o.connect(g); g.connect(sfxOut); o.start(t0); o.stop(t0 + 0.22);
  playNoiseSweep(460, 140, 0.16, 0.14, 0.7);
  playNoiseSweep(1500, 600, 0.12, 0.035, 0.8, 0.07);
}

// yakın oyunculara hafif kafa vuruşu sesi (MP istemcileri)
function mpHeadshotCue(x, y, z) {
  if (!actx || typeof x !== 'number') return;
  var d = Math.sqrt(Math.pow(x - player.x, 2) + Math.pow(y - (player.y + 1.5), 2) + Math.pow(z - player.z, 2));
  soundFrom(x, z, function () { playDink(true, 0.55 * Math.max(0, 1 - d / 28)); });
}
