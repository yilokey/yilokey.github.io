/* BASIC-STRIKE · Casual sesleri
   Turun başı ve sonu, bombanın bipi, kurma, imha, büyük patlama, yere düşen silah. vol: 0..1 (uzaklığa göre). */
'use strict';

// from -> to: kayan kısa nota
function roundNote(freq, vol, wait, dur, type) {
  var t0 = actx.currentTime + wait, o = actx.createOscillator(), lp = actx.createBiquadFilter(), g = env(t0, vol, 0.012, dur);
  o.type = type || 'triangle'; o.frequency.value = freq;
  lp.type = 'lowpass'; lp.frequency.value = Math.min(6000, freq * 5);
  o.connect(lp); lp.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + dur + 0.1);
}
function playRoundGo() {
  if (!actx) return;
  roundNote(392, 0.10, 0, 0.16); roundNote(587, 0.12, 0.13, 0.34);
}
// 1 kazandın, -1 kaybettin, 0 berabere
function playRoundEnd(won) {
  if (!actx) return;
  var n = won > 0 ? [392, 494, 587, 784] : won < 0 ? [392, 349, 311, 233] : [349, 349, 392];
  for (var i = 0; i < n.length; i++) { roundNote(n[i], 0.11, i * 0.15, i === n.length - 1 ? 0.9 : 0.24); roundNote(n[i] / 2, 0.07, i * 0.15, 0.3, 'sine'); }
}
// tur başlamadan önceki son saniyeler
function playRoundTock() { if (actx) roundNote(880, 0.035, 0, 0.07, 'sine'); }
function playBombBeep(vol, late) {
  if (!actx || vol <= 0.02) return;
  nadeTone(late ? 2350 : 2050, 0.17 * vol, 0.09, 0, 'square');
}
function playBombKey(vol) {
  if (!actx || vol <= 0.02) return;
  nadeTone(1250 + Math.random() * 380, 0.055 * vol, 0.05, 0, 'square');
  nadeNoise('bandpass', 2600, 1900, 0.05 * vol, 0.001, 0.025, 0, 1.5);
}
function playBombPlanted(vol) {
  if (!actx) return;
  vol = Math.max(0.35, vol);
  roundNote(659, 0.12 * vol, 0, 0.16, 'square'); roundNote(880, 0.12 * vol, 0.16, 0.16, 'square'); roundNote(659, 0.12 * vol, 0.32, 0.42, 'square');
}
function playDefuseStart(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('bandpass', 1500, 3200, 0.16 * vol, 0.004, 0.10, 0, 1.6);
  nadeTone(1900, 0.06 * vol, 0.08, 0.10); nadeTone(2600, 0.05 * vol, 0.09, 0.19);
}
function playDefuseTick(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('bandpass', 3000, 2100, 0.09 * vol, 0.001, 0.035, 0, 2);
  nadeTone(1500 + Math.random() * 500, 0.03 * vol, 0.04, 0.02);
}
function playBombDefused(vol) {
  if (!actx) return;
  vol = Math.max(0.35, vol);
  nadeNoise('bandpass', 2600, 900, 0.16 * vol, 0.002, 0.08, 0, 1.4);
  roundNote(784, 0.10 * vol, 0.10, 0.12, 'sine'); roundNote(1175, 0.11 * vol, 0.22, 0.42, 'sine');
}
function playBombBoom(vol) {
  if (!actx) return;
  playBoom(1);
  nadeNoise('lowpass', 1800, 45, 1.0 * vol, 0.004, 1.9);
  nadeNoise('lowpass', 300, 40, 0.6 * vol, 0.15, 3.4, 0.10);
  nadeNoise('bandpass', 2600, 700, 0.10 * vol, 0.25, 2.2, 0.45, 0.6);
  var t0 = actx.currentTime, o = actx.createOscillator(), g = env(t0, 0.75 * vol, 0.004, 1.5);
  o.type = 'sine'; o.frequency.setValueAtTime(72, t0); o.frequency.exponentialRampToValueAtTime(20, t0 + 1.4);
  o.connect(g); g.connect(masterGain); o.start(t0); o.stop(t0 + 1.6);
}
function playGunLand(vol) {
  if (!actx || vol <= 0.02) return;
  nadeNoise('lowpass', 1700, 320, 0.22 * vol, 0.002, 0.08);
  nadeTone(760, 0.05 * vol, 0.07); nadeTone(1340, 0.03 * vol, 0.09, 0.015);
}
function playBuy() {
  if (!actx) return;
  nadeNoise('bandpass', 1500, 2700, 0.09, 0.002, 0.05, 0, 1.8);
  nadeTone(1200, 0.035, 0.06, 0.03);
}
