/* BASIC-STRIKE · Ses üretimi
   Sesleri kayıt dosyası olmadan, örnek örnek hesaplar. Yapıtaşları: hışırtı (noise), metal ya da tahta çınlaması (ring),
   sürtünme (rub), alçak vuruş (thud), çarpma (hit), kumaş (cloth), yankı (tail, room).
   Tarifler weapons.js, ui.js ve round.js içinde. Süreler saniye; d: sesin duyulmaz olduğu süre. */
'use strict';

var SND_RATE = 44100;

// sec: uzunluk, seed: aynı sayı hep aynı sesi verir (her çeşit için başka sayı)
function Snd(sec, seed) {
  this.n = Math.ceil(sec * SND_RATE);
  this.d = new Float32Array(this.n);      // orta
  this.w = null;                          // yan: sağ ile sol kulağın farkı (yalnız geniş seslerde)
  this.s = (seed * 7919 + 17) >>> 0;
}
Snd.prototype.rnd = function () {          // 0..1
  var t = this.s = (this.s + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Snd.prototype.near = function (v, part) { return v * (1 + (this.rnd() * 2 - 1) * part); };   // v civarı

/* süzülmüş gürültü. o: g düzey, a giriş, d sönme, type lp|bp|hp, f -> f1 süzgeç (ft sürede kayar), q keskinlik,
   hold tam seste kalma, grain 0..1 pürüz (tane tane), side yan kanala yaz */
Snd.prototype.noise = function (t, o) {
  var out = o.side ? (this.w || (this.w = new Float32Array(this.n))) : this.d;
  var i0 = Math.round(t * SND_RATE), a = Math.max(1, (o.a || 0.0005) * SND_RATE), hold = (o.hold || 0) * SND_RATE, k = 6.9 / (o.d * SND_RATE);
  var len = Math.min(this.n - i0, Math.ceil(a + hold + o.d * SND_RATE * 1.3)), f1 = o.f1 || o.f, ft = (o.ft || o.d) * SND_RATE;
  var R = 1 / (o.q || 0.7), z1 = 0, z2 = 0, g = 0, h = 0, type = o.type || 'bp', gr = 1, grT = 0, i, e, x, hp, bp, lp;
  for (i = 0; i < len; i++) {
    if (!(i & 31)) {
      g = Math.tan(Math.PI * Math.min(0.45, o.f * Math.pow(f1 / o.f, Math.min(1, i / ft)) / SND_RATE));
      h = 1 / (1 + R * g + g * g);
    }
    if (o.grain && --grT <= 0) { grT = 20 + this.rnd() * 150; gr = 1 - o.grain * this.rnd(); }
    e = i < a ? i / a : i < a + hold ? 1 : Math.exp(-(i - a - hold) * k);
    x = (this.rnd() * 2 - 1);
    hp = (x - (R + g) * z1 - z2) * h; bp = g * hp + z1; z1 = g * hp + bp; lp = g * bp + z2; z2 = g * bp + lp;
    out[i0 + i] += (type === 'lp' ? lp : type === 'hp' ? hp : bp * R) * e * gr * o.g;
  }
  return this;
};
/* çınlama: birbirinin katı olmayan, ayrı ayrı sönen sesler. list: [[frekans, düzey, sönme], ...]
   soft: değen yüzeyin yumuşaklığı (sn); büyüdükçe tiz kısmı kaybolur */
Snd.prototype.ring = function (t, list, g, o) {
  o = o || {};
  var i0 = Math.round(t * SND_RATE), soft = Math.max(1, (o.soft || 0.0004) * SND_RATE), len = o.len || 1, pitch = o.pitch || 1;
  for (var m = 0; m < list.length; m++) {
    var w = 2 * Math.PI * this.near(list[m][0] * pitch, 0.012) / SND_RATE, amp = this.near(list[m][1], 0.22) * g, d = list[m][2] * len * SND_RATE;
    var c = 2 * Math.cos(w), r = Math.exp(-6.9 / d), y1 = 0, y2 = -Math.sin(w), n = Math.min(this.n - i0, Math.ceil(d * 1.2)), y, e = amp;
    amp = e = amp / (1 + Math.pow(list[m][0] * pitch * soft / SND_RATE * 1.6, 2));
    for (var i = 0; i < n; i++) {
      this.d[i0 + i] += y1 * (i < soft ? i / soft : 1) * e;
      y = c * y1 - y2; y2 = y1; y1 = y; e *= r;
    }
  }
  return this;
};
// alçak vuruş: f -> f1 kayan yumuşak ses; göğse gelen kısım
Snd.prototype.thud = function (t, f, f1, d, g, a) {
  var i0 = Math.round(t * SND_RATE), n = Math.min(this.n - i0, Math.ceil(d * 1.2 * SND_RATE)), ph = 0, at = Math.max(1, (a || 0.0015) * SND_RATE);
  for (var i = 0; i < n; i++) {
    var u = i / SND_RATE;
    ph += 2 * Math.PI * (f1 + (f - f1) * Math.exp(-u * 5 / d)) / SND_RATE;
    this.d[i0 + i] += Math.sin(ph) * (i < at ? i / at : 1) * Math.exp(-6.9 * u / d) * g;
  }
  return this;
};
/* sürtünme: gürültü, parçanın kendi seslerini titreştirir. dur boyunca sürer; peak: en güçlü olduğu yer (0..1) */
Snd.prototype.rub = function (t, dur, list, g, o) {
  o = o || {};
  var i0 = Math.round(t * SND_RATE), n = Math.min(this.n - i0, Math.ceil((dur + 0.03) * SND_RATE)), N = dur * SND_RATE, pk = o.peak || 0.6;
  var x = new Float32Array(n), grT = 0, gr = 1, grain = o.grain === undefined ? 0.7 : o.grain, i, u, lp = 0;
  for (i = 0; i < n; i++) {
    u = i / N;
    if (--grT <= 0) { grT = 40 + this.rnd() * 220; gr = 1 - grain * this.rnd(); }
    lp += (this.rnd() * 2 - 1 - lp) * 0.75;
    x[i] = u >= 1 ? 0 : lp * gr * (u < pk ? Math.pow(u / pk, 1.4) : Math.pow((1 - u) / (1 - pk), 0.8));
  }
  for (var m = 0; m < list.length; m++) {
    var f0 = list[m][0] * (o.pitch || 1), r = 0.965 - 0.03 * m / list.length, up = o.up || 1, y1 = 0, y2 = 0, y, c = 0, G = g * list[m][1] * (1 - r) * 2.4 * Math.min(1, 0.35 + 0.22 * m);     // tiz kısım öne çıkar, uğuldamaz
    for (i = 0; i < n; i++) {
      if (!(i & 63)) c = 2 * r * Math.cos(2 * Math.PI * Math.min(16000, f0 * Math.pow(up, i / n)) / SND_RATE);
      y = x[i] + c * y1 - r * r * y2; y2 = y1; y1 = y;
      this.d[i0 + i] += y * G * 2;
    }
  }
  return this;
};
/* iki parçanın çarpması: değme anı + parçaların çınlaması + tok gövde. o: body alçak kısım, bodyF, soft, len, click */
Snd.prototype.hit = function (t, list, g, o) {
  o = o || {};
  var c = o.click === undefined ? 1 : o.click, f = o.bodyF || 170;
  if (c) this.noise(t, { type: 'bp', f: 3800, f1: 2200, q: 0.6, a: 0.0002, d: 0.009, g: g * 0.95 * c });
  this.ring(t, list, g * 0.34, o);
  if (o.body !== 0) {
    this.thud(t, f * 1.5, f, 0.055, g * 0.62 * (o.body || 1));
    this.noise(t, { type: 'lp', f: 900, f1: 300, a: 0.0006, d: 0.035, g: g * 0.8 * (o.body || 1) });
  }
  return this;
};
Snd.prototype.cloth = function (t, dur, g, f) {
  this.noise(t, { type: 'bp', f: f || 1500, f1: (f || 1500) * 0.6, q: 0.5, a: dur * 0.35, d: dur * 0.9, g: g, grain: 0.85 });
  return this.noise(t, { type: 'lp', f: 420, a: dur * 0.3, d: dur * 0.8, g: g * 0.8, grain: 0.5 });
};
/* açık alanda patlamanın ardı: dağılan uğultu ve duvarlardan dönen birkaç yankı */
Snd.prototype.tail = function (t, d, g, f, echo) {
  this.noise(t, { type: 'lp', f: f, f1: f * 0.16, ft: d * 0.8, a: 0.018, d: d, g: g * 3 });
  this.noise(t, { type: 'lp', f: f * 0.9, f1: f * 0.2, ft: d * 0.8, a: 0.018, d: d * 0.9, g: g * 2.4, side: true });
  for (var i = 0; i < echo; i++) {
    var at = t + 0.055 + i * 0.062 + this.rnd() * 0.02, q = g * 1.9 * Math.pow(0.62, i);
    this.noise(at, { type: 'lp', f: f * 1.2 * Math.pow(0.75, i), f1: 260, a: 0.004, d: 0.11, g: q });
    this.noise(at + 0.004, { type: 'lp', f: f, f1: 260, a: 0.005, d: 0.10, g: q * (i % 2 ? -0.8 : 0.8), side: true });
  }
  return this;
};
// küçük oda: sesin hemen ardından gelen, hızla sönen yansımalar. wet: karışım, d: sönme
Snd.prototype.room = function (wet, d) {
  var T = [0.0113, 0.0171, 0.0237, 0.0297], w = this.w || (this.w = new Float32Array(this.n)), src = this.d.slice(), n = this.n;
  for (var k = 0; k < 4; k++) {
    var L = Math.round(T[k] * SND_RATE), fb = Math.pow(10, -3 * T[k] / d), buf = new Float32Array(L), p = 0, lp = 0, y;
    for (var i = 0; i < n; i++) {
      y = buf[p]; lp += (y - lp) * 0.42;
      buf[p] = src[i] + lp * fb;
      if (++p === L) p = 0;
      this.d[i] += y * wet * 0.5; w[i] += y * wet * (k & 1 ? -0.45 : 0.45);
    }
  }
  return this;
};
Snd.prototype.sat = function (drive) {     // yumuşak ezme: patlamayı yoğunlaştırır
  for (var i = 0; i < this.n; i++) this.d[i] = Math.tanh(this.d[i] * drive);
  return this;
};
// en yüksek noktayı peak yapar, başı ve sonu pürüzsüz bitirir, [sol, sağ] ya da [tek] verir
Snd.prototype.done = function (peak) {
  var n = this.n, d = this.d, w = this.w, m = 0, i, dc = 0, x, f = Math.min(n, 900);
  for (i = 0; i < n; i++) { x = d[i]; dc += (x - dc) * 0.0028; d[i] = x - dc; }      // 20 Hz altı boşuna yer kaplar
  for (i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i]) + (w ? Math.abs(w[i]) : 0));
  m = m ? peak / m : 0;
  for (i = 0; i < f; i++) { d[n - 1 - i] *= i / f; if (w) w[n - 1 - i] *= i / f; }
  if (!w) { for (i = 0; i < n; i++) d[i] *= m; return [d]; }
  var L = new Float32Array(n), R = new Float32Array(n);
  for (i = 0; i < n; i++) { L[i] = (d[i] + w[i]) * m; R[i] = (d[i] - w[i]) * m; }
  return [L, R];
};

// ---------- SES DEPOSU ----------
var SND = {};                              // ad -> { make(seed) Snd'den çıkan kanallar, n çeşit sayısı, buf, last }
function sndAdd(name, n, make) { SND[name] = { make: make, n: n, buf: [], last: -1 }; }
// kayıttan kesilmiş ses (kayit-*.js): list içindeki her metin bir çeşit; 16 bit tek kanal, base64
function sndRecorded(name, list) {
  sndAdd(name, list.length, function (seed) {
    var s = atob(list[seed - 1]), n = s.length >> 1, d = new Float32Array(n);
    for (var i = 0; i < n; i++) d[i] = ((s.charCodeAt(2 * i) | s.charCodeAt(2 * i + 1) << 8) << 16 >> 16) / 32768;
    return [d];
  });
}
function sndBuffer(name, i) {
  var S = SND[name];
  if (S.buf[i]) return S.buf[i];
  var ch = S.make(i + 1), b = new AudioBuffer({ length: ch[0].length, sampleRate: SND_RATE, numberOfChannels: ch.length });
  for (var c = 0; c < ch.length; c++) b.copyToChannel(ch[c], c);
  return S.buf[i] = b;
}
// oyun açılırken sesleri birer birer hazırlar; oynarken takılma olmaz
function sndPrepare() {
  var todo = [];
  for (var name in SND) for (var i = 0; i < SND[name].n; i++) todo.push([name, i]);
  (function next() {
    var end = performance.now() + 5;
    while (todo.length && performance.now() < end) { var a = todo.shift(); sndBuffer(a[0], a[1]); }
    if (todo.length) setTimeout(next, 12);
  })();
}
