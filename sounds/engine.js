/* BASIC-STRIKE · Ses motoru
   Ses sistemini açar, hazır sesleri çalar (playSnd), sesi geldiği yöne ve uzaklığa göre ayarlar (soundFrom).
   Seslerin kendisi synth.js ile hesaplanır. */
'use strict';

var actx = null, masterGain = null;
var worldGain = null, worldQuiet = false;  // oyunun içinden gelen sesler; yükleme ekranında susar, arayüz sesleri susmaz
var sfxOut = null;                         // sesin bağlandığı yer: worldGain ya da soundFrom'un yön süzgeci

function initAudio() {
  if (!actx) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      actx = new AC();
      masterGain = actx.createGain(); masterGain.gain.value = vol;
      // üst üste binen sesler cızırdamasın: yalnız tepeleri bastırır
      var lim = actx.createDynamicsCompressor(), fix = actx.createGain();
      lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12;
      fix.gain.value = 0.72;               // sıkıştırıcının kendiliğinden eklediği yükseltmeyi geri alır
      masterGain.connect(lim); lim.connect(fix); fix.connect(actx.destination);
      worldGain = actx.createGain(); worldGain.gain.value = worldQuiet ? 0 : 1; worldGain.connect(masterGain);
      sfxOut = worldGain;
    }
  }
  if (actx && actx.state === 'suspended') actx.resume();
}

// on: haritadan gelen sesleri susturur; açılırken yumuşak gelir (game/ui/match-loading.js)
function quietWorld(on) {
  worldQuiet = on;
  if (worldGain) worldGain.gain.setTargetAtTime(on ? 0 : 1, actx.currentTime, on ? 0.02 : 0.12);
}

/* hazır sesi çalar. v: düzey 0..1, o: wait gecikme (sn), rate hız, jitter hızın rastgele oynaması. Çalan sesi verir */
function playSnd(name, v, o) {
  if (!actx || !SND[name] || v <= 0.005) return null;
  o = o || {};
  var S = SND[name], i = Math.floor(Math.random() * S.n), src = actx.createBufferSource(), g = actx.createGain(), t0 = actx.currentTime + (o.wait || 0);
  if (i === S.last) i = (i + 1) % S.n;     // aynı çeşit art arda gelmez
  S.last = i;
  src.buffer = sndBuffer(name, i);
  src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() * 2 - 1) * (o.jitter === undefined ? 0.02 : o.jitter));
  g.gain.value = v;
  src.connect(g); g.connect(name.indexOf('ui:') ? sfxOut : masterGain);
  src.start(t0);
  return { src: src, gain: g };
}

/* fn içinde çalınan sesler x,z noktasından gelir: sağda solda duyulur, uzaklaştıkça ve arkada kalınca boğuklaşır.
   Düzeyi çağıran belirler. */
function soundFrom(x, z, fn) {
  if (!actx) return;
  if (!actx.createStereoPanner || typeof x !== 'number' || typeof z !== 'number') { fn(); return; }
  var e = camera.matrixWorld.elements, dx = x - player.x, dz = z - player.z, d = Math.sqrt(dx * dx + dz * dz), old = sfxOut;
  var side = 0, front = 1;
  if (d > 0.01) {
    var rl = Math.sqrt(e[0] * e[0] + e[2] * e[2]) || 1;
    side = (dx * e[0] + dz * e[2]) / d / rl;
    front = (dx * e[2] - dz * e[0]) / d / rl;           // sağın dikiyle: 1 önde, -1 arkada
  }
  var pan = actx.createStereoPanner(), lp = actx.createBiquadFilter();
  pan.pan.value = side * 0.85 * Math.min(1, d / 2.5);
  lp.type = 'lowpass'; lp.Q.value = 0.3;
  lp.frequency.value = Math.max(900, 17000 * Math.exp(-d / 21) * (front < 0 ? 1 + 0.45 * front : 1));
  lp.connect(pan); pan.connect(old);
  sfxOut = lp;
  try { fn(); } finally { sfxOut = old; }
}

// ---------- ANINDA ÜRETİLEN BASİT SESLER (adım, isabet, bombalar) ----------
function noiseBuffer(dur) {
  var n = Math.max(1, Math.floor(actx.sampleRate * dur));
  var buf = actx.createBuffer(1, n, actx.sampleRate);
  var d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function env(t0, peak, attack, decay) {
  var g = actx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
  return g;
}
function playNoiseSweep(f0, f1, dur, peak, q, delay) {
  if (!actx) return;
  var t0 = actx.currentTime + (delay || 0);
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.06);
  var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q || 2;
  bp.frequency.setValueAtTime(f0, t0);
  bp.frequency.exponentialRampToValueAtTime(Math.max(80, f1), t0 + dur);
  var g = env(t0, peak, 0.003, dur);
  src.connect(bp); bp.connect(g); g.connect(sfxOut);
  src.start(t0); src.stop(t0 + dur + 0.07);
}
function playClack(freq, peak, dur, delay) {
  if (!actx) return;
  var t0 = actx.currentTime + (delay || 0);
  var o = actx.createOscillator(); o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.35), t0 + dur);
  var g = env(t0, peak, 0.0015, dur);
  o.connect(g); g.connect(sfxOut); o.start(t0); o.stop(t0 + dur + 0.05);
  playNoiseSweep(freq * 3.2, freq * 0.8, dur * 0.7, peak * 0.55, 1.6, delay);
}
