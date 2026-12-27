/* BASIC-STRIKE · Silah sesleri
   Ateş, bıçak savurma, şarjör, sürgü ve silah çekme sesleri. Silah başına ateş sesi playShot içindeki cfg satırlarında. */
'use strict';

function playShot(kind, vol) {
  if (!actx) return;
  vol = vol === undefined ? 1 : Math.max(0, Math.min(1, vol));
  if (vol <= 0.02) return;
  if (kind === 'pistol') { playSilencedShot(vol); return; }
  var t0 = actx.currentTime;
  var cfg = kind === 'sniper' ? { g: 0.6, dur: 0.28, lp0: 1600, lp1: 400, hp: 120, thump: 70 }
    : kind === 'glock' ? { g: 0.36, dur: 0.085, lp0: 4300, lp1: 1200, hp: 380, thump: 185 }
    : kind === 'pistol2' ? { g: 0.55, dur: 0.18, lp0: 2100, lp1: 420, hp: 150, thump: 64 }
    : kind === 'rifle2' ? { g: 0.42, dur: 0.13, lp0: 2900, lp1: 700, hp: 240, thump: 100 }
    : { g: 0.45, dur: 0.15, lp0: 2600, lp1: 650, hp: 220, thump: 95 };
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(cfg.dur + 0.1);
  var lp = actx.createBiquadFilter(); lp.type = 'lowpass';
  lp.frequency.setValueAtTime(cfg.lp0, t0);
  lp.frequency.exponentialRampToValueAtTime(cfg.lp1, t0 + cfg.dur);
  var hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = cfg.hp;
  var g1 = env(t0, cfg.g * vol, 0.003, cfg.dur);
  src.connect(hp); hp.connect(lp); lp.connect(g1); g1.connect(masterGain);
  src.start(t0); src.stop(t0 + cfg.dur + 0.12);
  var o = actx.createOscillator(); o.type = 'triangle';
  o.frequency.setValueAtTime(cfg.thump, t0);
  o.frequency.exponentialRampToValueAtTime(38, t0 + 0.1);
  var g2 = env(t0, 0.42 * vol, 0.002, 0.11);
  o.connect(g2); g2.connect(masterGain);
  o.start(t0); o.stop(t0 + 0.14);
}
// USP-S: susturuculu atış. Patlama yerine kısa bir "fıs", alçak bir vuruş ve sürgünün metal tıkırtısı
function playSilencedShot(vol) {
  var t0 = actx.currentTime;
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(0.16);
  var bp = actx.createBiquadFilter(); bp.type = 'lowpass'; bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(1500, t0);
  bp.frequency.exponentialRampToValueAtTime(380, t0 + 0.09);
  var g1 = env(t0, 0.24 * vol, 0.004, 0.10);
  src.connect(bp); bp.connect(g1); g1.connect(masterGain);
  src.start(t0); src.stop(t0 + 0.15);
  var o = actx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(120, t0);
  o.frequency.exponentialRampToValueAtTime(48, t0 + 0.07);
  var g2 = env(t0, 0.17 * vol, 0.003, 0.07);
  o.connect(g2); g2.connect(masterGain);
  o.start(t0); o.stop(t0 + 0.10);
  playNoiseSweep(2500, 1700, 0.022, 0.050 * vol, 3.2, 0.030);     // sürgü geri
  playNoiseSweep(1900, 1300, 0.026, 0.040 * vol, 3.0, 0.062);     // sürgü ileri
}
function playSwing(heavy, vol) {
  if (!actx) return;
  vol = vol === undefined ? 1 : Math.max(0, Math.min(1, vol));
  if (vol <= 0.02) return;
  var t0 = actx.currentTime;
  var src = actx.createBufferSource(); src.buffer = noiseBuffer(heavy ? 0.32 : 0.22);
  var bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = heavy ? 0.8 : 1.1;
  bp.frequency.setValueAtTime(heavy ? 420 : 700, t0);
  bp.frequency.exponentialRampToValueAtTime(heavy ? 1700 : 2600, t0 + (heavy ? 0.24 : 0.16));
  var g = env(t0, (heavy ? 0.22 : 0.16) * vol, heavy ? 0.02 : 0.012, heavy ? 0.26 : 0.17);
  src.connect(bp); bp.connect(g); g.connect(masterGain);
  src.start(t0); src.stop(t0 + (heavy ? 0.36 : 0.26));
}

// şarjör ve kurma sesleri; v: ses düzeyi (kendi silahında 1, uzaktaki askerde uzaklığa göre azalır)
function playMagRelease(v) { playClack(1700, 0.045 * v, 0.028); }
function playMagOut(v) {
  playNoiseSweep(2100, 520, 0.16, 0.05 * v, 1.3);
  playClack(260, 0.028 * v, 0.045);
}
function playMagSeat(heavy, v) {
  playClack(heavy ? 170 : 230, (heavy ? 0.13 : 0.095) * v, heavy ? 0.075 : 0.06);
  playNoiseSweep(900, 260, 0.05, 0.028 * v, 2);
}
function playBoltPull(v) { playNoiseSweep(1200, 2700, 0.075, 0.05 * (v === undefined ? 1 : v), 2.8); }
function playBoltSlam(heavy, v) { playClack(heavy ? 380 : 470, (heavy ? 0.14 : 0.12) * (v === undefined ? 1 : v), 0.07); }
function playSlideRelease(heavy, v) { playClack(heavy ? 520 : 640, (heavy ? 0.11 : 0.09) * v, 0.05); }
function playMagDrop(v) {                  // boş şarjör yere çarptı
  if (!actx || v <= 0.02) return;
  playClack(820, 0.030 * v, 0.035);
  playClack(610, 0.016 * v, 0.030, 0.085);
}

// silahı çekme/kurma: her silahın kendine özgü mekanik sesi
function playEquip(id) {
  if (!actx) return;
  if (id === 'sniper') {
    playNoiseSweep(1300, 2500, 0.07, 0.045, 2.6);
    playClack(360, 0.11, 0.07, 0.13);
    playNoiseSweep(900, 480, 0.06, 0.03, 1.5, 0.19);
  } else if (id === 'rifle') {
    playNoiseSweep(1500, 2800, 0.055, 0.035, 2.4);
    playClack(440, 0.095, 0.06, 0.11);
  } else if (id === 'rifle2') {
    playClack(520, 0.08, 0.045, 0.01);
    playNoiseSweep(1700, 3200, 0.045, 0.028, 2.2, 0.02);
  } else if (id === 'pistol') {
    playNoiseSweep(900, 2100, 0.09, 0.030, 2.0);            // susturucu döner
    playClack(620, 0.055, 0.04, 0.10);
  } else if (id === 'glock') {
    playNoiseSweep(1900, 1000, 0.06, 0.028, 2.4);
    playClack(760, 0.065, 0.035, 0.05);
  } else if (id === 'pistol2') {
    playClack(480, 0.1, 0.055, 0.0);
    playNoiseSweep(1500, 820, 0.06, 0.032, 2.2, 0.06);
  } else if (id === 'knife') {
    playNoiseSweep(2200, 900, 0.13, 0.035, 1.8);
  } else {
    playClack(600, 0.05, 0.035, 0.0);
  }
}

// kind: şarjör çizelgesindeki adım (game/weapons/reload.js)
function playReloadStage(kind, id, v) {
  if (!actx || v <= 0.02) return;
  var heavy = id === 'pistol2' || id === 'sniper';
  if (kind === 'release') playMagRelease(v);
  else if (kind === 'out') playMagOut(v);
  else if (kind === 'seat') playMagSeat(heavy, v);
  else if (kind === 'bolt') playBoltPull(v);
  else if (kind === 'boltSlam') playBoltSlam(heavy, v);
  else if (kind === 'slideSlam') playSlideRelease(heavy, v);
}
