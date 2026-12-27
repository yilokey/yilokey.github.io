/* BASIC-STRIKE · Ses motoru
   Ses sistemini açar ve tüm seslerin yapıtaşlarını (gürültü, tık, süpürme, tak) üretir. */
'use strict';

var actx = null, masterGain = null;

function initAudio() {
  if (!actx) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { actx = new AC(); masterGain = actx.createGain(); masterGain.gain.value = vol; masterGain.connect(actx.destination); }
  }
  if (actx && actx.state === 'suspended') actx.resume();
}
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

function playTick(freq, gain, dur) {
  if (!actx) return;
  var t0 = actx.currentTime;
  var o = actx.createOscillator(); o.type = 'square'; o.frequency.value = freq;
  var g = env(t0, gain, 0.001, dur);
  o.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + dur + 0.05);
}

// --- şarjör / sürgü sesleri (prosedürel) ---
function playNoiseSweep(f0, f1, dur, peak, q, delay) {
  if (!actx) return;
  var t0 = actx.currentTime + (delay || 0);
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.06);
  var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q || 2;
  bp.frequency.setValueAtTime(f0, t0);
  bp.frequency.exponentialRampToValueAtTime(Math.max(80, f1), t0 + dur);
  var g = env(t0, peak, 0.003, dur);
  src.connect(bp); bp.connect(g); g.connect(masterGain);
  src.start(t0); src.stop(t0 + dur + 0.07);
}
function playClack(freq, peak, dur, delay) {
  if (!actx) return;
  var t0 = actx.currentTime + (delay || 0);
  var o = actx.createOscillator(); o.type = 'triangle';
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.35), t0 + dur);
  var g = env(t0, peak, 0.0015, dur);
  o.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + dur + 0.05);
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(dur * 0.8 + 0.02);
  var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
  bp.frequency.setValueAtTime(freq * 3.2, t0);
  bp.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.8), t0 + dur * 0.7);
  var g2 = env(t0, peak * 0.55, 0.001, dur * 0.7);
  src.connect(bp); bp.connect(g2); g2.connect(masterGain);
  src.start(t0); src.stop(t0 + dur * 0.8 + 0.03);
}
