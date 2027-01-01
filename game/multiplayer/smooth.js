/* BASIC-STRIKE · Çok oyunculu: akıcı hareket
   Ağdan gelen konumlar geldiği an gösterilmez: çok kısa bir süre geriden, iki konumun arası doldurularak
   oynatılır. Gecikme internetin oynaklığına göre kendiliğinden ayarlanır (iyi bağlantıda 20-30 ms). */
'use strict';

var NET_LAG_MAX = 200;           // gösterim en çok bu kadar ms geriden gelir
var NET_AHEAD = 40;              // yeni konum gecikirse asker aynı hızla en çok bu kadar ms sürdürülür
var NET_JUMP = 2;                // iki konum arası bundan (m, ayrıca saniyede 30 m) uzaksa ışınlanmadır, arası doldurulmaz

// iki bilgisayarın saat farkı: son 1,5-3 saniyenin en hızlı gelen paketinden
function netClock(conn, T, now) {
  var c = conn.mpClock, d = now - T;
  if (!c) c = conn.mpClock = { at: now, cur: d, old: d, off: d };
  if (d - c.off > 500) c.cur = c.old = d;            // karşı bilgisayar uyumuş
  if (now - c.at > 1500) { c.old = c.cur; c.cur = d; c.at = now; }
  c.cur = Math.min(c.cur, d);
  c.off = Math.min(c.cur, c.old);
  return c;
}
// doğuş, tur başı: eski konumlardan kayarak gelmesin
function netReset(t) {
  if (t.net) { t.net.s.length = 0; t.net.over = false; t.net.ex = t.net.ey = t.net.ez = 0; }
}
// p: x, y, z, ya, pi, T (gönderenin saati), clk (netClock)
function netPush(t, p) {
  var k = t.net, now = performance.now();
  if (!k || k.clk !== p.clk) {
    k = t.net = { s: [], clk: p.clk, late: 0, dev: 3, gap: 1000 / NET_HZ, play: null, over: false, ex: 0, ey: 0, ez: 0 };
  }
  var s = k.s, last = s[s.length - 1], step = last ? p.T - last.T : 0;
  if (last && step < 2 && step > -1000) return;         // aynı konum yeniden geldi
  if (last && step > 0) {
    var dx = p.x - last.x, dz = p.z - last.z;
    if (Math.sqrt(dx * dx + dz * dz) > NET_JUMP + step * 0.03) netReset(t);
    // paket aralığı: uzayınca çabuk, kısalınca yavaş uyar ki sıradaki konum hep yetişsin
    if (step < 250) k.gap += (Math.min(100, step) - k.gap) * (step > k.gap ? 0.15 : 0.02);
  } else netReset(t);
  var late = Math.max(0, now - p.T - k.clk.off);
  k.dev += (Math.abs(late - k.late) - k.dev) * 0.05;
  k.late += (late - k.late) * 0.05;
  s.push({ T: p.T, x: p.x, y: p.y || 0, z: p.z, ya: p.ya || 0, pi: p.pi || 0 });
  if (s.length > 40) s.shift();
}
function netPlay(t, dt) {
  var k = t.net, g = t.group;
  if (!k || !k.s.length) return;
  var now = performance.now(), s = k.s;
  var want = k.clk.off + Math.min(NET_LAG_MAX, k.gap + k.late + 2.5 * k.dev + 1);
  if (k.play === null || Math.abs(want - k.play) > 250) k.play = want;
  else k.play += (want - k.play) * Math.min(1, dt * 3);
  var P = now - k.play;
  while (s.length > 2 && s[1].T <= P) s.shift();
  var a = s[0], b = s[1] || a, span = b.T - a.T, u = span > 0 ? Math.max(0, (P - a.T) / span) : 0, over = u > 1;
  if (over) u = 1 + Math.min(NET_AHEAD, P - b.T) / span;
  var x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
  // tahminle ilerlenmişti, gerçek konum geldi: aradaki fark sıçramadan kapansın
  if (k.over && !over) {
    var ms = dt * 1000;
    k.ex += k.px + k.vx * ms - x; k.ey += k.py + k.vy * ms - y; k.ez += k.pz + k.vz * ms - z;
    if (k.ex * k.ex + k.ez * k.ez > 1) k.ex = k.ey = k.ez = 0;
  }
  k.over = over;
  k.seen = Math.min(P, b.T + NET_AHEAD);      // ekranda görünen an, oda sahibinin saatiyle: hit-check.js
  if (over) {
    var on = P - b.T < NET_AHEAD ? 1 / span : 0;
    k.px = x; k.py = y; k.pz = z;
    k.vx = (b.x - a.x) * on; k.vy = (b.y - a.y) * on; k.vz = (b.z - a.z) * on;
  }
  var keep = Math.exp(-dt * 18);
  k.ex *= keep; k.ey *= keep; k.ez *= keep;
  g.position.set(x + k.ex, Math.max(0, y + k.ey), z + k.ez);
  var turn = b.ya - a.ya, v = Math.min(1, u);
  turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
  g.rotation.y = a.ya + turn * v;
  t.netPitch = a.pi + (b.pi - a.pi) * v;
}
