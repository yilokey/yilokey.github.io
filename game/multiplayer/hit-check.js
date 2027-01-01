/* BASIC-STRIKE · Çok oyunculu: vuruş kontrolü (oda sahibinde çalışır)
   Konuk "şu kişiyi şuradan vurdum" der. Oda sahibi, konuğun o an gördüğü ana dönüp bakar: hedef orada mıydı, arada
   duvar var mıydı, silah ve mermi uygun muydu? Hasarı da kendisi hesaplar.
   Üç hâli vardır (konsol: hitcheck):
     off  kapalı: konuğun söylediği kabul edilir (arkadaş odaları)
     log  yalnız kaydeder: hiçbir vuruşu geri çevirmez, hangisini çevireceğini sayar
     on   uymayan vuruşu saymaz
   Aimbot'u ve duvar arkasını gösteren hileyi yakalamaz; olmayacak vuruşları yakalar. */
'use strict';

var hitMode = 'off';
var HIT_BACK = 250;              // en çok kaç ms geriye bakılır: yaklaşık 200 ms ping ve ekranın gösterme gecikmesi
var HIT_BODY = 0.5;              // gövdenin ortasından en uçtaki isabet kutusuna uzaklık (m)
var HIT_PAD = 0.35;              // bunun da dışına bu kadar taşan vuruş hâlâ sayılır (m)
var HIT_EYE = 0.7;               // ateş edilen yer, oyuncunun bilinen yerinden en çok bu kadar uzak olabilir (m)
var HIT_RATE_MS = 80;            // atış hızında hoş görülen erkenlik (ms)
var HIT_AMMO = 2;                // şarjörden fazla en çok bu kadar mermi hoş görülür
var HIT_KEEP = 1200;             // konumlar kaç ms saklanır
var HIT_WHY = { eksik: txt('eksik bilgi'), silah: txt('elinde olmayan silah'), hiz: txt('çok hızlı atış'), mermi: txt('mermisi bitmişti'), yer: txt('ateş ettiği yer yanlış'),
  menzil: txt('menzil dışı'), hedef: txt('hedef orada değildi'), kafa: txt('kafa hizası değil'), duvar: txt('arada duvar var'), hasar: txt('yanlış hasar') };

// ---------- konum geçmişi ----------
var hitTrails = {};              // 'me' oda sahibi, 'p:' konuk, 'b:' bot → [{ T, x, y, z, c, ya }], eskiden yeniye
function hitNote(key, T, x, y, z, c, ya) {
  var s = hitTrails[key] || (hitTrails[key] = []), now = performance.now();
  if (s.length && T <= s[s.length - 1].T) return;
  s.push({ T: T, x: x, y: y || 0, z: z, c: c || 0, ya: ya || 0 });
  while (s.length > 2 && s[0].T < now - HIT_KEEP) s.shift();
}
// her ağ turunda: oda sahibinin ve botlarının yeri (sync.js). bots: konuklara giden liste
function hitNoteMine(self, bots) {
  var now = performance.now(), live = { me: 1 }, k, i;
  if (hitMode === 'off') return;
  if (self) hitNote('me', now, self.x, self.y, self.z, self.c, self.ya);
  for (i = 0; i < bots.length; i++) { live['b:' + bots[i].id] = 1; hitNote('b:' + bots[i].id, now, bots[i].x, 0, bots[i].z, 0, bots[i].ya); }
  for (k in hitTrails) if (!live[k] && !(k.charAt(0) === 'p' && mpGuests[k.slice(2)])) delete hitTrails[k];
}
// konuğun konum paketi geldi (host.js)
function hitNoteGuest(rec, m) {
  if (hitMode === 'off') return;
  hitNote('p:' + rec.id, m.at, m.x, m.y, m.z, m.c, m.ya);
  // mermisi yeniden dolmuş olabilir mi: yeni can, silah menüsü, doğuş bölgesi, takılan şarjör
  var life = [rec.placedAt, rec.hpAt, rec.duelGraceUntil, rec.ctlSeq | 0].join(), K = m.rl && shellPlan(reloadKit(m.w), m.rn), got;
  if (life !== rec.hitLife || m.bz || (!casualOn() && hitAtSpawn(rec.team, m))) { rec.hitLife = life; rec.hitShots = {}; }
  else if (K && K.shell) {                     // pompalı: her oturan fişek bir atış geri verir
    got = shellsIn(K, m.rt + 0.1);
    if (rec.hitShots && got > (rec.shellGot || 0)) rec.hitShots[m.w] = Math.max(0, (rec.hitShots[m.w] || 0) - got + (rec.shellGot || 0));
    rec.shellGot = got;
  } else if (K && rec.hitShots && m.rt >= K.T.seat) rec.hitShots[m.w] = 0;
  if (!m.rl) rec.shellGot = 0;
}
function hitAtSpawn(team, p) {
  var spots = mapSpawns[team] || [], R = buyRadius() + 1;
  for (var i = 0; i < spots.length; i++) if ((spots[i].x - p.x) * (spots[i].x - p.x) + (spots[i].z - p.z) * (spots[i].z - p.z) < R * R) return true;
  return false;
}
/* T anında key neredeydi: q noktasına en yakın hâli. Az önceki ve sonraki konuma da bakılır.
   d: yatay uzaklık, up: ayağından yükseklik, low: çömelmiş olabilir, ya: baktığı yön */
function hitWhere(key, T, q) {
  var s = hitTrails[key], best = null, low = false, i, a, b, n;
  if (!s || !s.length) return null;
  for (i = 0; i < s.length; i++) {
    if (s[i].c > 0.5 && s[i].T > T - 450 && s[i].T < T + 80) low = true;      // kalkarken gövde geç yükselir
    a = s[i]; b = s[i + 1] || a;
    if (b.T < T - 35 && s[i + 1]) continue;
    if (a.T > T + 35 && best) break;
    var dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, u = 0;
    if (l2 > 4) { b = T - a.T < b.T - T ? a : b; a = b; dx = dz = l2 = 0; }      // ışınlandı: arası sayılmaz
    if (l2 > 0) u = clamp01(((q.x - a.x) * dx + (q.z - a.z) * dz) / l2);
    n = { x: a.x + dx * u, y: a.y + (b.y - a.y) * u, z: a.z + dz * u, ya: u > 0.5 ? b.ya : a.ya };
    n.d = Math.sqrt((q.x - n.x) * (q.x - n.x) + (q.z - n.z) * (q.z - n.z));
    n.up = q.y - n.y;
    n.out = Math.max(0, n.d - HIT_BODY, -n.up, n.up - 1.85);      // gövdenin ne kadar dışında
    if (!best || n.out < best.out || (n.out === best.out && n.d < best.d)) best = n;
  }
  if (best) best.low = low;
  return best;
}

// ---------- atış hızı ve mermi ----------
// konuğun saatiyle ts, oda sahibinin saatiyle ne zaman; max: en çok kaç ms önce sayılır
function hitTime(rec, ts, max) {
  var now = performance.now(), c = rec.conn.mpClock;
  return Math.max(now - max, Math.min(now, c ? ts + c.off : now));
}
// her atış bir kez sayılır: vuruşu ve mermi izi aynı ts ile gelir
function hitShot(rec, m) {
  var W = WEAPON_DEFS[m.w] && WEAPON_DEFS[m.w].def, at, step, due;
  if (hitMode === 'off' || !W || typeof m.ts !== 'number' || !isFinite(m.ts) || m.ts === rec.shotTs) return;
  rec.shotTs = m.ts; rec.shotBad = '';
  if (!rec.hitDue) rec.hitDue = {};
  if (!rec.hitShots) rec.hitShots = {};
  at = hitTime(rec, m.ts, 2000);
  step = 60000 / (W.melee && m.hv ? W.heavyRpm || W.rpm * 0.5 : W.rpm);
  due = rec.hitDue[m.w] || 0;
  if (at < due - HIT_RATE_MS) rec.shotBad = 'hiz';                // sayılmayan atış sırayı ileri itmez
  else rec.hitDue[m.w] = Math.max(due, at) + step;
  if (W.melee) return;
  rec.hitShots[m.w] = (rec.hitShots[m.w] || 0) + 1;
  if (!rec.shotBad && rec.hitShots[m.w] > W.magSize + HIT_AMMO) rec.shotBad = 'mermi';
}

// ---------- karar ----------
var hitRay = new THREE.Raycaster();
// Duvar sayılması için hem çarpışma hesabı hem görünen model engel demeli: kenardan sıyıran mermi boşa gitmesin
function hitWalled(e, p) {
  if (losClear(e.x, e.y, e.z, p.x, p.y, p.z)) return false;
  var dir = new THREE.Vector3(p.x - e.x, p.y - e.y, p.z - e.z), far = dir.length() - 0.05;
  if (far <= 0) return false;
  hitRay.set(e, dir.normalize()); hitRay.far = far;
  return hitRay.intersectObjects(hittables.filter(function (o) { return !o.__tgt; }), false).length > 0;
}
// uygunsa why boş; out: gövdenin dışına taşan (m), back: kaç ms geriye bakıldı, dmg: olması gereken hasar
function hitExamine(rec, m, key) {
  var r = { why: '', out: 0, back: 0, dmg: 0, head: false }, h = unpackHit(m.h), e = unpackVec(m.e), W = WEAPON_DEFS[m.w] && WEAPON_DEFS[m.w].def;
  function no(why) { r.why = why; return r; }
  if (!h || !e || !W || typeof m.ts !== 'number' || !isFinite(m.ts) || NET_PARTS.indexOf(h.part) < 0) return no('eksik');
  var n = W.pellets ? Math.max(1, Math.min(W.pellets, m.k | 0)) : 1;        // pompalı: bu kişinin bu bölgesine değen misket
  rec.hitPel = m.ts === rec.hitTs ? (rec.hitPel || 0) + n : n;
  var again = rec.hitPel > (W.pellets || 1);                     // bir mermi bir kişiyi vurur, misketler toplamda sayısını aşamaz
  rec.hitTs = m.ts;
  hitShot(rec, m);
  r.head = h.part === 'head' && !W.melee;
  r.dmg = shotDamage(W, h.part, !!m.hv, false) * n;
  if (!weaponAllowed(WEAPON_ORDER.indexOf(m.w)) || (m.w !== rec.pendingW && !(rec.last && rec.last.w === m.w))) return no('silah');
  if (again) return no('hiz');
  if (rec.shotBad) return no(rec.shotBad);

  var at = hitTime(rec, m.ts, 500), me = hitTrails['p:' + rec.id], near = 1e9, i, s, d;
  for (i = me ? me.length - 1 : -1; i >= 0 && (me[i].T > at - 300 || i === me.length - 1); i--) {
    s = me[i]; d = Math.sqrt((s.x - e.x) * (s.x - e.x) + (s.z - e.z) * (s.z - e.z));
    if (e.y - s.y > 0.5 && e.y - s.y < 2.3) near = Math.min(near, d);
  }
  if (near > HIT_EYE) return no('yer');
  var len = Math.sqrt((h.x - e.x) * (h.x - e.x) + (h.y - e.y) * (h.y - e.y) + (h.z - e.z) * (h.z - e.z));
  if (len > (W.melee ? 2.3 : 222)) return no('menzil');

  // konuğun ekranında hedefin gösterildiği an; söylemezse ping'ine göre
  var T = typeof m.vt === 'number' && isFinite(m.vt) ? m.vt : at - (rec.ping || 60);
  r.back = Math.round(at - T);
  T = Math.min(performance.now(), Math.max(at - HIT_BACK, T));
  var w = hitWhere(key, T, h);
  if (!w) return no('hedef');
  r.out = w.out;
  if (w.out > HIT_PAD) return no('hedef');
  if (r.head && w.up < (w.low ? 0.75 : 1.2)) return no('kafa');
  if (hitWalled(e, h)) return no('duvar');
  if (W.melee && m.bk) {                                         // arkadan: konuk söyler, kabaca doğruysa kabul
    d = (e.x - w.x) * -Math.sin(w.ya) + (e.z - w.z) * -Math.cos(w.ya);
    r.dmg = shotDamage(W, h.part, !!m.hv, d < 0.1);
  }
  if (!(Math.abs(r.dmg - m.dmg) < 0.5) || r.head !== !!m.head) r.why = 'hasar';
  return r;
}
/* Konuğun vuruş mesajı ('pd', 'bd'). key: vurulan ('me', 'p:kimlik', 'b:kimlik')
   Uygulanacak { dmg, head } döner; vuruş sayılmayacaksa null */
function hitJudge(rec, m, key) {
  if (hitMode === 'off') return { dmg: m.dmg, head: m.head };
  var r = hitExamine(rec, m, key);
  hitWrite(rec, m, key, r);
  if (hitMode === 'log') return { dmg: m.dmg, head: m.head };
  return r.why && r.why !== 'hasar' ? null : { dmg: r.dmg, head: r.head };      // yanlış hasar: doğrusu uygulanır
}

// ---------- kayıt ----------
var HIT_LAST = 300;              // son kaç vuruşun ayrıntısı durur
var hitLog = null;
function hitLogReset() { hitLog = { n: 0, bad: 0, why: {}, who: {}, last: [] }; }
hitLogReset();
function hitWrite(rec, m, key, r) {
  var L = hitLog, p = L.who[rec.id] || (L.who[rec.id] = { name: rec.name, n: 0, bad: 0 });
  L.n++; p.n++;
  if (r.why) { L.bad++; p.bad++; L.why[r.why] = (L.why[r.why] || 0) + 1; }
  L.last.push({ at: Date.now(), who: rec.name, to: key, w: m.w, why: r.why, out: +r.out.toFixed(2), back: r.back, ping: rec.ping });
  if (L.last.length > HIT_LAST) L.last.shift();
}
// out değerleri küçükten büyüğe: dürüst vuruşların yüzde 99'u bu payın içinde
function hitOut99() {
  var a = hitLog.last.filter(function (o) { return !o.why || o.why === 'hedef' || o.why === 'hasar'; }).map(function (o) { return o.out; }).sort(function (x, y) { return x - y; });
  return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * 0.99))] : 0;
}
function setHitMode(v) {
  if (v !== 'off' && v !== 'log' && v !== 'on') return false;
  if (v === hitMode) return true;
  hitMode = v; hitTrails = {};
  for (var id in mpGuests) { mpGuests[id].hitDue = mpGuests[id].hitShots = null; }
  return true;
}
