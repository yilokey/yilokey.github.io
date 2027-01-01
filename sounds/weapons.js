/* BASIC-STRIKE · Silah sesleri
   Her silahın ateş, şarjör, kurma ve ele alma sesi. Bir silahın sesini değiştirmek için GUN_SND içindeki satırına bak:
   shot ateş, mag şarjörün, slide sürgünün çınlaması. Ses parçaları synth.js içinde anlatılır. */
'use strict';

// çınlamalar: [frekans, düzey, sönme (sn)]. Çelik uzun, alüminyum tiz ve kısa, polimer tok ve hemen susan
var STEEL_BIG = [[410, 0.9, 0.10], [873, 1, 0.12], [1490, 0.8, 0.10], [2380, 0.6, 0.08], [3710, 0.4, 0.06], [5630, 0.22, 0.04]];
var STEEL_THIN = [[560, 0.8, 0.07], [1130, 1, 0.09], [1970, 0.8, 0.085], [3090, 0.55, 0.07], [4480, 0.4, 0.05], [6900, 0.2, 0.035]];
var ALU = [[830, 0.7, 0.045], [1720, 1, 0.055], [2890, 0.8, 0.05], [4350, 0.55, 0.04], [6700, 0.35, 0.03]];
var POLY = [[340, 1, 0.032], [720, 0.9, 0.028], [1340, 0.6, 0.022], [2450, 0.35, 0.016]];
var SLIDE = [[980, 0.7, 0.05], [1840, 1, 0.06], [3120, 0.8, 0.055], [4870, 0.5, 0.045], [7300, 0.28, 0.03]];
var SLIDE_BIG = [[610, 0.9, 0.075], [1290, 1, 0.085], [2230, 0.8, 0.075], [3680, 0.5, 0.055], [5600, 0.28, 0.04]];
var LATCH = [[1480, 0.6, 0.02], [2650, 1, 0.022], [4300, 0.7, 0.018], [6800, 0.4, 0.012]];

/* shot: sec uzunluk, pk tepe düzeyi, crack ilk çatlama (düzey, süzgeç, sönme), blast gövde (düzey, f -> f1, sönme),
   thud göğüs vuruşu (f -> f1, sönme, düzey), drive yoğunluk, tail yankı (sönme, düzey, süzgeç, duvar yankısı sayısı),
   mech ateş ederken sürgünün sesi */
var GUN_SND = {
  rifle: { mag: STEEL_THIN, slide: STEEL_BIG, low: 135, heavy: 1.15,         // AK-47: sert, tok, çelik
    shot: { sec: 1.25, pk: 0.56, crack: [0.85, 2300, 0.026], blast: [1.5, 5200, 420, 0.17], thud: [165, 52, 0.17, 1.15], drive: 1.9, tail: [1.05, 0.20, 1500, 3], mech: 0.13 } },
  rifle2: { mag: ALU, slide: SLIDE_BIG, low: 175, heavy: 0.95,               // M4A4: keskin, ince, hızlı
    shot: { sec: 1.1, pk: 0.52, crack: [0.90, 3000, 0.018], blast: [1.35, 5800, 640, 0.13], thud: [205, 74, 0.12, 0.8], drive: 1.7, tail: [0.9, 0.17, 2100, 3], mech: 0.16 } },
  sniper: { mag: STEEL_BIG, slide: STEEL_BIG, low: 115, heavy: 1.3,          // AWP: ağır, uzun gürleme
    shot: { sec: 2.2, pk: 0.78, crack: [1.35, 1900, 0.040], blast: [1.9, 4600, 230, 0.34], thud: [125, 34, 0.34, 1.6], drive: 2.5, tail: [1.9, 0.30, 1200, 5], mech: 0 } },
  pistol2: { mag: STEEL_THIN, slide: SLIDE_BIG, low: 145, heavy: 1.2,        // Deagle: kalın, patlayan
    shot: { sec: 1.4, pk: 0.64, crack: [1.15, 2100, 0.032], blast: [1.6, 4900, 300, 0.22], thud: [150, 44, 0.23, 1.35], drive: 2.2, tail: [1.15, 0.22, 1400, 3], mech: 0.10 } },
  glock: { mag: POLY, slide: SLIDE, low: 210, heavy: 0.75,                   // Glock: kısa, çatlak
    shot: { sec: 0.8, pk: 0.46, crack: [0.85, 2800, 0.016], blast: [1.25, 4700, 760, 0.090], thud: [240, 96, 0.085, 0.7], drive: 1.5, tail: [0.6, 0.13, 2200, 2], mech: 0.17 } },
  smg: { mag: POLY, slide: SLIDE, low: 215, heavy: 0.72,                     // MP9: ince, çabuk
    shot: { sec: 0.75, pk: 0.43, crack: [0.85, 3200, 0.014], blast: [1.2, 5200, 820, 0.080], thud: [225, 92, 0.075, 0.65], drive: 1.5, tail: [0.6, 0.12, 2300, 2], mech: 0.20 } },
  smg2: { mag: STEEL_THIN, slide: SLIDE_BIG, low: 190, heavy: 0.85,          // MAC-10: tok, takırtılı
    shot: { sec: 0.8, pk: 0.45, crack: [0.90, 2500, 0.017], blast: [1.3, 4600, 680, 0.095], thud: [200, 80, 0.090, 0.8], drive: 1.65, tail: [0.7, 0.13, 1900, 2], mech: 0.25 } },
  shotgun: { mag: POLY, slide: STEEL_BIG, low: 130, heavy: 1.15,             // Nova: geniş, göğse vuran
    shot: { sec: 1.6, pk: 0.68, crack: [1.05, 1700, 0.034], blast: [1.8, 4300, 260, 0.24], thud: [140, 40, 0.25, 1.5], drive: 2.3, tail: [1.4, 0.24, 1300, 4], mech: 0 } },
  pistol: { mag: POLY, slide: SLIDE, low: 195, heavy: 0.8, quiet: true }     // USP-S: susturuculu, tarifi aşağıda
};

function shotSound(id, seed) {
  var G = GUN_SND[id], C = G.shot, s = new Snd(C.sec, seed * 31 + id.length * 7);
  s.noise(0, { type: 'hp', f: s.near(C.crack[1], 0.08), a: 0.0002, d: C.crack[2], g: C.crack[0] });
  s.noise(0.0004, { type: 'lp', f: s.near(C.blast[1], 0.10), f1: C.blast[2], ft: C.blast[3] * 0.6, q: 0.8, a: 0.0008, d: s.near(C.blast[3], 0.08), g: C.blast[0] * 1.3 });
  s.noise(0.002, { type: 'bp', f: s.near(620, 0.15), f1: 260, q: 0.7, a: 0.002, d: C.blast[3] * 0.8, g: C.blast[0] * 0.9, grain: 0.4 });
  s.thud(0, s.near(C.thud[0], 0.05), C.thud[1], C.thud[2], C.thud[3], 0.0012);
  s.sat(C.drive);
  if (C.mech) {                                            // sürgü geri gider, öne vurur
    s.ring(0.026 + s.rnd() * 0.004, G.slide, C.mech, { soft: 0.0006 });
    s.ring(0.058 + s.rnd() * 0.006, G.slide, C.mech * 0.75, { pitch: 0.92 });
  }
  s.tail(0.012, C.tail[0], C.tail[1], s.near(C.tail[2], 0.1), C.tail[3]);
  return s.done(C.pk);
}
// susturucu: çatlama yok, boğuk bir üfleme ve belirgin sürgü tıkırtısı
function quietShot(seed) {
  var s = new Snd(0.42, seed * 31 + 3);
  s.noise(0, { type: 'lp', f: s.near(2300, 0.08), f1: 480, ft: 0.05, q: 0.9, a: 0.0012, d: 0.085, g: 1.1 });
  s.noise(0.003, { type: 'bp', f: 1150, f1: 560, q: 0.8, a: 0.004, d: 0.13, g: 0.55, grain: 0.3 });
  s.thud(0, 185, 78, 0.075, 0.55, 0.002);
  s.sat(1.3);
  s.hit(0.027 + s.rnd() * 0.003, SLIDE, 0.23, { body: 0.3 });
  s.hit(0.060 + s.rnd() * 0.005, SLIDE, 0.20, { body: 0.5, pitch: 0.9 });
  return s.room(0.16, 0.22).done(0.27);
}

// ---------- ŞARJÖR VE KURMA ----------
// her adımın tarifi: G silahın satırı, s boş ses; değer: tepe düzeyi
var STAGE_SND = {
  // el şarjörü kavrar
  grip: function (s, G) { s.cloth(0, 0.09, 0.30, 1100); s.hit(0.045, G.mag, 0.26, { soft: 0.004, bodyF: G.low * 1.2, click: 0.2 }); return 0.10; },
  // mandala basılır
  release: function (s, G) { s.hit(0, LATCH, 0.5, { body: 0.35, bodyF: 260 }); s.ring(0.014, G.mag, 0.20, { soft: 0.001 }); return 0.17 * G.heavy; },
  // şarjör yuvadan kayıp çıkar
  out: function (s, G) {
    s.rub(0, 0.11, G.mag, 0.75, { peak: 0.35, up: 0.86 });
    s.hit(0.088, G.mag, 0.42, { soft: 0.0012, bodyF: G.low * 1.3, len: 0.8 });
    s.cloth(0.05, 0.14, 0.10);
    return 0.20 * G.heavy;
  },
  // kemerden yenisi alınır: kumaş, içindeki mermilerin tıkırtısı
  fresh: function (s, G) {
    s.cloth(0, 0.20, 0.42, 1300);
    s.hit(0.10, G.mag, 0.24, { soft: 0.002, bodyF: G.low * 1.4, click: 0.4 });
    s.ring(0.128, LATCH, 0.05); s.ring(0.150, LATCH, 0.04, { pitch: 0.86 });
    return 0.13;
  },
  // yuvanın ağzına değer, içeri kayar
  insert: function (s, G) {
    s.hit(0, G.mag, 0.40, { soft: 0.001, bodyF: G.low * 1.5, body: 0.6 });
    s.rub(0.015, 0.125, G.mag, 0.62, { peak: 0.8, up: 1.18 });
    return 0.17 * G.heavy;
  },
  // avuçla oturtulur, mandal kilitlenir
  seat: function (s, G) {
    s.noise(0, { type: 'lp', f: 700, f1: 240, a: 0.001, d: 0.05, g: 0.9 });
    s.hit(0.002, G.mag, 1, { bodyF: G.low, soft: 0.0007 });
    s.hit(0.013, LATCH, 0.34, { body: 0 });
    s.ring(0.034, G.mag, 0.10, { pitch: 1.07 });
    return 0.36 * G.heavy;
  },
  // sürgü geri: yay gerilir, sonda durur
  bolt: function (s, G) {
    s.hit(0, LATCH, 0.22, { body: 0.4, bodyF: 220 });
    s.rub(0.008, 0.115, G.slide, 0.85, { peak: 0.55, up: 1.25, grain: 0.55 });
    s.hit(0.118, G.slide, 0.62, { bodyF: G.low * 1.2 });
    return 0.30 * G.heavy;
  },
  // sürgü bırakılır, yayla öne çarpar
  boltSlam: function (s, G) {
    s.rub(0, 0.030, G.slide, 0.55, { peak: 0.9, up: 1.3 });
    s.hit(0.026, G.slide, 1, { bodyF: G.low, soft: 0.0005 });
    s.hit(0.038, G.slide, 0.36, { pitch: 1.12, body: 0.3 });
    s.ring(0.030, [[2150, 0.5, 0.11], [3340, 0.4, 0.09]], 0.05);              // yayın titremesi
    return 0.42 * G.heavy;
  },
  // tabanca: sürgü mandalına basılır, sürgü öne kapanır
  slideSlam: function (s, G) {
    s.hit(0, LATCH, 0.24, { body: 0.2 });
    s.rub(0.004, 0.026, G.slide, 0.5, { peak: 0.9, up: 1.35 });
    s.hit(0.027, G.slide, 1, { bodyF: G.low * 1.15 });
    s.hit(0.036, G.slide, 0.30, { pitch: 1.15, body: 0.2 });
    return 0.40 * G.heavy;
  },
  // pompalı: kemerden fişek alınır
  shellGrab: function (s, G) { s.cloth(0, 0.14, 0.36, 1400); s.hit(0.07, POLY, 0.22, { soft: 0.002, bodyF: 260, click: 0.3 }); return 0.09; },
  // fişek boruya itilir, arkasından tırnak kapanır
  shellIn: function (s, G) { s.hit(0, POLY, 0.45, { bodyF: 220, soft: 0.001 }); s.rub(0.008, 0.075, G.slide, 0.5, { peak: 0.8, up: 1.15 }); s.hit(0.086, LATCH, 0.55, { body: 0.5, bodyF: 190 }); s.ring(0.090, G.slide, 0.14, { pitch: 1.2 }); return 0.26; },
  // pompa geri, ileri
  pumpBack: function (s, G) { s.hit(0, LATCH, 0.28, { body: 0.4, bodyF: 210 }); s.rub(0.006, 0.090, G.slide, 0.8, { peak: 0.7, up: 1.2, grain: 0.6 }); s.hit(0.094, G.slide, 0.85, { bodyF: 160, pitch: 1.05 }); return 0.38; },
  pumpFwd: function (s, G) { s.rub(0, 0.070, G.slide, 0.75, { peak: 0.8, up: 0.9, grain: 0.6 }); s.hit(0.072, G.slide, 1, { bodyF: 135, pitch: 0.95 }); s.hit(0.086, LATCH, 0.36, { body: 0.2 }); return 0.44; },
  // AWP: kol kalkar, geri, ileri, iner
  boltUp: function (s, G) { s.hit(0, LATCH, 0.35, { body: 0.6, bodyF: 210 }); s.rub(0.004, 0.05, G.slide, 0.4, { peak: 0.4 }); s.hit(0.05, G.slide, 0.40, { bodyF: 190, pitch: 1.2, len: 0.7 }); return 0.26; },
  boltBack: function (s, G) { s.rub(0, 0.19, G.slide, 0.85, { peak: 0.6, up: 1.22, grain: 0.6 }); s.hit(0.186, G.slide, 0.85, { bodyF: 150 }); s.ring(0.20, LATCH, 0.12, { pitch: 0.8 }); return 0.40; },
  boltFwd: function (s, G) { s.rub(0, 0.17, G.slide, 0.85, { peak: 0.7, up: 0.84, grain: 0.6 }); s.hit(0.105, LATCH, 0.20, { body: 0.3 }); s.hit(0.168, G.slide, 0.75, { bodyF: 140, pitch: 0.94 }); return 0.38; },
  boltDown: function (s, G) { s.rub(0, 0.045, G.slide, 0.4, { peak: 0.6, up: 0.9 }); s.hit(0.046, G.slide, 1, { bodyF: 125, pitch: 0.88, len: 0.8 }); s.hit(0.056, LATCH, 0.30, { body: 0 }); return 0.44; }
};
var STAGE_LEN = { fresh: 0.30, out: 0.30, boltBack: 0.42, boltFwd: 0.40, bolt: 0.36, pumpBack: 0.34, pumpFwd: 0.34 };

function stageSound(kind, id, seed) {
  var s = new Snd(STAGE_LEN[kind] || 0.28, seed * 101 + id.length * 13 + kind.length * 5), pk = STAGE_SND[kind](s, GUN_SND[id]);
  return s.room(0.13, 0.16).done(Math.min(0.5, pk * 0.85));
}

// ---------- ELE ALMA ----------
var EQUIP_SND = {
  rifle: function (s, G) { s.cloth(0, 0.16, 0.35, 1200); s.hit(0.07, G.mag, 0.35, { soft: 0.002, bodyF: 150 }); s.hit(0.17, G.slide, 0.75, { bodyF: 130, len: 0.7 }); s.ring(0.185, G.mag, 0.16); return 0.27; },
  rifle2: function (s, G) { s.cloth(0, 0.15, 0.32, 1500); s.hit(0.06, POLY, 0.45, { bodyF: 190 }); s.hit(0.155, ALU, 0.7, { bodyF: 180 }); s.hit(0.175, LATCH, 0.28, { body: 0 }); return 0.23; },
  sniper: function (s, G) { s.cloth(0, 0.24, 0.42, 950); s.hit(0.09, POLY, 0.65, { bodyF: 110, soft: 0.002 }); s.hit(0.235, G.slide, 0.75, { bodyF: 110 }); s.ring(0.262, LATCH, 0.12); return 0.30; },
  pistol2: function (s, G) { s.cloth(0, 0.11, 0.30, 1300); s.rub(0.05, 0.06, G.slide, 0.4); s.hit(0.115, G.slide, 0.85, { bodyF: 150 }); s.hit(0.135, LATCH, 0.24, { body: 0 }); return 0.27; },
  glock: function (s, G) { s.cloth(0, 0.10, 0.32, 1700); s.hit(0.055, POLY, 0.5, { bodyF: 210 }); s.hit(0.10, SLIDE, 0.5, { bodyF: 230, len: 0.7 }); return 0.18; },
  smg: function (s, G) { s.cloth(0, 0.12, 0.32, 1600); s.hit(0.055, POLY, 0.5, { bodyF: 210 }); s.hit(0.120, SLIDE, 0.5, { bodyF: 200, len: 0.7 }); return 0.20; },
  smg2: function (s, G) { s.cloth(0, 0.12, 0.32, 1400); s.hit(0.060, STEEL_THIN, 0.5, { bodyF: 180 }); s.hit(0.130, G.slide, 0.55, { bodyF: 170, len: 0.7 }); return 0.22; },
  shotgun: function (s, G) { s.cloth(0, 0.18, 0.38, 1100); s.hit(0.075, POLY, 0.6, { bodyF: 130, soft: 0.002 }); s.hit(0.185, G.slide, 0.6, { bodyF: 130, len: 0.7 }); return 0.26; },
  pistol: function (s, G) { s.cloth(0, 0.11, 0.32, 1500); s.rub(0.04, 0.07, STEEL_THIN, 0.28, { up: 1.2 }); s.hit(0.12, POLY, 0.6, { bodyF: 190 }); s.hit(0.133, SLIDE, 0.25, { body: 0 }); return 0.18; },
  // bıçak: kınından sıyrılır, ucunda ince bir çınlama
  knife: function (s) { s.cloth(0, 0.08, 0.25, 1800); s.rub(0.03, 0.13, [[2350, 0.8, 0], [3890, 1, 0], [6120, 0.7, 0]], 0.6, { peak: 0.75, up: 1.3, grain: 0.35 }); s.ring(0.155, [[3120, 1, 0.20], [5480, 0.6, 0.15], [7900, 0.3, 0.10]], 0.055, { soft: 0.0003 }); return 0.17; },
  // el bombası, C4
  gadget: function (s) { s.cloth(0, 0.14, 0.45, 1200); s.hit(0.08, STEEL_THIN, 0.32, { soft: 0.002, bodyF: 230, len: 0.6 }); return 0.15; }
};

// ---------- ÖBÜR PARÇALAR ----------
// pirinç kovan: birbirine çok yakın çift sesler metalin titrek çınlamasını verir
var BRASS = [[3180, 0.75, 0.24], [3247, 0.6, 0.22], [5060, 1, 0.20], [5171, 0.7, 0.18], [7640, 0.6, 0.13], [7815, 0.4, 0.12], [10900, 0.35, 0.08]];
// yerde seker: her sekiş daha kısa ve daha sık, sonunda yuvarlanıp durur. pitch: kovanın boyu, gap: ilk sekişin süresi
function shellBounce(s, pitch, gap) {
  var t = 0, g = 1;
  for (var i = 0; i < 6; i++) {
    s.noise(t, { type: 'hp', f: 5200, a: 0.0001, d: 0.004, g: g * 0.5 });
    s.ring(t, BRASS, g * 0.5, { soft: 0.0001, pitch: pitch * s.near(1, 0.03), len: i ? 0.8 : 1 });
    t += s.near(gap, 0.15) * Math.pow(0.66, i); g *= s.near(0.60, 0.15);
  }
}
var PART_SND = {
  // boş silahın tetiği
  dry: function (s) { s.hit(0, LATCH, 0.8, { body: 0.5, bodyF: 300 }); s.hit(0.021, STEEL_THIN, 0.22, { len: 0.4, body: 0.3 }); return 0.20; },
  // dürbün kademesi
  scope: function (s) { s.hit(0, LATCH, 0.5, { body: 0.5, bodyF: 340, pitch: 0.8, soft: 0.0008 }); s.hit(0.030, POLY, 0.32, { bodyF: 260 }); return 0.11; },
  // silahı fırlatma
  toss: function (s) { s.cloth(0, 0.20, 0.5, 900); s.noise(0.02, { type: 'bp', f: 480, f1: 1100, q: 0.8, a: 0.06, d: 0.16, g: 0.5 }); s.hit(0.03, STEEL_THIN, 0.18, { soft: 0.002, len: 0.6 }); return 0.17; },
  // silah yere düştü: iki değme
  land: function (s) { s.hit(0, STEEL_BIG, 1, { bodyF: 120, len: 0.8 }); s.hit(0.055, STEEL_THIN, 0.45, { len: 0.8 }); s.hit(0.105, POLY, 0.35, {}); return 0.42; },
  // boş şarjör yere düştü
  magDrop: function (s) { s.hit(0, STEEL_THIN, 1, { bodyF: 190 }); s.hit(0.085, STEEL_THIN, 0.42, { pitch: 1.08 }); s.hit(0.138, STEEL_THIN, 0.18, { pitch: 1.04, body: 0.3 }); return 0.22; },
  magDropPoly: function (s) { s.hit(0, POLY, 1, { bodyF: 230 }); s.hit(0.078, POLY, 0.45, { pitch: 1.1 }); s.hit(0.125, POLY, 0.2, {}); return 0.17; },
  // boş kovan yerde seker
  shell: function (s) { shellBounce(s, 1, 0.125); return 0.115; },
  // boş pompalı fişeği: plastik, tok sekişler
  hull: function (s) { s.hit(0, POLY, 1, { bodyF: 420, len: 0.7 }); s.hit(0.150, POLY, 0.5, { pitch: 1.12, len: 0.6 }); s.hit(0.245, POLY, 0.24, { pitch: 1.06, len: 0.5 }); return 0.10; },
  // büyük AWP kovanı
  shellBig: function (s) { shellBounce(s, 0.66, 0.165); return 0.15; }
};

(function () {
  function add(name, n, sec, make, wet) {
    sndAdd(name, n, function (seed) { var s = new Snd(sec, seed * 53 + name.length * 11), pk = make(s, GUN_SND[name.slice(3)]); return s.room(wet, 0.18).done(pk); });
  }
  Object.keys(GUN_SND).forEach(function (id) {
    var G = GUN_SND[id], awp = id === 'sniper', bolt = id === 'rifle' || id === 'smg' || id === 'smg2';
    sndAdd('at:' + id, G.quiet ? 4 : awp ? 2 : 3, function (seed) { return G.quiet ? quietShot(seed) : shotSound(id, seed); });
    (id === 'shotgun' ? ['shellGrab', 'shellIn', 'pumpBack', 'pumpFwd'] : ['grip', 'release', 'out', 'fresh', 'insert', 'seat']).concat(id === 'shotgun' ? [] : awp ? ['boltUp', 'boltBack', 'boltFwd', 'boltDown'] : bolt ? ['bolt', 'boltSlam'] : id === 'rifle2' ? ['boltSlam'] : ['slideSlam'])
      .forEach(function (k) { sndAdd(k + ':' + id, 2, function (seed) { return stageSound(k, id, seed); }); });
  });
  for (var e in EQUIP_SND) add('eq:' + e, 2, 0.42, EQUIP_SND[e], 0.12);
  for (var p in PART_SND) add(p, p === 'shell' ? 4 : 2, p.indexOf('shell') ? 0.42 : 0.80, PART_SND[p], 0.15);
})();

// ---------- ÇALMA ----------
var myShot = null, shellAt = 0;
/* ateş. v: uzaklığa göre düzey (yazılmazsa senin silahın), x,z: sesin geldiği yer */
function playShot(id, v, x, z) {
  if (!actx) return;
  if (!GUN_SND[id]) id = 'rifle';
  if (v === undefined) {
    // kendi seri atışın: yeni mermi, öncekinin yankısını kısar; sesler üst üste yığılmaz
    if (myShot) myShot.gain.gain.setTargetAtTime(0.22, actx.currentTime, 0.03);
    myShot = playSnd('at:' + id, 1);
    var now = actx.currentTime;
    if (id !== 'sniper' && id !== 'shotgun' && now - shellAt > 0.17) { shellAt = now; playSnd('shell', 1, { wait: 0.42 + Math.random() * 0.16, jitter: 0.05, rate: id === 'pistol2' ? 0.9 : id === 'glock' || id === 'pistol' || id === 'smg' || id === 'smg2' ? 1.14 : 1 }); }
    return;
  }
  v = Math.min(1, v);
  if (v <= 0.02) return;
  if (x === undefined) playSnd('at:' + id, v); else soundFrom(x, z, function () { playSnd('at:' + id, v); });
}
// kind: şarjör çizelgesindeki adım (game/weapons/reload.js)
function playReloadStage(kind, id, v) {
  if (!playSnd(kind + ':' + id, v)) return;
  if (kind === 'boltBack') playSnd('shellBig', v, { wait: 0.62 });
}
function playEquip(id) { playSnd(SND['eq:' + id] ? 'eq:' + id : 'eq:gadget', 1); }
function playDry() { playSnd('dry', 1); }
function playScope() { playSnd('scope', 1); }
function playToss() { playSnd('toss', 1); }
function playGunLand(v) { playSnd('land', v); }
function playMagDrop(v, id) { playSnd(id === 'shotgun' ? 'hull' : id === 'rifle' || id === 'sniper' || id === 'pistol2' || id === 'smg2' ? 'magDrop' : 'magDropPoly', v); }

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
  src.connect(bp); bp.connect(g); g.connect(sfxOut);
  src.start(t0); src.stop(t0 + (heavy ? 0.36 : 0.26));
}
