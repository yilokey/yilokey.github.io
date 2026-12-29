/* BASIC-STRIKE · Casual sesleri
   Turun başı ve sonu, bombanın bipi, kurma, imha ve büyük patlama. vol: 0..1 (uzaklığa göre). */
'use strict';

// üflemeli gibi açılıp sönen akor. notes: frekanslar, a: açılış, d: sönme, bright: parlaklık (üst sesler)
function sndChord(s, t, notes, a, d, g, bright) {
  var i0 = Math.round(t * SND_RATE), n = Math.min(s.n - i0, Math.ceil((a + d) * SND_RATE));
  notes.forEach(function (f, k) {
    for (var u = 0; u < 2; u++) for (var h = 1; h <= 6; h++) {
      var w = 2 * Math.PI * f * h * (u ? 1.0035 : 0.9975) / SND_RATE, c = 2 * Math.cos(w), ph = s.rnd() * 6.28, y1 = Math.sin(ph), y2 = Math.sin(ph - w), y;
      var amp = g / notes.length * Math.pow(h, -1.1) * Math.pow(bright, h - 1), e1 = 0, e2 = 1, up = 1 - Math.exp(-3.2 / (a * (1 + h * 0.22) * SND_RATE)), dn = Math.exp(-4.5 * (0.6 + h * 0.16) / (d * SND_RATE));
      for (var i = 0; i < n; i++) {
        e1 += (1 - e1) * up; if (i > a * SND_RATE) e2 *= dn;
        s.d[i0 + i] += y1 * e1 * e2 * amp;
        y = c * y1 - y2; y2 = y1; y1 = y;
      }
    }
  });
}
function sndDrum(s, t, g, f) {               // büyük davul
  s.thud(t, f * 1.9, f, 0.42, g, 0.002);
  s.noise(t, { type: 'lp', f: 1300, f1: 180, a: 0.001, d: 0.12, g: g * 0.7 });
}
(function () {
  // sec, tepe düzeyi, tarif
  var L = {
    go: [1.1, 0.32, function (s) { s.hit(0, LATCH, 0.22, { body: 0 }); sndDrum(s, 0.02, 1, 62); s.hit(0.02, STEEL_BIG, 0.16, { bodyF: 90, soft: 0.002 }); sndChord(s, 0.02, [146.8, 220], 0.05, 0.8, 0.30, 0.55); }],
    win: [2.6, 0.27, function (s) { sndDrum(s, 0, 0.9, 58); sndDrum(s, 0.26, 1, 58); sndChord(s, 0, [146.8, 220], 0.08, 0.5, 0.35, 0.6); sndChord(s, 0.26, [146.8, 220, 293.7, 370], 0.10, 1.9, 0.75, 0.68); }],
    lose: [2.6, 0.30, function (s) { sndDrum(s, 0, 1, 50); sndChord(s, 0, [146.8, 174.6, 220], 0.10, 0.7, 0.42, 0.45); sndDrum(s, 0.42, 0.7, 44); sndChord(s, 0.42, [110, 130.8, 164.8], 0.16, 1.8, 0.62, 0.42); }],
    draw: [2.0, 0.28, function (s) { sndDrum(s, 0, 0.9, 54); sndChord(s, 0, [146.8, 220, 293.7], 0.12, 1.5, 0.6, 0.45); }],
    planted: [1.5, 0.33, function (s) { s.hit(0, SLIDE_BIG, 0.55, { bodyF: 120, pitch: 0.8 }); sndDrum(s, 0.10, 1, 52); sndChord(s, 0.10, [103.8, 155.6], 0.05, 1.2, 0.45, 0.62); }],
    defused: [1.7, 0.27, function (s) { s.hit(0, LATCH, 0.8, { body: 0.5, bodyF: 220 }); s.ring(0.004, STEEL_THIN, 0.12); s.hit(0.14, SLIDE_BIG, 0.3, { bodyF: 120 }); sndDrum(s, 0.16, 0.6, 60); sndChord(s, 0.16, [146.8, 220, 293.7], 0.10, 1.2, 0.5, 0.6); }]
  };
  Object.keys(L).forEach(function (k) {
    sndAdd('rnd:' + k, 1, function (seed) { var s = new Snd(L[k][0], seed * 7 + k.length); L[k][2](s); return s.room(0.20, 0.7).done(L[k][1]); });
  });
  sndAdd('rnd:tock', 2, function (seed) { var s = new Snd(0.2, seed + 40); s.hit(0, WOOD, 1, { bodyF: 150, click: 0.35, pitch: 1.25 }); return s.room(0.10, 0.12).done(0.13); });
  sndAdd('c4key', 3, function (seed) { var s = new Snd(0.16, seed + 60); s.hit(0, KEYCAP, 0.8, { click: 0.6, pitch: 1.1 }); s.ring(0.012, [[1960 + seed * 130, 1, 0.055]], 0.16, { soft: 0.002 }); return s.room(0.08, 0.10).done(0.14); });
  sndAdd('c4open', 2, function (seed) { var s = new Snd(0.5, seed + 70); s.rub(0, 0.12, POLY, 0.6, { up: 1.2 }); s.hit(0.13, POLY, 0.8, { bodyF: 170 }); s.hit(0.24, LATCH, 0.5, { body: 0.3 }); s.hit(0.34, LATCH, 0.4, { body: 0.3, pitch: 0.85 }); return s.room(0.10, 0.12).done(0.20); });
  sndAdd('c4tool', 4, function (seed) { var s = new Snd(0.2, seed + 80); s.hit(0, LATCH, 0.7, { body: 0.25, pitch: 0.8 + seed * 0.07 }); s.rub(0.02, 0.05, STEEL_THIN, 0.25, { up: 1.2 }); if (seed % 2) s.hit(0.075, LATCH, 0.35, { body: 0.2 }); return s.room(0.08, 0.10).done(0.12); });
})();
function playRoundGo() { playSnd('rnd:go', 1, { jitter: 0 }); }
// 1 kazandın, -1 kaybettin, 0 berabere
function playRoundEnd(won) { playSnd(won > 0 ? 'rnd:win' : won < 0 ? 'rnd:lose' : 'rnd:draw', 1, { jitter: 0 }); }
// tur başlamadan önceki son saniyeler
function playRoundTock() { playSnd('rnd:tock', 1, { jitter: 0 }); }
function playBombBeep(vol, late) {
  if (!actx || vol <= 0.02) return;
  nadeTone(late ? 2350 : 2050, 0.17 * vol, 0.09, 0, 'square');
}
function playBombKey(vol) { playSnd('c4key', vol, { jitter: 0.06 }); }
function playBombPlanted(vol) { playSnd('rnd:planted', Math.max(0.45, vol), { jitter: 0 }); }
function playDefuseStart(vol) { playSnd('c4open', vol); }
function playDefuseTick(vol) { playSnd('c4tool', vol, { jitter: 0.05 }); }
function playBombDefused(vol) { playSnd('rnd:defused', Math.max(0.45, vol), { jitter: 0 }); }
function playBombBoom(vol) {
  if (!actx) return;
  playBoom(1);
  nadeNoise('lowpass', 1800, 45, 1.0 * vol, 0.004, 1.9);
  nadeNoise('lowpass', 300, 40, 0.6 * vol, 0.15, 3.4, 0.10);
  nadeNoise('bandpass', 2600, 700, 0.10 * vol, 0.25, 2.2, 0.45, 0.6);
  var t0 = actx.currentTime, o = actx.createOscillator(), g = env(t0, 0.75 * vol, 0.004, 1.5);
  o.type = 'sine'; o.frequency.setValueAtTime(72, t0); o.frequency.exponentialRampToValueAtTime(20, t0 + 1.4);
  o.connect(g); g.connect(sfxOut); o.start(t0); o.stop(t0 + 1.6);
}
