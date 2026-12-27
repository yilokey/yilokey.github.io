/* BASIC-STRIKE · Bomba sesleri
   Pim, maşa, savurma, sekme, sis tıslaması, flaş ve patlama. vol: 0..1 (uzaklığa göre). */
'use strict';

// kısa metal tınısı
function nadeTone(freq, vol, dur, wait, type) {
  var t0 = actx.currentTime + (wait || 0), o = actx.createOscillator(), g = env(t0, vol, 0.002, dur);
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0); o.frequency.exponentialRampToValueAtTime(freq * 0.94, t0 + dur);
  o.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + dur + 0.05);
}
// süzülmüş gürültü: from -> to frekansı arasında kayar
function nadeNoise(kind, from, to, vol, attack, dur, wait, q) {
  var t0 = actx.currentTime + (wait || 0), s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = env(t0, vol, attack, dur);
  s.buffer = noiseBuffer(dur + 0.1); f.type = kind; f.Q.value = q || 0.8;
  f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  s.connect(f); f.connect(g); g.connect(masterGain); s.start(t0); s.stop(t0 + dur + 0.1);
}
function playPin() {
  if (!actx) return;
  nadeNoise('bandpass', 2600, 4200, 0.10, 0.002, 0.05, 0, 2.2);
  nadeTone(3350, 0.045, 0.10, 0.012); nadeTone(5100, 0.022, 0.13, 0.020);
}
function playSpoon(vol) {
  if (!actx || vol <= 0.02) return;
  nadeTone(2450, 0.060 * vol, 0.16, 0.015); nadeTone(3920, 0.040 * vol, 0.22, 0.022); nadeTone(2900, 0.022 * vol, 0.12, 0.42);
}
function playThrow(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('bandpass', 420, 1900, 0.16 * vol, 0.045, 0.20, 0, 0.9);       // kolun savrulması
  nadeNoise('lowpass', 900, 300, 0.07 * vol, 0.02, 0.14, 0.02);            // kumaş
}
function playNadeBounce(type, vol) {
  if (!actx || vol <= 0.02) return;
  var j = 0.94 + Math.random() * 0.12;
  if (type === 'he') {
    nadeNoise('lowpass', 1500, 260, 0.26 * vol, 0.002, 0.07);
    nadeTone(620 * j, 0.07 * vol, 0.06);
  } else {
    nadeNoise('bandpass', 2400, 1200, 0.16 * vol, 0.001, 0.05, 0, 1.4);
    nadeTone((type === 'flash' ? 2050 : 1480) * j, 0.09 * vol, 0.13); nadeTone((type === 'flash' ? 3270 : 2360) * j, 0.05 * vol, 0.10);
  }
}
function playSmokePop(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('lowpass', 1800, 180, 0.34 * vol, 0.002, 0.12);
  nadeNoise('bandpass', 3400, 2500, 0.15 * vol, 0.10, 2.6, 0.04, 0.6);
  nadeNoise('lowpass', 700, 320, 0.10 * vol, 0.25, 2.2, 0.06);
}
// flaşın patlaması; ringing: gözün kamaştıysa kulak çınlaması
function playFlashBang(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('highpass', 1400, 700, 0.75 * vol, 0.001, 0.16);
  nadeNoise('lowpass', 3000, 140, 0.60 * vol, 0.001, 0.32);
}
function playFlashRing(vol) {
  if (!actx) return;
  vol = Math.max(0.05, Math.min(1, vol));
  var t0 = actx.currentTime, o = actx.createOscillator(), g2 = actx.createGain();
  o.type = 'sine'; o.frequency.value = 2100;
  g2.gain.setValueAtTime(0.0001, t0);
  g2.gain.exponentialRampToValueAtTime(0.25 * vol, t0 + 0.02);
  g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
  o.connect(g2); g2.connect(masterGain); o.start(t0); o.stop(t0 + 2.5);
}
function playBoom(vol) {
  if (!actx) return;
  vol = Math.max(0.05, Math.min(1, vol));
  nadeNoise('highpass', 900, 500, 0.45 * vol, 0.001, 0.09);                // ilk çatlama
  nadeNoise('lowpass', 2600, 90, 0.95 * vol, 0.003, 0.75);                 // gövde
  nadeNoise('lowpass', 420, 60, 0.40 * vol, 0.08, 1.5, 0.05);              // uğultu
  nadeNoise('bandpass', 3200, 1500, 0.06 * vol, 0.12, 0.8, 0.28, 0.7);     // dökülen parçalar
  var t0 = actx.currentTime, o = actx.createOscillator(), g2 = env(t0, 0.6 * vol, 0.003, 0.55);
  o.type = 'sine'; o.frequency.setValueAtTime(95, t0); o.frequency.exponentialRampToValueAtTime(26, t0 + 0.5);
  o.connect(g2); g2.connect(masterGain); o.start(t0); o.stop(t0 + 0.6);
}
// bıçağın duvara, kasaya çarpması
function playKnifeWall(heavy) {
  if (!actx) return;
  nadeNoise('bandpass', 3000, 1300, heavy ? 0.20 : 0.14, 0.001, 0.06, 0, 1.2);
  nadeTone(heavy ? 1650 : 2300, 0.05, 0.12); nadeTone(heavy ? 2740 : 3700, 0.03, 0.09);
}
